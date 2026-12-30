import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Plus, Settings, Upload } from "lucide-react";
import Wordmark from "@/components/art/Wordmark";
import PhoneBar from "@/components/PhoneBar";
import ProfileMenu from "@/components/ProfileMenu";
import ScrollManager from "@/components/ScrollManager";
import SearchBox from "@/components/SearchBox";
import SectionTabs from "@/components/SectionTabs";
import SettingsPanel from "@/components/SettingsPanel";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSettings } from "@/context/SettingsContext";

const iconButton = "h-11 w-11 [&_svg]:size-5";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { settings: { blurCovers }, updateSettings } = useSettings();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <ScrollManager />
      {/* Always dark, so the yellow logo can be read in the light theme too */}
      <header className="dark sticky top-0 z-50 border-b bg-background pt-[env(safe-area-inset-top)] text-foreground md:h-[var(--header-h)]">
        <div className="md:border-b">
          <div className="mx-auto flex max-w-[1800px] flex-wrap items-center px-[var(--page-x)] max-md:h-[calc(var(--header-h)-1px)] max-md:content-center max-md:gap-y-1 md:h-[63px] md:flex-nowrap md:gap-3">
            <Link to="/" className="shrink-0 rounded-sm md:mr-1 lg:mr-5">
              <Wordmark className="h-6 w-auto" />
            </Link>

            <div className="-mr-3 ml-auto flex md:hidden">
              <Button
                variant="ghost"
                size="icon"
                className={iconButton}
                aria-label="Blur covers"
                aria-pressed={blurCovers}
                onClick={() => updateSettings({ blurCovers: !blurCovers })}
              >
                {blurCovers ? <EyeOff className="text-primary" /> : <Eye />}
              </Button>
              <Button asChild variant="ghost" size="icon" className={iconButton}>
                <Link to="/dashboard/upload" aria-label="Upload"><Plus /></Link>
              </Button>
            </div>

            <SearchBox className="w-full md:w-auto md:min-w-0 md:flex-1" />

            <Button asChild variant="secondary" size="lg" className="shrink-0 px-4 max-md:hidden">
              <Link to="/dashboard/upload"><Upload /> Upload</Link>
            </Button>

            <div className="flex shrink-0 items-center gap-1 max-md:hidden lg:ml-6">
              <Popover open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className={iconButton} aria-label="Settings"><Settings /></Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  alignOffset={-60}
                  collisionPadding={16}
                  sideOffset={6}
                  aria-label="Settings"
                  className="max-h-[var(--radix-popover-content-available-height)] w-[340px] overflow-y-auto"
                >
                  <SettingsPanel />
                </PopoverContent>
              </Popover>
              <ProfileMenu onOpenSettings={() => setIsSettingsOpen(true)} />
            </div>
          </div>
        </div>
        <div className="max-md:hidden">
          <SectionTabs />
        </div>
      </header>

      <main className="mx-auto max-w-[1800px] animate-fade-in px-[var(--page-x)] pb-[calc(48px+var(--bottom-bar-h))] pt-6">
        {children}
      </main>
      <PhoneBar />
    </div>
  );
}
