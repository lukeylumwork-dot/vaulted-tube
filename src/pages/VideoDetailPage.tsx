import { useRef } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Clock, Film, Heart, Pencil } from "lucide-react";
import BackLink from "@/components/BackLink";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import ScrollRow from "@/components/ScrollRow";
import StarRating from "@/components/StarRating";
import Thumbnail from "@/components/Thumbnail";
import VideoCard from "@/components/VideoCard";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { useToast } from "@/hooks/use-toast";
import { useThumbnailSrc, useVideoSrc } from "@/hooks/useSignedMedia";
import { formatDuration } from "@/lib/catalogApi";
import { formatDay } from "@/lib/format";
import { sortVideos } from "@/lib/videoSort";
import type { Video } from "@/types";

const MAX_MORE = 12;

export default function VideoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { videos, performers, tags, collections, loading, error, reload, toggleFavorite, toggleWatchLater, markWatched } = useCatalog();
  const { toast } = useToast();
  // Set by the Watch now button on Home, so one press starts the video
  const playNow = Boolean((useLocation().state as { play?: boolean } | null)?.play);
  const video = videos.find((v) => v.id === id);
  const videoSrc = useVideoSrc(video);
  const posterUrl = useThumbnailSrc(video);
  const watchedId = useRef<string>();

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError onRetry={() => void reload()} />;
  if (!video) {
    return (
      <StateMessage icon={Film} title="Video not found" text="It may have been deleted.">
        <Button asChild variant="outline"><Link to="/">Go home</Link></Button>
      </StateMessage>
    );
  }

  const hasVideo = Boolean(video.videoUrl || video.videoStoragePath);
  const videoPerformers = performers.filter((performer) => video.performers.includes(performer.id));
  const videoTags = tags.filter((tag) => video.tags.includes(tag.id));
  const chips = [
    ...videoPerformers.map((item) => ({ ...item, to: `/performer/${item.id}` })),
    ...videoTags.map((item) => ({ ...item, to: `/tag/${item.id}` })),
    ...collections.filter((item) => video.collections.includes(item.id)).map((item) => ({ ...item, to: `/collection/${item.id}` })),
  ];

  // Others with the same performer, or in the same category when there are none.
  const others = (matches: (other: Video) => boolean) => sortVideos(videos.filter((other) => other.id !== video.id && matches(other)), "newest");
  const [performer] = videoPerformers;
  const [tag] = videoTags;
  const withPerformer = performer ? others((other) => other.performers.includes(performer.id)) : [];
  const inTag = tag && !withPerformer.length ? others((other) => other.tags.includes(tag.id)) : [];
  const more = withPerformer.length ? { title: `More with ${performer.name}`, link: `/performer/${performer.id}`, items: withPerformer }
    : inTag.length ? { title: `More in ${tag.name}`, link: `/tag/${tag.id}`, items: inTag }
    : null;

  const save = async (work: Promise<void>) => {
    try {
      await work;
    } catch (saveError) {
      const description = saveError instanceof Error ? saveError.message : "Check your connection, then try again.";
      toast({ title: "Could not save that", description, variant: "destructive" });
    }
  };

  const handlePlay = () => {
    if (watchedId.current === video.id) return;
    watchedId.current = video.id;
    // Missing from History is no reason to interrupt the video.
    markWatched(video.id).catch(() => undefined);
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="-mt-4 flex items-center justify-between">
        <BackLink to="/" />
        <Button asChild variant="ghost" className="-mr-3 mb-2 h-11 text-muted-foreground">
          <Link to="/dashboard" state={{ editVideo: video.id }} aria-label={`Edit ${video.title}`}><Pencil /> Edit</Link>
        </Button>
      </div>

      <div className="dark relative -mx-[var(--page-x)] aspect-video overflow-hidden bg-card md:mx-0 md:rounded-lg md:border">
        {hasVideo ? (
          <video
            key={video.id}
            controls
            autoPlay={playNow}
            preload="metadata"
            playsInline
            poster={posterUrl}
            src={videoSrc}
            onPlay={handlePlay}
            className="h-full w-full"
            data-testid="video-player"
          >
            Your browser does not support HTML5 video playback.
          </video>
        ) : (
          <>
            <Thumbnail videoId={video.id} title={video.title} src={posterUrl} alt={video.title} />
            <span className="absolute bottom-3 left-3 rounded bg-background/85 px-2 py-1 text-xs font-medium text-foreground">No video file yet</span>
          </>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-semibold tracking-tight">{video.title}</h1>
          <p className="text-muted-foreground">{formatDuration(video.duration)}, added {formatDay(video.dateAdded)}</p>
          <div className="mt-2 flex items-center gap-2">
            <StarRating rating={video.rating} starClass="h-5 w-5" />
            <span aria-hidden="true">{video.rating} out of 5</span>
          </div>
        </div>
        <div className="flex gap-2 max-md:[&>*]:flex-1">
          <Button variant="secondary" size="lg" className="px-4" aria-label={`Favourite ${video.title}`} aria-pressed={video.isFavorite} onClick={() => void save(toggleFavorite(video.id))}>
            <Heart className={video.isFavorite ? "fill-brand text-brand" : ""} /> {video.isFavorite ? "In favourites" : "Favourite"}
          </Button>
          <Button variant="secondary" size="lg" className="px-4" aria-pressed={Boolean(video.watchLaterAt)} onClick={() => void save(toggleWatchLater(video.id))}>
            <Clock className={video.watchLaterAt ? "text-primary" : ""} /> Watch later
          </Button>
        </div>
      </div>

      {chips.length > 0 && (
        <ul aria-label="Performers, categories and collections" className="mt-4 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li key={chip.id}>
              <Button asChild variant="secondary" className="px-3 text-xs"><Link to={chip.to}>{chip.name}</Link></Button>
            </li>
          ))}
        </ul>
      )}

      {video.notes && (
        <section className="mt-6">
          <h2 className="mb-1 text-base font-semibold">Notes</h2>
          <p className="max-w-prose whitespace-pre-line text-muted-foreground">{video.notes}</p>
        </section>
      )}

      {more && (
        <section aria-label={more.title} className="mt-8">
          <ScrollRow title={more.title} items={more.items.slice(0, MAX_MORE)} count={more.items.length} link={more.link}>
            {(other) => <VideoCard video={other} />}
          </ScrollRow>
        </section>
      )}
    </div>
  );
}
