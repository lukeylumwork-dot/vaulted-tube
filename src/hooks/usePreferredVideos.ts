import { useMemo } from "react";
import { useCatalog } from "@/context/CatalogContext";
import { useSettings } from "@/context/SettingsContext";
import type { Video } from "@/types";

/** Leaves out videos marked with one of the other choices. Unmarked videos always stay. */
export function preferredVideos(videos: Video[], preferredTag: string | null, optionTags: string[]) {
  if (!preferredTag) return videos;
  return videos.filter((video) => video.tags.includes(preferredTag) || !video.tags.some((id) => optionTags.includes(id)));
}

/** The videos Home and Videos show, following the Preferred content setting. */
export function usePreferredVideos() {
  const { videos, tags } = useCatalog();
  const { settings: { preferredTag, contentOptions } } = useSettings();
  return useMemo(() => {
    // A deleted category's button is gone, so its choice must stop hiding things too.
    const exists = tags.some((tag) => tag.id === preferredTag);
    return preferredVideos(videos, exists ? preferredTag : null, contentOptions.map((option) => option.tagId));
  }, [videos, tags, preferredTag, contentOptions]);
}
