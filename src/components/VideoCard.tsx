import { Link } from "react-router-dom";
import { Video } from "@/types";
import { formatDuration } from "@/lib/catalogApi";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import FavoriteButton from "@/components/FavoriteButton";
import Thumbnail from "@/components/Thumbnail";
import StarRating from "@/components/StarRating";

export default function VideoCard({ video }: { video: Video }) {
  const { tags, toggleFavorite } = useCatalog();

  // Subtle label from the video's first tag
  const primaryTag = tags.find((t) => t.id === video.tags[0])?.name;

  const thumbnailSrc = useThumbnailSrc(video);

  return (
    <div className="group relative">
      <Link to={`/video/${video.id}`} className="block rounded-lg">
        <div className="relative aspect-video overflow-hidden rounded-lg bg-card">
          <div className="absolute inset-0 transition-transform duration-200 ease-out group-hover:scale-[1.03]">
            <Thumbnail videoId={video.id} title={video.title} src={thumbnailSrc} />
          </div>
          <span className="absolute inset-0 rounded-lg border border-foreground/10 transition-colors group-hover:border-primary" />
          <span className="absolute bottom-2 right-2 whitespace-nowrap rounded bg-background/85 px-1 text-xs font-medium leading-5 tabular-nums text-foreground">
            {formatDuration(video.duration)}
          </span>
        </div>
        <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{video.title}</h3>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-muted-foreground">{primaryTag}</span>
          <StarRating rating={video.rating} compact />
        </div>
      </Link>
      <FavoriteButton name={video.title} pressed={video.isFavorite} onToggle={() => void toggleFavorite(video.id)} className="right-1 top-1" />
    </div>
  );
}
