import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import SectionHeading from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";

interface Props<T> {
  title: string;
  items: T[];
  /** The number beside the title, when the row shows only some of them. */
  count?: number;
  link?: string;
  /** The width of one card, as a class. */
  itemClass?: string;
  /** Extra controls beside "See all". */
  controls?: React.ReactNode;
  children: (item: T) => React.ReactNode;
}

/** A titled row of cards that scrolls sideways, with arrows for a mouse. */
export default function ScrollRow<T extends { id: string }>({ title, items, count = items.length, link, itemClass = "w-[var(--card-w)]", controls, children }: Props<T>) {
  const scrollRef = useRef<HTMLUListElement>(null);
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
    // The row's width also changes with the Cover size setting, not only with the window.
    if (typeof ResizeObserver === "undefined" || !scrollRef.current) return;
    const observer = new ResizeObserver(updateArrows);
    observer.observe(scrollRef.current);
    if (scrollRef.current.firstElementChild) observer.observe(scrollRef.current.firstElementChild);
    return () => observer.disconnect();
  }, [updateArrows, items.length]);

  const scroll = (direction: 1 | -1) => {
    const row = scrollRef.current;
    row?.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  };

  if (items.length === 0) return null;

  return (
    <>
      <SectionHeading title={title} count={count} link={link}>
        {controls}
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
      </SectionHeading>
      {/* The padding leaves room for focus rings, which scrolling would cut off */}
      <ul
        ref={scrollRef}
        onScroll={updateArrows}
        className="scrollbar-none -mx-[var(--page-x)] flex snap-x scroll-px-[var(--page-x)] gap-3 overflow-x-auto px-[var(--page-x)] py-1"
      >
        {items.map((item) => <li key={item.id} className={`shrink-0 snap-start ${itemClass}`}>{children(item)}</li>)}
      </ul>
    </>
  );
}
