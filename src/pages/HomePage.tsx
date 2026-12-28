import { useRef, useMemo, useState, useEffect, useCallback } from "react";
import { useCatalog } from "@/context/CatalogContext";
import CategoryRow from "@/components/CategoryRow";
import PerformerCard from "@/components/PerformerCard";
import VideoCard from "@/components/VideoCard";
import CollectionCard from "@/components/CollectionCard";
import FeaturedHero from "@/components/FeaturedHero";
import { Link } from "react-router-dom";
import { Clapperboard } from "lucide-react";
import PerformerSortMenu, { type PerformerSort } from "@/components/PerformerSortMenu";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import { Button } from "@/components/ui/button";

// Stops a section's heading hiding under the top bar and the section tabs
const ANCHOR = "scroll-mt-[calc(var(--header-h)+3.5rem)]";

export default function HomePage() {
  const { videos, performers, tags, collections, loading, error, reload } = useCatalog();
  const [performerSort, setPerformerSort] = useState<PerformerSort>("items-desc");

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

  const hasFavorites = favorites.length > 0;
  const hasPerformers = performers.length > 0;
  const hasCollections = collections.length > 0;
  const sections = useMemo(() => [
    { id: "featured", label: "Featured", show: true },
    { id: "recent", label: "Recently Added", show: true },
    { id: "favorites", label: "Favorites", show: hasFavorites },
    { id: "top-rated", label: "Top Rated", show: true },
    { id: "performers", label: "Performers", show: hasPerformers },
    { id: "collections", label: "Collections", show: hasCollections },
    { id: "browse", label: "Browse All", show: true },
  ].filter((section) => section.show), [hasFavorites, hasPerformers, hasCollections]);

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
  }, [sections, loading]);

  // Auto-scroll rail to keep active button visible
  useEffect(() => {
    const btn = railRef.current?.querySelector(`[data-section="${activeSection}"]`) as HTMLElement | null;
    btn?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [activeSection]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) return <CatalogLoading featured />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  if (!videos.length) {
    return (
      <StateMessage icon={Clapperboard} title="No videos yet" text="Videos you add show up here.">
        <Button asChild><Link to="/dashboard/upload">Add videos</Link></Button>
      </StateMessage>
    );
  }

  return (
    <div>
      {/* Section tabs */}
      <div className="sticky top-[var(--header-h)] z-30 mx-[calc(50%-50vw)] -mt-4 border-b bg-background">
        <div ref={railRef} className="mx-auto flex max-w-[1800px] items-center gap-5 overflow-x-auto px-4" style={{ scrollbarWidth: "none" }}>
          {sections.map((s) => (
            <button
              key={s.id}
              data-section={s.id}
              onClick={() => scrollToSection(s.id)}
              aria-current={activeSection === s.id ? "true" : undefined}
              className={`h-11 shrink-0 whitespace-nowrap border-b-2 font-medium transition-colors focus-visible:-outline-offset-2 ${
                activeSection === s.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {featured && (
        <div id="featured" className={`mt-4 ${ANCHOR}`}>
          <FeaturedHero
            video={featured}
            performerNames={featured.performers.map((id) => performers.find((p) => p.id === id)?.name).filter(Boolean).join(", ")}
          />
        </div>
      )}

      <div id="recent" className={`mt-6 ${ANCHOR}`}>
        <CategoryRow title="Recently Added" videos={recentlyAdded} large />
      </div>

      {hasFavorites && (
        <div id="favorites" className={`mt-6 ${ANCHOR}`}>
          <CategoryRow title="Favorites" videos={favorites} />
        </div>
      )}

      <div id="top-rated" className={`mt-6 ${ANCHOR}`}>
        <CategoryRow title="Top Rated" videos={topRated} />
      </div>

      {hasPerformers && (
        <section id="performers" className={`mt-6 ${ANCHOR}`}>
          <SectionHeading title="Performers" count={sortedPerformers.length}>
            <PerformerSortMenu value={performerSort} onChange={setPerformerSort} />
            <ViewAll to="/performers" />
          </SectionHeading>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 py-1" style={{ scrollbarWidth: "none" }}>
            {performers.map((p) => (
              <div key={p.id} className="w-28 shrink-0">
                <PerformerCard performer={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {hasCollections && (
        <section id="collections" className={`mt-6 ${ANCHOR}`}>
          <SectionHeading title="Collections" count={collections.length}>
            <ViewAll to="/collections" />
          </SectionHeading>
          <div className="media-grid">
            {collections.map((col) => <CollectionCard key={col.id} collection={col} />)}
          </div>
        </section>
      )}

      <section id="browse" className={`mt-6 ${ANCHOR}`}>
        <SectionHeading title="Browse All" count={videos.length} />
        <div className="media-grid">
          {videos.map((v) => <VideoCard key={v.id} video={v} />)}
        </div>
      </section>
    </div>
  );
}

function SectionHeading({ title, count, children }: { title: string; count: number; children?: React.ReactNode }) {
  return (
    <div className="mb-2 flex h-9 items-center justify-between">
      <div className="flex items-baseline gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
      </div>
      <div className="flex items-center">{children}</div>
    </div>
  );
}

function ViewAll({ to }: { to: string }) {
  return (
    <Button asChild variant="ghost" size="sm" className="text-primary hover:text-primary">
      <Link to={to}>View all</Link>
    </Button>
  );
}
