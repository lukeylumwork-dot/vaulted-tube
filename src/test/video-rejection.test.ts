import { describe, expect, it, vi } from "vitest";
import { uploadVideoFileInChunks, VIDEO_MAX_BYTES, videoRejectionReason } from "@/lib/videoStorage";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser: async () => ({ data: { user: null }, error: null }) } },
}));

const makeFile = (size: number, type = "video/mp4") =>
  Object.defineProperty(new File([], "clip.mp4", { type }), "size", { value: size });

describe("videoRejectionReason", () => {
  it("accepts files up to and including 1GB", () => {
    expect(VIDEO_MAX_BYTES).toBe(1073741824);
    expect(videoRejectionReason(makeFile(289 * 1024 * 1024))).toBeUndefined();
    expect(videoRejectionReason(makeFile(VIDEO_MAX_BYTES))).toBeUndefined();
  });

  it("explains why a file can't be uploaded", () => {
    expect(videoRejectionReason(makeFile(VIDEO_MAX_BYTES + 1))).toBe("This file is over the 1GB limit.");
    expect(videoRejectionReason(makeFile(0))).toBe("This file is empty.");
    expect(videoRejectionReason(makeFile(10, "image/png"))).toMatch(/isn't supported/);
  });
});

it("refuses to upload when nobody is signed in", async () => {
  const upload = uploadVideoFileInChunks("v1", makeFile(1), { state: {}, onProgress: vi.fn(), signal: new AbortController().signal });
  await expect(upload).rejects.toThrow("logged in");
});
