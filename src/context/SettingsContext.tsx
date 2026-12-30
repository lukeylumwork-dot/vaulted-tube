import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_SETTINGS, fetchProfile, parseSettings, saveProfile, type Settings } from "@/lib/settings";

const CACHE_KEY = "vaulted-settings";

interface SettingsContextType {
  settings: Settings;
  /** Empty until the owner gives one. */
  displayName: string;
  /** True while covers are hidden, including until the stored choice is known. */
  coversBlurred: boolean;
  updateSettings: (changes: Partial<Settings>) => void;
  saveDisplayName: (name: string) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType>({
  settings: DEFAULT_SETTINGS,
  displayName: "",
  coversBlurred: false,
  updateSettings: () => undefined,
  saveDisplayName: async () => undefined,
});

interface Profile { settings: Settings; displayName: string }

// Storage can be switched off in the browser. Settings then last until the page closes.
const readCache = (): Profile | null => {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as { settings?: unknown; displayName?: unknown } | null;
    return cached && { settings: parseSettings(cached.settings), displayName: typeof cached.displayName === "string" ? cached.displayName : "" };
  } catch {
    return null;
  }
};

const writeCache = (profile: Profile | null) => {
  try {
    if (profile) localStorage.setItem(CACHE_KEY, JSON.stringify(profile));
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    // Nothing to do: see readCache.
  }
};

/** The owner's settings. Kept on this device too, so the page opens in the right theme straight away. */
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [cached] = useState(readCache);
  const [profile, setProfile] = useState<Profile>(cached ?? { settings: DEFAULT_SETTINGS, displayName: "" });
  const [isKnown, setIsKnown] = useState(Boolean(cached));
  // A choice made while the stored settings are still loading must win over them.
  const changed = useRef<Partial<Settings>>({});
  const lastSave = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    let isMounted = true;
    fetchProfile()
      .then((stored) => {
        if (!isMounted) return;
        setProfile((current) => ({
          displayName: stored.displayName || current.displayName,
          settings: stored.settings === undefined ? current.settings : { ...parseSettings(stored.settings), ...changed.current },
        }));
      })
      // The device's copy, or the defaults, carry on.
      .catch(() => undefined)
      .finally(() => { if (isMounted) setIsKnown(true); });
    return () => { isMounted = false; };
  }, []);

  useEffect(() => { if (isKnown) writeCache(profile); }, [isKnown, profile]);

  // This unmounts on signing out, which leaves nothing personal on the sign-in screen or the device.
  useEffect(() => () => writeCache(null), []);

  const { theme, coverSize } = profile.settings;
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    root.dataset.covers = coverSize;
    return () => {
      root.classList.remove("light");
      delete root.dataset.covers;
    };
  }, [theme, coverSize]);

  const updateSettings = useCallback((changes: Partial<Settings>) => {
    changed.current = { ...changed.current, ...changes };
    setProfile((current) => ({ ...current, settings: { ...current.settings, ...changes } }));
    // One at a time, so quick presses are stored in the order they were made.
    lastSave.current = lastSave.current.then(() => saveProfile({ settings: changes })).catch(() => {
      toast({ title: "Saved on this device only", description: "Your account could not be reached, so other devices keep the old setting." });
    });
  }, [toast]);

  const saveDisplayName = useCallback(async (displayName: string) => {
    await saveProfile({ displayName });
    setProfile((current) => ({ ...current, displayName }));
  }, []);

  const value = useMemo(() => ({
    ...profile,
    coversBlurred: !isKnown || profile.settings.blurCovers,
    updateSettings,
    saveDisplayName,
  }), [isKnown, profile, saveDisplayName, updateSettings]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
