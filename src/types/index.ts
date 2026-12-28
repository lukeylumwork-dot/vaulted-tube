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

export interface UserPreferences {
  displayName: string;
  defaultSort: "dateAdded" | "title" | "rating" | "duration";
  itemsPerRow: number;
}

export type ItemKind = "performer" | "tag" | "collection";

/** The field on a video that holds its links to each kind of item. */
export const VIDEO_FIELD = { performer: "performers", tag: "tags", collection: "collections" } as const;
