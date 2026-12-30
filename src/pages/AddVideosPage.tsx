import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, RotateCcw, Upload, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UploadItem, useUploadQueue } from "@/context/UploadQueueContext";
import { formatDuration } from "@/lib/catalogApi";
import { VIDEO_ACCEPT, VIDEO_MAX_LABEL } from "@/lib/videoStorage";

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`;

const statusText = ({ status, progress }: UploadItem) => {
  switch (status) {
    case "waiting": return "Waiting";
    case "uploading": return `${Math.floor(progress * 100)}%`;
    case "saving": return "Saving";
    case "added": return "Added";
    case "failed": return "Failed";
    case "rejected": return "Can't add";
  }
};

function UploadRow({ item, onRetry }: { item: UploadItem; onRetry: () => void }) {
  const { file, title, duration, status, progress, error, thumbnailFailed } = item;
  const isProblem = status === "failed" || status === "rejected";
  const length = duration ? formatDuration(duration) : duration === null ? "length unknown" : null;

  return (
    <li className="rounded-lg border bg-card px-3 py-2.5" data-testid={`upload-${file.name}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">
            {status === "added" ? <Link to={`/video/${item.id}`} className="hover:underline">{title}</Link> : title}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {[file.name, formatSize(file.size), length].filter(Boolean).join(" · ")}
          </p>
        </div>
        <span className={`flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums ${isProblem ? "text-destructive" : "text-muted-foreground"}`}>
          {status === "added" && <CheckCircle2 className="h-4 w-4" />}
          {isProblem && <XCircle className="h-4 w-4" />}
          {statusText(item)}
        </span>
        {status === "failed" && (
          <Button size="sm" variant="outline" onClick={onRetry} aria-label={`Retry ${title}`}>
            <RotateCcw className="h-4 w-4" /> Retry
          </Button>
        )}
      </div>
      {(status === "uploading" || status === "saving") && (
        <Progress value={progress * 100} aria-label={`Upload progress for ${title}`} className="mt-2 h-1" />
      )}
      {thumbnailFailed && (
        <p className="mt-1.5 text-sm text-muted-foreground">No thumbnail could be made. You can add one by editing the video in the Library.</p>
      )}
      {error && <p className="mt-1.5 text-sm text-destructive">{error}</p>}
    </li>
  );
}

export default function AddVideosPage() {
  const { items, isBusy, addFiles, retry, clearFinished } = useUploadQueue();
  const count = (status: UploadItem["status"]) => items.filter((item) => item.status === status).length;
  const added = count("added");
  const failed = count("failed");
  const rejected = count("rejected");

  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      <Link to="/dashboard" className="inline-flex h-9 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground mb-2">
        <ArrowLeft className="h-4 w-4" /> Library
      </Link>
      <h1 className="mb-4 text-xl font-semibold tracking-tight text-foreground">Add several videos</h1>

      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-input bg-card px-4 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:bg-secondary">
        <Upload className="mb-1 h-6 w-6 text-primary" />
        <span className="text-base font-semibold text-foreground">Choose videos</span>
        <span className="text-sm text-muted-foreground">mp4, webm, ogg or mov, up to {VIDEO_MAX_LABEL} each</span>
        <input
          type="file"
          multiple
          accept={VIDEO_ACCEPT}
          aria-label="Choose videos"
          className="sr-only"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            // Lets the same file be chosen again later.
            event.target.value = "";
          }}
        />
      </label>

      {items.length > 0 && (
        <>
          <div className="mb-2 mt-5 flex min-h-9 items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground" role="status">
              {added} of {items.length - rejected} added{failed > 0 && `, ${failed} failed`}{rejected > 0 && `, ${rejected} can't be added`}
            </p>
            <div className="flex gap-2">
              {failed > 1 && (
                <Button size="sm" variant="outline" onClick={() => retry()}>Retry all failed</Button>
              )}
              {added + rejected > 0 && (
                <Button size="sm" variant="ghost" onClick={clearFinished}>Clear finished</Button>
              )}
            </div>
          </div>
          <ul className="space-y-2">
            {items.map((item) => <UploadRow key={item.id} item={item} onRetry={() => retry(item.id)} />)}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            {isBusy
              ? "You can use the rest of the site while this runs. Keep this tab open."
              : added > 0 && "Edit a video in the Library to add performers, categories and a rating, or to choose a different thumbnail."}
          </p>
        </>
      )}
    </div>
  );
}
