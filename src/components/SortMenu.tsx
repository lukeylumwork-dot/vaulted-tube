import { ArrowDownUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Props<T extends string> {
  /** The choices, by their value. */
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export default function SortMenu<T extends string>({ options, value, onChange, className = "" }: Props<T>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" className={`shrink-0 ${className}`} aria-label={`Sort: ${options[value]}`}>
          <ArrowDownUp />
          {options[value]}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
          {(Object.keys(options) as T[]).map((option) => (
            <DropdownMenuRadioItem key={option} value={option} className="h-10 data-[state=checked]:text-primary">{options[option]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
