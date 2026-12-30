import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Film, Plus, Upload } from "lucide-react";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import CollectionCard from "@/components/CollectionCard";
import FeaturedHero from "@/components/FeaturedHero";
import PerformerCard from "@/components/PerformerCard";
import ScrollRow from "@/components/ScrollRow";
import SectionHeading from "@/components/SectionHeading";
import SortMenu from "@/components/SortMenu";
import VideoBrowser from "@/components/VideoBrowser";
import VideoCard from "@/components/VideoCard";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { HOME_ROWS, useHomeSections } from "@/hooks/useHomeSections";
import { useRemembered } from "@/hooks/useRemembered";
import { PERFORMER_SORTS, sortPerformers, withVideoCounts, type PerformerSort } from "@/lib/performerSort";
import type { VideoSort } from "@/lib/videoSort";

// Stops a section's heading hiding under the header
const ANCHOR = "scroll-mt-[calc(var(--header-h)+16px)]";
const ROW_LINKS = { recent: "/videos?sort=newest", favourites: "/favourites", "top-rated": "/videos?sort=top" };
const MAX_PERFORMERS = 24;

export default function HomePage() {
  const { videos: library, performers, collections, loading, error, reload } = useCatalog();
  const { videos, featured, hasRows, favouritesCount, rows } = useHomeSections();
  const [performerSort, setPerformerSort] = useState<PerformerSort>("items-desc");
  const [videoSort, setVideoSort] = useRemembered<VideoSort>("sort", "newest");

  const sortedPerformers = useMemo(
    () => sortPerformers(withVideoCounts(performers, library, "performers"), performerSort).slice(0, MAX_PERFORMERS),
    [library, performers, performerSort],
  );

  if (loading) return <CatalogLoading featured />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  if (!library.length) {
    return (
      <div className="flex min-h-[60vh] flex-col justify-center">
        <StateMessage icon={Upload} title="No videos yet" text="Add your first video and it shows up here.">
          <Button asChild size="lg" className="px-4"><Link to="/dashboard/upload"><Plus /> Upload videos</Link></Button>
        </StateMessage>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {featured && <FeaturedHero video={featured} />}

      {HOME_ROWS.map(({ id, label }, index) => rows[id].length > 0 && (
        <section key={id} id={id} data-home-section aria-label={label} className={ANCHOR}>
          <ScrollRow
            title={label}
            items={rows[id]}
            count={id === "favourites" ? favouritesCount : undefined}
            link={ROW_LINKS[id]}
            itemClass={index === 0 ? "w-[var(--card-w-first)]" : undefined}
          >
            {(video) => <VideoCard video={video} />}
          </ScrollRow>
        </section>
      ))}

      {hasRows && (performers.length > 0 || collections.length > 0) && (
        <div id="more" data-home-section className="grid gap-8 xl:grid-cols-2 xl:gap-10">
          {performers.length > 0 && (
            <section aria-label="Performers" className="min-w-0 xl:-mx-1 xl:overflow-hidden xl:px-1 xl:[&_ul]:-mx-1 xl:[&_ul]:scroll-px-1 xl:[&_ul]:px-1">
              <ScrollRow
                title="Performers"
                items={sortedPerformers}
                count={performers.length}
                link="/performers"
                itemClass="w-[104px]"
                controls={<SortMenu<PerformerSort> options={PERFORMER_SORTS} value={performerSort} onChange={setPerformerSort} className="h-9 bg-transparent px-3 font-normal text-muted-foreground" />}
              >
                {(performer) => <PerformerCard performer={performer} />}
              </ScrollRow>
            </section>
          )}
          {collections.length > 0 && (
            <section aria-label="Collections" className="min-w-0 xl:-mx-1 xl:overflow-hidden xl:px-1 xl:[&_ul]:-mx-1 xl:[&_ul]:scroll-px-1 xl:[&_ul]:px-1">
              <ScrollRow title="Collections" items={collections} link="/collections">
                {(collection) => <CollectionCard collection={collection} />}
              </ScrollRow>
            </section>
          )}
        </div>
      )}

      <section id="all" data-home-section={hasRows || undefined} aria-label="All videos">
        <SectionHeading title="All videos" count={videos.length} />
        {hasRows ? (
          <VideoBrowser videos={videos} sort={videoSort} onSortChange={setVideoSort} />
        ) : !videos.length ? (
          <StateMessage icon={Film} title="No videos to show" text="Your preferred content setting hides everything in your library. Press it again in Settings to show it all." />
        ) : (
          <div className="media-grid">
            {videos.map((video) => <VideoCard key={video.id} video={video} />)}
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-input bg-card px-4 py-6 text-center sm:col-span-2">
              <Upload aria-hidden="true" className="h-6 w-6" />
              <p className="mt-2 font-semibold">Add your next videos</p>
              <p className="mt-1 text-xs text-muted-foreground">Pick one file or a whole batch. Titles and lengths fill in for you.</p>
              <Button asChild className="mt-3"><Link to="/dashboard/upload"><Plus /> Upload videos</Link></Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
