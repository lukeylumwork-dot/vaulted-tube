import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "@/components/AppLayout";
import { Toaster } from "@/components/ui/toaster";
import { CatalogProvider } from "@/context/CatalogContext";
import { collections, performers, tags, videos } from "@/data/mockData";
import HomePage from "@/pages/HomePage";
import SavedVideosPage from "@/pages/SavedVideosPage";
import SearchPage from "@/pages/SearchPage";
import VideoDetailPage from "@/pages/VideoDetailPage";

const api = vi.hoisted(() => ({ fetchCatalogData: vi.fn(), upsertVideo: vi.fn(), saveWatchLater: vi.fn(), saveLastWatched: vi.fn(), clearWatchHistory: vi.fn() }));
vi.mock("@/lib/catalogApi", () => ({ ...api, formatDuration: (seconds: number) => `${seconds}s` }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: { id: "owner", email: "you@example.com" }, signOut: vi.fn() }) }));
window.scrollTo = vi.fn() as typeof window.scrollTo;

const open = (path = "/") => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={[path]}>
      <CatalogProvider>
        <Toaster />
        <AppLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/video/:id" element={<VideoDetailPage />} />
            <Route path="/watch-later" element={<SavedVideosPage list="watch-later" />} />
            <Route path="/history" element={<SavedVideosPage list="history" />} />
            <Route path="/performer/:id" element={<h1>Performer page</h1>} />
          </Routes>
        </AppLayout>
      </CatalogProvider>
    </MemoryRouter>
  </QueryClientProvider>,
);

const load = (changes: object = {}) => api.fetchCatalogData.mockResolvedValue({ videos, performers, tags, collections, ...changes });
const cardTitles = (region: HTMLElement) => within(region).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
const tabs = () => within(within(screen.getByRole("banner")).getByRole("navigation", { name: "Main" })).getAllByRole("link").map((link) => link.textContent);

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset().mockResolvedValue(undefined));
  load();
});

describe("Home", () => {
  it("shows real counts for performers, and its sort menu works", async () => {
    open();
    const row = await screen.findByRole("region", { name: "Performers" });
    expect(cardTitles(row)[0]).toBe("Alex Rivera");
    expect(within(row).getByRole("link", { name: /Alex Rivera/ })).toHaveTextContent("4 videos");

    fireEvent.keyDown(within(row).getByRole("button", { name: /Sort/ }), { key: "Enter" });
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Z to A" }));
    await waitFor(() => expect(cardTitles(row)[0]).toBe("Sam Taylor"));
  });

  it("links only to rows that are there", async () => {
    load({ videos: videos.map((video) => ({ ...video, isFavorite: false })) });
    open();
    await screen.findByRole("region", { name: "Recently added" });
    expect(tabs()).toEqual(["Featured", "Recently added", "Top rated", "Performers", "Categories", "Collections"]);
  });

  it("keeps to one list and an upload panel while there are only a few videos", async () => {
    load({ videos: videos.slice(0, 2) });
    open();
    expect(await screen.findByText("Add your next videos")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Recently added" })).not.toBeInTheDocument();
    expect(tabs()).toEqual(["Featured", "Performers", "Categories", "Collections"]);
  });

  it("invites a first upload when there is nothing yet", async () => {
    load({ videos: [] });
    open();
    expect(await screen.findByText("No videos yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Upload videos" })).toHaveAttribute("href", "/dashboard/upload");
  });

  it("narrows All videos to one category", async () => {
    open();
    const all = await screen.findByRole("region", { name: "All videos" });
    fireEvent.click(within(all).getByRole("button", { name: "Action" }));
    expect(cardTitles(all)).toEqual(["Neon Horizon", "Ember Falls", "Zero Point", "Iron Meridian"]);
  });
});

describe("the search box", () => {
  const box = () => screen.getByRole("combobox", { name: "Search" });
  const type = async (text: string) => {
    await screen.findByRole("region", { name: "All videos" });
    fireEvent.focus(box());
    fireEvent.change(box(), { target: { value: text } });
  };

  it("suggests performers and the videos they are in", async () => {
    open();
    await type("alex");
    expect(screen.getByRole("group", { name: "Performers" })).toHaveTextContent("Alex Rivera4 videos");
    expect(screen.getByRole("group", { name: "Videos with Alex Rivera" })).toHaveTextContent("Neon Horizon");
  });

  it("opens the suggestion picked with the arrow keys", async () => {
    open();
    await type("alex");
    fireEvent.keyDown(box(), { key: "ArrowDown" });
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Alex Rivera");
    fireEvent.submit(screen.getByRole("search"));
    expect(await screen.findByText("Performer page")).toBeInTheDocument();
    expect(box()).toHaveValue("");
  });

  it("goes to every result on Enter, and keeps the words there", async () => {
    open();
    await type("alex");
    fireEvent.submit(screen.getByRole("search"));
    expect(await screen.findByRole("heading", { name: "Search results" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent('5 results for "alex"');
    expect(box()).toHaveValue("alex");
  });

  it("closes on Escape and says when nothing matches", async () => {
    open();
    await type("zzz");
    expect(screen.getByText('Nothing matches "zzz".')).toBeInTheDocument();
    fireEvent.keyDown(box(), { key: "Escape" });
    expect(box()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Watch later and History", () => {
  it("adds a video to Watch later, and undoes it when saving fails", async () => {
    open("/video/v1");
    const button = await screen.findByRole("button", { name: "Watch later" });
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
    expect(api.saveWatchLater).toHaveBeenCalledWith("v1", expect.any(String));

    api.saveWatchLater.mockRejectedValueOnce(new Error("offline"));
    fireEvent.click(button);
    expect(await screen.findByText("Could not save that")).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-pressed", "true");
  });

  it("records a video once however often it is paused and played", async () => {
    load({ videos: [{ ...videos[0], videoUrl: "https://example.com/v.mp4" }] });
    open("/video/v1");
    const player = await screen.findByTestId("video-player");
    fireEvent.play(player);
    fireEvent.play(player);
    expect(api.saveLastWatched).toHaveBeenCalledTimes(1);
  });

  it("lists the latest first, and clears the list only after asking", async () => {
    load({ videos: [{ ...videos[0], lastWatchedAt: "2026-01-01T10:00:00Z" }, { ...videos[1], lastWatchedAt: "2026-01-02T10:00:00Z" }, videos[2]] });
    open("/history");
    await screen.findByRole("heading", { name: "History" });
    expect(cardTitles(screen.getByRole("main"))).toEqual(["The Quiet Room", "Neon Horizon"]);

    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    expect(api.clearWatchHistory).not.toHaveBeenCalled();
    fireEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Clear history" }));
    expect(await screen.findByText("Nothing watched yet")).toBeInTheDocument();
  });
});
