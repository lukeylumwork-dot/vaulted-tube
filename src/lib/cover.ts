import type { Video } from "@/types";

/** The video whose picture stands for a tag or collection: the first one with a thumbnail. */
export const coverVideo = (videos: Video[]): Video | undefined =>
  videos.find((video) => video.thumbnailUrl || video.thumbnailStoragePath);
