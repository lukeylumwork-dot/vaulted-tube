import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { Performer } from "@/types";
import { useState } from "react";
import DeckArt from "@/components/art/DeckArt";

/** Each performer gets their own skateboard deck, hung like a shop wall. */
export default function PerformerCard({ performer }: { performer: Performer }) {
  const [isFav, setIsFav] = useState(false);

  return (
    <Link to={`/performer/${performer.id}`} className="group block rounded-md text-center">
      <div className="relative mx-auto w-fit">
        <DeckArt
          id={performer.id}
          name={performer.name}
          className="h-60 w-auto drop-shadow-[0_2px_2px_rgb(20_32_61/0.35)] transition-transform duration-200 ease-out group-hover:-translate-y-1"
        />
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsFav(!isFav);
          }}
          aria-label={`Favorite ${performer.name}`}
          aria-pressed={isFav}
          className={`absolute top-1 -right-3 p-1.5 rounded-full bg-white shadow-sm transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100 ${
            isFav ? "" : "opacity-0"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-primary text-primary" : "text-foreground"}`} />
        </button>
      </div>
      <h3 className="mt-2 text-sm font-bold leading-tight text-foreground decoration-2 underline-offset-2 group-hover:underline">
        {performer.name}
      </h3>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {performer.videoCount} {performer.videoCount === 1 ? "item" : "items"}
      </p>
    </Link>
  );
}
