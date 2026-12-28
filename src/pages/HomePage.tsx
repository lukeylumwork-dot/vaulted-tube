import { useRef, useMemo, useState, useEffect, useCallback } from "react";
import { useCatalog } from "@/context/CatalogContext";
import CategoryRow from "@/components/CategoryRow";
import PerformerCard from "@/components/PerformerCard";
import VideoCard from "@/components/VideoCard";
import CollectionCard from "@/components/CollectionCard";
import FeaturedHero from "@/components/FeaturedHero";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";

type PerformerSort = "items-desc" | "items-asc" | "a-z" | "z-a";

const performerSortLabels: Record<PerformerSort, string> = {
  "items-desc": "Most Items",
  "items-asc": "Fewest Items",
  "a-z": "A – Z",
  "z-a": "Z – A",
};

export default function HomePage() {
  const { videos, performers, tags, collections, loading, error, reload } = useCatalog();
  const [performerSort, setPerformerSort] = useState<PerformerSort>("items-desc");
  const [sortOpen, setSortOpen] = useState(false);

  const recentlyAdded = [...videos].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 12);
  const favorites = videos.filter((v) => v.isFavorite);
  const topRated = [...videos]
    .sort((a, b) => b.rating - a.rating || b.dateAdded.localeCompare(a.dateAdded))
    .slice(0, 12);

  const sortedPerformers = useMemo(() => {
    const mapped = performers.map((p) => ({
      ...p,
      videoCount: videos.filter((v) => v.performers.includes(p.id)).length,
    }));

    switch (performerSort) {
      case "items-desc":
        mapped.sort((a, b) => b.videoCount - a.videoCount);
        break;
      case "items-asc":
        mapped.sort((a, b) => a.videoCount - b.videoCount);
        break;
      case "a-z":
        mapped.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "z-a":
        mapped.sort((a, b) => b.name.localeCompare(a.name));
        break;
    }
    return mapped;
  }, [videos, performers, performerSort]);

  const featured = topRated[0];

  const sections = useMemo(() => [
    { id: "featured", label: "Featured" },
    { id: "recent", label: "Recently Added" },
    { id: "favorites", label: "Favorites" },
    { id: "top-rated", label: "Top Rated" },
    { id: "performers", label: "Performers" },
    { id: "collections", label: "Collections" },
    { id: "browse", label: "Browse All" },
  ], []);

  const [activeSection, setActiveSection] = useState("featured");
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ids = sections.map((s) => s.id);
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Find the topmost visible section
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  // Auto-scroll rail to keep active button visible
  useEffect(() => {
    const btn = railRef.current?.querySelector(`[data-section="${activeSection}"]`) as HTMLElement | null;
    btn?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [activeSection]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) {
    return <div className="py-20 text-center text-muted-foreground">Loading catalog…</div>;
  }

  if (error) {
    return <div className="py-20 text-center"><p className="text-destructive mb-2">Could not load catalog.</p><button className="text-link text-sm underline underline-offset-2 hover:no-underline" onClick={() => reload()}>Try again</button></div>;
  }

  if (!videos.length) {
    return <div className="py-20 text-center text-muted-foreground">Your catalog is empty. Add your first video in Manage Catalog.</div>;
  }

  return (
    <div>
      {/* Discovery Rail */}
      <div className="mx-[calc(50%-50vw)] -mt-4 sticky top-[var(--header-h)] z-30">
        <div className="bg-background">
          <div ref={railRef} className="mx-auto max-w-[1800px] flex items-center gap-1 px-4 py-2 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
            {sections.map((s) => (
              <button
                key={s.id}
                data-section={s.id}
                onClick={() => scrollToSection(s.id)}
                className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-bold transition-colors ${
                  activeSection === s.id
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hero / Featured */}
      {featured && (
        <FeaturedHero
          video={featured}
          performerNames={featured.performers.map((id) => performers.find((p) => p.id === id)?.name).filter(Boolean).join(", ")}
        />
      )}

      {/* Content rows with scroll targets */}
      <div id="recent" className="mt-8 scroll-mt-[calc(var(--header-h)+3.5rem)]">
          <CategoryRow title="Recently Added" videos={recentlyAdded} variant="featured" />
      </div>

      <div id="favorites" className="mt-10 scroll-mt-[calc(var(--header-h)+3.5rem)]">
          <CategoryRow title="Favorites" videos={favorites} />
      </div>

      <div id="top-rated" className="mt-10 scroll-mt-[calc(var(--header-h)+3.5rem)]">
          <CategoryRow title="Top Rated" videos={topRated} variant="compact" />
      </div>

      <div id="performers" className="mt-12 scroll-mt-[calc(var(--header-h)+3.5rem)]">
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-3xl leading-none text-foreground">Performers</h2>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {sortedPerformers.length}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {/* Sort dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setSortOpen(!sortOpen)}
                    className="flex items-center gap-1 px-2 py-1 rounded-md text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {performerSortLabels[performerSort]}
                    <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${sortOpen ? "rotate-180" : ""}`} />
                  </button>
                  {sortOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setSortOpen(false)} />
                      <div className="absolute right-0 top-full mt-1 z-20 min-w-[130px] rounded-md border border-border bg-popover shadow-md py-1">
                        {(Object.keys(performerSortLabels) as PerformerSort[]).map((key) => (
                          <button
                            key={key}
                            onClick={() => { setPerformerSort(key); setSortOpen(false); }}
                            className={`w-full text-left px-3 py-1.5 text-sm transition-colors ${
                              performerSort === key
                                ? "bg-accent font-bold text-accent-foreground"
                                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                            }`}
                          >
                            {performerSortLabels[key]}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                <Link to="/performers" className="text-sm font-bold text-link underline underline-offset-2 hover:no-underline">View all</Link>
              </div>
            </div>
            <div className="flex gap-4 overflow-x-auto pt-2 pb-1" style={{ scrollbarWidth: "none" }}>
              {performers.map((p) => (
                <div
                  key={p.id}
                  className="w-[104px] flex-shrink-0"
                >
                  <PerformerCard performer={p} />
                </div>
              ))}
            </div>
          </section>
      </div>

      <div id="collections" className="mt-12 scroll-mt-[calc(var(--header-h)+3.5rem)]">
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-3xl leading-none text-foreground">Collections</h2>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {collections.length}
                </span>
              </div>
              <Link to="/collections" className="text-sm font-bold text-link underline underline-offset-2 hover:no-underline">View all</Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
              {collections.map((col, idx) => (
                // First item spans 2 columns for asymmetry
                <CollectionCard
                  key={col.id}
                  collection={col}
                  count={videos.filter((v) => v.collections.includes(col.id)).length}
                  wide={idx === 0}
                />
              ))}
            </div>
          </section>
      </div>

      <div id="browse" className="mt-12 scroll-mt-[calc(var(--header-h)+3.5rem)]">
          <section>
            <div className="flex items-center gap-3 mb-3">
              <h2 className="font-display text-3xl leading-none text-foreground">Browse All</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 gap-x-3 gap-y-4">
              {videos.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>
          </section>
      </div>
    </div>
  );
}
