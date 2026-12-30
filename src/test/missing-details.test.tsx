import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import MissingDetails from "@/components/MissingDetails";
import { CatalogProvider } from "@/context/CatalogContext";
import { videos } from "@/data/mockData";

const mocks = vi.hoisted(() => ({
  fetchCatalogData: vi.fn(),
  addMissingThumbnail: vi.fn(),
  addMissingDuration: vi.fn(),
  readVideoDuration: vi.fn(),
  makeThumbnail: vi.fn(),
  uploadThumbnailForVideo: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/catalogApi", () => ({ fetchCatalogData: mocks.fetchCatalogData, addMissingThumbnail: mocks.addMissingThumbnail, addMissingDuration: mocks.addMissingDuration }));
vi.mock("@/lib/videoFileInfo", () => ({ readVideoDuration: mocks.readVideoDuration }));
vi.mock("@/lib/signedUrl", () => ({ createSignedUrl: async (bucket: string, path: string) => `signed:${bucket}/${path}` }));
vi.mock("@/lib/thumbnailStorage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/thumbnailStorage")>()),
  uploadThumbnailForVideo: mocks.uploadThumbnailForVideo,
}));
vi.mock("@/lib/videoFrames", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/videoFrames")>()),
  makeThumbnail: mocks.makeThumbnail,
}));

const bare = { ...videos[0], videoUrl: undefined, videoStoragePath: undefined, thumbnailUrl: undefined, thumbnailStoragePath: undefined };
const library = [
  { ...bare, id: "stored", title: "Stored", videoStoragePath: "owner/a.mp4" },
  { ...bare, id: "linked", title: "Linked", videoUrl: "https://example.com/b.mp4" },
  { ...bare, id: "chosen", title: "Chosen", videoStoragePath: "owner/c.mp4", thumbnailStoragePath: "owner/c.jpg" },
  { ...bare, id: "chosen-link", title: "Chosen link", videoStoragePath: "owner/d.mp4", thumbnailUrl: "https://example.com/d.jpg" },
  { ...bare, id: "no-video", title: "No video" },
];

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.fetchCatalogData.mockResolvedValue({ videos: library, performers: [], tags: [], collections: [], userPreferences: null });
  mocks.makeThumbnail.mockResolvedValue(new File(["x"], "thumbnail.jpg"));
  mocks.uploadThumbnailForVideo.mockImplementation(async (id: string) => ({ path: `owner/${id}.jpg` }));
  mocks.addMissingThumbnail.mockResolvedValue(true);
  mocks.addMissingDuration.mockResolvedValue(true);
});

const renderButton = () => render(<CatalogProvider><MissingDetails /></CatalogProvider>);

it("does nothing until asked, then only fills videos without a thumbnail", async () => {
  const { container } = renderButton();
  const button = await screen.findByRole("button", { name: "Fill in missing thumbnails and lengths (2)" });
  expect(mocks.makeThumbnail).not.toHaveBeenCalled();

  fireEvent.click(button);
  await waitFor(() => expect(container).toBeEmptyDOMElement());
  expect(mocks.makeThumbnail.mock.calls.map(([source]) => source)).toEqual(["signed:videos/owner/a.mp4", "https://example.com/b.mp4"]);
  expect(mocks.addMissingThumbnail.mock.calls).toEqual([["stored", "owner/stored.jpg"], ["linked", "owner/linked.jpg"]]);
});

it("says which linked video blocks it, and carries on with the rest", async () => {
  mocks.makeThumbnail.mockImplementation(async (source: string) => {
    if (source.startsWith("https:")) throw new Error("blocked");
    return new File(["x"], "thumbnail.jpg");
  });
  renderButton();
  fireEvent.click(await screen.findByRole("button", { name: "Fill in missing thumbnails and lengths (2)" }));

  expect(await screen.findByRole("button", { name: "Fill in missing thumbnails and lengths (1)" })).toBeEnabled();
  expect(screen.getByRole("alert")).toHaveTextContent(/^Linked: The site this video is linked from doesn't allow/);
});

it("saves nothing more after the page is left", async () => {
  let finish!: (picture: File) => void;
  mocks.makeThumbnail.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const { unmount } = renderButton();
  fireEvent.click(await screen.findByRole("button", { name: "Fill in missing thumbnails and lengths (2)" }));
  await waitFor(() => expect(mocks.makeThumbnail).toHaveBeenCalled());
  unmount();
  finish(new File(["x"], "thumbnail.jpg"));
  await new Promise((resolve) => setTimeout(resolve));
  expect(mocks.addMissingThumbnail).not.toHaveBeenCalled();
  expect(mocks.makeThumbnail).toHaveBeenCalledTimes(1);
});

it("fills in a length of 0 and keeps the thumbnail that is there", async () => {
  mocks.fetchCatalogData.mockResolvedValue({ videos: [{ ...library[2], duration: 0 }], performers: [], tags: [], collections: [], userPreferences: null });
  mocks.readVideoDuration.mockResolvedValue(1948);
  const { container } = renderButton();
  fireEvent.click(await screen.findByRole("button", { name: "Fill in missing thumbnails and lengths (1)" }));
  await waitFor(() => expect(container).toBeEmptyDOMElement());
  expect(mocks.addMissingDuration.mock.calls).toEqual([["chosen", 1948]]);
  expect(mocks.makeThumbnail).not.toHaveBeenCalled();
});

it("still makes the thumbnail when the length can't be read, and says so", async () => {
  mocks.fetchCatalogData.mockResolvedValue({ videos: [{ ...library[0], duration: 0 }], performers: [], tags: [], collections: [], userPreferences: null });
  mocks.readVideoDuration.mockResolvedValue(null);
  renderButton();
  fireEvent.click(await screen.findByRole("button", { name: "Fill in missing thumbnails and lengths (1)" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Stored: This browser can't read the video's length.");
  expect(mocks.addMissingThumbnail).toHaveBeenCalledWith("stored", "owner/stored.jpg");
  expect(mocks.addMissingDuration).not.toHaveBeenCalled();
});
