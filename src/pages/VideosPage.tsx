import { useSearchParams } from "react-router-dom";
import { Film } from "lucide-react";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import VideoBrowser from "@/components/VideoBrowser";
import { useCatalog } from "@/context/CatalogContext";
import { usePreferredVideos } from "@/hooks/usePreferredVideos";
import { videoCount } from "@/lib/format";
import { isVideoSort } from "@/lib/videoSort";

export default function VideosPage() {
  const { videos: library, loading, error, reload } = useCatalog();
  const videos = usePreferredVideos();
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort");

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">Videos</h1>
      <p className="mb-3 text-xs text-muted-foreground">{videoCount(videos.length)}</p>
      {videos.length > 0 ? (
        <VideoBrowser
          videos={videos}
          sort={isVideoSort(sort) ? sort : "newest"}
          onSortChange={(next) => setParams({ sort: next }, { replace: true, state: { keepScroll: true } })}
        />
      ) : (
        <StateMessage
          icon={Film}
          title={library.length ? "No videos to show" : "No videos yet"}
          text={library.length ? "Your preferred content setting hides everything in your library. Press it again in Settings to show it all." : "Videos you add show up here."}
        />
      )}
    </div>
  );
}
