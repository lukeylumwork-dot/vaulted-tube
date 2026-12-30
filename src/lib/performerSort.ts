import type { Performer, Video } from "@/types";

export const PERFORMER_SORTS = {
  "items-desc": "Most videos",
  "items-asc": "Fewest videos",
  "a-z": "A to Z",
  "z-a": "Z to A",
} as const;

export type PerformerSort = keyof typeof PERFORMER_SORTS;

const COMPARE: Record<PerformerSort, (a: Performer, b: Performer) => number> = {
  "items-desc": (a, b) => b.videoCount - a.videoCount,
  "items-asc": (a, b) => a.videoCount - b.videoCount,
  "a-z": (a, b) => a.name.localeCompare(b.name),
  "z-a": (a, b) => b.name.localeCompare(a.name),
};

/** Stored performers and tags carry no count, so it comes from the videos. */
export function withVideoCounts<T extends { id: string }>(items: T[], videos: Video[], field: "performers" | "tags") {
  const counts = new Map<string, number>();
  videos.forEach((video) => video[field].forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1)));
  return items.map((item) => ({ ...item, videoCount: counts.get(item.id) ?? 0 }));
}

export const sortPerformers = (performers: Performer[], sort: PerformerSort) => [...performers].sort(COMPARE[sort]);
