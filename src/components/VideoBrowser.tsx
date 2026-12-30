import { useMemo } from "react";
import { Link } from "react-router-dom";
import SortMenu from "@/components/SortMenu";
import VideoCard from "@/components/VideoCard";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { useRemembered } from "@/hooks/useRemembered";
import { withVideoCounts } from "@/lib/performerSort";
import { sortVideos, VIDEO_SORTS, type VideoSort } from "@/lib/videoSort";
import type { Video } from "@/types";

const PAGE = 48;
const MAX_CHIPS = 5;

const chipClass = (isActive: boolean) =>
  `flex h-10 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
    isActive ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"
  }`;

interface Props { videos: Video[]; sort: VideoSort; onSortChange: (sort: VideoSort) => void }

/** Every video, with the most used categories to narrow them and a choice of order. */
export default function VideoBrowser({ videos, sort, onSortChange }: Props) {
  const { tags } = useCatalog();
  const [tagId, setTagId] = useRemembered<string | null>("category", null);
  const [shown, setShown] = useRemembered("shown", PAGE);

  const topTags = useMemo(
    () => withVideoCounts(tags, videos, "tags").filter((tag) => tag.videoCount > 0).sort((a, b) => b.videoCount - a.videoCount || a.name.localeCompare(b.name)).slice(0, MAX_CHIPS),
    [tags, videos],
  );
  const activeTag = topTags.some((tag) => tag.id === tagId) ? tagId : null;
  const matching = useMemo(
    () => sortVideos(activeTag ? videos.filter((video) => video.tags.includes(activeTag)) : videos, sort),
    [activeTag, sort, videos],
  );

  const choose = (id: string | null) => {
    setTagId(id);
    setShown(PAGE);
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 max-md:flex-wrap">
        <div role="group" aria-label="Category" className="scrollbar-none -mx-[var(--page-x)] flex min-w-0 gap-2 overflow-x-auto px-[var(--page-x)] py-1 max-md:w-screen">
          <button type="button" aria-pressed={!activeTag} onClick={() => choose(null)} className={chipClass(!activeTag)}>All</button>
          {topTags.map((tag) => (
            <button key={tag.id} type="button" aria-pressed={activeTag === tag.id} onClick={() => choose(tag.id)} className={chipClass(activeTag === tag.id)}>
              {tag.name}
            </button>
          ))}
          {tags.length > topTags.length && <Link to="/tags" className={chipClass(false)}>More categories</Link>}
        </div>
        <SortMenu options={VIDEO_SORTS} value={sort} onChange={(next) => { onSortChange(next); setShown(PAGE); }} className="max-md:ml-auto" />
      </div>
      <div className="media-grid">
        {matching.slice(0, shown).map((video) => <VideoCard key={video.id} video={video} />)}
      </div>
      {matching.length > shown && (
        <div className="mt-6 text-center">
          <Button variant="secondary" size="lg" onClick={() => setShown(shown + PAGE)}>Show more</Button>
        </div>
      )}
    </>
  );
}
