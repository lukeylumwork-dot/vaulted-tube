import { useSearchParams } from "react-router-dom";
import { useMemo } from "react";
import { useCatalog } from "@/context/CatalogContext";
import VideoCard from "@/components/VideoCard";
import { SearchX } from "lucide-react";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q")?.toLowerCase() || "";
  const { videos, performers, tags, loading, error, reload } = useCatalog();

  const results = useMemo(() => {
    if (!query) return [];
    return videos.filter((v) => {
      const titleMatch = v.title.toLowerCase().includes(query);
      const performerMatch = v.performers.some((pid) =>
        performers.find((p)=>p.id===pid)?.name.toLowerCase().includes(query)
      );
      const tagMatch = v.tags.some((tid) =>
        tags.find((t)=>t.id===tid)?.name.toLowerCase().includes(query)
      );
      const notesMatch = v.notes.toLowerCase().includes(query);
      return titleMatch || performerMatch || tagMatch || notesMatch;
    });
  }, [query, videos, performers, tags]);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  return (
    <div className="animate-fade-in">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">Search results</h1>
      <p className="mb-4 text-xs text-muted-foreground" role="status">
        {results.length} result{results.length !== 1 ? "s" : ""} for "{searchParams.get("q")}"
      </p>

      {results.length === 0 ? (
        <StateMessage icon={SearchX} title="Nothing matches your search" text="Try a title, a performer's name or a tag." />
      ) : (
        <div className="media-grid">
          {results.map((v) => <VideoCard key={v.id} video={v} />)}
        </div>
      )}
    </div>
  );
}
