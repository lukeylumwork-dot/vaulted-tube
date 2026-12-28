import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Tag } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import VideoCard from "@/components/VideoCard";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";

export default function TagDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { videos, tags, loading, error, reload } = useCatalog();
  const tag = tags.find((item) => item.id === id);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;
  if (!tag) return <StateMessage icon={Tag} title="Tag not found" text="It may have been renamed or deleted." />;

  const items = videos.filter((video) => video.tags.includes(tag.id));

  return (
    <div className="animate-fade-in">
      <Link to="/tags" className="inline-flex h-9 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground mb-2">
        <ArrowLeft className="h-4 w-4" /> Categories
      </Link>

      <h1 className="text-xl font-semibold tracking-tight text-foreground">{tag.name}</h1>
      <p className="mb-4 text-xs text-muted-foreground">
        {items.length} {items.length === 1 ? "item" : "items"} in {tag.category}
      </p>

      {items.length > 0 ? (
        <div className="media-grid">
          {items.map((video) => <VideoCard key={video.id} video={video} />)}
        </div>
      ) : (
        <StateMessage icon={Tag} title="No items in this category yet" text="Add videos to it in Manage." />
      )}
    </div>
  );
}
