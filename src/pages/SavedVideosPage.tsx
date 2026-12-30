import { useState } from "react";
import { Clock, Heart, History, type LucideIcon } from "lucide-react";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import VideoCard from "@/components/VideoCard";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { useToast } from "@/hooks/use-toast";
import { videoCount } from "@/lib/format";
import { sortVideos } from "@/lib/videoSort";
import type { Video } from "@/types";

interface List {
  title: string;
  icon: LucideIcon;
  emptyTitle: string;
  emptyText: string;
  pick: (videos: Video[]) => Video[];
}

/** The videos with a time in `field`, latest first. */
const latest = (field: "watchLaterAt" | "lastWatchedAt") => (videos: Video[]) =>
  videos.filter((video) => video[field]).sort((a, b) => (b[field] ?? "").localeCompare(a[field] ?? ""));

const LISTS = {
  favourites: {
    title: "Favourite videos",
    icon: Heart,
    emptyTitle: "No favourites yet",
    emptyText: "Press the heart on a video to keep it here.",
    pick: (videos) => sortVideos(videos.filter((video) => video.isFavorite), "newest"),
  },
  "watch-later": {
    title: "Watch later",
    icon: Clock,
    emptyTitle: "Nothing to watch later",
    emptyText: "Open a video and press Watch later to keep it here.",
    pick: latest("watchLaterAt"),
  },
  history: {
    title: "History",
    icon: History,
    emptyTitle: "Nothing watched yet",
    emptyText: "Videos you play show up here, latest first.",
    pick: latest("lastWatchedAt"),
  },
} satisfies Record<string, List>;

/** Favourites, Watch later and History are one page with a different list. */
export default function SavedVideosPage({ list }: { list: keyof typeof LISTS }) {
  const { videos, loading, error, reload } = useCatalog();
  const { title, icon, emptyTitle, emptyText, pick }: List = LISTS[list];

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  const items = pick(videos);

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="text-xs text-muted-foreground">{videoCount(items.length)}</p>
        </div>
        {list === "history" && items.length > 0 && <ClearHistory />}
      </div>
      {items.length > 0 ? (
        <div className="media-grid">{items.map((video) => <VideoCard key={video.id} video={video} />)}</div>
      ) : (
        <StateMessage icon={icon} title={emptyTitle} text={emptyText} />
      )}
    </div>
  );
}

function ClearHistory() {
  const { clearHistory } = useCatalog();
  const { toast } = useToast();
  const [isClearing, setIsClearing] = useState(false);

  const handleClear = async () => {
    setIsClearing(true);
    try {
      await clearHistory();
      toast({ title: "History cleared" });
    } catch (error) {
      const description = error instanceof Error ? error.message : "Unable to clear your history.";
      toast({ title: "Could not clear history", description, variant: "destructive" });
      setIsClearing(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="secondary" disabled={isClearing}>{isClearing ? "Clearing..." : "Clear history"}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Clear your history?</AlertDialogTitle>
          <AlertDialogDescription>The list of what you watched is emptied. The videos themselves are kept.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => void handleClear()}>Clear history</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
