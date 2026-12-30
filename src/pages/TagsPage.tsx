import { useState, useMemo } from "react";
import { useCatalog } from "@/context/CatalogContext";
import CategoryCard from "@/components/CategoryCard";
import { Search, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";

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

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  const showFeatured = !query.trim() && !activeCategory;

  return (
    <div className="animate-fade-in">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">Categories</h1>
      <p className="text-xs text-muted-foreground">
        {filtered.length} of {tagsWithCounts.length} categories
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search categories"
            aria-label="Search categories"
            className="h-9 border-border bg-secondary px-9"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {allCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={activeCategory === cat}
              onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
              className={`h-8 shrink-0 whitespace-nowrap rounded-sm border px-3 text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {showFeatured && featured.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold tracking-tight text-foreground">Featured</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-4">
            {featured.map((t) => <CategoryCard key={t.id} tag={t} />)}
          </div>
        </section>
      )}

      <section className="mt-6">
        {showFeatured && filtered.length > 0 && <h2 className="mb-2 text-lg font-semibold tracking-tight text-foreground">All categories</h2>}
        {filtered.length > 0 ? (
          <div className="media-grid">
            {filtered.map((t) => <CategoryCard key={t.id} tag={t} />)}
          </div>
        ) : showFeatured ? (
          <StateMessage icon={Tag} title="No categories yet" text="Add tags to a video in Manage." />
        ) : (
          <StateMessage icon={Tag} title="No categories match your search">
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setActiveCategory(null);
              }}
            >
              Clear filters
            </Button>
          </StateMessage>
        )}
      </section>
    </div>
  );
}
