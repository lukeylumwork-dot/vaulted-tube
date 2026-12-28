import { useState } from "react";
import { Edit2, Merge, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalog } from "@/context/CatalogContext";
import { useToast } from "@/hooks/use-toast";
import { VIDEO_FIELD, type ItemKind } from "@/types";

interface Item { id: string; name: string }

// What goes for good along with the name, so the warnings can say so.
const LOST_DETAILS = { performer: "any notes on that profile", tag: "", collection: "its description" };

const countLabel = (count: number) => `${count} ${count === 1 ? "video" : "videos"}`;

/** Rename, merge and delete the performers, tags or collections in the catalog. */
export default function ManageItems({ kind, items }: { kind: ItemKind; items: Item[] }) {
  const { videos, renameCatalogItem, mergeCatalogItems, removeCatalogItem } = useCatalog();
  const { toast } = useToast();
  const [renaming, setRenaming] = useState<Item | null>(null);
  const [newName, setNewName] = useState("");
  // Kept while the dialog fades out, so its text doesn't change as it closes.
  const [dialog, setDialog] = useState<{ action: "merge" | "delete"; item: Item } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [targetId, setTargetId] = useState("");
  const [isBusy, setIsBusy] = useState(false);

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
      const description = error instanceof Error ? error.message : `Unable to ${action} this ${kind}.`;
      toast({ title: `Could not ${action} ${kind}`, description, variant: "destructive" });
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
      toast({ title: "Name already used", description: `There is already a ${kind} called "${taken.name}". Use merge to combine them.`, variant: "destructive" });
      return;
    }
    if (await run("rename", () => renameCatalogItem(kind, renaming.id, name), `Renamed to "${name}"`)) setRenaming(null);
  };

  const openDialog = (action: "merge" | "delete", item: Item) => {
    setTargetId("");
    setDialog({ action, item });
    setDialogOpen(true);
  };

  const handleConfirm = () => {
    if (!dialog) return;
    const { action, item } = dialog;
    if (action === "delete") void run("delete", () => removeCatalogItem(kind, item.id), `Deleted "${item.name}"`);
    else if (target) void run("merge", () => mergeCatalogItems(kind, item.id, target.id), `Merged "${item.name}" into "${target.name}"`);
  };

  const dialogText = () => {
    if (!dialog) return "";
    const { action, item } = dialog;
    const count = videoCount(item.id);
    const lost = LOST_DETAILS[kind];
    if (action === "delete") {
      const effect = count ? `${countLabel(count)} will lose this ${kind}. The videos themselves are kept.` : `No videos use this ${kind}.`;
      return `${effect}${lost && ` This also deletes ${lost}.`} You can't undo this.`;
    }
    if (!target) return `Choose the ${kind} to keep. "${item.name}" will be folded into it.`;
    return `${countLabel(count)} will move to "${target.name}". "${item.name}" is then deleted${lost && `, along with ${lost}`}. You can't undo this.`;
  };

  if (!items.length) return <p className="py-10 text-center text-sm text-muted-foreground">No {kind}s yet.</p>;

  return (
    <>
      <ul className="max-w-2xl divide-y divide-border rounded-lg border border-border bg-card">
        {sorted.map((item) => (
          <li key={item.id} aria-label={item.name} className="flex items-center gap-2 px-3 py-1.5 min-h-10">
            {renaming?.id === item.id ? (
              <form className="flex flex-1 items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); void handleRename(); }}>
                <Input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") setRenaming(null); }}
                  aria-label={`New name for ${item.name}`}
                  disabled={isBusy}
                  className="bg-secondary h-7 text-xs"
                />
                <Button type="submit" size="sm" disabled={isBusy || !newName.trim()} className="h-7 text-xs">Save</Button>
                <Button type="button" variant="ghost" size="sm" disabled={isBusy} onClick={() => setRenaming(null)} className="h-7 text-xs">Cancel</Button>
              </form>
            ) : (
              <>
                <span className="flex-1 min-w-0 truncate text-sm text-foreground">{item.name}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap mr-1">{countLabel(videoCount(item.id))}</span>
                <Button variant="ghost" size="icon" disabled={isBusy} onClick={() => { setRenaming(item); setNewName(item.name); }} aria-label={`Rename ${item.name}`} title="Rename" className="h-7 w-7">
                  <Edit2 className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" disabled={isBusy || items.length < 2} onClick={() => openDialog("merge", item)} aria-label={`Merge ${item.name}`} title="Merge into another" className="h-7 w-7">
                  <Merge className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" disabled={isBusy} onClick={() => openDialog("delete", item)} aria-label={`Delete ${item.name}`} title="Delete" className="h-7 w-7 text-destructive hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>

      <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{dialog?.action === "merge" ? `Merge "${dialog.item.name}"` : `Delete "${dialog?.item.name}"?`}</AlertDialogTitle>
            <AlertDialogDescription>{dialogText()}</AlertDialogDescription>
          </AlertDialogHeader>
          {dialog?.action === "merge" && (
            <div>
              <label htmlFor="merge-target" className="text-xs font-medium text-foreground mb-1 block">Merge into</label>
              <select
                id="merge-target"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-secondary px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="" disabled>Choose a {kind}</option>
                {sorted.filter((item) => item.id !== dialog.item.id).map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} disabled={dialog?.action === "merge" && !target} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {dialog?.action === "merge" ? "Merge" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
