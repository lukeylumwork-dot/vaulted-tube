import { CircleAlert, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder shapes while the catalog loads. */
export function CatalogLoading({ featured = false }: { featured?: boolean }) {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading catalog…</span>
      {featured ? <Skeleton className="aspect-video w-full md:aspect-auto md:h-[clamp(320px,34vw,480px)]" /> : <Skeleton className="h-7 w-40 rounded-sm" />}
      <div className="media-grid">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-video" />
            <Skeleton className="mt-2 h-4 w-3/4 rounded" />
            <Skeleton className="mt-1 h-3 w-1/2 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface MessageProps {
  icon: LucideIcon;
  title: string;
  text?: string;
  /** A button or link that moves the person on. */
  children?: React.ReactNode;
}

/** One centred message: nothing here yet, nothing matched, or not found. */
export function StateMessage({ icon: Icon, title, text, children }: MessageProps) {
  return (
    <div className="flex flex-col items-center px-4 py-16 text-center">
      <Icon aria-hidden="true" className="mb-3 h-6 w-6 text-violet" />
      <p className="text-base font-semibold text-foreground">{title}</p>
      {text && <p className="mt-1 max-w-sm text-muted-foreground">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function CatalogError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert">
      <StateMessage icon={CircleAlert} title="Could not load catalog" text="Check your connection, then try again.">
        <Button variant="outline" onClick={onRetry}>Try again</Button>
      </StateMessage>
    </div>
  );
}
