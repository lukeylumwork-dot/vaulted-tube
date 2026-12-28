import { useQuery } from "@tanstack/react-query";
import { createSignedUrl, SIGNED_URL_TTL_SECONDS } from "@/lib/signedUrl";
import { THUMBNAILS_BUCKET } from "@/lib/thumbnailStorage";
import { VIDEOS_BUCKET } from "@/lib/videoStorage";
import type { Video } from "@/types";

// Refresh an hour before the link expires.
const STALE_TIME_MS = (SIGNED_URL_TTL_SECONDS - 60 * 60) * 1000;

function useSignedUrl(bucket: string, path?: string) {
  const { data } = useQuery({
    queryKey: ["signed-url", bucket, path],
    queryFn: () => createSignedUrl(bucket, path as string),
    enabled: Boolean(path),
    staleTime: STALE_TIME_MS,
  });
  return data;
}

/** External URL when set, otherwise a temporary link to the private file. */
export function useThumbnailSrc(video?: Pick<Video, "thumbnailUrl" | "thumbnailStoragePath">) {
  const signedUrl = useSignedUrl(THUMBNAILS_BUCKET, video?.thumbnailUrl ? undefined : video?.thumbnailStoragePath);
  return video?.thumbnailUrl ?? signedUrl;
}

/** External URL when set, otherwise a temporary link to the private file. */
export function useVideoSrc(video?: Pick<Video, "videoUrl" | "videoStoragePath">) {
  const signedUrl = useSignedUrl(VIDEOS_BUCKET, video?.videoUrl ? undefined : video?.videoStoragePath);
  return video?.videoUrl ?? signedUrl;
}
