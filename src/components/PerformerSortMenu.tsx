import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type PerformerSort = "items-desc" | "items-asc" | "a-z" | "z-a";

const LABELS: Record<PerformerSort, string> = {
  "items-desc": "Most items",
  "items-asc": "Fewest items",
  "a-z": "A to Z",
  "z-a": "Z to A",
};

export default function PerformerSortMenu({ value, onChange }: { value: PerformerSort; onChange: (sort: PerformerSort) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="group text-muted-foreground">
          {LABELS[value]}
          <ChevronDown className="transition-transform group-data-[state=open]:rotate-180" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as PerformerSort)}>
          {(Object.keys(LABELS) as PerformerSort[]).map((sort) => (
            <DropdownMenuRadioItem key={sort} value={sort} className="data-[state=checked]:text-primary">{LABELS[sort]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
