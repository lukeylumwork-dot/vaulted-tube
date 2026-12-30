import type { Performer, Tag, Video } from "@/types";

interface Library { videos: Video[]; performers: Performer[]; tags: Tag[] }

const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const wordsIn = (query: string) => plain(query).split(/\s+/).filter(Boolean);
const hasAll = (text: string, words: string[]) => words.every((word) => text.includes(word));

const performerText = (performer: Performer) => plain([performer.name, ...performer.aliases].join("\n"));

export interface SearchResults {
  performers: Performer[];
  categories: Tag[];
  /** Best matches first: titles, then everything else. */
  videos: Video[];
  /** How many of `videos` match by title. */
  titleMatches: number;
}

/**
 * Finds performers, categories and videos holding every word of the query. A
 * video's words can be spread over its title, performers, categories and notes.
 */
export function searchLibrary(query: string, { videos, performers, tags }: Library): SearchResults {
  const words = wordsIn(query);
  if (!words.length) return { performers: [], categories: [], videos: [], titleMatches: 0 };

  const names = new Map<string, string>();
  performers.forEach((performer) => names.set(performer.id, performerText(performer)));
  tags.forEach((tag) => names.set(tag.id, plain(tag.name)));

  const byTitle: Video[] = [];
  const byDetails: Video[] = [];
  for (const video of videos) {
    const title = plain(video.title);
    if (hasAll(title, words)) byTitle.push(video);
    else if (hasAll([title, plain(video.notes), ...[...video.performers, ...video.tags].map((id) => names.get(id) ?? "")].join("\n"), words)) byDetails.push(video);
  }

  return {
    performers: performers.filter((performer) => hasAll(names.get(performer.id) ?? "", words)),
    categories: tags.filter((tag) => hasAll(names.get(tag.id) ?? "", words)),
    videos: [...byTitle, ...byDetails],
    titleMatches: byTitle.length,
  };
}
