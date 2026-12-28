import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/toaster";
import { CatalogProvider } from "@/context/CatalogContext";
import { collections, performers, tags, videos } from "@/data/mockData";
import DashboardPage from "@/pages/DashboardPage";
import type { Video } from "@/types";

const api = vi.hoisted(() => ({
  fetchCatalogData: vi.fn(),
  upsertVideo: vi.fn(),
  deleteVideo: vi.fn(),
  createPerformer: vi.fn(),
  createTag: vi.fn(),
  createCollection: vi.fn(),
}));

vi.mock("@/lib/catalogApi", () => ({ ...api, formatDuration: (seconds: number) => `${seconds}s` }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

const openEditForm = async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><CatalogProvider><Toaster /><DashboardPage /></CatalogProvider></MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByTestId("edit-video-v2"));
};

const addNew = (kind: string, name: string) => {
  fireEvent.change(screen.getByLabelText(`New ${kind} name`), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: `Add ${kind}` }));
};

const confirmDelete = async () => {
  fireEvent.click(screen.getByRole("button", { name: /delete video/i }));
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
};

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset());
  api.fetchCatalogData.mockResolvedValue({ videos, performers, tags, collections, userPreferences: null });
  api.upsertVideo.mockResolvedValue(undefined);
  api.deleteVideo.mockResolvedValue({ filesRemoved: true });
});

describe("adding performers, tags and collections", () => {
  it.each([
    ["performer", api.createPerformer, { ...performers[0], id: "new-id", name: "Brand New" }, "performers"],
    ["tag", api.createTag, { ...tags[0], id: "new-id", name: "Brand New" }, "tags"],
    ["collection", api.createCollection, { ...collections[0], id: "new-id", name: "Brand New" }, "collections"],
  ] as const)("creates a %s, selects it and saves it with the video", async (kind, create, created, field) => {
    create.mockResolvedValue(created);
    await openEditForm();
    addNew(kind, "  Brand New ");

    expect(await screen.findByTestId(`${kind}-toggle-new-id`)).toHaveAttribute("aria-pressed", "true");
    expect(create).toHaveBeenCalledWith("Brand New");

    fireEvent.click(screen.getByRole("button", { name: /update/i }));
    await waitFor(() => expect(api.upsertVideo).toHaveBeenCalled());
    expect((api.upsertVideo.mock.calls[0][0] as Video)[field]).toContain("new-id");
  });

  it("selects the existing item instead of creating a duplicate", async () => {
    await openEditForm();
    expect(screen.getByTestId("performer-toggle-p1")).toHaveAttribute("aria-pressed", "false");
    addNew("performer", "alex rivera");
    expect(screen.getByTestId("performer-toggle-p1")).toHaveAttribute("aria-pressed", "true");
    expect(api.createPerformer).not.toHaveBeenCalled();
  });

  it("keeps the typed name and shows why when adding fails", async () => {
    api.createTag.mockRejectedValue(new Error("Permission denied"));
    await openEditForm();
    addNew("tag", "Brand New");
    expect(await screen.findByText("Permission denied")).toBeInTheDocument();
    expect(screen.getByLabelText("New tag name")).toHaveValue("Brand New");
  });
});

describe("deleting a video", () => {
  it("deletes only after confirming, then drops it from the list", async () => {
    await openEditForm();
    await confirmDelete();
    await waitFor(() => expect(screen.getByText("Manage Catalog")).toBeInTheDocument());
    expect(api.deleteVideo).toHaveBeenCalledWith(expect.objectContaining({ id: "v2" }));
    expect(screen.queryByTestId("edit-video-v2")).not.toBeInTheDocument();
    expect(screen.getByTestId("edit-video-v1")).toBeInTheDocument();
  });

  it("does nothing when cancelled", async () => {
    await openEditForm();
    fireEvent.click(screen.getByRole("button", { name: /delete video/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(api.deleteVideo).not.toHaveBeenCalled();
    expect(screen.getByText("Edit Item")).toBeInTheDocument();
  });

  it("keeps the video and shows why when deleting fails", async () => {
    api.deleteVideo.mockRejectedValue(new Error("Permission denied"));
    await openEditForm();
    await confirmDelete();
    expect(await screen.findByText("Permission denied")).toBeInTheDocument();
    expect(screen.getByText("Edit Item")).toBeInTheDocument();
  });
});

describe("editing a video's length", () => {
  const saveWithMinutes = async (minutes?: string) => {
    api.fetchCatalogData.mockResolvedValue({
      videos: videos.map((v) => (v.id === "v2" ? { ...v, duration: 95 } : v)),
      performers, tags, collections, userPreferences: null,
    });
    await openEditForm();
    if (minutes) fireEvent.change(screen.getByDisplayValue("1.6"), { target: { value: minutes } });
    fireEvent.click(screen.getByRole("button", { name: /update/i }));
    await waitFor(() => expect(api.upsertVideo).toHaveBeenCalled());
    return (api.upsertVideo.mock.calls[0][0] as Video).duration;
  };

  it("keeps the exact seconds when the length isn't changed", async () => {
    expect(await saveWithMinutes()).toBe(95);
  });

  it("saves part minutes when it is changed", async () => {
    expect(await saveWithMinutes("2.5")).toBe(150);
  });
});
