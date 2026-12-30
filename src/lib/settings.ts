import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export const IDLE_CHOICES = [0, 5, 15, 30, 60];

/** Icons a preferred content button can use. See `ContentIcon`. */
export const CONTENT_ICONS = ["venus-mars", "venus-double", "mars-double", "all-genders"] as const;
export type ContentIconName = (typeof CONTENT_ICONS)[number];

export interface ContentOption {
  /** The tag whose videos this button prefers. Its name is the button's label. */
  tagId: string;
  icon?: ContentIconName;
}

export interface Settings {
  theme: "dark" | "light";
  blurCovers: boolean;
  coverSize: "small" | "large";
  /** Minutes without activity before signing out. 0 means never. */
  idleMinutes: number;
  /** The chosen preferred content button, or null for everything. */
  preferredTag: string | null;
  /** The owner's own buttons and wording. They live in the database, never in the code. */
  contentOptions: ContentOption[];
  performersLabel: string;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "dark",
  blurCovers: false,
  coverSize: "small",
  idleMinutes: 0,
  preferredTag: null,
  contentOptions: [],
  performersLabel: "Performers",
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const parseOption = (value: unknown): ContentOption[] => {
  if (!isRecord(value) || typeof value.tagId !== "string") return [];
  return [{ tagId: value.tagId, icon: CONTENT_ICONS.find((icon) => icon === value.icon) }];
};

/** Reads stored settings, falling back to the default for anything missing or not understood. */
export function parseSettings(stored: unknown): Settings {
  const raw = isRecord(stored) ? stored : {};
  const contentOptions = Array.isArray(raw.contentOptions) ? raw.contentOptions.flatMap(parseOption) : [];
  return {
    theme: raw.theme === "light" ? "light" : "dark",
    blurCovers: raw.blurCovers === true,
    coverSize: raw.coverSize === "large" ? "large" : "small",
    idleMinutes: IDLE_CHOICES.find((minutes) => minutes === raw.idleMinutes) ?? 0,
    preferredTag: contentOptions.find((option) => option.tagId === raw.preferredTag)?.tagId ?? null,
    contentOptions,
    performersLabel: (typeof raw.performersLabel === "string" && raw.performersLabel.trim()) || DEFAULT_SETTINGS.performersLabel,
  };
}

export interface StoredProfile {
  displayName: string;
  /** Undefined until something has been saved. */
  settings?: unknown;
}

const fetchRow = async () => {
  const { data, error } = await supabase.from("user_preferences").select("*").limit(1).maybeSingle();
  if (error) throw error;
  return data;
};

export async function fetchProfile(): Promise<StoredProfile> {
  const row = await fetchRow();
  return { displayName: row?.display_name ?? "", settings: row?.settings };
}

/**
 * Saves only what changed on top of what is stored now, so another tab or
 * device with older settings can't undo the rest.
 */
export async function saveProfile({ displayName, settings }: { displayName?: string; settings?: Partial<Settings> }) {
  const row = await fetchRow();
  const changes = {
    ...(displayName !== undefined && { display_name: displayName }),
    ...(settings && { settings: { ...(isRecord(row?.settings) ? row.settings : {}), ...settings } as unknown as Json }),
  };
  const { data, error } = row
    ? await supabase.from("user_preferences").update({ ...changes, updated_at: new Date().toISOString() }).eq("id", row.id).select("id")
    // The name is set here because the column's own default is a made-up one.
    : await supabase.from("user_preferences").insert({ display_name: "", ...changes }).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Your settings could not be saved.");
}
