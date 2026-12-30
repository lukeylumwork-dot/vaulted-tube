import { useParams } from "react-router-dom";
import { User } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import BackLink from "@/components/BackLink";
import VideoCard from "@/components/VideoCard";
import PerformerAvatar from "@/components/PerformerAvatar";
import { Badge } from "@/components/ui/badge";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import { videoCount } from "@/lib/format";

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
      <BackLink to="/performers" />

      <div className="mb-6 flex items-center gap-4">
        <PerformerAvatar name={performer.name} className="h-20 w-20" />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{performer.name}</h1>
          {performer.aliases.length > 0 && (
            <p className="text-muted-foreground">Also known as {performer.aliases.join(", ")}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {videoCount(items.length)}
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
        <StateMessage icon={User} title="No videos with this performer yet" text="Add them to a video in the Library." />
      )}
    </div>
  );
}
