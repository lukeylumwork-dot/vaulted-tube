import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Edit2, FolderOpen, Merge, Tag, Trash2, Users } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StateMessage } from "@/components/CatalogStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalog } from "@/context/CatalogContext";
import { useToast } from "@/hooks/use-toast";
import { countItemVideos } from "@/lib/catalogApi";
import { videoCount as countLabel } from "@/lib/format";
import { ITEM_NAMES, VIDEO_FIELD, type ItemKind } from "@/types";

interface Item { id: string; name: string }

// What goes for good along with the name, so the warnings can say so.
const LOST_DETAILS = { performer: "any notes on that profile", tag: "", collection: "its description" };

const EMPTY_ICON = { performer: Users, tag: Tag, collection: FolderOpen };

/** Rename, merge and delete the performers, categories or collections in the library. */
export default function ManageItems({ kind, items }: { kind: ItemKind; items: Item[] }) {
  const { videos, renameCatalogItem, mergeCatalogItems, removeCatalogItem } = useCatalog();
  const { toast } = useToast();
  const noun = ITEM_NAMES[kind].one;
  const [renaming, setRenaming] = useState<Item | null>(null);
  const [newName, setNewName] = useState("");
  // Kept while the dialog fades out, so its text doesn't change as it closes.
  const [dialog, setDialog] = useState<{ action: "merge" | "delete"; item: Item } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [targetId, setTargetId] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  // Counted afresh each time a dialog opens, so the warning is never out of date.
  const { data: dialogCount, isFetching: isCounting, isError: countFailed } = useQuery({
    queryKey: ["item-video-count", kind, dialog?.item.id],
    queryFn: () => countItemVideos(kind, dialog?.item.id ?? ""),
    enabled: dialogOpen,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const isCounted = !isCounting && !countFailed && dialogCount !== undefined;

  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));
  const target = items.find((item) => item.id === targetId);
  const videoCount = (id: string) => videos.filter((video) => video[VIDEO_FIELD[kind]].includes(id)).length;

  const run = async (action: string, work: () => Promise<void>, success: string) => {
    setIsBusy(true);
    try {
      await work();
      toast({ title: success });
      return true;
    } catch (error) {
      const description = error instanceof Error ? error.message : `Unable to ${action} this ${noun}.`;
      toast({ title: `Could not ${action} ${noun}`, description, variant: "destructive" });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleRename = async () => {
    const name = newName.trim();
    if (!renaming || !name || isBusy) return;
    if (name === renaming.name) {
      setRenaming(null);
      return;
    }
    const taken = items.find((item) => item.id !== renaming.id && item.name.toLowerCase() === name.toLowerCase());
    if (taken) {
      toast({ title: "Name already used", description: `There is already a ${noun} called "${taken.name}". Use merge to combine them.`, variant: "destructive" });
      return;
    }
    if (await run("rename", () => renameCatalogItem(kind, renaming.id, name), `Renamed to "${name}"`)) setRenaming(null);
  };

  const openDialog = (action: "merge" | "delete", item: Item) => {
    setTargetId("");
    setDialog({ action, item });
    setDialogOpen(true);
  };

  // The dialog stays open until the change is saved, so no video can be edited
  // halfway through a merge.
  const handleConfirm = async () => {
    if (!dialog || isBusy) return;
    const { action, item } = dialog;
    if (action === "delete") await run("delete", () => removeCatalogItem(kind, item.id), `Deleted "${item.name}"`);
    else if (target) await run("merge", () => mergeCatalogItems(kind, item.id, target.id), `Merged "${item.name}" into "${target.name}"`);
    setDialogOpen(false);
  };

  const dialogText = () => {
    if (!dialog) return "";
    const { action, item } = dialog;
    const lost = LOST_DETAILS[kind];
    if (action === "merge" && !target) return `Choose the ${noun} to keep. "${item.name}" will be folded into it.`;
    if (countFailed && !isCounting) return `Could not count the videos using "${item.name}". Close this and try again.`;
    if (!isCounted) return `Counting the videos using "${item.name}"…`;
    const count = dialogCount;
    if (action === "delete") {
      const effect = count ? `${countLabel(count)} will lose this ${noun}. The videos themselves are kept.` : `No videos use this ${noun}.`;
      return `${effect}${lost && ` This also deletes ${lost}.`} You can't undo this.`;
    }
    return `${countLabel(count)} will move to "${target?.name}". "${item.name}" is then deleted${lost && `, along with ${lost}`}. You can't undo this.`;
  };

  if (!items.length) return <StateMessage icon={EMPTY_ICON[kind]} title={`No ${ITEM_NAMES[kind].many} yet`} text="Add one while editing a video." />;

  return (
    <>
      <ul className="max-w-2xl divide-y divide-border rounded-lg border border-border bg-card">
        {sorted.map((item) => (
          <li key={item.id} aria-label={item.name} className="flex items-center gap-1 pl-3 pr-1 py-1.5 min-h-12">
            {renaming?.id === item.id ? (
              <form className="flex flex-1 items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); void handleRename(); }}>
                <Input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") setRenaming(null); }}
                  aria-label={`New name for ${item.name}`}
                  disabled={isBusy}
                  className="bg-secondary h-9"
                />
                <Button type="submit" size="sm" disabled={isBusy || !newName.trim()}>Save</Button>
                <Button type="button" variant="ghost" size="sm" disabled={isBusy} onClick={() => setRenaming(null)}>Cancel</Button>
              </form>
            ) : (
              <>
                <span className="flex-1 min-w-0 break-words font-medium leading-tight text-foreground">{item.name}</span>
                <span className="whitespace-nowrap text-xs text-muted-foreground mr-1">{countLabel(videoCount(item.id))}</span>
                <Button variant="ghost" size="icon" disabled={isBusy} onClick={() => { setRenaming(item); setNewName(item.name); }} aria-label={`Rename ${item.name}`} title="Rename" className="h-9 w-9">
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" disabled={isBusy || items.length < 2} onClick={() => openDialog("merge", item)} aria-label={`Merge ${item.name}`} title="Merge into another" className="h-9 w-9">
                  <Merge className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" disabled={isBusy} onClick={() => openDialog("delete", item)} aria-label={`Delete ${item.name}`} title="Delete" className="h-9 w-9 text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>

      <AlertDialog open={dialogOpen} onOpenChange={(open) => { if (!isBusy) setDialogOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{dialog?.action === "merge" ? `Merge "${dialog.item.name}"` : `Delete "${dialog?.item.name}"?`}</AlertDialogTitle>
            <AlertDialogDescription>{dialogText()}</AlertDialogDescription>
          </AlertDialogHeader>
          {dialog?.action === "merge" && (
            <div>
              <label htmlFor="merge-target" className="mb-1 block font-medium text-foreground">Merge into</label>
              <select
                id="merge-target"
                value={targetId}
                disabled={isBusy}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full h-10 rounded-md border border-input bg-secondary px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="" disabled>Choose a {noun}</option>
                {sorted.filter((item) => item.id !== dialog.item.id).map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); void handleConfirm(); }}
              disabled={isBusy || !isCounted || (dialog?.action === "merge" && !target)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {dialog?.action === "merge" ? (isBusy ? "Merging..." : "Merge") : isBusy ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
