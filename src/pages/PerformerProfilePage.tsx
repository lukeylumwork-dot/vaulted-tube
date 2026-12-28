import { useParams, Link } from "react-router-dom";
import { ArrowLeft, User } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import VideoCard from "@/components/VideoCard";
import PerformerAvatar from "@/components/PerformerAvatar";
import { Badge } from "@/components/ui/badge";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";

export default function PerformerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { videos, performers, loading, error, reload } = useCatalog();
  const performer = performers.find((item) => item.id === id);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;
  if (!performer) return <StateMessage icon={User} title="Performer not found" text="It may have been renamed or deleted." />;

  const items = videos.filter((video) => video.performers.includes(performer.id));

  return (
    <div className="animate-fade-in">
      <Link to="/" className="inline-flex h-9 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground mb-2">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <div className="mb-6 flex items-center gap-4">
        <PerformerAvatar name={performer.name} className="h-20 w-20" />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{performer.name}</h1>
          {performer.aliases.length > 0 && (
            <p className="text-muted-foreground">Also known as {performer.aliases.join(", ")}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
          {performer.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {performer.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>)}
            </div>
          )}
        </div>
      </div>

      {performer.notes && <p className="mb-6 max-w-prose whitespace-pre-line text-muted-foreground">{performer.notes}</p>}

      {items.length > 0 ? (
        <div className="media-grid">
          {items.map((video) => <VideoCard key={video.id} video={video} />)}
        </div>
      ) : (
        <StateMessage icon={User} title="No videos with this performer yet" text="Add videos to it in Manage." />
      )}
    </div>
  );
}
