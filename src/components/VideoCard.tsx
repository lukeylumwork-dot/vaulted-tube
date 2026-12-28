import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { Video } from "@/types";
import { formatDuration } from "@/lib/catalogApi";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import Thumbnail from "@/components/Thumbnail";
import StarRating from "@/components/StarRating";

export default function VideoCard({ video }: { video: Video }) {
  const { tags, toggleFavorite } = useCatalog();

  // Subtle label from the video's first tag
  const primaryTag = tags.find((t) => t.id === video.tags[0])?.name;

  const thumbnailSrc = useThumbnailSrc(video);

  return (
    <Link to={`/video/${video.id}`} className="group block rounded-sm">
      <div className="relative aspect-video overflow-hidden rounded-sm bg-card ring-primary transition-shadow duration-200 ease-out group-hover:ring-2">
        <Thumbnail videoId={video.id} src={thumbnailSrc} />

        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(video.id);
          }}
          aria-label={`Favorite ${video.title}`}
          aria-pressed={video.isFavorite}
          className={`absolute top-1 right-1 p-1.5 rounded-full bg-background/80 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100 ${
            video.isFavorite ? "" : "opacity-0"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${video.isFavorite ? "fill-primary text-primary" : "text-foreground"}`} />
        </button>

        <span className="absolute bottom-1 left-1 whitespace-nowrap rounded-sm bg-background/80 px-1.5 py-px text-xs font-bold leading-4 text-foreground tabular-nums">
          {formatDuration(video.duration)}
        </span>
      </div>

      <div className="mt-1.5 px-0.5">
        <h3 className="truncate text-sm font-bold leading-snug text-foreground decoration-2 underline-offset-2 group-hover:underline">
          {video.title}
        </h3>
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          {primaryTag && <span className="text-xs text-muted-foreground">{primaryTag}</span>}
          <StarRating rating={video.rating} />
        </div>
      </div>
    </Link>
  );
}
