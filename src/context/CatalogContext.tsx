import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { Video, Performer, Tag, Collection, ItemKind, VIDEO_FIELD } from "@/types";
import { addMissingDuration, addMissingThumbnail, clearWatchHistory, createCollection, createPerformer, createTag, deleteItem, deleteVideo, fetchCatalogData, mergeItems, renameItem, saveLastWatched, saveWatchLater, upsertVideo } from "@/lib/catalogApi";

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

interface CatalogContextType {
  videos: Video[];
  performers: Performer[];
  tags: Tag[];
  collections: Collection[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  toggleWatchLater: (id: string) => Promise<void>;
  /** Adds the video to History, or moves it to the top. */
  markWatched: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  updateVideo: (video: Video) => Promise<void>;
  addVideo: (video: Video) => Promise<void>;
  /** Resolves to false when the video already has a thumbnail, which is then kept. */
  fillThumbnail: (id: string, path: string) => Promise<boolean>;
  /** Resolves to false when the video already has a length, which is then kept. */
  fillDuration: (id: string, seconds: number) => Promise<boolean>;
  removeVideo: (video: Video) => Promise<{ filesRemoved: boolean }>;
  addPerformer: (name: string) => Promise<Performer>;
  addTag: (name: string) => Promise<Tag>;
  addCollection: (name: string) => Promise<Collection>;
  renameCatalogItem: (kind: ItemKind, id: string, name: string) => Promise<void>;
  mergeCatalogItems: (kind: ItemKind, sourceId: string, targetId: string) => Promise<void>;
  removeCatalogItem: (kind: ItemKind, id: string) => Promise<void>;
}

const CatalogContext = createContext<CatalogContextType | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [performers, setPerformers] = useState<Performer[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCatalogData();
      setVideos(data.videos);
      setPerformers(data.performers);
      setTags(data.tags);
      setCollections(data.collections);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load catalog");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const toggleFavorite = useCallback(async (id: string) => {
    const current = videos.find((v) => v.id === id);
    if (!current) return;
    const updated = { ...current, isFavorite: !current.isFavorite };
    setVideos((prev) => prev.map((v) => (v.id === id ? updated : v)));
    await upsertVideo(updated);
  }, [videos]);

  const toggleWatchLater = useCallback(async (id: string) => {
    const before = videos.find((v) => v.id === id)?.watchLaterAt;
    const set = (watchLaterAt?: string) => setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, watchLaterAt } : v)));
    const next = before ? undefined : new Date().toISOString();
    set(next);
    try {
      await saveWatchLater(id, next ?? null);
    } catch (e) {
      set(before);
      throw e;
    }
  }, [videos]);

  const markWatched = useCallback(async (id: string) => {
    const at = new Date().toISOString();
    await saveLastWatched(id, at);
    setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, lastWatchedAt: at } : v)));
  }, []);

  const clearHistory = useCallback(async () => {
    await clearWatchHistory();
    setVideos((prev) => prev.map((v) => (v.lastWatchedAt ? { ...v, lastWatchedAt: undefined } : v)));
  }, []);

  const updateVideo = useCallback(async (video: Video) => {
    setVideos((prev) => prev.map((v) => (v.id === video.id ? video : v)));
    await upsertVideo(video);
  }, []);

  const addVideo = useCallback(async (video: Video) => {
    // Save first, so a failed save never leaves a video in the list that isn't stored.
    await upsertVideo(video);
    setVideos((prev) => [video, ...prev.filter((v) => v.id !== video.id)]);
  }, []);

  const fillThumbnail = useCallback(async (id: string, path: string) => {
    const filled = await addMissingThumbnail(id, path);
    if (filled) setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, thumbnailStoragePath: path } : v)));
    return filled;
  }, []);

  const fillDuration = useCallback(async (id: string, seconds: number) => {
    const filled = await addMissingDuration(id, seconds);
    if (filled) setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, duration: seconds } : v)));
    return filled;
  }, []);

  const removeVideo = useCallback(async (video: Video) => {
    const result = await deleteVideo(video);
    setVideos((prev) => prev.filter((v) => v.id !== video.id));
    return result;
  }, []);

  const addPerformer = useCallback(async (name: string) => {
    const performer = await createPerformer(name);
    setPerformers((prev) => [...prev, performer].sort(byName));
    return performer;
  }, []);

  const addTag = useCallback(async (name: string) => {
    const tag = await createTag(name);
    setTags((prev) => [...prev, tag].sort(byName));
    return tag;
  }, []);

  const addCollection = useCallback(async (name: string) => {
    const collection = await createCollection(name);
    setCollections((prev) => [...prev, collection]);
    return collection;
  }, []);

  const renameCatalogItem = useCallback(async (kind: ItemKind, id: string, name: string) => {
    await renameItem(kind, id, name);
    const rename = <T extends { id: string; name: string }>(prev: T[]) => prev.map((item) => (item.id === id ? { ...item, name } : item)).sort(byName);
    if (kind === "performer") setPerformers(rename);
    else if (kind === "tag") setTags(rename);
    else setCollections(rename);
  }, []);

  // Videos are updated too, so saving one later can't link it to a deleted item.
  const dropItem = useCallback((kind: ItemKind, id: string, replacementId?: string) => {
    const field = VIDEO_FIELD[kind];
    setVideos((prev) => prev.map((video) => {
      if (!video[field].includes(id)) return video;
      const linked = video[field].flatMap((linkedId) => (linkedId !== id ? [linkedId] : replacementId ? [replacementId] : []));
      return { ...video, [field]: [...new Set(linked)] };
    }));
    const drop = <T extends { id: string }>(prev: T[]) => prev.filter((item) => item.id !== id);
    if (kind === "performer") setPerformers(drop);
    else if (kind === "tag") setTags(drop);
    else setCollections(drop);
  }, []);

  const mergeCatalogItems = useCallback(async (kind: ItemKind, sourceId: string, targetId: string) => {
    await mergeItems(kind, sourceId, targetId);
    dropItem(kind, sourceId, targetId);
  }, [dropItem]);

  const removeCatalogItem = useCallback(async (kind: ItemKind, id: string) => {
    await deleteItem(kind, id);
    dropItem(kind, id);
  }, [dropItem]);

  return <CatalogContext.Provider value={{ videos, performers, tags, collections, loading, error, reload, toggleFavorite, toggleWatchLater, markWatched, clearHistory, updateVideo, addVideo, fillThumbnail, fillDuration, removeVideo, addPerformer, addTag, addCollection, renameCatalogItem, mergeCatalogItems, removeCatalogItem }}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used within CatalogProvider");
  return ctx;
}
