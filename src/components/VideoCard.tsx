import { Link } from "react-router-dom";
import { Video } from "@/types";
import { formatDuration } from "@/lib/catalogApi";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import Cover, { useCoverReveal } from "@/components/Cover";
import FavoriteButton from "@/components/FavoriteButton";
import StarRating from "@/components/StarRating";

export default function VideoCard({ video }: { video: Video }) {
  const { tags, toggleFavorite } = useCatalog();
  const { blurred, pressProps } = useCoverReveal();
  const thumbnailSrc = useThumbnailSrc(video);
  const firstCategory = tags.find((t) => t.id === video.tags[0])?.name;

  return (
    <div className="group relative">
      <Link to={`/video/${video.id}`} className="block rounded-lg" {...pressProps}>
        <Cover id={video.id} title={video.title} src={thumbnailSrc} blurred={blurred}>
          <span className="absolute bottom-2 left-2 whitespace-nowrap rounded-md bg-background/80 px-2 text-xs font-medium leading-5 tabular-nums">
            {formatDuration(video.duration)}
          </span>
        </Cover>
        <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{video.title}</h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <StarRating rating={video.rating} compact />
          <span className="truncate">{firstCategory}</span>
        </div>
      </Link>
      <FavoriteButton name={video.title} pressed={video.isFavorite} onToggle={() => void toggleFavorite(video.id)} className="right-1.5 top-1.5" />
    </div>
  );
}
