import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, Home, Users, Tag, FolderOpen, Settings } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import Wordmark from "@/components/art/Wordmark";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const { signOut } = useAuth();
  const { toast } = useToast();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };


  const handleLogout = async () => {
    setAuthBusy(true);
    try {
      await signOut();
      toast({ title: "Signed out" });
    } catch (error) {
      const description = error instanceof Error ? error.message : "Unable to sign out.";
      toast({ title: "Sign out failed", description, variant: "destructive" });
    } finally {
      setAuthBusy(false);
    }
  };

  const navItems = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/performers", icon: Users, label: "Performers" },
    { to: "/tags", icon: Tag, label: "Tags" },
    { to: "/collections", icon: FolderOpen, label: "Collections" },
    { to: "/dashboard", icon: Settings, label: "Manage" },
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 h-[var(--header-h)] bg-white">
        <div className="flex h-[calc(100%-8px)] flex-wrap items-center gap-x-3 px-3 sm:px-4 lg:flex-nowrap lg:gap-x-5">
          <Link to="/" className="shrink-0">
            <Wordmark className="h-7 w-auto lg:h-8" />
          </Link>

          <form onSubmit={handleSearch} className="min-w-0 flex-1 lg:max-w-md">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles, performers, tags..."
                aria-label="Search"
                className="h-9 pl-8 bg-secondary"
              />
            </div>
          </form>

          <Button variant="outline" size="sm" className="shrink-0 bg-white lg:order-last" onClick={() => void handleLogout()} disabled={authBusy}>
            Logout
          </Button>
          <nav className="flex w-full items-center justify-between gap-1 lg:ml-auto lg:w-auto">
            {navItems.map((item) => {
              const isActive = location.pathname === item.to || (item.to !== "/" && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex flex-1 flex-col items-center gap-0.5 rounded-md px-1 py-1 text-xs font-bold transition-colors sm:flex-row sm:justify-center sm:gap-1.5 sm:px-3 sm:py-2 lg:text-sm ${
                    isActive ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-secondary"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="checker" />
      </header>

      {/* Catalog notice */}
      <p className="px-4 py-1.5 text-center text-xs text-muted-foreground">
        Personal media vault — hosted &amp; linked videos with metadata. No explicit content.
      </p>

      <main className="px-4 py-4 max-w-[1800px] mx-auto animate-fade-in">
        {children}
      </main>
    </div>
  );
}
