import { describe, expect, it, vi, beforeEach } from "vitest";
import { uploadVideoFileForVideo } from "@/lib/videoStorage";

const getUserMock = vi.fn();
const uploadMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: () => getUserMock() },
    storage: {
      from: () => ({
        upload: uploadMock,
      }),
    },
  },
}));

describe("video storage helpers", () => {
  beforeEach(() => {
    getUserMock.mockReset();
    uploadMock.mockReset();
  });

  it("rejects upload for anonymous users", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null }, error: null });
    await expect(uploadVideoFileForVideo("v1", new File(["x"], "clip.mp4", { type: "video/mp4" }))).rejects.toThrow("logged in");
  });

  it("uploads to user scoped path and returns the path", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: { id: "user-123" } }, error: null });
    uploadMock.mockResolvedValueOnce({ error: null });

    const result = await uploadVideoFileForVideo("video-1", new File(["x"], "clip.webm", { type: "video/webm" }));

    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(uploadMock.mock.calls[0][0]).toMatch(/^user-123\/video-1-/);
    expect(result.path).toMatch(/^user-123\/video-1-/);
  });
});
