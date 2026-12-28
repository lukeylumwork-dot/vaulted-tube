import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Video } from "@/types";
import VideoCard from "./VideoCard";
import { Button } from "@/components/ui/button";

type RowVariant = "default" | "featured" | "compact";

interface Props {
  title: string;
  videos: Video[];
  viewAllLink?: string;
  variant?: RowVariant;
}

const variantStyles: Record<RowVariant, {
  gap: string; titleClass: string; heroW: string; smallW: string; medW: string;
}> = {
  featured: {
    heroW: "min-w-[340px] max-w-[340px] sm:min-w-[400px] sm:max-w-[400px]",
    medW: "min-w-[220px] max-w-[220px] sm:min-w-[250px] sm:max-w-[250px]",
    smallW: "min-w-[170px] max-w-[170px] sm:min-w-[190px] sm:max-w-[190px]",
    gap: "gap-3",
    titleClass: "text-3xl",
  },
  default: {
    heroW: "min-w-[280px] max-w-[280px] sm:min-w-[320px] sm:max-w-[320px]",
    medW: "min-w-[185px] max-w-[185px] sm:min-w-[210px] sm:max-w-[210px]",
    smallW: "min-w-[155px] max-w-[155px] sm:min-w-[165px] sm:max-w-[165px]",
    gap: "gap-2.5",
    titleClass: "text-2xl",
  },
  compact: {
    heroW: "min-w-[240px] max-w-[240px] sm:min-w-[260px] sm:max-w-[260px]",
    medW: "min-w-[170px] max-w-[170px] sm:min-w-[185px] sm:max-w-[185px]",
    smallW: "min-w-[150px] max-w-[150px]",
    gap: "gap-2",
    titleClass: "text-2xl",
  },
};

export default function CategoryRow({ title, videos, viewAllLink, variant = "default" }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const styles = variantStyles[variant];

  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -400 : 400, behavior: "smooth" });
  };

  if (videos.length === 0) return null;

  const [hero, ...rest] = videos;

  // Pick width class for each remaining card — every 4th gets medium size for rhythm
  const getCardWidth = (index: number) => {
    return index % 4 === 2 ? styles.medW : styles.smallW;
  };

  return (
    <section>
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2.5">
          <h2 className={`font-display leading-none text-foreground ${styles.titleClass}`}>{title}</h2>
          <span className="text-sm text-muted-foreground tabular-nums">{videos.length}</span>
        </div>
        <div className="flex items-center gap-1">
          {viewAllLink && (
            <a href={viewAllLink} className="text-sm font-bold text-link underline underline-offset-2 hover:no-underline mr-1">
              View all
            </a>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Scroll ${title} back`} onClick={() => scroll("left")}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Scroll ${title} forward`} onClick={() => scroll("right")}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div ref={scrollRef} className={`flex ${styles.gap} overflow-x-auto -mx-1 px-1 py-1 scrollbar-none`} style={{ scrollbarWidth: "none" }}>
        {/* Hero — first item at 2x width */}
        <div className={`${styles.heroW} flex-shrink-0`}>
          <VideoCard video={hero} />
        </div>
        {rest.map((v, i) => (
          <div key={v.id} className={`${getCardWidth(i)} flex-shrink-0`}>
            <VideoCard video={v} />
          </div>
        ))}
      </div>
    </section>
  );
}
