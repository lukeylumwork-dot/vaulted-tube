import { Link } from "react-router-dom";
import Cover, { useCoverReveal } from "@/components/Cover";
import { useCatalog } from "@/context/CatalogContext";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { coverVideo } from "@/lib/cover";
import { videoCount } from "@/lib/format";
import { Tag } from "@/types";

/** A category with a picture from one of its videos, or its name as a poster. */
export default function CategoryCard({ tag }: { tag: Tag }) {
  const { videos } = useCatalog();
  const { blurred, pressProps } = useCoverReveal();
  const coverSrc = useThumbnailSrc(coverVideo(videos.filter((video) => video.tags.includes(tag.id))));

  return (
    <Link to={`/tag/${tag.id}`} className="group block rounded-lg" {...pressProps}>
      <Cover id={tag.id} title={tag.name} src={coverSrc} blurred={blurred} />
      <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{tag.name}</h3>
      <p className="truncate text-xs text-muted-foreground">{videoCount(tag.videoCount)}</p>
    </Link>
  );
}
