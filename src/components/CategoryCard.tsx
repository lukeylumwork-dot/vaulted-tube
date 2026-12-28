import { Link } from "react-router-dom";
import { stickerColors } from "@/lib/artSeed";
import { Tag } from "@/types";

interface CategoryCardProps {
  tag: Tag;
  featured?: boolean;
}

/** A tag as a slapped-on sticker. */
export default function CategoryCard({ tag, featured = false }: CategoryCardProps) {
  const { base, text, pop } = stickerColors(tag.id);

  return (
    <Link to={`/tag/${tag.id}`} className="group block rounded-sm">
      <div
        className={`relative flex flex-col justify-end overflow-hidden rounded-sm p-3 ring-foreground ring-offset-2 ring-offset-background transition-shadow duration-200 ease-out group-hover:ring-2 ${
          featured ? "aspect-[16/9]" : "aspect-[3/2]"
        }`}
        style={{ backgroundColor: base, color: text }}
      >
        <div
          className="halftone absolute inset-x-0 top-0 h-1/2 [mask-image:linear-gradient(to_bottom,black,transparent)]"
          style={{ color: pop }}
        />
        <h3 className={`relative font-display leading-none break-words line-clamp-2 pb-0.5 ${featured ? "text-2xl" : "text-lg"}`}>
          {tag.name}
        </h3>
        <p className="relative text-xs font-semibold">
          {tag.videoCount} {tag.videoCount === 1 ? "item" : "items"} in {tag.category}
        </p>
      </div>
    </Link>
  );
}
