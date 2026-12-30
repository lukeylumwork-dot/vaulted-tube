import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import PerformerAvatar from "@/components/PerformerAvatar";
import Thumbnail from "@/components/Thumbnail";
import { useCatalog } from "@/context/CatalogContext";
import { useSettings } from "@/context/SettingsContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { formatDuration } from "@/lib/catalogApi";
import { videoCount } from "@/lib/format";
import { searchLibrary } from "@/lib/search";
import type { Video } from "@/types";

interface Suggestion { key: string; to: string; content: React.ReactNode }
interface SuggestionGroup { heading: string; items: Suggestion[] }

const MAX_NAMES = 3;
const MAX_VIDEOS = 4;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

function VideoSuggestion({ video, category }: { video: Video; category?: string }) {
  const src = useThumbnailSrc(video);
  const { coversBlurred } = useSettings();
  return (
    <>
      <span className="dark relative aspect-video w-[72px] shrink-0 overflow-hidden rounded-sm bg-card">
        <span className="cover-art absolute inset-0 [--cover-blur:6px]" data-blurred={coversBlurred || undefined}>
          <Thumbnail videoId={video.id} title={video.title} src={src} />
        </span>
      </span>
      <span className="min-w-0">
        <span className="block truncate font-medium text-foreground">{video.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{[category, formatDuration(video.duration)].filter(Boolean).join(", ")}</span>
      </span>
    </>
  );
}

/** The search bar in the header, with suggestions as you type. On a phone it fills the screen while in use. */
export default function SearchBox({ className = "" }: { className?: string }) {
  const { videos, performers, tags } = useCatalog();
  const location = useLocation();
  const navigate = useNavigate();
  const isTablet = useMediaQuery("(min-width: 768px)");
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const text = query.trim();

  // Every page change closes the suggestions. Only the results page keeps the words.
  useEffect(() => {
    setQuery(location.pathname === "/search" ? new URLSearchParams(location.search).get("q") ?? "" : "");
    setIsOpen(false);
  }, [location]);

  useEffect(() => {
    const focusOnSlash = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", focusOnSlash);
    return () => window.removeEventListener("keydown", focusOnSlash);
  }, []);

  const groups = useMemo((): SuggestionGroup[] => {
    if (!isOpen || !text) return [];
    const results = searchLibrary(text, { videos, performers, tags });
    const { performers: people, categories, titleMatches } = results;
    // When only a name matched, say whose videos these are.
    const only = titleMatches ? undefined
      : people.length === 1 ? `with ${people[0].name}`
      : !people.length && categories.length === 1 ? `in ${categories[0].name}`
      : undefined;
    const total = people.length + categories.length + results.videos.length;
    const count = (field: "performers" | "tags", id: string) => videoCount(videos.filter((video) => video[field].includes(id)).length);

    const all: SuggestionGroup[] = [
      {
        heading: "Performers",
        items: people.slice(0, MAX_NAMES).map((performer) => ({
          key: performer.id,
          to: `/performer/${performer.id}`,
          content: (
            <>
              <PerformerAvatar name={performer.name} className="h-10 w-10 shrink-0" small />
              <span className="min-w-0">
                <span className="block truncate font-medium text-foreground">{performer.name}</span>
                <span className="block text-xs text-muted-foreground">{count("performers", performer.id)}</span>
              </span>
            </>
          ),
        })),
      },
      {
        heading: "Categories",
        items: categories.slice(0, MAX_NAMES).map((tag) => ({
          key: tag.id,
          to: `/tag/${tag.id}`,
          content: (
            <span className="min-w-0">
              <span className="block truncate font-medium text-foreground">{tag.name}</span>
              <span className="block text-xs text-muted-foreground">{count("tags", tag.id)}</span>
            </span>
          ),
        })),
      },
      {
        heading: only ? `Videos ${only}` : "Videos",
        items: results.videos.slice(0, MAX_VIDEOS).map((video) => ({
          key: video.id,
          to: `/video/${video.id}`,
          content: <VideoSuggestion video={video} category={tags.find((tag) => tag.id === video.tags[0])?.name} />,
        })),
      },
      {
        heading: "",
        items: results.videos.length ? [{
          key: "all",
          to: `/search?q=${encodeURIComponent(text)}`,
          content: <span className="font-medium text-primary">See all {total === 1 ? "results" : `${total} results`}</span>,
        }] : [],
      },
    ];
    return all.filter((group) => group.items.length > 0);
  }, [isOpen, text, videos, performers, tags]);

  const suggestions = groups.flatMap((group) => group.items);
  const optionId = (index: number) => `${listId}-${index}`;

  useEffect(() => setActiveIndex(-1), [text]);
  useEffect(() => {
    if (activeIndex >= 0) listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex]);

  const close = () => {
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const go = (to: string) => {
    close();
    navigate(to);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && suggestions.length) {
      e.preventDefault();
      setIsOpen(true);
      // One step past either end is the search box itself.
      const steps = suggestions.length + 1;
      setActiveIndex((index) => ((index + 1 + (e.key === "ArrowDown" ? 1 : -1) + steps) % steps) - 1);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) go(suggestions[activeIndex].to);
    else if (text) go(`/search?q=${encodeURIComponent(text)}`);
  };

  const showPanel = isOpen && Boolean(text);
  let index = -1;

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      // A phone's keyboard can be put away without leaving the search.
      onBlur={(e) => { if (isTablet && !e.currentTarget.contains(e.relatedTarget)) setIsOpen(false); }}
      className={`${isOpen ? "max-md:fixed max-md:inset-0 max-md:z-10 max-md:flex max-md:flex-col max-md:bg-background max-md:pt-[env(safe-area-inset-top)]" : ""} md:relative md:z-10 ${className}`}
    >
      <div className={`flex items-center gap-4 ${isOpen ? "max-md:px-4 max-md:py-2.5" : ""}`}>
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
            onFocus={() => setIsOpen(true)}
            onClick={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={isDesktop ? "Search videos, performers, categories and notes" : "Search your library"}
            // 16px on phones, because iPhones zoom the page in on anything smaller
            className="h-11 w-full rounded-lg border border-input bg-card pl-11 pr-12 text-base text-foreground placeholder:text-muted-foreground transition-colors hover:border-foreground/50 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary md:text-sm"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setQuery(""); inputRef.current?.focus(); }}
              className="absolute right-0.5 top-0.5 flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded bg-secondary px-2 py-0.5 font-sans text-xs text-muted-foreground lg:block">
              {isOpen ? "Esc" : "/"}
            </kbd>
          )}
        </div>
        {isOpen && (
          <button type="button" onClick={() => { setQuery(""); close(); }} className="h-11 shrink-0 font-medium text-primary md:hidden">Cancel</button>
        )}
      </div>

      {/* Always present, so the search box can point at it */}
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!showPanel}
        // Pressing in here must not take the focus from the search box
        onMouseDown={(e) => e.preventDefault()}
        className="overflow-y-auto overscroll-contain p-2 max-md:flex-1 md:absolute md:inset-x-0 md:top-[calc(100%+4px)] md:max-h-[min(560px,calc(100vh-96px))] md:rounded-lg md:border md:bg-popover md:shadow-xl"
      >
        {groups.map((group) => (
          <div key={group.heading} role="group" aria-label={group.heading || "More"}>
            {group.heading && <p aria-hidden="true" className="px-2 pb-1 pt-2 text-xs text-muted-foreground">{group.heading}</p>}
            {group.items.map((item) => {
              index += 1;
              const position = index;
              return (
                <div
                  key={item.key}
                  id={optionId(position)}
                  role="option"
                  aria-selected={position === activeIndex}
                  onPointerMove={() => setActiveIndex(position)}
                  onClick={() => go(item.to)}
                  className={`group flex min-h-12 cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5 ${position === activeIndex ? "bg-secondary" : ""}`}
                >
                  {item.content}
                </div>
              );
            })}
          </div>
        ))}
        {showPanel && groups.length === 0 && <p className="px-2 py-3 text-muted-foreground">Nothing matches "{text}".</p>}
      </div>
    </form>
  );
}
