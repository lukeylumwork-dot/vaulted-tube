import { supabase } from "@/integrations/supabase/client";
import { randomPlaceholderColor } from "@/lib/colors";
import { THUMBNAILS_BUCKET } from "@/lib/thumbnailStorage";
import { VIDEOS_BUCKET } from "@/lib/videoStorage";
import { Collection, ITEM_NAMES, ItemKind, Performer, Tag, Video } from "@/types";

const NEW_TAG_CATEGORY = "Category";

export interface CatalogData {
  videos: Video[];
  performers: Performer[];
  tags: Tag[];
  collections: Collection[];
}

interface VideoRow {
  id: string; title: string; date_added: string; duration_seconds: number;
  rating: number; notes: string | null; is_favorite: boolean | null;
  thumbnail_color: string | null; video_url: string | null;
  video_storage_path: string | null; thumbnail_url: string | null;
  thumbnail_storage_path: string | null;
  watch_later_at?: string | null; last_watched_at?: string | null;
  video_performers: { performer_id: string }[] | null;
  video_tags: { tag_id: string }[] | null;
  collection_videos: { collection_id: string }[] | null;
}
interface PerformerRow { id: string; name: string; aliases: string[] | null; tags: string[] | null; notes: string | null; avatar_color: string | null; }
interface TagRow { id: string; name: string; category: string; }
interface CollectionRow { id: string; name: string; description: string | null; cover_color: string | null; created_at: string; collection_videos: { video_id: string }[] | null; }

export const formatDuration = (seconds: number) => {
  if (seconds > 0 && seconds < 60) return `${seconds}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const mapVideo = (row: VideoRow): Video => ({
  id: row.id,
  title: row.title,
  performers: row.video_performers?.map((vp) => vp.performer_id) ?? [],
  tags: row.video_tags?.map((vt) => vt.tag_id) ?? [],
  dateAdded: row.date_added,
  duration: row.duration_seconds,
  rating: row.rating,
  notes: row.notes ?? "",
  isFavorite: row.is_favorite ?? false,
  collections: row.collection_videos?.map((cv) => cv.collection_id) ?? [],
  thumbnailColor: row.thumbnail_color ?? "hsl(220 40% 22%)",
  videoUrl: row.video_url ?? undefined,
  videoStoragePath: row.video_storage_path ?? undefined,
  thumbnailUrl: row.thumbnail_url ?? undefined,
  thumbnailStoragePath: row.thumbnail_storage_path ?? undefined,
  watchLaterAt: row.watch_later_at ?? undefined,
  lastWatchedAt: row.last_watched_at ?? undefined,
});

const mapPerformer = (p: PerformerRow): Performer => ({
  id: p.id,
  name: p.name,
  aliases: p.aliases ?? [],
  tags: p.tags ?? [],
  notes: p.notes ?? "",
  avatarColor: p.avatar_color ?? "hsl(220 40% 22%)",
  videoCount: 0,
});

const mapTag = (t: TagRow): Tag => ({ id: t.id, name: t.name, category: t.category, videoCount: 0 });

const mapCollection = (c: CollectionRow): Collection => ({
  id: c.id,
  name: c.name,
  description: c.description ?? "",
  coverColor: c.cover_color ?? "hsl(220 40% 22%)",
  videoIds: c.collection_videos?.map((cv) => cv.video_id) ?? [],
  createdAt: c.created_at.slice(0, 10),
});

export async function fetchCatalogData(): Promise<CatalogData> {
  const [videosRes, performersRes, tagsRes, collectionsRes] = await Promise.all([
    supabase.from("videos").select("*, video_performers(performer_id), video_tags(tag_id), collection_videos(collection_id)").order("date_added", { ascending: false }),
    supabase.from("performers").select("*").order("name"),
    supabase.from("tags").select("*").order("name"),
    supabase.from("collections").select("*, collection_videos(video_id)"),
  ]);
  if (videosRes.error || performersRes.error || tagsRes.error || collectionsRes.error) throw new Error(videosRes.error?.message || performersRes.error?.message || tagsRes.error?.message || collectionsRes.error?.message);

  return {
    videos: (videosRes.data as VideoRow[] ?? []).map(mapVideo),
    performers: (performersRes.data as PerformerRow[] ?? []).map(mapPerformer),
    tags: (tagsRes.data as TagRow[] ?? []).map(mapTag),
    collections: (collectionsRes.data as CollectionRow[] ?? []).map(mapCollection),
  };
}

const requireAuthUserId = async () => {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  const userId = data.user?.id;
  if (!userId) throw new Error("You must be logged in to save catalog changes.");
  return userId;
};

export async function upsertVideo(video: Video) {
  const ownerId = await requireAuthUserId();

  const { error } = await supabase.from("videos").upsert({
    id: video.id,
    title: video.title,
    date_added: video.dateAdded,
    duration_seconds: video.duration,
    rating: video.rating,
    notes: video.notes,
    is_favorite: video.isFavorite,
    thumbnail_color: video.thumbnailColor,
    video_url: video.videoUrl ?? null,
    video_storage_path: video.videoStoragePath ?? null,
    thumbnail_url: video.thumbnailUrl ?? null,
    thumbnail_storage_path: video.thumbnailStoragePath ?? null,
    owner_id: ownerId,
    updated_by: ownerId,
  });
  if (error) throw error;

  const videoPerformersDeleteRes = await supabase.from("video_performers").delete().eq("video_id", video.id);
  if (videoPerformersDeleteRes.error) throw videoPerformersDeleteRes.error;

  const videoTagsDeleteRes = await supabase.from("video_tags").delete().eq("video_id", video.id);
  if (videoTagsDeleteRes.error) throw videoTagsDeleteRes.error;

  const collectionVideosDeleteRes = await supabase.from("collection_videos").delete().eq("video_id", video.id);
  if (collectionVideosDeleteRes.error) throw collectionVideosDeleteRes.error;

  if (video.performers.length) {
    const videoPerformersInsertRes = await supabase.from("video_performers").insert(video.performers.map((performerId) => ({ video_id: video.id, performer_id: performerId, owner_id: ownerId })));
    if (videoPerformersInsertRes.error) throw videoPerformersInsertRes.error;
  }

  if (video.tags.length) {
    const videoTagsInsertRes = await supabase.from("video_tags").insert(video.tags.map((tagId) => ({ video_id: video.id, tag_id: tagId, owner_id: ownerId })));
    if (videoTagsInsertRes.error) throw videoTagsInsertRes.error;
  }

  if (video.collections.length) {
    const collectionVideosInsertRes = await supabase.from("collection_videos").insert(video.collections.map((collectionId) => ({ video_id: video.id, collection_id: collectionId, owner_id: ownerId })));
    if (collectionVideosInsertRes.error) throw collectionVideosInsertRes.error;
  }
}

/** Gives a video its first thumbnail. Returns false, changing nothing, when it already has one. */
export async function addMissingThumbnail(videoId: string, path: string) {
  await requireAuthUserId();
  const { data, error } = await supabase
    .from("videos")
    .update({ thumbnail_storage_path: path })
    .eq("id", videoId)
    .is("thumbnail_url", null)
    .is("thumbnail_storage_path", null)
    .select("id");
  if (error) throw error;
  return Boolean(data?.length);
}

/** Saves a video's length if it has none. Returns false, changing nothing, when it already has one. */
export async function addMissingDuration(videoId: string, seconds: number) {
  await requireAuthUserId();
  const { data, error } = await supabase
    .from("videos")
    .update({ duration_seconds: seconds })
    .eq("id", videoId)
    .eq("duration_seconds", 0)
    .select("id");
  if (error) throw error;
  return Boolean(data?.length);
}

async function updateVideoTimes(videoId: string, changes: { watch_later_at?: string | null; last_watched_at?: string | null }) {
  const ownerId = await requireAuthUserId();
  const { data, error } = await supabase.from("videos").update({ ...changes, updated_by: ownerId }).eq("id", videoId).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("This video could not be updated. It may already be gone.");
}

/** Puts a video on the Watch later list, or takes it off with null. */
export const saveWatchLater = (videoId: string, at: string | null) => updateVideoTimes(videoId, { watch_later_at: at });

export const saveLastWatched = (videoId: string, at: string) => updateVideoTimes(videoId, { last_watched_at: at });

/** Forgets when every video was last watched. The videos stay. */
export async function clearWatchHistory() {
  const ownerId = await requireAuthUserId();
  const { error } = await supabase.from("videos").update({ last_watched_at: null, updated_by: ownerId }).not("last_watched_at", "is", null);
  if (error) throw error;
}

export async function createPerformer(name: string): Promise<Performer> {
  const ownerId = await requireAuthUserId();
  const { data, error } = await supabase
    .from("performers")
    .insert({ name, avatar_color: randomPlaceholderColor(), owner_id: ownerId })
    .select()
    .single();
  if (error) throw error;
  return mapPerformer(data as PerformerRow);
}

export async function createTag(name: string): Promise<Tag> {
  const ownerId = await requireAuthUserId();
  const { data, error } = await supabase
    .from("tags")
    .insert({ name, category: NEW_TAG_CATEGORY, owner_id: ownerId })
    .select()
    .single();
  if (error) throw error;
  return mapTag(data as TagRow);
}

export async function createCollection(name: string): Promise<Collection> {
  const ownerId = await requireAuthUserId();
  const { data, error } = await supabase
    .from("collections")
    .insert({ name, cover_color: randomPlaceholderColor(), owner_id: ownerId })
    .select("*, collection_videos(video_id)")
    .single();
  if (error) throw error;
  return mapCollection(data as CollectionRow);
}

const ITEM_TABLES = {
  performer: { table: "performers", links: "video_performers", column: "performer_id" },
  tag: { table: "tags", links: "video_tags", column: "tag_id" },
  collection: { table: "collections", links: "collection_videos", column: "collection_id" },
} as const;

/** Asks the database, because the loaded catalog can hold fewer videos than exist. */
export async function countItemVideos(kind: ItemKind, id: string) {
  // The three link tables have the same shape, so one stands in for the types.
  const { count, error } = await supabase
    .from(ITEM_TABLES[kind].links as "video_performers")
    .select("video_id", { count: "exact", head: true })
    .eq(ITEM_TABLES[kind].column as "performer_id", id);
  if (error) throw error;
  if (count === null) throw new Error("Could not count the videos.");
  return count;
}

// As with deleteVideo, a change blocked by the database rules returns no rows
// rather than an error.
export async function renameItem(kind: ItemKind, id: string, name: string) {
  await requireAuthUserId();
  const { data, error } = await supabase.from(ITEM_TABLES[kind].table).update({ name }).eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error(`This ${ITEM_NAMES[kind].one} could not be renamed. It may already be gone.`);
}

/** Deletes a performer, tag or collection. The database unlinks its videos; the videos stay. */
export async function deleteItem(kind: ItemKind, id: string) {
  await requireAuthUserId();
  const { data, error } = await supabase.from(ITEM_TABLES[kind].table).delete().eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error(`This ${ITEM_NAMES[kind].one} could not be deleted. It may already be gone.`);
}

/**
 * Moves every video from one item to another, then deletes the first. The links
 * are copied before anything is deleted, so a failure part-way loses nothing
 * and the merge can be run again.
 */
export async function mergeItems(kind: ItemKind, sourceId: string, targetId: string) {
  if (sourceId === targetId) throw new Error(`Choose two different ${ITEM_NAMES[kind].many} to merge.`);
  const ownerId = await requireAuthUserId();
  const links = ITEM_TABLES[kind].links as "video_performers";
  const column = ITEM_TABLES[kind].column as "performer_id";

  // The API caps how many rows one request returns, so read until none are left.
  const videoIds: string[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from(links)
      .select("video_id")
      .eq(column, sourceId)
      .order("video_id")
      .range(videoIds.length, videoIds.length + 999);
    if (error) throw error;
    if (!data?.length) break;
    videoIds.push(...data.map((link) => link.video_id));
  }

  if (videoIds.length) {
    const { error } = await supabase.from(links).upsert(
      videoIds.map((videoId) => ({ video_id: videoId, [column]: targetId, owner_id: ownerId })),
      { onConflict: `video_id,${column}`, ignoreDuplicates: true },
    );
    if (error) throw error;
  }

  await deleteItem(kind, sourceId);
}

/**
 * Permanently deletes a video, then its uploaded files. The video is gone even
 * when filesRemoved is false; that only means a file was left in storage.
 */
export async function deleteVideo(video: Video): Promise<{ filesRemoved: boolean }> {
  await requireAuthUserId();

  // A delete blocked by the database rules returns no rows rather than an error.
  const { data, error } = await supabase.from("videos").delete().eq("id", video.id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("This video could not be deleted. It may already be gone.");

  const files = [
    { bucket: VIDEOS_BUCKET, path: video.videoStoragePath },
    { bucket: THUMBNAILS_BUCKET, path: video.thumbnailStoragePath },
  ];
  let filesRemoved = true;
  for (const { bucket, path } of files) {
    if (!path) continue;
    const { error: fileError } = await supabase.storage.from(bucket).remove([path]);
    if (fileError) filesRemoved = false;
  }
  return { filesRemoved };
}
