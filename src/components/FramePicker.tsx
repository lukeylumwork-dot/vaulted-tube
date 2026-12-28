import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useThumbnailSrc, useVideoSrc } from "@/hooks/useSignedMedia";
import { canvasToThumbnail, captureFrame, frameProblem, lastThirdTimes, openVideo } from "@/lib/videoFrames";
import type { Video } from "@/types";

const formatTimestamp = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

interface FramePickerProps {
  media: Pick<Video, "videoUrl" | "videoStoragePath" | "thumbnailUrl" | "thumbnailStoragePath">;
  disabled: boolean;
  onPick: (picture: File) => void;
}

/** Shows the current thumbnail and lets the owner replace it with any moment of the video. */
export default function FramePicker({ media, disabled, onPick }: FramePickerProps) {
  const [open, setOpen] = useState(false);
  const videoSrc = useVideoSrc(media);
  const thumbnailSrc = useThumbnailSrc(media);
  const hasVideo = Boolean(media.videoUrl || media.videoStoragePath);
  if (!hasVideo && !thumbnailSrc) return null;

  return (
    <div className="mb-3 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {thumbnailSrc && <img src={thumbnailSrc} alt="Current thumbnail" className="aspect-video w-40 rounded-sm bg-secondary object-cover" />}
        {hasVideo && (
          <Button type="button" variant="outline" size="sm" disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)}>
            <ImagePlus className="h-4 w-4" /> {open ? "Close frames" : thumbnailSrc ? "Choose a different frame" : "Choose a frame"}
          </Button>
        )}
      </div>
      {open && hasVideo && videoSrc && (
        <Frames
          key={videoSrc}
          src={videoSrc}
          isLinked={Boolean(media.videoUrl)}
          disabled={disabled}
          onPick={(picture) => { setOpen(false); onPick(picture); }}
        />
      )}
    </div>
  );
}

function Frames({ src, isLinked, disabled, onPick }: { src: string; isLinked: boolean; disabled: boolean; onPick: (picture: File) => void }) {
  const player = useRef<HTMLVideoElement>(null);
  const [stills, setStills] = useState<{ time: number; picture: string }[]>([]);
  const [isReading, setIsReading] = useState(true);
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let closed = false;
    setIsReading(true);
    const readStills = async () => {
      const video = await openVideo(src);
      try {
        for (const time of lastThirdTimes(video.duration)) {
          if (closed) return;
          const picture = (await video.frameAt(time, 240)).toDataURL("image/jpeg", 0.7);
          if (!closed) setStills((prev) => [...prev, { time, picture }]);
        }
      } finally {
        video.close();
      }
    };
    // The player below still works when some stills can't be read, and reports its own problems.
    readStills().catch(() => undefined).finally(() => { if (!closed) setIsReading(false); });
    return () => {
      closed = true;
      setStills([]);
    };
  }, [src]);

  const pickFrame = async () => {
    try {
      onPick(await canvasToThumbnail(captureFrame(player.current!)));
    } catch {
      setProblem("This frame could not be used. Try another one.");
    }
  };

  const showFrame = (time: number) => {
    player.current?.pause();
    if (player.current) player.current.currentTime = time;
  };

  if (problem === frameProblem(isLinked)) return <p role="alert" className="text-sm text-destructive">{problem}</p>;

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Click a picture, or move the video to the exact moment you want.</p>
      <div className="flex gap-1.5 overflow-x-auto p-1" role="group" aria-label="Frames from the end of the video">
        {stills.map(({ time, picture }) => (
          <button
            key={time}
            type="button"
            onClick={() => showFrame(time)}
            aria-label={`Show the frame at ${formatTimestamp(time)}`}
            className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img src={picture} alt="" className="h-16 rounded-sm" />
          </button>
        ))}
        {isReading && <span role="status" className="flex h-16 items-center px-2 text-sm text-muted-foreground">Loading frames…</span>}
      </div>
      <video
        ref={player}
        src={src}
        crossOrigin="anonymous"
        controls
        muted
        playsInline
        preload="auto"
        onLoadedMetadata={(event) => { if (Number.isFinite(event.currentTarget.duration)) showFrame(lastThirdTimes(event.currentTarget.duration)[0]); }}
        onError={() => setProblem(frameProblem(isLinked))}
        aria-label="Video to choose a frame from"
        className="aspect-video w-full rounded-sm bg-black"
      />
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <Button type="button" size="sm" disabled={disabled} onClick={() => void pickFrame()}>Use this frame</Button>
    </div>
  );
}
