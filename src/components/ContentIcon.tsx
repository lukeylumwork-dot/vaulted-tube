import type { ContentIconName } from "@/lib/settings";

const PATHS: Record<ContentIconName, string> = {
  "venus-mars": "M10 20h4M12 16v6M17 2h4v4M21 2l-5.46 5.46M17 11a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z",
  "venus-double": "M8 12.5V21M5.5 17.5h5M16 12.5V21M13.5 17.5h5M12.5 8a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM20.5 8a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z",
  "mars-double": "M10.2 9.8 15 5M11 5h4v4M16.8 15.2 22 10M18 10h4v4M11.5 13a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18 18a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  "all-genders": "M12 16v6M14 20h-4M18 2h4v4M2 2l7.17 7.17M2 5.355V2h3.357M22 2l-7.17 7.17M8 5 5 8M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
};

/** Drawn to match Lucide, which doesn't have these in the version the site uses. */
export default function ContentIcon({ name }: { name: ContentIconName }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}
