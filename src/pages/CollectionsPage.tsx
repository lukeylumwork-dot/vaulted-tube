import { FolderOpen } from "lucide-react";
import CollectionCard from "@/components/CollectionCard";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import { useCatalog } from "@/context/CatalogContext";

export default function CollectionsPage() {
  const { collections, loading, error, reload } = useCatalog();

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  return (
    <div className="animate-fade-in">
      <h1 className="mb-4 text-xl font-semibold tracking-tight text-foreground">Collections</h1>
      {collections.length === 0 ? (
        <StateMessage icon={FolderOpen} title="No collections yet" text="Make one while editing a video in the Library." />
      ) : (
        <div className="media-grid">
          {collections.map((collection) => <CollectionCard key={collection.id} collection={collection} detailed />)}
        </div>
      )}
    </div>
  );
}
