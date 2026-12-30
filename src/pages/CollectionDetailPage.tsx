import { useParams } from "react-router-dom";
import { FolderOpen } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import BackLink from "@/components/BackLink";
import VideoCard from "@/components/VideoCard";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import { formatDay, videoCount } from "@/lib/format";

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
      <BackLink to="/collections" />

      <h1 className="text-xl font-semibold tracking-tight text-foreground">{collection.name}</h1>
      {collection.description && <p className="max-w-prose text-muted-foreground">{collection.description}</p>}
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        {videoCount(items.length)}, made {formatDay(collection.createdAt)}
      </p>

      {items.length > 0 ? (
        <div className="media-grid">
          {items.map((video) => <VideoCard key={video.id} video={video} />)}
        </div>
      ) : (
        <StateMessage icon={FolderOpen} title="No videos in this collection yet" text="Add videos to it in the Library." />
      )}
    </div>
  );
}
