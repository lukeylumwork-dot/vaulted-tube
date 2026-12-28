import { describe, expect, it, vi, beforeEach } from "vitest";
import { uploadThumbnailForVideo } from "@/lib/thumbnailStorage";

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

describe("thumbnail storage helpers", () => {
  beforeEach(() => {
    getUserMock.mockReset();
    uploadMock.mockReset();
  });

  it("rejects upload for anonymous users", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null }, error: null });
    await expect(uploadThumbnailForVideo("v1", new File(["x"], "thumb.jpg", { type: "image/jpeg" }))).rejects.toThrow("logged in");
  });

  it("uploads to user scoped path and returns the path", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: { id: "user-123" } }, error: null });
    uploadMock.mockResolvedValueOnce({ error: null });

    const result = await uploadThumbnailForVideo("video-1", new File(["x"], "image.png", { type: "image/png" }));

    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(uploadMock.mock.calls[0][0]).toMatch(/^user-123\/video-1-/);
    expect(result.path).toMatch(/^user-123\/video-1-/);
  });
});
