import { Link } from "react-router-dom";
import { Heart, Info, Play } from "lucide-react";
import { useCoverReveal } from "@/components/Cover";
import Thumbnail from "@/components/Thumbnail";
import StarRating from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { formatDuration } from "@/lib/catalogApi";
import type { Video } from "@/types";

/** The featured video across the top of Home. Its picture reaches the screen's edges and fades into the page. */
export default function FeaturedHero({ video }: { video: Video }) {
  const { performers, tags, toggleFavorite } = useCatalog();
  const { blurred, pressProps } = useCoverReveal();
  const thumbnailSrc = useThumbnailSrc(video);
  const canPlay = Boolean(video.videoUrl || video.videoStoragePath);
  const performerNames = video.performers.map((id) => performers.find((performer) => performer.id === id)?.name).filter(Boolean).join(", ");
  const category = tags.find((tag) => tag.id === video.tags[0])?.name;

  return (
    <section
      id="featured"
      data-home-section
      aria-label="Featured video"
      className="dark group relative -mt-6 flex min-h-[304px] flex-col justify-end pb-3 text-foreground md:min-h-[440px] md:pb-12"
    >
      {/* Wider than the page's own column on very wide screens */}
      <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 overflow-hidden bg-background" {...pressProps}>
        <div className="absolute inset-0 [mask-image:linear-gradient(to_top,transparent_20%,black_95%)] md:left-auto md:[mask-image:linear-gradient(to_top,transparent,black_55%)] md:w-[78%]">
          <div className="absolute inset-0 md:[mask-image:linear-gradient(to_right,transparent,black_45%)]">
            <div className="cover-art absolute inset-0" data-blurred={blurred || undefined}>
              <Thumbnail videoId={video.id} title="" src={thumbnailSrc} />
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none relative max-w-xl [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <p className="text-xs text-violet">Featured</p>
        <h1 className="mt-1 line-clamp-2 text-xl font-bold tracking-tight md:mt-2 md:text-[32px] md:leading-10">{video.title}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground md:mt-2">
          {performerNames && <span className="order-last md:order-none md:w-full md:text-sm md:text-foreground">{performerNames}</span>}
          <StarRating rating={video.rating} compact />
          <span className="tabular-nums">{formatDuration(video.duration)}</span>
          {category && <span>{category}</span>}
        </div>
        <div className="mt-3 flex gap-2 md:mt-5">
          <Button asChild size="lg" className="px-4 max-md:flex-1">
            <Link to={`/video/${video.id}`} state={{ play: canPlay }} aria-label={`${canPlay ? "Watch" : "Open"} ${video.title}`}>
              {canPlay ? <Play className="fill-current" /> : <Info />}
              {canPlay ? "Watch now" : "Open"}
            </Link>
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="px-4 max-md:w-12 max-md:px-0"
            aria-label={`Favourite ${video.title}`}
            aria-pressed={video.isFavorite}
            onClick={() => void toggleFavorite(video.id)}
          >
            <Heart className={video.isFavorite ? "fill-brand text-brand" : ""} />
            <span className="max-md:hidden">{video.isFavorite ? "In favourites" : "Add to favourites"}</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
