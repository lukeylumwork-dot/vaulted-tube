import * as tus from "tus-js-client";
import { supabase } from "@/integrations/supabase/client";

export const VIDEOS_BUCKET = "videos";

/** Must match file_size_limit on the "videos" bucket (see supabase/migrations). */
export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
export const VIDEO_MAX_LABEL = `${VIDEO_MAX_BYTES / 1024 / 1024}MB`;

/** File types the "videos" bucket accepts, by extension. */
const VIDEO_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  ogg: "video/ogg",
  ogv: "video/ogg",
  mov: "video/quicktime",
};
export const VIDEO_ACCEPT = [...new Set(Object.values(VIDEO_TYPES)), ".ogv", ".mov"].join(",");

/** The type to upload a file as, or null when the bucket would refuse it. */
export const videoContentType = (file: File) => {
  if (Object.values(VIDEO_TYPES).includes(file.type)) return file.type;
  // Some systems leave the type blank, so fall back to the extension.
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type ? null : VIDEO_TYPES[ext] ?? null;
};

const ensureAuthenticatedUser = async () => {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  const userId = data.user?.id;
  if (!userId) throw new Error("You must be logged in to manage video files.");
  return userId;
};

const buildVideoPath = (userId: string, videoId: string, fileName: string) => {
  const ext = fileName.includes(".") ? fileName.split(".").pop() : "mp4";
  const safeExt = (ext || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${userId}/${videoId}-${Date.now()}.${safeExt || "mp4"}`;
};

export async function uploadVideoFileForVideo(videoId: string, file: File) {
  const userId = await ensureAuthenticatedUser();
  const path = buildVideoPath(userId, videoId, file.name);

  const { error } = await supabase.storage.from(VIDEOS_BUCKET).upload(path, file, {
    upsert: false,
    cacheControl: "3600",
    contentType: file.type || "video/mp4",
  });
  if (error) throw error;

  return { path };
}

// Supabase requires exactly this chunk size for resumable uploads.
const CHUNK_BYTES = 6 * 1024 * 1024;

const resumableEndpoint = () => {
  const projectUrl: string = import.meta.env.VITE_SUPABASE_URL ?? "http://127.0.0.1:54321";
  // Supabase's direct storage hostname is faster for large files.
  const storageUrl = projectUrl.replace(/^(https:\/\/[^./]+)\.supabase\.co/, "$1.storage.supabase.co");
  return `${storageUrl.replace(/\/$/, "")}/storage/v1/upload/resumable`;
};

const uploadErrorMessage = (error: Error) => {
  if (!(error instanceof tus.DetailedError)) return error.message;
  const status = error.originalResponse?.getStatus() ?? 0;
  if (status === 0) return "The connection dropped.";
  if (status === 401 || status === 403) return "You don't have permission to upload. Try signing in again.";
  if (status === 402) return "Your storage plan's limit has been reached.";
  if (status === 413) return "Storage refused this file because it is too big.";
  if (status === 415) return "Storage refused this type of file.";
  return `Storage returned an error (${status}).`;
};

/** Where an upload got to. Pass the same object again to carry on after a failure. */
export interface UploadProgressState {
  path?: string;
  url?: string | null;
}

/**
 * Uploads a video in chunks, reporting progress from 0 to 1. After a failure,
 * calling it again with the same `state` continues from the last saved chunk.
 */
export async function uploadVideoFileInChunks(
  videoId: string,
  file: File,
  { state, onProgress, signal }: { state: UploadProgressState; onProgress: (fraction: number) => void; signal: AbortSignal },
) {
  const userId = await ensureAuthenticatedUser();
  const path = (state.path ??= buildVideoPath(userId, videoId, file.name));

  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Error("Upload cancelled."));

    const upload = new tus.Upload(file, {
      endpoint: resumableEndpoint(),
      uploadUrl: state.url,
      chunkSize: CHUNK_BYTES,
      retryDelays: [0, 3000, 5000],
      uploadDataDuringCreation: true,
      // Keeps private file names out of the browser's local storage.
      storeFingerprintForResuming: false,
      // The path belongs to this video only, so a retry may safely overwrite it.
      headers: { "x-upsert": "true" },
      metadata: {
        bucketName: VIDEOS_BUCKET,
        objectName: path,
        contentType: videoContentType(file) ?? "video/mp4",
        cacheControl: "3600",
      },
      // Read per request, because a long batch can outlive one access token.
      onBeforeRequest: async (request) => {
        const { data } = await supabase.auth.getSession();
        request.setHeader("authorization", `Bearer ${data.session?.access_token ?? ""}`);
      },
      onUploadUrlAvailable: () => { state.url = upload.url; },
      onProgress: (sent, total) => onProgress(total ? sent / total : 0),
      onSuccess: () => resolve(),
      onError: (error) => reject(new Error(uploadErrorMessage(error))),
    });

    signal.addEventListener("abort", () => {
      void upload.abort();
      reject(new Error("Upload cancelled."));
    }, { once: true });

    upload.start();
  });

  return { path };
}
