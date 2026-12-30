import { Link } from "react-router-dom";
import { Performer } from "@/types";
import { useState } from "react";
import FavoriteButton from "@/components/FavoriteButton";
import PerformerAvatar from "@/components/PerformerAvatar";

export default function PerformerCard({ performer }: { performer: Performer }) {
  const [isFav, setIsFav] = useState(false);

  return (
    <div className="group relative">
      <Link to={`/performer/${performer.id}`} className="block rounded-lg pb-1 text-center">
        <PerformerAvatar name={performer.name} className="mx-auto h-24 w-24 transition-colors group-hover:border-primary" />
        <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{performer.name}</h3>
        <p className="text-xs text-muted-foreground">
          {performer.videoCount} {performer.videoCount === 1 ? "item" : "items"}
        </p>
      </Link>
      <FavoriteButton name={performer.name} pressed={isFav} onToggle={() => setIsFav(!isFav)} className="left-1/2 top-0 ml-4" />
    </div>
  );
}
