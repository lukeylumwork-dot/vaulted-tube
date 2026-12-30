import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link, useLocation } from "react-router-dom";
import { FolderOpen, House, LogOut, Menu, Tag, Users, X } from "lucide-react";
import { ACCOUNT_LINKS } from "@/components/accountLinks";
import SettingsPanel from "@/components/SettingsPanel";
import { useSignOut } from "@/hooks/useSignOut";

const PLACES = [
  { to: "/", detail: "", icon: House, label: "Home" },
  { to: "/performers", detail: "/performer/", icon: Users, label: "Performers" },
  { to: "/tags", detail: "/tag/", icon: Tag, label: "Categories" },
  { to: "/collections", detail: "/collection/", icon: FolderOpen, label: "Collections" },
];

const itemClass = (isActive: boolean) =>
  `flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors focus-visible:-outline-offset-2 ${isActive ? "text-primary" : "text-muted-foreground"}`;

const menuItemClass = "flex h-11 w-full items-center gap-3 rounded-sm font-medium text-foreground transition-colors hover:text-primary";

/** Everything the profile menu and settings hold on wide screens, filling the phone. */
function PhoneMenu({ onClose }: { onClose: () => void }) {
  const signOut = useSignOut();
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className="fixed inset-0 z-50 overflow-y-auto bg-background px-4 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 md:hidden"
      >
        <div className="flex h-16 items-center justify-between">
          <DialogPrimitive.Title className="text-lg font-semibold tracking-tight">Menu</DialogPrimitive.Title>
          <DialogPrimitive.Close aria-label="Close menu" className="-mr-3 flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </DialogPrimitive.Close>
        </div>
        <nav aria-label="Your pages">
          {ACCOUNT_LINKS.map((item) => (
            <Link key={item.to} to={item.to} onClick={onClose} className={menuItemClass}>
              <item.icon aria-hidden="true" className="h-5 w-5 text-muted-foreground" /> {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-4">
          <SettingsPanel />
        </div>
        <button type="button" onClick={() => void signOut()} className={`${menuItemClass} mt-4`}>
          <LogOut aria-hidden="true" className="h-5 w-5 text-muted-foreground" /> Sign out
        </button>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** The bar along the bottom of a phone. */
export default function PhoneBar() {
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav aria-label="Main" className="dark fixed inset-x-0 bottom-0 z-40 flex border-t bg-background pb-[env(safe-area-inset-bottom)] text-foreground md:hidden">
      {PLACES.map((place) => {
        const isActive = pathname === place.to || (place.detail !== "" && pathname.startsWith(place.detail));
        return (
          <Link key={place.to} to={place.to} aria-current={isActive ? "page" : undefined} className={itemClass(isActive)}>
            <place.icon aria-hidden="true" className="h-5 w-5" />
            {place.label}
          </Link>
        );
      })}
      <DialogPrimitive.Root open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DialogPrimitive.Trigger className={itemClass(ACCOUNT_LINKS.some((item) => pathname.startsWith(item.to)))}>
          <Menu aria-hidden="true" className="h-5 w-5" />
          Menu
        </DialogPrimitive.Trigger>
        <PhoneMenu onClose={() => setIsMenuOpen(false)} />
      </DialogPrimitive.Root>
    </nav>
  );
}
