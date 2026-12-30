import { useMemo } from "react";
import { usePreferredVideos } from "@/hooks/usePreferredVideos";
import { sortVideos } from "@/lib/videoSort";

/** A row with fewer videos than this only repeats what All videos already shows. */
const MIN_ROW = 4;
const ROW_LENGTH = 12;

export const HOME_ROWS = [
  { id: "recent", label: "Recently added" },
  { id: "favourites", label: "Favourites" },
  { id: "top-rated", label: "Top rated" },
] as const;

/** What Home shows. The page links use it too, so they never lead to a row that isn't there. */
export function useHomeSections() {
  const videos = usePreferredVideos();
  return useMemo(() => {
    const newest = sortVideos(videos, "newest");
    const top = sortVideos(videos, "top");
    const favourites = newest.filter((video) => video.isFavorite);
    const hasRows = videos.length >= MIN_ROW;
    return {
      videos,
      featured: top[0],
      hasRows,
      favouritesCount: favourites.length,
      rows: {
        recent: hasRows ? newest.slice(0, ROW_LENGTH) : [],
        favourites: favourites.length >= MIN_ROW ? favourites.slice(0, ROW_LENGTH) : [],
        "top-rated": hasRows ? top.slice(0, ROW_LENGTH) : [],
      },
    };
  }, [videos]);
}
