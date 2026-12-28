import { Star } from "lucide-react";

export default function StarRating({ rating, starClass = "h-3 w-3" }: { rating: number; starClass?: string }) {
  return (
    <span role="img" aria-label={`Rated ${rating} out of 5`} className="inline-flex items-center gap-px">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`${starClass} ${i < rating ? "fill-star text-foreground" : "fill-white/60 text-foreground/40"}`} strokeWidth={1.75} />
      ))}
    </span>
  );
}
