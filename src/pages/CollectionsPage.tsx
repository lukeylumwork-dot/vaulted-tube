import { useCatalog } from "@/context/CatalogContext";
import { Link } from "react-router-dom";
import DiscArt from "@/components/art/DiscArt";

export default function CollectionsPage() {
  const { videos, performers, tags, collections, loading, error, reload } = useCatalog();

  if (loading) return <div className="py-20 text-center text-muted-foreground">Loading catalog…</div>;
  if (error) return <div className="py-20 text-center"><p className="text-destructive mb-2">Could not load catalog.</p><button className="text-link text-sm underline underline-offset-2 hover:no-underline" onClick={() => reload()}>Try again</button></div>;

  return (
    <div className="animate-fade-in">
      <h1 className="font-display text-4xl leading-none text-foreground mb-6">Collections</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {collections.length === 0 ? <p className="text-muted-foreground">No collections yet.</p> : collections.map((col) => {
          const liveCount = videos.filter((v) => v.collections.includes(col.id)).length;
          return (
            <Link
              key={col.id}
              to={`/collection/${col.id}`}
              className="rounded-lg p-5 bg-card transition-colors hover:bg-secondary"
            >
              <div className="flex items-center gap-3 mb-3">
                <DiscArt className="relative h-16 shrink-0" />
                <div>
                  <h3 className="font-display text-2xl leading-tight text-foreground">{col.name}</h3>
                  <p className="text-xs text-muted-foreground">{liveCount} items • Created {col.createdAt}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{col.description}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
