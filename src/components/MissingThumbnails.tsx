import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/context/CatalogContext";
import { createSignedUrl } from "@/lib/signedUrl";
import { uploadThumbnailForVideo } from "@/lib/thumbnailStorage";
import { frameProblem, makeThumbnail } from "@/lib/videoFrames";
import { VIDEOS_BUCKET } from "@/lib/videoStorage";
import type { Video } from "@/types";

const isMissingThumbnail = (video: Video) =>
  !video.thumbnailUrl && !video.thumbnailStoragePath && Boolean(video.videoUrl || video.videoStoragePath);

/** Makes thumbnails for videos already in the library, one at a time, when the owner asks. Leaving the page stops it. */
export default function MissingThumbnails() {
  const { videos, fillThumbnail } = useCatalog();
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [failures, setFailures] = useState<{ id: string; title: string; reason: string }[]>([]);
  const run = useRef<AbortController | null>(null);
  useEffect(() => () => run.current?.abort(), []);

  const missing = videos.filter(isMissingThumbnail);

  const makeAll = async () => {
    const { signal } = (run.current = new AbortController());
    setFailures([]);
    for (const [index, video] of missing.entries()) {
      setProgress({ current: index + 1, total: missing.length });
      let reason = frameProblem(Boolean(video.videoUrl));
      try {
        const picture = await makeThumbnail(video.videoUrl ?? await createSignedUrl(VIDEOS_BUCKET, video.videoStoragePath!), signal);
        reason = "The thumbnail could not be saved. Try again.";
        const { path } = await uploadThumbnailForVideo(video.id, picture);
        if (signal.aborted) return;
        await fillThumbnail(video.id, path);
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
        <Button variant="outline" size="sm" disabled={progress !== null} onClick={() => void makeAll()}>
          <ImagePlus className="h-4 w-4" />
          {progress ? `Making thumbnail ${progress.current} of ${progress.total}…` : `Make missing thumbnails (${missing.length})`}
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
