import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ITEM_NAMES, type ItemKind } from "@/types";

interface PickerFieldProps {
  label: string;
  kind: ItemKind;
  items: { id: string; name: string }[];
  selected: string[];
  onToggle: (id: string) => void;
  onCreate: (name: string) => Promise<{ id: string }>;
}

/** Pick existing items, or type a new name to create one and select it. */
export default function PickerField({ label, kind, items, selected, onToggle, onCreate }: PickerFieldProps) {
  const { toast } = useToast();
  const noun = ITEM_NAMES[kind].one;
  const [name, setName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const handleAdd = async () => {
    const newName = name.trim();
    if (!newName || isCreating) return;

    const existing = items.find((item) => item.name.toLowerCase() === newName.toLowerCase());
    if (existing) {
      if (!selected.includes(existing.id)) onToggle(existing.id);
      setName("");
      return;
    }

    setIsCreating(true);
    try {
      const created = await onCreate(newName);
      onToggle(created.id);
      setName("");
    } catch (error) {
      const description = error instanceof Error ? error.message : `Unable to add this ${noun}.`;
      toast({ title: `Could not add ${noun}`, description, variant: "destructive" });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div>
      <label className="mb-1 block font-medium text-foreground">{label}</label>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Toggle ${noun} ${item.name}`}
            data-testid={`${kind}-toggle-${item.id}`}
            aria-pressed={selected.includes(item.id)}
            onClick={() => onToggle(item.id)}
            className="rounded-sm"
          >
            <Badge
              variant={selected.includes(item.id) ? "default" : "outline"}
              className="cursor-pointer px-3 py-1.5 pointer-events-none"
            >
              {item.name}
            </Badge>
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 mt-2 max-w-xs">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void handleAdd();
            }
          }}
          placeholder={`New ${noun}`}
          aria-label={`New ${noun} name`}
          disabled={isCreating}
          className="bg-secondary h-9"
        />
        <Button type="button" variant="outline" size="sm" onClick={() => void handleAdd()} disabled={isCreating || !name.trim()} aria-label={`Add ${noun}`} className="shrink-0">
          <Plus className="h-4 w-4" /> {isCreating ? "Adding..." : "Add"}
        </Button>
      </div>
    </div>
  );
}
