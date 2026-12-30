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
      <header className="sticky top-0 z-50 h-[var(--header-h)] border-b bg-background">
        <div className="mx-auto flex h-full max-w-[1800px] flex-wrap items-center gap-x-3 px-4 lg:flex-nowrap lg:gap-x-6">
          <Link to="/" className="shrink-0 rounded-sm">
            <Wordmark className="h-5 w-auto lg:h-6" />
          </Link>

          <form onSubmit={handleSearch} role="search" className="min-w-0 flex-1 lg:order-2 lg:ml-auto lg:max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                aria-label="Search"
                className="h-9 border-border bg-secondary pl-9"
              />
            </div>
          </form>

          <Button variant="ghost" size="sm" className="shrink-0 text-muted-foreground lg:order-last" onClick={() => void handleLogout()} disabled={authBusy}>
            Logout
          </Button>
          <nav aria-label="Main" className="flex w-full items-center gap-1 lg:w-auto">
            {navItems.map((item) => {
              const isActive = location.pathname === item.to || (item.to !== "/" && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-xs font-medium transition-colors sm:flex-row sm:gap-2 lg:h-9 lg:px-3 lg:text-sm ${
                    isActive ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1800px] animate-fade-in px-4 pb-12 pt-4">
        {children}
      </main>
    </div>
  );
}
