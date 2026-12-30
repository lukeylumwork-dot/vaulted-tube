export interface Video {
  id: string;
  title: string;
  performers: string[]; // performer IDs
  tags: string[];
  dateAdded: string;
  duration: number; // seconds
  rating: number; // 1-5
  notes: string;
  isFavorite: boolean;
  collections: string[]; // collection IDs
  thumbnailColor: string; // placeholder color
  videoUrl?: string;
  videoStoragePath?: string;
  thumbnailUrl?: string;
  thumbnailStoragePath?: string;
  /** When it was put on the Watch later list. */
  watchLaterAt?: string;
  lastWatchedAt?: string;
}

export interface Performer {
  id: string;
  name: string;
  aliases: string[];
  tags: string[];
  notes: string;
  videoCount: number;
  avatarColor: string;
}

export interface Tag {
  id: string;
  name: string;
  category: string;
  videoCount: number;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  videoIds: string[];
  createdAt: string;
  coverColor: string;
}

export type ItemKind = "performer" | "tag" | "collection";

/** What each kind is called on screen. Tags are shown as categories. */
export const ITEM_NAMES = {
  performer: { one: "performer", many: "performers" },
  tag: { one: "category", many: "categories" },
  collection: { one: "collection", many: "collections" },
} as const;

/** The field on a video that holds its links to each kind of item. */
export const VIDEO_FIELD = { performer: "performers", tag: "tags", collection: "collections" } as const;
