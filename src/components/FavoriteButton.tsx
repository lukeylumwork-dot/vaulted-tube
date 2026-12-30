import { Heart } from "lucide-react";

interface Props {
  name: string;
  pressed: boolean;
  onToggle: () => void;
  className?: string;
}

/** The round heart on a card's cover. */
export default function FavoriteButton({ name, pressed, onToggle, className = "" }: Props) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Favourite ${name}`}
      aria-pressed={pressed}
      className={`dark absolute flex h-9 w-9 items-center justify-center rounded-full bg-background/70 text-foreground transition-colors hover:bg-background ${className}`}
    >
      <Heart className={`h-4 w-4 transition-transform active:scale-90 ${pressed ? "fill-brand text-brand" : ""}`} />
    </button>
  );
}
