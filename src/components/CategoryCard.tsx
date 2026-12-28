import { Link } from "react-router-dom";
import Thumbnail from "@/components/Thumbnail";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { coverVideo } from "@/lib/cover";
import { Tag } from "@/types";

/** A tag with a picture from one of its videos, or its name as a poster. */
export default function CategoryCard({ tag }: { tag: Tag }) {
  const { videos } = useCatalog();
  const coverSrc = useThumbnailSrc(coverVideo(videos.filter((video) => video.tags.includes(tag.id))));

  return (
    <Link to={`/tag/${tag.id}`} className="group block rounded-lg">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-card">
        <div className="absolute inset-0 transition-transform duration-200 ease-out group-hover:scale-[1.03]">
          <Thumbnail videoId={tag.id} title={tag.name} src={coverSrc} />
        </div>
        <span className="absolute inset-0 rounded-lg border border-foreground/10 transition-colors group-hover:border-primary" />
      </div>
      <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{tag.name}</h3>
      <p className="truncate text-xs text-muted-foreground">
        {tag.videoCount} {tag.videoCount === 1 ? "item" : "items"} in {tag.category}
      </p>
    </Link>
  );
}
