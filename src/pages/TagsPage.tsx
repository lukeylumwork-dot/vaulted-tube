import { useState, useMemo, ReactNode } from "react";
import { useCatalog } from "@/context/CatalogContext";
import CategoryCard from "@/components/CategoryCard";
import { Search, X } from "lucide-react";
import { useScrollFadeIn } from "@/hooks/useScrollFadeIn";

function FadeInSection({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const { ref, isVisible } = useScrollFadeIn(0.1, delay);
  return (
    <div
      ref={ref}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(20px)",
        transition: "opacity 700ms ease-out, transform 700ms ease-out",
      }}
    >
      {children}
    </div>
  );
}

export default function TagsPage() {
  const { videos, tags, loading, error, reload } = useCatalog();
  const allCategories = Array.from(new Set(tags.map((t) => t.category)));
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const tagsWithCounts = useMemo(
    () =>
      tags.map((t) => ({
        ...t,
        videoCount: videos.filter((v) => v.tags.includes(t.id)).length,
      })),
    [videos, tags]
  );

  const featured = useMemo(() => {
    return [...tagsWithCounts]
      .sort((a, b) => b.videoCount - a.videoCount)
      .slice(0, 4);
  }, [tagsWithCounts]);

  const filtered = useMemo(() => {
    let result = tagsWithCounts;
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        (t) => t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
      );
    }
    if (activeCategory) {
      result = result.filter((t) => t.category === activeCategory);
    }
    return result;
  }, [tagsWithCounts, query, activeCategory]);

  if (loading) return <div className="py-20 text-center text-muted-foreground">Loading catalog…</div>;
  if (error) return <div className="py-20 text-center"><p className="text-destructive mb-2">Could not load catalog.</p><button className="text-link text-sm underline underline-offset-2 hover:no-underline" onClick={() => reload()}>Try again</button></div>;

  const showFeatured = !query.trim() && !activeCategory;

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="font-display text-4xl leading-tight text-foreground">Categories</h1>
        <p className="text-xs text-muted-foreground">
          {filtered.length} of {tagsWithCounts.length} categories
        </p>
      </div>

      {/* Search + filters */}
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <div className="relative basis-full sm:max-w-xs sm:flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search categories…"
            className="w-full pl-8 pr-8 py-1.5 rounded-md text-sm font-medium bg-secondary border border-input text-foreground placeholder:text-muted-foreground "
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Category chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          {allCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
              className={`px-2.5 py-1 rounded-md text-sm font-medium whitespace-nowrap transition-all duration-200 border ${
                activeCategory === cat
                  ? "bg-primary border-primary text-primary-foreground"
                  : "bg-secondary border-secondary text-foreground hover:border-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Featured row */}
      {showFeatured && (
        <FadeInSection>
          <div className="space-y-2">
            <span className="block font-display text-2xl leading-none text-foreground">
              Featured
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {featured.map((t) => (
                <CategoryCard key={t.id} tag={t} featured />
              ))}
            </div>
          </div>
        </FadeInSection>
      )}

      {/* All categories grid */}
      <FadeInSection delay={80}>
        <div className="space-y-2">
          {showFeatured && (
            <span className="block font-display text-2xl leading-none text-foreground">
              All Categories
            </span>
          )}
          {filtered.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {filtered.map((t) => (
                <CategoryCard key={t.id} tag={t} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-sm text-muted-foreground">No categories match your search</p>
              <button
                onClick={() => {
                  setQuery("");
                  setActiveCategory(null);
                }}
                className="mt-2 text-xs text-link underline underline-offset-2 hover:no-underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </FadeInSection>
    </div>
  );
}
