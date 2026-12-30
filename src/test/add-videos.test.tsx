import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogProvider, useCatalog } from "@/context/CatalogContext";
import { UploadQueueProvider } from "@/context/UploadQueueContext";
import AddVideosPage from "@/pages/AddVideosPage";
import { setTabHidden } from "@/test/tab";
import type { Video } from "@/types";

const mocks = vi.hoisted(() => ({
  fetchCatalogData: vi.fn(),
  upsertVideo: vi.fn(),
  addMissingDuration: vi.fn(),
  addMissingThumbnail: vi.fn(),
  uploadVideoFileInChunks: vi.fn(),
  readVideoDuration: vi.fn(),
  makeThumbnail: vi.fn(),
  uploadThumbnailForVideo: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/catalogApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/catalogApi")>()),
  fetchCatalogData: mocks.fetchCatalogData,
  upsertVideo: mocks.upsertVideo,
  addMissingDuration: mocks.addMissingDuration,
  addMissingThumbnail: mocks.addMissingThumbnail,
}));
vi.mock("@/lib/videoStorage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/videoStorage")>()),
  uploadVideoFileInChunks: mocks.uploadVideoFileInChunks,
}));
vi.mock("@/lib/videoFileInfo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/videoFileInfo")>()),
  readVideoDuration: mocks.readVideoDuration,
}));

vi.mock("@/lib/videoFrames", () => ({ makeThumbnail: mocks.makeThumbnail }));
vi.mock("@/lib/thumbnailStorage", () => ({ THUMBNAILS_BUCKET: "thumbnails", uploadThumbnailForVideo: mocks.uploadThumbnailForVideo }));

type UploadArgs = { state: { path?: string }; onProgress: (fraction: number) => void; signal: AbortSignal };

const makeFile = (name: string, { type = "video/mp4", size }: { type?: string; size?: number } = {}) => {
  const file = new File(["made-up video"], name, { type });
  if (size) Object.defineProperty(file, "size", { value: size });
  return file;
};

const Library = () => <p>In library: {useCatalog().videos.map((v) => v.title).join(", ")}</p>;

const renderPage = async () => {
  const view = render(
    <MemoryRouter initialEntries={["/dashboard/upload"]}>
      <CatalogProvider>
        <UploadQueueProvider>
          <Library />
          <Link to="/">Home</Link>
          <Link to="/dashboard/upload">Uploads</Link>
          <Routes>
            <Route path="/" element={<p>Home page</p>} />
            <Route path="/dashboard/upload" element={<AddVideosPage />} />
          </Routes>
        </UploadQueueProvider>
      </CatalogProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(mocks.fetchCatalogData).toHaveBeenCalled());
  return view;
};

const choose = (...files: File[]) => fireEvent.change(screen.getByLabelText("Choose videos", { selector: "input" }), { target: { files } });
const row = (name: string) => within(screen.getByTestId(`upload-${name}`));
const uploadedNames = () => mocks.uploadVideoFileInChunks.mock.calls.map(([, file]) => (file as File).name);

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.fetchCatalogData.mockResolvedValue({ videos: [], performers: [], tags: [], collections: [], userPreferences: null });
  mocks.upsertVideo.mockResolvedValue(undefined);
  mocks.addMissingDuration.mockResolvedValue(true);
  mocks.addMissingThumbnail.mockResolvedValue(true);
  setTabHidden(false);
  mocks.readVideoDuration.mockResolvedValue(95);
  mocks.makeThumbnail.mockResolvedValue(new File(["x"], "thumbnail.jpg"));
  mocks.uploadThumbnailForVideo.mockImplementation(async (id: string) => ({ path: `owner/${id}.jpg` }));
  mocks.uploadVideoFileInChunks.mockImplementation(async (id: string, _file: File, { state }: UploadArgs) => {
    state.path = `owner/${id}.mp4`;
    return { path: state.path };
  });
});

describe("adding several videos", () => {
  it("adds every file with its title and length filled in", async () => {
    await renderPage();
    choose(makeFile("beach_day.mp4"), makeFile("skate-park.webm", { type: "video/webm" }));

    expect(await screen.findByText("2 of 2 added")).toBeInTheDocument();
    const saved = mocks.upsertVideo.mock.calls.map(([video]) => video as Video);
    expect(saved.map((v) => v.title)).toEqual(["beach day", "skate park"]);
    expect(saved[0]).toMatchObject({ duration: 95, videoStoragePath: `owner/${saved[0].id}.mp4`, thumbnailStoragePath: `owner/${saved[0].id}.jpg`, performers: [], tags: [], rating: 3 });
    expect(screen.getByText("In library: skate park, beach day")).toBeInTheDocument();
  });

  it.each([
    ["the picture can't be made", () => mocks.makeThumbnail.mockRejectedValue(new Error("unreadable"))],
    ["the picture can't be stored", () => mocks.uploadThumbnailForVideo.mockRejectedValue(new Error("busy"))],
  ])("still adds the video when %s, and says so", async (_case, breakIt) => {
    breakIt();
    await renderPage();
    choose(makeFile("one.mp4"));
    expect(await screen.findByText("1 of 1 added")).toBeInTheDocument();
    expect(row("one.mp4").getByText(/No thumbnail could be made/)).toBeInTheDocument();
    expect(mocks.upsertVideo.mock.calls[0][0].thumbnailStoragePath).toBeUndefined();
  });

  it("reads every length and thumbnail straight away, without waiting for the uploads", async () => {
    mocks.uploadVideoFileInChunks.mockReturnValue(new Promise(() => undefined));
    await renderPage();
    choose(makeFile("one.mp4"), makeFile("two.mp4"), makeFile("three.mp4"));
    await waitFor(() => expect(mocks.makeThumbnail).toHaveBeenCalledTimes(3));
    expect(mocks.readVideoDuration).toHaveBeenCalledTimes(3);
    expect(uploadedNames()).toEqual(["one.mp4"]);
  });

  it("saves the video while the tab is hidden, then fills in its length and thumbnail", async () => {
    let readLength!: (seconds: number) => void;
    let takePicture!: (picture: File) => void;
    mocks.readVideoDuration.mockReturnValue(new Promise((resolve) => { readLength = resolve; }));
    mocks.makeThumbnail.mockReturnValue(new Promise((resolve) => { takePicture = resolve; }));
    setTabHidden(true);
    await renderPage();
    choose(makeFile("one.mp4"));

    expect(await screen.findByText("1 of 1 added")).toBeInTheDocument();
    const { id } = mocks.upsertVideo.mock.calls[0][0] as Video;
    expect(screen.queryByText(/No thumbnail could be made/)).not.toBeInTheDocument();

    setTabHidden(false);
    await act(async () => { readLength(95); takePicture(new File(["x"], "thumbnail.jpg")); });
    await waitFor(() => expect(mocks.addMissingThumbnail).toHaveBeenCalledWith(id, `owner/${id}.jpg`));
    expect(mocks.addMissingDuration).toHaveBeenCalledWith(id, 95);
  });

  it("shows progress for the current file while the rest wait", async () => {
    let report: UploadArgs["onProgress"] = () => undefined;
    mocks.uploadVideoFileInChunks.mockImplementation((_id, _file, args: UploadArgs) => {
      report = args.onProgress;
      return new Promise(() => undefined);
    });
    await renderPage();
    choose(makeFile("one.mp4"), makeFile("two.mp4"));

    await waitFor(() => expect(mocks.uploadVideoFileInChunks).toHaveBeenCalledTimes(1));
    act(() => report(0.42));
    expect(row("one.mp4").getByText("42%")).toBeInTheDocument();
    expect(row("two.mp4").getByText("Waiting")).toBeInTheDocument();
  });

  it("retries only the failed file", async () => {
    mocks.uploadVideoFileInChunks.mockImplementationOnce(async () => { throw new Error("The connection dropped."); });
    await renderPage();
    choose(makeFile("one.mp4"), makeFile("two.mp4"));

    expect(await screen.findByText("1 of 2 added, 1 failed")).toBeInTheDocument();
    expect(row("one.mp4").getByText("The connection dropped.")).toBeInTheDocument();
    expect(screen.getByText("In library: two")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry one" }));
    expect(await screen.findByText("2 of 2 added")).toBeInTheDocument();
    expect(uploadedNames()).toEqual(["one.mp4", "two.mp4", "one.mp4"]);
    // The same upload state is passed back, so the upload can carry on.
    expect(mocks.uploadVideoFileInChunks.mock.calls[2][2].state).toBe(mocks.uploadVideoFileInChunks.mock.calls[0][2].state);
  });

  it("doesn't upload again when only saving failed", async () => {
    mocks.upsertVideo.mockRejectedValueOnce({ message: "Database is busy" });
    await renderPage();
    choose(makeFile("one.mp4"));

    expect(await screen.findByText("Database is busy")).toBeInTheDocument();
    expect(screen.getByText("In library:")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry one" }));
    expect(await screen.findByText("1 of 1 added")).toBeInTheDocument();
    expect(mocks.uploadVideoFileInChunks).toHaveBeenCalledTimes(1);
    expect(mocks.makeThumbnail).toHaveBeenCalledTimes(1);
    expect(mocks.uploadThumbnailForVideo).toHaveBeenCalledTimes(1);
    expect(screen.getByText("In library: one")).toBeInTheDocument();
  });

  it("refuses files that are too big or the wrong type without uploading them", async () => {
    await renderPage();
    choose(
      makeFile("huge.mp4", { size: 1024 * 1024 * 1024 + 1 }),
      makeFile("just-fits.mp4", { size: 1024 * 1024 * 1024 }),
      makeFile("photo.jpg", { type: "image/jpeg" }),
    );

    expect(await screen.findByText("1 of 1 added, 2 can't be added")).toBeInTheDocument();
    expect(row("huge.mp4").getByText("This file is over the 1GB limit.")).toBeInTheDocument();
    expect(row("huge.mp4").queryByRole("button")).not.toBeInTheDocument();
    expect(uploadedNames()).toEqual(["just-fits.mp4"]);

    fireEvent.click(screen.getByRole("button", { name: "Clear finished" }));
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("still adds a file whose length can't be read", async () => {
    mocks.readVideoDuration.mockResolvedValue(null);
    await renderPage();
    choose(makeFile("odd.mp4"));
    expect(await screen.findByText("1 of 1 added")).toBeInTheDocument();
    expect(row("odd.mp4").getByText(/length unknown/)).toBeInTheDocument();
    expect((mocks.upsertVideo.mock.calls[0][0] as Video).duration).toBe(0);
  });

  it("ignores a file that is already on the list", async () => {
    await renderPage();
    const file = makeFile("one.mp4");
    choose(file);
    choose(file);
    expect(await screen.findByText("1 of 1 added")).toBeInTheDocument();
  });

  it("carries on while other pages are open, and stops on sign-out", async () => {
    let finish: () => void = () => undefined;
    let signal: AbortSignal | undefined;
    mocks.uploadVideoFileInChunks.mockImplementation((_id, _file, args: UploadArgs) => {
      signal = args.signal;
      return new Promise<void>((resolve) => { finish = resolve; });
    });
    const { unmount } = await renderPage();
    choose(makeFile("one.mp4"), makeFile("two.mp4"));
    await waitFor(() => expect(mocks.uploadVideoFileInChunks).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByText("Home"));
    expect(screen.getByText("Home page")).toBeInTheDocument();
    await act(async () => finish());
    await waitFor(() => expect(mocks.uploadVideoFileInChunks).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByText("Uploads"));
    expect(screen.getByText("1 of 2 added")).toBeInTheDocument();

    unmount();
    expect(signal?.aborted).toBe(true);
  });
});
