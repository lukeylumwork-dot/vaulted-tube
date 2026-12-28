import { Star } from "lucide-react";

interface Props {
  rating: number;
  starClass?: string;
  /** One star and the number, for small cards. */
  compact?: boolean;
}

export default function StarRating({ rating, starClass = "h-3 w-3", compact = false }: Props) {
  if (compact) {
    return (
      <span role="img" aria-label={`Rated ${rating} out of 5`} className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground">
        <Star className={`${starClass} ${rating > 0 ? "fill-brand text-brand" : ""}`} strokeWidth={1.75} />
        {rating}
      </span>
    );
  }
  return (
    <span role="img" aria-label={`Rated ${rating} out of 5`} className="inline-flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`${starClass} ${i < rating ? "fill-brand text-brand" : "text-muted-foreground"}`} strokeWidth={1.75} />
      ))}
    </span>
  );
}
