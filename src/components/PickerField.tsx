import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { ItemKind } from "@/types";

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
      const description = error instanceof Error ? error.message : `Unable to add this ${kind}.`;
      toast({ title: `Could not add ${kind}`, description, variant: "destructive" });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div>
      <label className="text-xs font-medium text-foreground mb-1 block">{label}</label>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Toggle ${kind} ${item.name}`}
            data-testid={`${kind}-toggle-${item.id}`}
            aria-pressed={selected.includes(item.id)}
            onClick={() => onToggle(item.id)}
            className="rounded-full"
          >
            <Badge
              variant={selected.includes(item.id) ? "default" : "outline"}
              className="cursor-pointer text-[10px] px-2 py-0.5 pointer-events-none"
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
          placeholder={`New ${kind}`}
          aria-label={`New ${kind} name`}
          disabled={isCreating}
          className="bg-secondary h-7 text-xs"
        />
        <Button type="button" variant="outline" size="sm" onClick={() => void handleAdd()} disabled={isCreating || !name.trim()} aria-label={`Add ${kind}`} className="h-7 text-xs shrink-0">
          <Plus className="h-3 w-3 mr-1" /> {isCreating ? "Adding..." : "Add"}
        </Button>
      </div>
    </div>
  );
}
