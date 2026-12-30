import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  return (words[0].charAt(0) + (words.length > 1 ? words[words.length - 1].charAt(0) : "")).toUpperCase();
};

export default function PerformerAvatar({ name, className = "", small = false }: { name: string; className?: string; small?: boolean }) {
  return (
    <Avatar aria-hidden="true" className={`border border-foreground/10 ${className}`}>
      <AvatarFallback className={`bg-accent font-black text-violet ${small ? "text-xs" : "text-2xl"}`}>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
