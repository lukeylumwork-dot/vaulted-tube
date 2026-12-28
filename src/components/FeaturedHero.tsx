import { Link } from "react-router-dom";
import { Heart, Info, Play } from "lucide-react";
import Thumbnail from "@/components/Thumbnail";
import StarRating from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { formatDuration } from "@/lib/catalogApi";
import { Video } from "@/types";

/** The featured video: its picture fades into the page, with its details and a play button beside it. */
export default function FeaturedHero({ video, performerNames }: { video: Video; performerNames: string }) {
  const { toggleFavorite } = useCatalog();
  const thumbnailSrc = useThumbnailSrc(video);
  const canPlay = Boolean(video.videoUrl || video.videoStoragePath);

  return (
    <section aria-label="Featured video" className="relative overflow-hidden rounded-lg border bg-card">
      <div className="relative aspect-video md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-[68%] md:[mask-image:linear-gradient(to_right,transparent,black_40%)]">
        <Thumbnail videoId={video.id} title={video.title} src={thumbnailSrc} />
      </div>
      <div className="relative flex flex-col items-start justify-end gap-3 p-4 md:min-h-[clamp(320px,34vw,480px)] md:w-[42%] md:p-8">
        <span className="-rotate-2 border border-foreground/20 bg-background px-2 py-1 text-xs font-black uppercase leading-none text-foreground">
          Featured
        </span>
        <h2 className="line-clamp-3 text-2xl font-black leading-tight tracking-tight text-foreground lg:text-4xl">{video.title}</h2>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
          <StarRating rating={video.rating} starClass="h-4 w-4" />
          <span className="tabular-nums">{formatDuration(video.duration)}</span>
          {performerNames && <span className="text-foreground">{performerNames}</span>}
        </div>
        {video.notes && <p className="hidden max-w-prose text-muted-foreground md:line-clamp-2">{video.notes}</p>}
        <div className="mt-1 flex gap-2">
          <Button asChild size="lg" className="px-6">
            {/* The whole panel opens the video */}
            <Link to={`/video/${video.id}`} state={{ play: canPlay }} aria-label={`${canPlay ? "Play" : "Open"} ${video.title}`} className="after:absolute after:inset-0">
              {canPlay ? <Play className="fill-current" /> : <Info />}
              {canPlay ? "Play" : "Open"}
            </Link>
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="relative h-11 w-11"
            aria-label={`Favorite ${video.title}`}
            aria-pressed={video.isFavorite}
            onClick={() => void toggleFavorite(video.id)}
          >
            <Heart className={video.isFavorite ? "fill-brand text-brand" : ""} />
          </Button>
        </div>
      </div>
    </section>
  );
}
