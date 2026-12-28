import { useState } from "react";
import ThumbArt from "@/components/art/ThumbArt";

/** The video's thumbnail, or poster artwork when it has none or it fails to load. Fills a relative parent. */
export default function Thumbnail({ videoId, src, alt = "" }: { videoId: string; src?: string; alt?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();

  return (
    <>
      <ThumbArt seed={videoId} />
      {src && src !== failedSrc && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </>
  );
}
