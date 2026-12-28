import { Link } from "react-router-dom";
import { Play } from "lucide-react";
import Boulevard, { Street } from "@/components/art/Boulevard";
import Thumbnail from "@/components/Thumbnail";
import StarRating from "@/components/StarRating";
import { useThumbnailSrc } from "@/hooks/useSignedMedia";
import { formatDuration } from "@/lib/catalogApi";
import { Video } from "@/types";

const POST = "absolute top-full h-[60vh] w-2.5 bg-foreground";

/** The featured video on a roadside billboard, its details on a freeway sign. */
export default function FeaturedHero({ video, performerNames }: { video: Video; performerNames: string }) {
  const thumbnailSrc = useThumbnailSrc(video);

  return (
    <Link id="featured" to={`/video/${video.id}`} className="group relative mx-[calc(50%-50vw)] block overflow-hidden scroll-mt-[calc(var(--header-h)+3.5rem)]">
      <Boulevard />
      <div className="relative mx-auto grid max-w-6xl items-end gap-x-14 gap-y-5 px-5 pb-20 pt-10 sm:px-8 md:min-h-[clamp(440px,60vh,600px)] md:grid-cols-[1.15fr_1fr] md:pb-32">
        <div className="relative">
          <span className={`${POST} left-[12%] hidden md:block`} />
          <span className={`${POST} right-[12%] hidden md:block`} />
          <div className="relative aspect-video overflow-hidden rounded-sm border-[6px] border-white bg-white shadow-[0_0_0_4px_hsl(var(--foreground))]">
            <Thumbnail videoId={video.id} src={thumbnailSrc} />
            <span className="absolute bottom-3 right-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white transition-transform duration-200 group-hover:scale-110">
              <Play className="ml-0.5 h-7 w-7 fill-current" />
            </span>
          </div>
        </div>

        <div className="relative flex flex-col items-end">
          <span className={`${POST} left-1/2 -ml-1`} />
          <span className="relative -mb-1 mr-3 rounded-t-md border-2 border-b-0 border-white bg-freeway px-4 pb-1.5 pt-1 text-sm font-bold text-white">
            Featured
          </span>
          <div className="relative w-full rounded-xl bg-freeway p-1.5 text-white">
            <div className="space-y-3 rounded-lg border-[3px] border-white px-5 py-4">
              <h2 className="line-clamp-3 text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
                {video.title}
              </h2>
              <p className="flex items-baseline justify-between gap-4 text-lg font-semibold leading-tight">
                <span>{performerNames}</span>
                <span className="shrink-0 tabular-nums">{formatDuration(video.duration)}</span>
              </p>
              <span className="inline-flex rounded-sm bg-white px-2 py-1">
                <StarRating rating={video.rating} starClass="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>
      </div>
      <Street />
    </Link>
  );
}
