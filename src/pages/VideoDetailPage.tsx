import { useLocation, useParams, Link } from "react-router-dom";
import { Heart, Clock, Calendar, ArrowLeft, Film } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { formatDuration } from "@/lib/catalogApi";
import { useThumbnailSrc, useVideoSrc } from "@/hooks/useSignedMedia";
import { Button } from "@/components/ui/button";
import StarRating from "@/components/StarRating";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import Thumbnail from "@/components/Thumbnail";

export default function VideoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { videos, performers, tags, loading, error, reload, toggleFavorite } = useCatalog();
  // Set by the Play button on Home, so one press starts the video
  const playNow = Boolean((useLocation().state as { play?: boolean } | null)?.play);
  const video = videos.find((v) => v.id === id);
  const videoSrc = useVideoSrc(video);
  const posterUrl = useThumbnailSrc(video);

  if (loading) return <CatalogLoading featured />;
  if (error) return <CatalogError onRetry={() => void reload()} />;
  if (!video) {
    return (
      <StateMessage icon={Film} title="Video not found" text="It may have been deleted.">
        <Button asChild variant="outline"><Link to="/">Go home</Link></Button>
      </StateMessage>
    );
  }

  const hasVideo = Boolean(video.videoUrl || video.videoStoragePath);
  const videoPerformers = performers.filter((performer) => video.performers.includes(performer.id));
  const videoTags = tags.filter((tag) => video.tags.includes(tag.id));

  return (
    <div className="mx-auto max-w-6xl animate-fade-in">
      <Link to="/" className="inline-flex h-9 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground mb-2">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <div className="relative aspect-video overflow-hidden rounded-lg border bg-card">
        {hasVideo ? (
          <video
            key={video.id}
            controls
            autoPlay={playNow}
            preload="metadata"
            playsInline
            poster={posterUrl}
            src={videoSrc}
            className="h-full w-full"
            data-testid="video-player"
          >
            Your browser does not support HTML5 video playback.
          </video>
        ) : (
          <>
            <Thumbnail videoId={video.id} title={video.title} src={posterUrl} alt={video.title} />
            <span className="absolute bottom-3 left-3 rounded bg-background/85 px-2 py-1 text-xs font-medium text-foreground">No media linked</span>
          </>
        )}
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-semibold tracking-tight text-foreground">{video.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-2"><StarRating rating={video.rating} starClass="h-4 w-4" />{video.rating}/5</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{formatDuration(video.duration)}</span>
            <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{video.dateAdded}</span>
          </div>
        </div>
        <Button
          variant="secondary"
          size="icon"
          aria-label={`Favorite ${video.title}`}
          aria-pressed={video.isFavorite}
          className="shrink-0"
          onClick={() => void toggleFavorite(video.id)}
        >
          <Heart className={video.isFavorite ? "fill-brand text-brand" : ""} />
        </Button>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {videoPerformers.length > 0 && (
          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">Performers</h2>
            <div className="flex flex-wrap gap-2">
              {videoPerformers.map((performer) => (
                <Button key={performer.id} asChild variant="secondary" size="sm">
                  <Link to={`/performer/${performer.id}`}>{performer.name}</Link>
                </Button>
              ))}
            </div>
          </section>
        )}
        {videoTags.length > 0 && (
          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">Tags</h2>
            <div className="flex flex-wrap gap-2">
              {videoTags.map((tag) => (
                <Button key={tag.id} asChild variant="outline" size="sm" className="border-border">
                  <Link to={`/tag/${tag.id}`}>{tag.name}</Link>
                </Button>
              ))}
            </div>
          </section>
        )}
        {video.notes && (
          <section className="md:col-span-2">
            <h2 className="mb-1 text-base font-semibold text-foreground">Notes</h2>
            <p className="max-w-prose whitespace-pre-line text-muted-foreground">{video.notes}</p>
          </section>
        )}
      </div>
    </div>
  );
}
