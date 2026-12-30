import { Link } from "react-router-dom";
import { useCoverReveal } from "@/components/Cover";
import Thumbnail from "@/components/Thumbnail";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { formatDay, videoCount } from "@/lib/format";
import { Collection, Video } from "@/types";

function Tile({ video, blurred, small = false, className = "" }: { video: Video; blurred: boolean; small?: boolean; className?: string }) {
  const src = useThumbnailSrc(video);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="cover-art absolute inset-0" data-blurred={blurred || undefined}>
        <Thumbnail videoId={video.id} title={small ? "" : video.title} src={src} />
      </div>
    </div>
  );
}

/** A collection as pictures from up to three of its videos, or its name as a poster while it is empty. */
export default function CollectionCard({ collection, detailed = false }: { collection: Collection; detailed?: boolean }) {
  const { videos } = useCatalog();
  const { blurred, pressProps } = useCoverReveal();
  const items = videos.filter((video) => video.collections.includes(collection.id));
  const [first, second, third] = items;

  return (
    <Link to={`/collection/${collection.id}`} className="group block rounded-lg" {...pressProps}>
      <div className="dark relative aspect-video overflow-hidden rounded-lg bg-card text-foreground">
        {first ? (
          <div className="flex h-full gap-0.5">
            <Tile video={first} small={Boolean(second)} blurred={blurred} className="flex-[2]" />
            {second && (
              <div className="flex flex-1 flex-col gap-0.5">
                <Tile video={second} small blurred={blurred} className="flex-1" />
                {third && <Tile video={third} small blurred={blurred} className="flex-1" />}
              </div>
            )}
          </div>
        ) : (
          <Thumbnail videoId={collection.id} title={collection.name} />
        )}
        <span className="absolute inset-0 rounded-lg border border-foreground/10 transition-colors group-hover:border-foreground/50" />
      </div>
      <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{collection.name}</h3>
      <p className="text-xs text-muted-foreground">
        {videoCount(items.length)}{detailed && `, made ${formatDay(collection.createdAt)}`}
      </p>
      {detailed && collection.description && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{collection.description}</p>}
    </Link>
  );
}
