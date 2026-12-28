import { useParams, Link } from "react-router-dom";
import { Heart, Clock, Calendar, ArrowLeft, Tag } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { formatDuration } from "@/lib/catalogApi";
import { useThumbnailSrc, useVideoSrc } from "@/hooks/useSignedMedia";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import StarRating from "@/components/StarRating";
import Thumbnail from "@/components/Thumbnail";

export default function VideoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { videos, performers, tags, toggleFavorite } = useCatalog();
  const video = videos.find((v) => v.id === id);
  const videoSrc = useVideoSrc(video);
  const posterUrl = useThumbnailSrc(video);

  if (!video) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Video not found</p>
        <Link to="/" className="text-link text-sm underline underline-offset-2 hover:no-underline">Go Home</Link>
      </div>
    );
  }

  const hasVideo = Boolean(video.videoUrl || video.videoStoragePath);

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold text-foreground hover:underline mb-4">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      {/* Player */}
      {hasVideo && (
        <div className="mb-6 rounded-lg overflow-hidden bg-black">
          <video
            key={video.id}
            controls
            preload="metadata"
            playsInline
            poster={posterUrl}
            src={videoSrc}
            className="w-full aspect-video"
            data-testid="video-player"
          >
            Your browser does not support HTML5 video playback.
          </video>
        </div>
      )}

      <div className={hasVideo ? "space-y-4" : "grid grid-cols-1 md:grid-cols-[320px_1fr] gap-8"}>
        {/* Thumbnail placeholder when nothing is playable */}
        {!hasVideo && (
          <div>
            <div
              className="relative aspect-video rounded-lg flex items-end overflow-hidden bg-card"
            >
              <Thumbnail videoId={video.id} src={posterUrl} alt={video.title} />
              {!posterUrl && (
                <span className="relative m-2 rounded-sm bg-background/80 px-2 py-0.5 text-sm font-bold text-foreground">
                  No media linked
                </span>
              )}
            </div>
          </div>
        )}

        {/* Details */}
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <h1 className="font-display text-4xl leading-tight text-foreground sm:text-5xl">{video.title}</h1>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Favorite ${video.title}`}
              aria-pressed={video.isFavorite}
              className="shrink-0 bg-secondary"
              onClick={() => toggleFavorite(video.id)}
            >
              <Heart className={`h-5 w-5 ${video.isFavorite ? "fill-primary text-primary" : "text-foreground"}`} />
            </Button>
          </div>

          {/* Rating */}
          <div className="flex items-center gap-1">
            <StarRating rating={video.rating} starClass="h-6 w-6" />
            <span className="text-sm text-muted-foreground ml-2">{video.rating}/5</span>
          </div>

          {/* Meta */}
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{formatDuration(video.duration)}</span>
            <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />{video.dateAdded}</span>
          </div>

          {/* Performers */}
          <div>
            <h3 className="text-sm font-bold text-foreground mb-1.5">Performers</h3>
            <div className="flex flex-wrap gap-2">
              {video.performers.map((pid) => {
                const p = performers.find((p) => p.id === pid);
                return p ? (
                  <Link key={pid} to={`/performer/${pid}`}>
                    <Badge variant="secondary" className="border-0 bg-secondary px-3 py-1 text-sm hover:bg-primary hover:text-primary-foreground cursor-pointer">{p.name}</Badge>
                  </Link>
                ) : null;
              })}
            </div>
          </div>

          {/* Tags */}
          <div>
            <h3 className="text-sm font-bold text-foreground mb-1.5">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {video.tags.map((tid) => {
                const t = tags.find((t) => t.id === tid);
                return t ? (
                  <Link key={tid} to={`/tag/${tid}`}>
                    <Badge variant="outline" className="px-3 py-1 text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer">
                      <Tag className="h-3 w-3 mr-1" />{t.name}
                    </Badge>
                  </Link>
                ) : null;
              })}
            </div>
          </div>

          {/* Notes */}
          {video.notes && (
            <div>
              <h3 className="text-sm font-bold text-foreground mb-1.5">Notes</h3>
              <p className="max-w-prose text-base text-foreground bg-card rounded-md p-4">{video.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
