import type { Video } from "@/types";

export const VIDEO_SORTS = {
  newest: "Newest first",
  oldest: "Oldest first",
  top: "Top rated",
  longest: "Longest",
  "a-z": "A to Z",
} as const;

export type VideoSort = keyof typeof VIDEO_SORTS;

const newestFirst = (a: Video, b: Video) => b.dateAdded.localeCompare(a.dateAdded);

const COMPARE: Record<VideoSort, (a: Video, b: Video) => number> = {
  newest: newestFirst,
  oldest: (a, b) => -newestFirst(a, b),
  top: (a, b) => b.rating - a.rating || newestFirst(a, b),
  longest: (a, b) => b.duration - a.duration,
  "a-z": (a, b) => a.title.localeCompare(b.title),
};

export const sortVideos = (videos: Video[], sort: VideoSort) => [...videos].sort(COMPARE[sort]);

export const isVideoSort = (value: string | null): value is VideoSort => value !== null && value in VIDEO_SORTS;
