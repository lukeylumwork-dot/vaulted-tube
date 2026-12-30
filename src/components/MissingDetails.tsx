import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { whenVisible } from "@/lib/pageVisibility";
import { createSignedUrl } from "@/lib/signedUrl";
import { uploadThumbnailForVideo } from "@/lib/thumbnailStorage";
import { readVideoDuration } from "@/lib/videoFileInfo";
import { frameProblem, makeThumbnail } from "@/lib/videoFrames";
import { VIDEOS_BUCKET } from "@/lib/videoStorage";
import type { Video } from "@/types";

const needsThumbnail = (video: Video) => !video.thumbnailUrl && !video.thumbnailStoragePath;
const isMissingDetails = (video: Video) =>
  Boolean(video.videoUrl || video.videoStoragePath) && (!video.duration || needsThumbnail(video));

/**
 * Fills in thumbnails and lengths for videos already in the library, one at a
 * time, when the owner asks. Leaving the page stops it; hiding the tab pauses it.
 */
export default function MissingDetails() {
  const { videos, fillThumbnail, fillDuration } = useCatalog();
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [failures, setFailures] = useState<{ id: string; title: string; reason: string }[]>([]);
  const run = useRef<AbortController | null>(null);
  useEffect(() => () => run.current?.abort(), []);

  const missing = videos.filter(isMissingDetails);

  const fillAll = async () => {
    const { signal } = (run.current = new AbortController());
    setFailures([]);
    for (const [index, video] of missing.entries()) {
      setProgress({ current: index + 1, total: missing.length });
      let reason = "The video could not be opened. Try again.";
      try {
        await whenVisible(signal);
        const source = video.videoUrl ?? await createSignedUrl(VIDEOS_BUCKET, video.videoStoragePath!);
        let hasLength = Boolean(video.duration);
        if (!hasLength) {
          const seconds = await readVideoDuration(source, signal);
          if (signal.aborted) return;
          reason = "The length could not be saved. Try again.";
          if (seconds) await fillDuration(video.id, seconds);
          hasLength = Boolean(seconds);
        }
        if (needsThumbnail(video)) {
          reason = frameProblem(Boolean(video.videoUrl));
          const picture = await makeThumbnail(source, signal);
          reason = "The thumbnail could not be saved. Try again.";
          const { path } = await uploadThumbnailForVideo(video.id, picture);
          if (signal.aborted) return;
          await fillThumbnail(video.id, path);
        }
        reason = "This browser can't read the video's length. Type it in on the edit form instead.";
        if (!hasLength) throw new Error(reason);
      } catch {
        if (signal.aborted) return;
        setFailures((prev) => [...prev, { id: video.id, title: video.title, reason }]);
      }
    }
    setProgress(null);
  };

  if (!missing.length && !failures.length) return null;

  return (
    <div className="mb-4 space-y-2">
      {missing.length > 0 && (
        <Button variant="outline" size="sm" disabled={progress !== null} onClick={() => void fillAll()}>
          <ImagePlus className="h-4 w-4" />
          {progress ? `Filling in video ${progress.current} of ${progress.total}…` : `Fill in missing thumbnails and lengths (${missing.length})`}
        </Button>
      )}
      {failures.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm">
          {failures.map(({ id, title, reason }) => (
            <li key={id}><strong>{title}:</strong> {reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
