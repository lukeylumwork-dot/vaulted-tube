import { useState, useMemo } from "react";
import { useCatalog } from "@/context/CatalogContext";
import PerformerCard from "@/components/PerformerCard";
import PerformerSortMenu, { type PerformerSort } from "@/components/PerformerSortMenu";
import { Search, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";

export default function PerformersPage() {
  const { videos, performers, loading, error, reload } = useCatalog();
  const allPerformerTags = Array.from(new Set(performers.flatMap((p) => p.tags)));
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<PerformerSort>("items-desc");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const hasActiveFilters = selectedTags.length > 0 || query.trim().length > 0;

  const performersWithCounts = useMemo(
    () =>
      performers.map((p) => ({
        ...p,
        videoCount: videos.filter((v) => v.performers.includes(p.id)).length,
      })),
    [videos, performers]
  );

  const filtered = useMemo(() => {
    let result = [...performersWithCounts];

    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (selectedTags.length > 0) {
      result = result.filter((p) =>
        selectedTags.some((t) => p.tags.includes(t))
      );
    }

    switch (sort) {
      case "items-desc":
        result.sort((a, b) => b.videoCount - a.videoCount);
        break;
      case "items-asc":
        result.sort((a, b) => a.videoCount - b.videoCount);
        break;
      case "a-z":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "z-a":
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;
    }

    return result;
  }, [sort, selectedTags, query, performersWithCounts]);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const clearAll = () => {
    setSelectedTags([]);
    setQuery("");
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">Performers</h1>
      <p className="text-xs text-muted-foreground">
        {filtered.length} of {performersWithCounts.length} performers
      </p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search performers"
            aria-label="Search performers"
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
        <PerformerSortMenu value={sort} onChange={setSort} />
      </div>

      {(allPerformerTags.length > 0 || hasActiveFilters) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {allPerformerTags.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={selectedTags.includes(tag)}
              onClick={() => toggleTag(tag)}
              className={`h-8 shrink-0 whitespace-nowrap rounded-sm border px-3 text-xs font-medium transition-colors ${
                selectedTags.includes(tag)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {tag}
            </button>
          ))}
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground" onClick={clearAll}>
              <X /> Clear
            </Button>
          )}
        </div>
      )}

      {filtered.length > 0 ? (
        <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(128px,1fr))]">
          {filtered.map((p) => <PerformerCard key={p.id} performer={p} />)}
        </div>
      ) : hasActiveFilters ? (
        <StateMessage icon={Users} title="No performers found">
          <Button variant="outline" onClick={clearAll}>Clear filters</Button>
        </StateMessage>
      ) : (
        <StateMessage icon={Users} title="No performers yet" text="Add them to a video in Manage." />
      )}
    </div>
  );
}
