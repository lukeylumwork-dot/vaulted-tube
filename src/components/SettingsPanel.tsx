import { ChevronDown, EyeOff, Image, Moon, Sun, Timer } from "lucide-react";
import ContentIcon from "@/components/ContentIcon";
import { Switch } from "@/components/ui/switch";
import { useCatalog } from "@/context/CatalogContext";
import { useSettings } from "@/context/SettingsContext";
import { markActive } from "@/lib/idle";
import { IDLE_CHOICES, type Settings } from "@/lib/settings";

const idleLabel = (minutes: number) => (minutes === 0 ? "Never" : minutes === 60 ? "1 hour" : `${minutes} min`);

function Choice({ pressed, onPress, children }: { pressed: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onPress}
      className={`flex h-11 min-w-0 items-center justify-center gap-2 rounded-lg border px-2 font-medium transition-colors [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0 ${
        pressed ? "border-primary bg-secondary text-primary" : "border-input text-foreground hover:bg-secondary [&_svg]:text-muted-foreground"
      }`}
    >
      {children}
    </button>
  );
}

const headingClass = "mb-2 text-xs text-muted-foreground";

/** Every setting, for the drop-down on wide screens and the Menu on phones. */
export default function SettingsPanel() {
  const { tags } = useCatalog();
  const { settings, updateSettings } = useSettings();
  const options = settings.contentOptions.flatMap((option) => {
    const tag = tags.find((item) => item.id === option.tagId);
    return tag ? [{ ...option, name: tag.name }] : [];
  });
  const preferred = options.find((option) => option.tagId === settings.preferredTag);
  const sizes: [Settings["coverSize"], string][] = [["small", "Small"], ["large", "Large"]];

  return (
    <div className="space-y-5">
      {options.length > 0 && (
        <section role="group" aria-label="Preferred content">
          <h3 className={headingClass}>Preferred content</h3>
          <div className="grid grid-cols-2 gap-2">
            {options.map((option) => {
              const pressed = option.tagId === settings.preferredTag;
              return (
                <Choice key={option.tagId} pressed={pressed} onPress={() => updateSettings({ preferredTag: pressed ? null : option.tagId })}>
                  {option.icon && <ContentIcon name={option.icon} />}
                  <span className="truncate">{option.name}</span>
                </Choice>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {preferred ? "Home and Videos hide the others. Press it again to show everything." : "Pick one to hide the others from Home and Videos."}
          </p>
        </section>
      )}

      <section role="group" aria-label="Theme">
        <h3 className={headingClass}>Theme</h3>
        <div className="grid grid-cols-2 gap-2">
          <Choice pressed={settings.theme === "light"} onPress={() => updateSettings({ theme: "light" })}><Sun aria-hidden="true" /> Light</Choice>
          <Choice pressed={settings.theme === "dark"} onPress={() => updateSettings({ theme: "dark" })}><Moon aria-hidden="true" /> Dark</Choice>
        </div>
      </section>

      <section role="group" aria-label="Viewing and privacy">
        <h3 className={headingClass}>Viewing and privacy</h3>
        <label className="flex cursor-pointer items-center gap-3 py-1">
          <EyeOff aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-foreground">Blur covers</span>
            <span id="blur-covers-help" className="block text-xs text-muted-foreground">Covers stay blurred until you point at or tap one</span>
          </span>
          <Switch
            aria-label="Blur covers"
            aria-describedby="blur-covers-help"
            checked={settings.blurCovers}
            onCheckedChange={(blurCovers) => updateSettings({ blurCovers })}
          />
        </label>

        <div className="mt-3 flex items-center gap-3">
          <Image aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="flex-1 font-medium text-foreground">Cover size</span>
          <div role="group" aria-label="Cover size" className="flex rounded-lg border border-input p-0.5">
            {sizes.map(([size, label]) => (
              <button
                key={size}
                type="button"
                aria-pressed={settings.coverSize === size}
                onClick={() => updateSettings({ coverSize: size })}
                className={`h-10 rounded-[10px] px-3 text-xs font-medium transition-colors ${
                  settings.coverSize === size ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="relative mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-sm">
          <Timer aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span className="flex-1 font-medium text-foreground">Sign out when idle</span>
          <select
            value={settings.idleMinutes}
            onChange={(e) => {
              // Counting starts from this choice, not from whenever it was last on.
              markActive();
              updateSettings({ idleMinutes: Number(e.target.value) });
            }}
            className="h-11 cursor-pointer appearance-none rounded-sm bg-transparent pl-2 pr-7 text-right text-muted-foreground transition-colors hover:text-foreground [&>option]:bg-popover [&>option]:text-popover-foreground"
          >
            {IDLE_CHOICES.map((minutes) => <option key={minutes} value={minutes}>{idleLabel(minutes)}</option>)}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1 h-4 w-4 text-muted-foreground" />
        </label>
      </section>
    </div>
  );
}
