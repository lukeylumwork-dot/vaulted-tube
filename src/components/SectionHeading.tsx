import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface Props {
  title: string;
  count?: number;
  /** Where "See all" leads. */
  link?: string;
  children?: React.ReactNode;
}

/** A section's name with its count, and its controls at the far side. */
export default function SectionHeading({ title, count, link, children }: Props) {
  return (
    <div className="mb-2 flex h-9 items-center justify-between gap-2">
      <div className="flex min-w-0 items-baseline gap-2">
        <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        {count !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{count}</span>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {link && (
          <Button asChild variant="ghost" size="sm" className="-mr-3 font-normal text-muted-foreground md:mr-0">
            <Link to={link} aria-label={`See all ${title}`}>See all</Link>
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}
