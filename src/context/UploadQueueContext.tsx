import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "@/context/CatalogContext";
import { randomPlaceholderColor } from "@/lib/colors";
import { unlessHidden } from "@/lib/pageVisibility";
import { uploadThumbnailForVideo } from "@/lib/thumbnailStorage";
import { readVideoDuration, titleFromFileName } from "@/lib/videoFileInfo";
import { makeThumbnail } from "@/lib/videoFrames";
import { UploadProgressState, uploadVideoFileInChunks, videoRejectionReason } from "@/lib/videoStorage";

/** "rejected" files break a storage limit, so retrying them can't help. */
export type UploadStatus = "waiting" | "uploading" | "saving" | "added" | "failed" | "rejected";

export interface UploadItem {
  /** Also the id of the video this file becomes. */
  id: string;
  file: File;
  title: string;
  /** Seconds. Undefined until read, null when the file's length can't be read. */
  duration?: number | null;
  status: UploadStatus;
  /** 0 to 1 */
  progress: number;
  error?: string;
  /** True when the video was added without a thumbnail. */
  thumbnailFailed?: boolean;
}

/** What a file has finished so far, so a retry doesn't repeat it. */
interface UploadState extends UploadProgressState {
  uploaded?: boolean;
  /** Null when the length can't be read. */
  duration: Promise<number | null>;
  /** Null when no picture could be taken from the file. */
  thumbnail: Promise<File | null>;
  thumbnailPath?: string;
}

interface UploadQueueContextType {
  items: UploadItem[];
  isBusy: boolean;
  addFiles: (files: File[]) => void;
  /** Retries one failed file, or every failed file when no id is given. */
  retry: (id?: string) => void;
  /** Takes added and rejected files off the list. */
  clearFinished: () => void;
}

const UploadQueueContext = createContext<UploadQueueContextType | null>(null);

const isSameFile = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/** Lives above the pages, so uploads carry on while the owner browses the site. */
export function UploadQueueProvider({ children }: { children: React.ReactNode }) {
  const { addVideo, fillDuration, fillThumbnail } = useCatalog();
  const [items, setItems] = useState<UploadItem[]>([]);
  // The upload loop outlives renders, so it reads the list from here.
  const itemsRef = useRef<UploadItem[]>([]);
  const uploads = useRef(new Map<string, UploadState>());
  const running = useRef(false);
  const lastDuration = useRef<Promise<unknown>>(Promise.resolve());
  const lastThumbnail = useRef<Promise<unknown>>(Promise.resolve());
  const abort = useRef<AbortController | null>(null);

  const update = useCallback((change: (current: UploadItem[]) => UploadItem[]) => {
    itemsRef.current = change(itemsRef.current);
    setItems(itemsRef.current);
  }, []);

  const patch = useCallback((id: string, changes: Partial<UploadItem>) => {
    update((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }, [update]);

  /**
   * Reads lengths and thumbnails as soon as files are chosen, one file at a time,
   * without waiting for the uploads: the browser can't open them once the owner
   * switches to another tab. A video is still worth adding without either.
   */
  const prepare = useCallback((item: UploadItem, signal: AbortSignal) => {
    const duration = lastDuration.current.then(() => readVideoDuration(item.file, signal)).catch(() => null);
    const thumbnail = lastThumbnail.current.then(() => makeThumbnail(item.file, signal)).catch(() => null);
    lastDuration.current = duration;
    lastThumbnail.current = thumbnail;
    void duration.then((seconds) => patch(item.id, { duration: seconds }));
    uploads.current.set(item.id, { duration, thumbnail });
  }, [patch]);

  const processItem = useCallback(async (item: UploadItem, signal: AbortSignal) => {
    const state = uploads.current.get(item.id)!;
    const storeThumbnail = async (picture: File | null) => {
      if (picture && !state.thumbnailPath) {
        state.thumbnailPath = await uploadThumbnailForVideo(item.id, picture).then(({ path }) => path, () => undefined);
      }
      return state.thumbnailPath;
    };
    try {
      patch(item.id, { status: "uploading", error: undefined });

      // A retry after a failed save must not upload the whole file again.
      if (!state.uploaded) {
        await uploadVideoFileInChunks(item.id, item.file, {
          state,
          signal,
          onProgress: (progress) => patch(item.id, { progress }),
        });
        state.uploaded = true;
      }

      patch(item.id, { status: "saving", progress: 1 });
      // With the tab hidden these may not be ready for hours, so the video is saved first and they follow.
      const duration = await unlessHidden(state.duration);
      const picture = await unlessHidden(state.thumbnail);
      if (picture) await storeThumbnail(picture);
      await addVideo({
        id: item.id,
        title: item.title,
        performers: [],
        tags: [],
        collections: [],
        dateAdded: new Date().toISOString().split("T")[0],
        duration: duration ?? 0,
        rating: 3,
        notes: "",
        isFavorite: false,
        thumbnailColor: randomPlaceholderColor(),
        videoStoragePath: state.path,
        thumbnailStoragePath: state.thumbnailPath,
      });
      uploads.current.delete(item.id);
      patch(item.id, { status: "added", thumbnailFailed: picture !== undefined && !state.thumbnailPath });

      // If saving either of these fails, "Fill in missing" on the Library page can still do it.
      if (duration === undefined) {
        void state.duration
          .then((seconds) => { if (seconds && !signal.aborted) return fillDuration(item.id, seconds); })
          .catch(() => undefined);
      }
      if (picture === undefined) {
        void state.thumbnail
          .then(async (late) => {
            if (signal.aborted) return;
            const path = await storeThumbnail(late);
            if (path) await fillThumbnail(item.id, path);
            else patch(item.id, { thumbnailFailed: true });
          })
          .catch(() => patch(item.id, { thumbnailFailed: true }));
      }
    } catch (error) {
      const message = (error as { message?: string } | null)?.message || "Something went wrong.";
      patch(item.id, { status: "failed", error: message });
    }
  }, [addVideo, fillDuration, fillThumbnail, patch]);

  const run = useCallback(async () => {
    const signal = abort.current?.signal;
    if (running.current || !signal) return;
    running.current = true;
    let next: UploadItem | undefined;
    while (!signal.aborted && (next = itemsRef.current.find((item) => item.status === "waiting"))) {
      await processItem(next, signal);
    }
    running.current = false;
  }, [processItem]);

  const addFiles = useCallback((files: File[]) => {
    const known = new Set(itemsRef.current.map((item) => item.id));
    update((current) => {
      const added = [...current];
      for (const file of files) {
        if (added.some((item) => isSameFile(item.file, file))) continue;
        const error = videoRejectionReason(file);
        added.push({
          id: crypto.randomUUID(),
          file,
          title: titleFromFileName(file.name),
          status: error ? "rejected" : "waiting",
          progress: 0,
          error,
        });
      }
      return added;
    });
    const signal = abort.current?.signal;
    if (signal) itemsRef.current.filter((item) => item.status === "waiting" && !known.has(item.id)).forEach((item) => prepare(item, signal));
    void run();
  }, [prepare, run, update]);

  const retry = useCallback((id?: string) => {
    update((current) => current.map((item) => (
      item.status === "failed" && (!id || item.id === id) ? { ...item, status: "waiting", error: undefined } : item
    )));
    void run();
  }, [run, update]);

  const clearFinished = useCallback(() => {
    update((current) => current.filter((item) => item.status !== "added" && item.status !== "rejected"));
  }, [update]);

  // Signing out removes this provider, which must stop the upload.
  useEffect(() => {
    const controller = new AbortController();
    abort.current = controller;
    return () => controller.abort();
  }, []);

  const isBusy = items.some((item) => ["waiting", "uploading", "saving"].includes(item.status));

  useEffect(() => {
    if (!isBusy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isBusy]);

  const value = useMemo(
    () => ({ items, isBusy, addFiles, retry, clearFinished }),
    [items, isBusy, addFiles, retry, clearFinished],
  );
  return <UploadQueueContext.Provider value={value}>{children}</UploadQueueContext.Provider>;
}

export function useUploadQueue() {
  const context = useContext(UploadQueueContext);
  if (!context) throw new Error("useUploadQueue must be used within UploadQueueProvider");
  return context;
}
