import { Link } from "react-router-dom";
import { Layers } from "lucide-react";
import Thumbnail from "@/components/Thumbnail";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { coverVideo } from "@/lib/cover";
import { Collection } from "@/types";

/** A collection as a stack, with a picture from one of its videos, or its name as a poster, on top. */
export default function CollectionCard({ collection, detailed = false }: { collection: Collection; detailed?: boolean }) {
  const { videos } = useCatalog();
  const items = videos.filter((video) => video.collections.includes(collection.id));
  const coverSrc = useThumbnailSrc(coverVideo(items));

  return (
    <Link to={`/collection/${collection.id}`} className="group block rounded-lg">
      <span aria-hidden="true" className="mx-3 block h-1.5 rounded-t-md bg-secondary transition-colors group-hover:bg-accent" />
      <div className="relative aspect-video overflow-hidden rounded-lg bg-card">
        <Thumbnail videoId={collection.id} title={collection.name} src={coverSrc} />
        <span className="absolute inset-0 rounded-lg border border-foreground/10 transition-colors group-hover:border-primary" />
        <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-background/85 px-1 text-xs font-medium leading-5 tabular-nums text-foreground">
          <Layers aria-hidden="true" className="h-3 w-3" />
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>
      <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{collection.name}</h3>
      {detailed && (
        <>
          {collection.description && <p className="line-clamp-2 text-xs text-muted-foreground">{collection.description}</p>}
          <p className="text-xs text-muted-foreground">Created {collection.createdAt}</p>
        </>
      )}
    </Link>
  );
}
