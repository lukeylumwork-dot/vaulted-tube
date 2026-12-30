import { useParams } from "react-router-dom";
import { Tag } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import BackLink from "@/components/BackLink";
import VideoCard from "@/components/VideoCard";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import { videoCount } from "@/lib/format";

export default function TagDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { videos, tags, loading, error, reload } = useCatalog();
  const tag = tags.find((item) => item.id === id);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;
  if (!tag) return <StateMessage icon={Tag} title="Category not found" text="It may have been renamed or deleted." />;

  const items = videos.filter((video) => video.tags.includes(tag.id));

  return (
    <div className="animate-fade-in">
      <BackLink to="/tags" />

      <h1 className="text-xl font-semibold tracking-tight text-foreground">{tag.name}</h1>
      <p className="mb-4 text-xs text-muted-foreground">
        {videoCount(items.length)}
      </p>

      {items.length > 0 ? (
        <div className="media-grid">
          {items.map((video) => <VideoCard key={video.id} video={video} />)}
        </div>
      ) : (
        <StateMessage icon={Tag} title="No videos in this category yet" text="Add videos to it in the Library." />
      )}
    </div>
  );
}
