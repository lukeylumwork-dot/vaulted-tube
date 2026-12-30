import { Heart } from "lucide-react";

interface Props {
  name: string;
  pressed: boolean;
  onToggle: () => void;
  className?: string;
}

/** Heart over a card. Always shown on touch screens and when on; otherwise on hover or keyboard focus. */
export default function FavoriteButton({ name, pressed, onToggle, className = "" }: Props) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Favorite ${name}`}
      aria-pressed={pressed}
      className={`absolute flex h-9 w-9 items-center justify-center rounded-sm bg-background/80 text-foreground transition hover:bg-background focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100 ${
        pressed ? "" : "opacity-0"
      } ${className}`}
    >
      <Heart className={`h-4 w-4 transition-transform active:scale-90 ${pressed ? "fill-brand text-brand" : ""}`} />
    </button>
  );
}
