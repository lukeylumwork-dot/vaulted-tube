import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/toaster";
import { CatalogProvider } from "@/context/CatalogContext";
import DashboardPage from "@/pages/DashboardPage";
import type { Collection, Performer, Tag, Video } from "@/types";

const api = vi.hoisted(() => ({
  fetchCatalogData: vi.fn(),
  upsertVideo: vi.fn(),
  renameItem: vi.fn(),
  mergeItems: vi.fn(),
  deleteItem: vi.fn(),
}));

vi.mock("@/lib/catalogApi", () => ({ ...api, formatDuration: (seconds: number) => `${seconds}s` }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

const names = [["a", "Surf"], ["b", "Surfing"], ["c", "Unused"]] as const;
const performers: Performer[] = names.map(([id, name]) => ({ id, name, aliases: [], tags: [], notes: "", videoCount: 0, avatarColor: "red" }));
const tags: Tag[] = names.map(([id, name]) => ({ id, name, category: "Category", videoCount: 0 }));
const collections: Collection[] = names.map(([id, name]) => ({ id, name, description: "", videoIds: [], createdAt: "2026-01-01", coverColor: "red" }));

const video = (id: string, links: string[]): Video => ({
  id, title: `Video ${id}`, performers: links, tags: links, collections: links,
  dateAdded: "2026-01-01", duration: 60, rating: 3, notes: "", isFavorite: false, thumbnailColor: "red",
});
// "Surf" is on two videos, "Surfing" on two, and one video has both.
const videos = [video("v1", ["a"]), video("v2", ["a", "b"]), video("v3", ["b"])];

const kinds = [["performer", "Performers"], ["tag", "Tags"], ["collection", "Collections"]] as const;

const openTab = async (tab: string) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><CatalogProvider><Toaster /><DashboardPage /></CatalogProvider></MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.mouseDown(await screen.findByRole("tab", { name: new RegExp(`^${tab}`) }));
};

const row = (name: string) => screen.getByRole("listitem", { name });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const rename = (from: string, to: string) => {
  click(`Rename ${from}`);
  fireEvent.change(screen.getByLabelText(`New name for ${from}`), { target: { value: to } });
  click("Save");
};

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset());
  api.fetchCatalogData.mockResolvedValue({ videos, performers, tags, collections, userPreferences: null });
});

describe.each(kinds)("the %s list", (kind, tab) => {
  it("shows how many videos use each one", async () => {
    await openTab(tab);
    expect(within(row("Surf")).getByText("2 videos")).toBeInTheDocument();
    expect(within(row("Unused")).getByText("0 videos")).toBeInTheDocument();
  });

  it("renames with the spaces trimmed", async () => {
    await openTab(tab);
    rename("Surf", "  Big Wave ");
    expect(await screen.findByRole("listitem", { name: "Big Wave" })).toBeInTheDocument();
    expect(api.renameItem).toHaveBeenCalledWith(kind, "a", "Big Wave");
    expect(screen.queryByRole("listitem", { name: "Surf" })).not.toBeInTheDocument();
  });

  it("deletes only after a warning that counts the videos", async () => {
    await openTab(tab);
    click("Delete Surf");
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("2 videos");
    expect(api.deleteItem).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByRole("listitem", { name: "Surf" })).not.toBeInTheDocument());
    expect(api.deleteItem).toHaveBeenCalledWith(kind, "a");
    expect(within(row("Surfing")).getByText("2 videos")).toBeInTheDocument();
  });

  it("merges into the chosen one without counting a shared video twice", async () => {
    await openTab(tab);
    click("Merge Surf");
    const dialog = await screen.findByRole("alertdialog");
    const confirm = within(dialog).getByRole("button", { name: "Merge" });
    expect(confirm).toBeDisabled();
    expect(within(dialog).queryByRole("option", { name: "Surf" })).not.toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText("Merge into"), { target: { value: "b" } });
    expect(dialog).toHaveTextContent("2 videos");
    fireEvent.click(confirm);

    await waitFor(() => expect(within(row("Surfing")).getByText("3 videos")).toBeInTheDocument());
    expect(api.mergeItems).toHaveBeenCalledWith(kind, "a", "b");
    expect(screen.queryByRole("listitem", { name: "Surf" })).not.toBeInTheDocument();
  });
});

it.each([["Performers", "notes"], ["Collections", "description"]])("warns that %s lose their %s when merged or deleted", async (tab, lost) => {
  await openTab(tab);
  click("Delete Surf");
  expect(await screen.findByRole("alertdialog")).toHaveTextContent(lost);
  click("Cancel");
  click("Merge Surf");
  fireEvent.change(await screen.findByLabelText("Merge into"), { target: { value: "b" } });
  expect(screen.getByRole("alertdialog")).toHaveTextContent(lost);
});

describe("when something goes wrong", () => {
  it("won't rename to a name that is already taken", async () => {
    await openTab("Tags");
    rename("Surf", "surfing");
    expect(await screen.findByText(/already a tag called "Surfing"/)).toBeInTheDocument();
    expect(api.renameItem).not.toHaveBeenCalled();
  });

  it("lets you change only the capitals in a name", async () => {
    await openTab("Tags");
    rename("Surf", "SURF");
    expect(await screen.findByRole("listitem", { name: "SURF" })).toBeInTheDocument();
  });

  it("changes nothing when a delete is cancelled", async () => {
    await openTab("Tags");
    click("Delete Surf");
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(api.deleteItem).not.toHaveBeenCalled();
    expect(row("Surf")).toBeInTheDocument();
  });

  it.each([
    ["rename", api.renameItem, () => rename("Surf", "Big Wave")],
    ["delete", api.deleteItem, async () => {
      click("Delete Surf");
      fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    }],
    ["merge", api.mergeItems, async () => {
      click("Merge Surf");
      fireEvent.change(await screen.findByLabelText("Merge into"), { target: { value: "b" } });
      click("Merge");
    }],
  ] as const)("keeps the list as it was and says why when a %s fails", async (action, mock, act) => {
    // Toasts outlive a test, so each case needs its own message.
    mock.mockRejectedValue(new Error(`No permission to ${action}`));
    await openTab("Tags");
    await act();
    expect(await screen.findByText(`No permission to ${action}`)).toBeInTheDocument();
    await waitFor(() => expect(row("Surfing")).toHaveTextContent("2 videos"));
    expect(screen.getByRole("button", { name: "Delete Surfing" })).toBeEnabled();
  });

  it("saves a video with the merged tag, not the deleted one", async () => {
    await openTab("Tags");
    click("Merge Surf");
    fireEvent.change(await screen.findByLabelText("Merge into"), { target: { value: "b" } });
    click("Merge");
    await waitFor(() => expect(screen.queryByRole("listitem", { name: "Surf" })).not.toBeInTheDocument());

    fireEvent.mouseDown(screen.getByRole("tab", { name: /^Videos/ }));
    fireEvent.click(await screen.findByTestId("edit-video-v2"));
    fireEvent.click(screen.getByRole("button", { name: /update/i }));
    await waitFor(() => expect(api.upsertVideo).toHaveBeenCalled());
    expect((api.upsertVideo.mock.calls[0][0] as Video).tags).toEqual(["b"]);
  });
});
