import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SettingsPanel from "@/components/SettingsPanel";
import { Toaster } from "@/components/ui/toaster";
import { SettingsProvider } from "@/context/SettingsContext";
import { DEFAULT_SETTINGS, parseSettings, saveProfile } from "@/lib/settings";

const table = vi.hoisted(() => ({ row: null as Record<string, unknown> | null, fails: false, writes: [] as Record<string, unknown>[] }));

vi.mock("@/integrations/supabase/client", () => {
  const write = (values: Record<string, unknown>) => {
    table.writes.push(values);
    if (table.fails) return { data: null, error: new Error("offline") };
    table.row = { ...(table.row ?? { id: "row" }), ...values };
    return { data: [{ id: "row" }], error: null };
  };
  return {
    supabase: {
      from: () => ({
        select: () => ({ limit: () => ({ maybeSingle: async () => ({ data: table.row, error: null }) }) }),
        update: (values: Record<string, unknown>) => ({ eq: () => ({ select: async () => write(values) }) }),
        insert: (values: Record<string, unknown>) => ({ select: async () => write(values) }),
      }),
    },
  };
});

const tags = [{ id: "t1", name: "Action", category: "Genre", videoCount: 0 }, { id: "t2", name: "Drama", category: "Genre", videoCount: 0 }];
vi.mock("@/context/CatalogContext", () => ({ useCatalog: () => ({ tags }) }));

const contentOptions = [{ tagId: "t1" }, { tagId: "t2" }, { tagId: "deleted" }];

const open = async () => {
  const view = render(<><Toaster /><SettingsProvider><SettingsPanel /></SettingsProvider></>);
  await act(async () => undefined);
  return view;
};
const press = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await act(async () => undefined);
};

beforeEach(() => {
  Object.assign(table, { row: null, fails: false, writes: [] });
  localStorage.clear();
});

describe("reading stored settings", () => {
  it("falls back to the default for anything missing or not understood", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ theme: "pink", idleMinutes: 7, coverSize: 3, performersLabel: "  ", contentOptions: "x" })).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ theme: "light", idleMinutes: 15, blurCovers: true })).toMatchObject({ theme: "light", idleMinutes: 15, blurCovers: true });
  });

  it("ignores a preferred choice that is no longer one of the buttons", () => {
    expect(parseSettings({ preferredTag: "t9", contentOptions }).preferredTag).toBeNull();
    expect(parseSettings({ preferredTag: "t1", contentOptions }).preferredTag).toBe("t1");
  });
});

describe("saving settings", () => {
  it("keeps what another device stored", async () => {
    table.row = { id: "row", settings: { blurCovers: true, contentOptions } };
    await saveProfile({ settings: { theme: "light" } });
    expect(table.row.settings).toEqual({ blurCovers: true, contentOptions, theme: "light" });
  });
});

describe("the settings panel", () => {
  it("applies and stores the light theme and cover size", async () => {
    await open();
    await press("Light");
    await press("Large");
    expect(document.documentElement).toHaveClass("light");
    expect(document.documentElement.dataset.covers).toBe("large");
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
    expect(table.row?.settings).toMatchObject({ theme: "light", coverSize: "large" });
  });

  it("shows a preferred content button per known category, and turns off when pressed again", async () => {
    table.row = { id: "row", settings: { contentOptions } };
    await open();
    expect(screen.getByRole("group", { name: "Preferred content" }).querySelectorAll("button")).toHaveLength(2);
    await press("Drama");
    expect(table.row?.settings).toMatchObject({ preferredTag: "t2" });
    await press("Drama");
    expect(table.row?.settings).toMatchObject({ preferredTag: null });
  });

  it("leaves preferred content out until there are buttons for it", async () => {
    await open();
    expect(screen.queryByText("Preferred content")).not.toBeInTheDocument();
  });

  it("keeps the choice on this device and says so when it can't be stored", async () => {
    await open();
    table.fails = true;
    fireEvent.click(screen.getByRole("switch", { name: "Blur covers" }));
    expect(await screen.findByText("Saved on this device only")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Blur covers" })).toBeChecked();
    expect(localStorage.getItem("vaulted-settings")).toContain('"blurCovers":true');
  });

  it("leaves nothing behind after signing out", async () => {
    table.row = { id: "row", settings: { theme: "light" }, display_name: "Sam" };
    const { unmount } = await open();
    await waitFor(() => expect(localStorage.getItem("vaulted-settings")).toContain("Sam"));
    unmount();
    expect(localStorage.getItem("vaulted-settings")).toBeNull();
    expect(document.documentElement).not.toHaveClass("light");
  });
});
