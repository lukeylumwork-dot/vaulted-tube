import { Link } from "react-router-dom";
import PerformerAvatar from "@/components/PerformerAvatar";
import { videoCount } from "@/lib/format";
import { Performer } from "@/types";

export default function PerformerCard({ performer }: { performer: Performer }) {
  return (
    <Link to={`/performer/${performer.id}`} className="group block rounded-lg pb-1 text-center">
      <PerformerAvatar name={performer.name} className="mx-auto h-24 w-24 transition-colors group-hover:border-primary" />
      <h3 className="mt-2 truncate font-medium text-foreground transition-colors group-hover:text-primary">{performer.name}</h3>
      <p className="text-xs text-muted-foreground">{videoCount(performer.videoCount)}</p>
    </Link>
  );
}
