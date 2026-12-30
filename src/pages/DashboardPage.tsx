import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCatalog } from "@/context/CatalogContext";
import { Video } from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Clapperboard, Plus, Edit2, Files, Save, Trash2, X } from "lucide-react";
import { CatalogError, CatalogLoading, StateMessage } from "@/components/CatalogStates";
import FramePicker from "@/components/FramePicker";
import ManageItems from "@/components/ManageItems";
import MissingDetails from "@/components/MissingDetails";
import PickerField from "@/components/PickerField";
import VideoCard from "@/components/VideoCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { randomPlaceholderColor } from "@/lib/colors";
import { uploadThumbnailForVideo } from "@/lib/thumbnailStorage";
import { readVideoDuration } from "@/lib/videoFileInfo";
import { makeThumbnail } from "@/lib/videoFrames";
import { uploadVideoFileInChunks, VIDEO_ACCEPT, VIDEO_MAX_LABEL, videoRejectionReason } from "@/lib/videoStorage";

const toMinutes = (seconds: number) => String(Math.round(seconds / 6) / 10);

export default function DashboardPage() {
  const { videos, performers, tags, collections, loading, error, reload, addVideo, updateVideo, removeVideo, addPerformer, addTag, addCollection } = useCatalog();
  const { toast } = useToast();
  const [mode, setMode] = useState<"list" | "add" | "edit">("list");
  const [tab, setTab] = useState("videos");
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  /** 0 to 1 while a video file uploads, null otherwise. */
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const isUploadingVideo = videoProgress !== null;
  const videoUpload = useRef<AbortController | null>(null);
  const [form, setForm] = useState({
    title: "", performers: [] as string[], tags: [] as string[],
    duration: "", rating: "3", notes: "", collections: [] as string[],
    videoUrl: "", videoStoragePath: "", thumbnailUrl: "", thumbnailStoragePath: "",
  });

  // Closing the form or leaving the page stops its upload, so a slow file can't land on another video.
  const stopVideoUpload = () => {
    videoUpload.current?.abort();
    videoUpload.current = null;
    setVideoProgress(null);
    setIsUploadingThumbnail(false);
  };
  useEffect(() => () => videoUpload.current?.abort(), []);

  const resetForm = () => {
    stopVideoUpload();
    setForm({ title: "", performers: [], tags: [], duration: "", rating: "3", notes: "", collections: [], videoUrl: "", videoStoragePath: "", thumbnailUrl: "", thumbnailStoragePath: "" });
    setEditingVideo(null);
    setMode("list");
  };

  const startEdit = (v: Video) => {
    setEditingVideo(v);
    setForm({
      title: v.title,
      performers: v.performers,
      tags: v.tags,
      duration: toMinutes(v.duration),
      rating: String(v.rating),
      notes: v.notes,
      collections: v.collections,
      videoUrl: v.videoUrl ?? "",
      videoStoragePath: v.videoStoragePath ?? "",
      thumbnailUrl: v.thumbnailUrl ?? "",
      thumbnailStoragePath: v.thumbnailStoragePath ?? "",
    });
    setMode("edit");
  };

  // The pencil on a video's page leads here with the video to edit.
  const location = useLocation();
  const navigate = useNavigate();
  const requestedId = (location.state as { editVideo?: string } | null)?.editVideo;
  useEffect(() => {
    if (!requestedId || loading) return;
    const requested = videos.find((video) => video.id === requestedId);
    if (requested) startEdit(requested);
    // Used once, so Back or a reload doesn't open the form again.
    navigate(".", { replace: true, state: null });
  }, [requestedId, loading, videos, navigate]);

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }

    const videoData: Video = {
      id: editingVideo?.id || crypto.randomUUID(),
      title: form.title,
      performers: form.performers,
      tags: form.tags,
      dateAdded: editingVideo?.dateAdded || new Date().toISOString().split("T")[0],
      // Keep the exact seconds unless the minutes were edited.
      duration: editingVideo && form.duration === toMinutes(editingVideo.duration)
        ? editingVideo.duration
        : Math.round((parseFloat(form.duration) || 0) * 60),
      rating: parseInt(form.rating) || 3,
      notes: form.notes,
      isFavorite: editingVideo?.isFavorite || false,
      collections: form.collections,
      watchLaterAt: editingVideo?.watchLaterAt,
      lastWatchedAt: editingVideo?.lastWatchedAt,
      thumbnailColor: editingVideo?.thumbnailColor || randomPlaceholderColor(),
      videoUrl: form.videoUrl.trim() || undefined,
      videoStoragePath: form.videoStoragePath.trim() || undefined,
      thumbnailUrl: form.thumbnailUrl.trim() || undefined,
      thumbnailStoragePath: form.thumbnailStoragePath.trim() || undefined,
    };

    setIsSaving(true);
    try {
      if (mode === "edit") {
        await updateVideo(videoData);
        toast({ title: "Video updated", description: "Changes were saved successfully." });
      } else {
        await addVideo(videoData);
        toast({ title: "Video added" });
      }
      resetForm();
    } catch (saveError) {
      const description = saveError instanceof Error ? saveError.message : "Unable to save changes.";
      toast({ title: "Save failed", description, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };


  const handleDelete = async () => {
    if (!editingVideo) return;
    setIsDeleting(true);
    try {
      const { filesRemoved } = await removeVideo(editingVideo);
      toast({
        title: "Video deleted",
        description: filesRemoved ? undefined : "Its uploaded file could not be removed from storage.",
      });
      resetForm();
    } catch (deleteError) {
      const description = deleteError instanceof Error ? deleteError.message : "Unable to delete this video.";
      toast({ title: "Delete failed", description, variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleVideoFileUpload = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    const upload = new AbortController();
    const videoId = editingVideo?.id || crypto.randomUUID();
    videoUpload.current?.abort();
    try {
      const rejected = videoRejectionReason(file);
      if (rejected) throw new Error(rejected);
      videoUpload.current = upload;
      setVideoProgress(0);
      const length = readVideoDuration(file, upload.signal).catch(() => null);
      const uploaded = await uploadVideoFileInChunks(videoId, file, {
        state: {},
        onProgress: (fraction) => { if (!upload.signal.aborted) setVideoProgress(fraction); },
        signal: upload.signal,
      });
      const seconds = await length;
      if (upload.signal.aborted) return;
      setForm((prev) => ({
        ...prev,
        videoStoragePath: uploaded.path,
        videoUrl: "",
        // Two decimals are enough to keep the exact seconds.
        duration: seconds && !parseFloat(prev.duration) ? String(Math.round(seconds / 0.6) / 100) : prev.duration,
      }));
      toast({ title: "Video uploaded", description: "The hosted file will be used for playback." });
      setVideoProgress(null);
      if (!form.thumbnailUrl.trim() && !form.thumbnailStoragePath) await addAutomaticThumbnail(videoId, file, upload.signal);
    } catch (error) {
      if (upload.signal.aborted) return;
      // Lets the same file be chosen again.
      input.value = "";
      const description = error instanceof Error ? error.message : "Unable to upload video.";
      toast({ title: "Upload failed", description, variant: "destructive" });
    } finally {
      if (videoUpload.current === upload) {
        videoUpload.current = null;
        setVideoProgress(null);
      }
    }
  };

  /** Fills an empty thumbnail from the video. Never replaces one chosen in the meantime. */
  const addAutomaticThumbnail = async (videoId: string, file: File, signal: AbortSignal) => {
    setIsUploadingThumbnail(true);
    try {
      const { path } = await uploadThumbnailForVideo(videoId, await makeThumbnail(file, signal));
      if (signal.aborted) return;
      setForm((prev) => (prev.thumbnailUrl.trim() || prev.thumbnailStoragePath ? prev : { ...prev, thumbnailStoragePath: path }));
    } catch {
      if (!signal.aborted) toast({ title: "No thumbnail could be made", description: "You can upload a thumbnail image instead." });
    } finally {
      if (!signal.aborted) setIsUploadingThumbnail(false);
    }
  };

  const handleThumbnailUpload = async (file: File | null) => {
    if (!file) return;
    const baseId = editingVideo?.id || crypto.randomUUID();
    setIsUploadingThumbnail(true);
    try {
      const uploaded = await uploadThumbnailForVideo(baseId, file);
      setForm((prev) => ({ ...prev, thumbnailUrl: "", thumbnailStoragePath: uploaded.path }));
      toast({ title: "Thumbnail uploaded", description: `Press ${mode === "edit" ? "Update" : "Add video"} to save it.` });
    } catch (error) {
      const description = error instanceof Error ? error.message : "Unable to upload thumbnail.";
      toast({ title: "Upload failed", description, variant: "destructive" });
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  const toggleArrayItem = (field: "performers" | "tags" | "collections", item: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(item) ? prev[field].filter((i) => i !== item) : [...prev[field], item],
    }));
  };

  if (mode === "list") {
    if (loading) return <CatalogLoading />;
    if (error) return <CatalogError onRetry={() => void reload()} />;

    return (
      <div className="animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mb-4">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Library</h1>
          {tab === "videos" && (
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/dashboard/upload"><Files className="h-4 w-4" /> Add several videos</Link>
              </Button>
              <Button size="sm" onClick={() => setMode("add")}>
                <Plus className="h-4 w-4" /> Add video
              </Button>
            </div>
          )}
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4 h-auto w-full justify-start gap-5 rounded-none border-b bg-transparent p-0">
            {[["videos", "Videos"], ["performers", "Performers"], ["tags", "Categories"], ["collections", "Collections"]].map(([value, label]) => (
              <TabsTrigger key={value} value={value} className="-mb-px h-11 rounded-none border-b-2 border-transparent px-0 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none">{label}</TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="videos">
            <MissingDetails />
            {videos.length === 0 && (
              <StateMessage icon={Clapperboard} title="No videos yet">
                <Button asChild><Link to="/dashboard/upload">Add videos</Link></Button>
              </StateMessage>
            )}
            <div className="media-grid">
              {videos.map((v) => (
                <div key={v.id} className="relative group">
                  <VideoCard video={v} />
                  <button
                    onClick={(e) => { e.preventDefault(); startEdit(v); }}
                    aria-label={`Edit ${v.title}`}
                    data-testid={`edit-video-${v.id}`}
                    className="dark absolute left-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-background/70 text-foreground opacity-0 transition hover:bg-background hover:text-primary focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="performers"><ManageItems kind="performer" items={performers} /></TabsContent>
          <TabsContent value="tags"><ManageItems kind="tag" items={tags} /></TabsContent>
          <TabsContent value="collections"><ManageItems kind="collection" items={collections} /></TabsContent>
        </Tabs>
      </div>
    );
  }

  // Add/Edit form
  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {mode === "edit" ? "Edit video" : "Add video"}
        </h1>
        <Button variant="ghost" size="sm" aria-label="Close" onClick={resetForm}><X className="h-4 w-4" /></Button>
      </div>

      <div className="space-y-5 rounded-lg border bg-card p-4 sm:p-6">
        <div>
          <label className="mb-1 block font-medium text-foreground">Title *</label>
          <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="bg-secondary h-10" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block font-medium text-foreground">Duration (min)</label>
            <Input type="number" min="0" step="any" value={form.duration} onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))} className="bg-secondary h-10" />
          </div>
          <div>
            <label className="mb-1 block font-medium text-foreground">Rating (1-5)</label>
            <Input type="number" min="1" max="5" value={form.rating} onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))} className="bg-secondary h-10" />
          </div>
        </div>

        <PickerField label="Performers" kind="performer" items={performers} selected={form.performers} onToggle={(id) => toggleArrayItem("performers", id)} onCreate={addPerformer} />
        <PickerField label="Categories" kind="tag" items={tags} selected={form.tags} onToggle={(id) => toggleArrayItem("tags", id)} onCreate={addTag} />
        <PickerField label="Collections" kind="collection" items={collections} selected={form.collections} onToggle={(id) => toggleArrayItem("collections", id)} onCreate={addCollection} />

        <div>
          <label className="mb-1 block font-medium text-foreground">Video</label>
          <Input value={form.videoUrl} onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))} placeholder="External URL (https://example.com/video.mp4) — or upload below" className="bg-secondary h-10" />
          <div className="mt-2">
            <label htmlFor="video-file" className="text-xs text-muted-foreground block mb-1">Upload video file (mp4/webm/ogg/mov, up to {VIDEO_MAX_LABEL})</label>
            <Input id="video-file" type="file" accept={VIDEO_ACCEPT} disabled={isUploadingVideo || isUploadingThumbnail} onChange={(e) => void handleVideoFileUpload(e.target)} className="bg-secondary" />
          </div>
          {form.videoStoragePath ? <p className="text-xs text-muted-foreground mt-1">Hosted file: {form.videoStoragePath}{form.videoUrl.trim() ? " (external URL takes precedence)" : ""}</p> : null}
        </div>

        <div>
          <label className="mb-1 block font-medium text-foreground">Thumbnail</label>
          <FramePicker
            media={{
              videoUrl: form.videoUrl.trim() || undefined,
              videoStoragePath: form.videoStoragePath || undefined,
              thumbnailUrl: form.thumbnailUrl.trim() || undefined,
              thumbnailStoragePath: form.thumbnailStoragePath || undefined,
            }}
            disabled={isUploadingThumbnail}
            onPick={(picture) => void handleThumbnailUpload(picture)}
          />
          <Input value={form.thumbnailUrl} onChange={(e) => setForm((p) => ({ ...p, thumbnailUrl: e.target.value }))} aria-label="Thumbnail URL" placeholder="https://... or upload below" className="bg-secondary h-10" />
          <div className="mt-2">
            <label className="text-xs text-muted-foreground block mb-1">Upload thumbnail image (jpg/png/webp)</label>
            <Input type="file" accept="image/png,image/jpeg,image/webp" disabled={isUploadingThumbnail} onChange={(e) => void handleThumbnailUpload(e.target.files?.[0] ?? null)} className="bg-secondary" />
          </div>
          {form.thumbnailStoragePath ? <p className="text-xs text-muted-foreground mt-1">Hosted file: {form.thumbnailStoragePath}{form.thumbnailUrl.trim() ? " (external URL takes precedence)" : ""}</p> : null}
        </div>

        <div>
          <label className="mb-1 block font-medium text-foreground">Notes</label>
          <Textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="bg-secondary" rows={2} />
        </div>

        <Button onClick={() => void handleSave()} disabled={isSaving || isDeleting || isUploadingVideo || isUploadingThumbnail} className="w-full">
          <Save className="h-4 w-4" /> {isSaving ? "Saving..." : isUploadingVideo ? `Uploading video... ${Math.floor(videoProgress * 100)}%` : isUploadingThumbnail ? "Adding thumbnail..." : mode === "edit" ? "Update" : "Add video"}
        </Button>

        {editingVideo && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" disabled={isSaving || isDeleting} className="w-full text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4" /> {isDeleting ? "Deleting..." : "Delete video"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete "{editingVideo.title}"?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes the video, its details and any files you uploaded for it. You can't undo this.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => void handleDelete()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
