import { useRef } from "react";
import { Link } from "react-router-dom";
import { LogOut, Settings, User } from "lucide-react";
import { ACCOUNT_LINKS } from "@/components/accountLinks";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { useSignOut } from "@/hooks/useSignOut";

const itemClass = "h-11 cursor-pointer gap-3 px-3 font-medium [&_svg]:h-5 [&_svg]:w-5 [&_svg]:text-muted-foreground";

export default function ProfileMenu({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { user } = useAuth();
  const { displayName } = useSettings();
  const signOut = useSignOut();
  const openSettings = useRef(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-11 items-center gap-2 rounded-lg px-1.5 font-medium text-foreground transition-colors hover:text-primary data-[state=open]:text-primary">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary"><User aria-hidden="true" className="h-4 w-4" /></span>
        <span className="max-w-32 truncate">{displayName || "Profile"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-60"
        onCloseAutoFocus={(e) => {
          // Settings opens once this menu has let go of the focus, or it would close again at once.
          if (!openSettings.current) return;
          openSettings.current = false;
          e.preventDefault();
          onOpenSettings();
        }}
      >
        <DropdownMenuLabel className="px-3 py-2">
          <span className="block truncate">{displayName || "Profile"}</span>
          {user?.email && <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {ACCOUNT_LINKS.map((item) => (
          <DropdownMenuItem key={item.to} asChild className={itemClass}>
            <Link to={item.to}><item.icon aria-hidden="true" /> {item.label}</Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem className={itemClass} onSelect={() => { openSettings.current = true; }}>
          <Settings aria-hidden="true" /> Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={itemClass} onSelect={() => void signOut()}>
          <LogOut aria-hidden="true" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
