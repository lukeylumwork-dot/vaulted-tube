import { useState } from "react";
import ThumbArt from "@/components/art/ThumbArt";

interface Props {
  videoId: string;
  src?: string;
  /** Lettering for the poster artwork. */
  title?: string;
  alt?: string;
}

/** The video's thumbnail, or poster artwork when it has none or it fails to load. Fills a relative parent. */
export default function Thumbnail({ videoId, src, title, alt = "" }: Props) {
  const [failedSrc, setFailedSrc] = useState<string>();

  return (
    <>
      <ThumbArt seed={videoId} title={title} />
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
