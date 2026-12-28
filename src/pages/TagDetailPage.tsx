import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { stickerColors } from "@/lib/artSeed";
import { useCatalog } from "@/context/CatalogContext";
import VideoCard from "@/components/VideoCard";
import { useScrollFadeIn } from "@/hooks/useScrollFadeIn";
import { ReactNode } from "react";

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

export default function TagDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { videos, performers, tags, collections } = useCatalog();
  const tag = tags.find((t) => t.id === id);

  if (!tag) {
    return <div className="text-center py-20 text-muted-foreground">Tag not found</div>;
  }

  const tagVideos = videos.filter((v) => v.tags.includes(tag.id));

  const { base, text, pop } = stickerColors(tag.id);

  return (
    <div className="animate-fade-in">
      <div className="sticker relative overflow-hidden rounded-xl mb-6" style={{ backgroundColor: base, color: text }}>
        <div className="halftone absolute inset-y-0 right-0 w-1/2 [mask-image:linear-gradient(to_left,black,transparent)]" style={{ color: pop }} />

        {/* Content */}
        <div className="relative flex min-h-[180px] flex-col justify-between gap-6 p-5">
          <Link
            to="/tags"
            className="inline-flex items-center gap-1 text-sm font-bold hover:underline w-fit"
          >
            <ArrowLeft className="h-3 w-3" /> Categories
          </Link>

          <div className="flex items-center gap-3">
            <div>
              <h1 className="font-display text-5xl leading-none">{tag.name}</h1>
              <p className="mt-1 font-semibold">
                {tagVideos.length} {tagVideos.length === 1 ? "item" : "items"} in {tag.category}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Items grid */}
      <FadeInSection>
        <div className="space-y-3">
          <span className="block font-display text-2xl leading-none text-foreground">
            Items
          </span>
          {tagVideos.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {tagVideos.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-sm text-muted-foreground">No items in this category yet</p>
            </div>
          )}
        </div>
      </FadeInSection>
    </div>
  );
}
