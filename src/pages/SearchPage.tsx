import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import CategoryCard from "@/components/CategoryCard";
import PerformerCard from "@/components/PerformerCard";
import ScrollRow from "@/components/ScrollRow";
import SectionHeading from "@/components/SectionHeading";
import VideoCard from "@/components/VideoCard";
import { useCatalog } from "@/context/CatalogContext";
import { withVideoCounts } from "@/lib/performerSort";
import { searchLibrary } from "@/lib/search";

export default function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const { videos, performers, tags, loading, error, reload } = useCatalog();

  const results = useMemo(() => {
    const found = searchLibrary(query, { videos, performers, tags });
    return {
      performers: withVideoCounts(found.performers, videos, "performers"),
      categories: withVideoCounts(found.categories, videos, "tags"),
      videos: found.videos,
    };
  }, [query, videos, performers, tags]);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  const total = results.performers.length + results.categories.length + results.videos.length;

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">Search results</h1>
      <p className="mb-6 text-xs text-muted-foreground" role="status">
        {total} result{total !== 1 ? "s" : ""} for "{query}"
      </p>

      {total === 0 ? (
        <StateMessage icon={SearchX} title="Nothing matches your search" text="Try a title, a performer's name or a category." />
      ) : (
        <div className="space-y-8">
          {results.performers.length > 0 && (
            <section aria-label="Performers">
              <ScrollRow title="Performers" items={results.performers} itemClass="w-[104px]">
                {(performer) => <PerformerCard performer={performer} />}
              </ScrollRow>
            </section>
          )}
          {results.categories.length > 0 && (
            <section aria-label="Categories">
              <ScrollRow title="Categories" items={results.categories}>{(tag) => <CategoryCard tag={tag} />}</ScrollRow>
            </section>
          )}
          {results.videos.length > 0 && (
            <section aria-label="Videos">
              <SectionHeading title="Videos" count={results.videos.length} />
              <div className="media-grid">{results.videos.map((video) => <VideoCard key={video.id} video={video} />)}</div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
