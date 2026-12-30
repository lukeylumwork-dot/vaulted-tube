import { Link, useLocation } from "react-router-dom";
import { ChevronDown, Film, Image, Tv, Users } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useSettings } from "@/context/SettingsContext";
import { tabClass } from "@/lib/tabClass";

/** The last page link: everything in the library, by type. */
export default function AllMenu() {
  const { pathname } = useLocation();
  const { settings: { performersLabel } } = useSettings();
  const items = [
    { icon: Film, label: "Videos", to: "/videos" },
    { icon: Image, label: "Photos" },
    { icon: Users, label: performersLabel, to: "/performers" },
    { icon: Tv, label: "Channels" },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={`group flex items-center gap-1.5 ${tabClass(pathname === "/videos")} data-[state=open]:text-foreground`}>
        ALL <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" alignOffset={-16} className="w-[200px]">
        {items.map(({ icon: Icon, label, to }) => {
          const className = "h-11 cursor-pointer gap-3 px-3 font-medium [&_svg]:h-5 [&_svg]:w-5 [&_svg]:text-muted-foreground";
          return to ? (
            <DropdownMenuItem key={label} asChild className={className}>
              <Link to={to}><Icon aria-hidden="true" /> {label}</Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={label} disabled className={className}>
              <Icon aria-hidden="true" /> {label} <span className="ml-auto text-xs font-normal">Soon</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
