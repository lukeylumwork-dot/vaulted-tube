import { Link } from "react-router-dom";
import DiscArt from "@/components/art/DiscArt";
import { Collection } from "@/types";

interface Props {
  collection: Collection;
  count: number;
  wide?: boolean;
}

/** A collection as a mix CD: marker on the sleeve, disc slides out on hover. */
export default function CollectionCard({ collection, count, wide = false }: Props) {
  return (
    <Link to={`/collection/${collection.id}`} className={`group block rounded-md ${wide ? "col-span-2" : ""}`}>
      <div className={`sticker relative overflow-hidden rounded-md bg-white ${wide ? "aspect-[2.5/1]" : "aspect-video"}`}>
        <DiscArt className="absolute right-[-14%] top-1/2 h-[112%] -translate-y-1/2 transition-transform duration-300 ease-out group-hover:-translate-x-3 group-hover:rotate-45" />
        <div className="absolute inset-y-0 left-0 flex w-[62%] flex-col justify-center gap-1 bg-white px-3 shadow-[2px_0_4px_rgb(20_32_61/0.18)]">
          <h3 className={`font-marker leading-tight text-foreground line-clamp-2 break-words ${wide ? "text-xl sm:text-2xl" : "text-base"}`}>
            {collection.name}
          </h3>
          <p className="text-xs text-muted-foreground">{count} {count === 1 ? "item" : "items"}</p>
        </div>
      </div>
    </Link>
  );
}
