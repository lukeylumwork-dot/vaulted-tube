import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UploadOptions } from "tus-js-client";
import { uploadVideoFileInChunks, UploadProgressState, videoContentType } from "@/lib/videoStorage";

const { uploads, FakeDetailedError, getUser, getSession } = vi.hoisted(() => {
  class FakeDetailedError extends Error {
    originalResponse: { getStatus: () => number } | null;
    constructor(status?: number) {
      super("tus: long technical message");
      this.originalResponse = status ? { getStatus: () => status } : null;
    }
  }
  return {
    uploads: [] as { options: UploadOptions; url: string | null; abort: () => Promise<void> }[],
    FakeDetailedError,
    getUser: vi.fn(),
    getSession: vi.fn(),
  };
});

vi.mock("tus-js-client", () => ({
  DetailedError: FakeDetailedError,
  Upload: class {
    url: string | null = null;
    abort = vi.fn(async () => undefined);
    constructor(public file: File, public options: UploadOptions) { uploads.push(this); }
    start() { /* each test drives the callbacks itself */ }
  },
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser, getSession } } }));

const file = new File(["x"], "clip.webm", { type: "video/webm" });

const begin = async (state: UploadProgressState = {}) => {
  const onProgress = vi.fn();
  const controller = new AbortController();
  const result = uploadVideoFileInChunks("video-1", file, { state, onProgress, signal: controller.signal });
  result.catch(() => undefined);
  await vi.waitFor(() => expect(uploads.length).toBeGreaterThan(0));
  return { result, state, onProgress, controller, upload: uploads[uploads.length - 1] };
};

beforeEach(() => {
  uploads.length = 0;
  getUser.mockReset().mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  getSession.mockReset();
});

describe("uploadVideoFileInChunks", () => {
  it("uploads into the owner's own folder in the private bucket", async () => {
    const { result, upload, onProgress } = await begin();
    expect(upload.options.metadata).toMatchObject({ bucketName: "videos", contentType: "video/webm" });
    expect(upload.options.metadata?.objectName).toMatch(/^owner\/video-1-\d+\.webm$/);
    expect(upload.options.storeFingerprintForResuming).toBe(false);

    upload.options.onProgress?.(25, 100);
    expect(onProgress).toHaveBeenCalledWith(0.25);

    upload.options.onSuccess?.({} as never);
    await expect(result).resolves.toEqual({ path: upload.options.metadata?.objectName });
  });

  it("reads a fresh access token for every request", async () => {
    const { upload } = await begin();
    const setHeader = vi.fn();
    for (const token of ["first", "second"]) {
      getSession.mockResolvedValueOnce({ data: { session: { access_token: token } } });
      await upload.options.onBeforeRequest?.({ setHeader } as never);
      expect(setHeader).toHaveBeenLastCalledWith("authorization", `Bearer ${token}`);
    }
  });

  it("carries on from the same upload after a failure", async () => {
    const first = await begin();
    first.upload.url = "https://storage.test/upload/1";
    first.upload.options.onUploadUrlAvailable?.();
    first.upload.options.onError?.(new FakeDetailedError());
    await expect(first.result).rejects.toThrow("The connection dropped.");

    uploads.length = 0;
    const second = await begin(first.state);
    expect(second.upload.options.uploadUrl).toBe("https://storage.test/upload/1");
    expect(second.upload.options.metadata?.objectName).toBe(first.upload.options.metadata?.objectName);
  });

  it.each([
    [413, "too big"],
    [403, "permission"],
    [402, "plan's limit"],
    [500, "error (500)"],
  ])("explains a %s from storage in plain words", async (status, message) => {
    const { result, upload } = await begin();
    upload.options.onError?.(new FakeDetailedError(status));
    await expect(result).rejects.toThrow(message);
  });

  it("stops when cancelled", async () => {
    const { result, upload, controller } = await begin();
    controller.abort();
    await expect(result).rejects.toThrow("cancelled");
    expect(upload.abort).toHaveBeenCalled();
  });

  it("refuses when nobody is signed in", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(uploadVideoFileInChunks("v", file, { state: {}, onProgress: vi.fn(), signal: new AbortController().signal })).rejects.toThrow("logged in");
    expect(uploads).toHaveLength(0);
  });
});

describe("videoContentType", () => {
  it.each([
    ["clip.mp4", "video/mp4", "video/mp4"],
    ["clip.MOV", "", "video/quicktime"],
    ["clip.mkv", "", null],
    ["clip.mkv", "video/x-matroska", null],
    ["photo.jpg", "image/jpeg", null],
  ])("%s with type '%s' is %s", (name, type, expected) => {
    expect(videoContentType(new File(["x"], name, { type }))).toBe(expected);
  });
});
