import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Video } from "@/types";
import VideoCard from "./VideoCard";
import { Button } from "@/components/ui/button";

interface Props {
  title: string;
  videos: Video[];
  viewAllLink?: string;
  /** Wider cards, for the first row on a page. */
  large?: boolean;
}

export default function CategoryRow({ title, videos, viewAllLink, large = false }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });

  const updateArrows = useCallback(() => {
    const row = scrollRef.current;
    if (!row) return;
    const back = row.scrollLeft > 1;
    const forward = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setCanScroll((prev) => (prev.back === back && prev.forward === forward ? prev : { back, forward }));
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows, videos.length]);

  const scroll = (direction: 1 | -1) => {
    const row = scrollRef.current;
    row?.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  };

  if (videos.length === 0) return null;

  return (
    <section>
      <div className="mb-2 flex h-9 items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
          <span className="text-xs tabular-nums text-muted-foreground">{videos.length}</span>
        </div>
        <div className="flex items-center gap-1">
          {viewAllLink && (
            <Button asChild variant="ghost" size="sm" className="text-primary hover:text-primary">
              <Link to={viewAllLink}>View all</Link>
            </Button>
          )}
          {(canScroll.back || canScroll.forward) && (
            <div className="flex gap-1 [@media(hover:none)]:hidden">
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={`Scroll ${title} back`} disabled={!canScroll.back} onClick={() => scroll(-1)}>
                <ChevronLeft />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={`Scroll ${title} forward`} disabled={!canScroll.forward} onClick={() => scroll(1)}>
                <ChevronRight />
              </Button>
            </div>
          )}
        </div>
      </div>
      {/* The padding leaves room for focus rings, which scrolling would cut off */}
      <div
        ref={scrollRef}
        onScroll={updateArrows}
        className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1"
        style={{ scrollbarWidth: "none" }}
      >
        {videos.map((video) => (
          <div key={video.id} className={`shrink-0 snap-start ${large ? "w-60 sm:w-72" : "w-40 sm:w-52"}`}>
            <VideoCard video={video} />
          </div>
        ))}
      </div>
    </section>
  );
}
