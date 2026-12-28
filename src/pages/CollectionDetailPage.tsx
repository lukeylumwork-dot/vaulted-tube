import { useParams, Link } from "react-router-dom";
import { ArrowLeft, FolderOpen } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import VideoCard from "@/components/VideoCard";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { videos, collections, loading, error, reload } = useCatalog();
  const collection = collections.find((item) => item.id === id);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;
  if (!collection) return <StateMessage icon={FolderOpen} title="Collection not found" text="It may have been renamed or deleted." />;

  const items = videos.filter((video) => video.collections.includes(collection.id));

  return (
    <div className="animate-fade-in">
      <Link to="/collections" className="inline-flex h-9 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground mb-2">
        <ArrowLeft className="h-4 w-4" /> Collections
      </Link>

      <h1 className="text-xl font-semibold tracking-tight text-foreground">{collection.name}</h1>
      {collection.description && <p className="max-w-prose text-muted-foreground">{collection.description}</p>}
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        {items.length} {items.length === 1 ? "item" : "items"}, created {collection.createdAt}
      </p>

      {items.length > 0 ? (
        <div className="media-grid">
          {items.map((video) => <VideoCard key={video.id} video={video} />)}
        </div>
      ) : (
        <StateMessage icon={FolderOpen} title="No items in this collection yet" text="Add videos to it in Manage." />
      )}
    </div>
  );
}
