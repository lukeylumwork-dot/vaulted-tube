import { beforeEach, describe, expect, it, vi } from "vitest";
import { videos } from "@/data/mockData";
import { createCollection, createTag, deleteVideo, formatDuration } from "@/lib/catalogApi";

const getUserMock = vi.fn();
const deleteResult = vi.fn();
const insertMock = vi.fn();
const removeMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: () => getUserMock() },
    from: (table: string) => ({
      delete: () => ({ eq: (_column: string, id: string) => ({ select: () => deleteResult(table, id) }) }),
      insert: (row: Record<string, unknown>) => ({ select: () => ({ single: () => insertMock(table, row) }) }),
    }),
    storage: { from: (bucket: string) => ({ remove: (paths: string[]) => removeMock(bucket, paths) }) },
  },
}));

const hosted = { ...videos[0], videoStoragePath: "u/v.mp4", thumbnailStoragePath: "u/t.jpg" };

beforeEach(() => {
  [getUserMock, deleteResult, insertMock, removeMock].forEach((mock) => mock.mockReset());
  getUserMock.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  deleteResult.mockResolvedValue({ data: [{ id: hosted.id }], error: null });
  removeMock.mockResolvedValue({ error: null });
});

describe("deleteVideo", () => {
  it("deletes the video and both uploaded files", async () => {
    await expect(deleteVideo(hosted)).resolves.toEqual({ filesRemoved: true });
    expect(deleteResult).toHaveBeenCalledWith("videos", hosted.id);
    expect(removeMock).toHaveBeenCalledWith("videos", ["u/v.mp4"]);
    expect(removeMock).toHaveBeenCalledWith("thumbnails", ["u/t.jpg"]);
  });

  it("leaves storage alone when nothing was uploaded", async () => {
    await deleteVideo(videos[0]);
    expect(removeMock).not.toHaveBeenCalled();
  });

  it("fails, and keeps the files, when the database blocks the delete", async () => {
    deleteResult.mockResolvedValue({ data: [], error: null });
    await expect(deleteVideo(hosted)).rejects.toThrow("could not be deleted");
    expect(removeMock).not.toHaveBeenCalled();
  });

  it("reports a file that could not be removed", async () => {
    removeMock.mockResolvedValueOnce({ error: new Error("offline") });
    await expect(deleteVideo(hosted)).resolves.toEqual({ filesRemoved: false });
  });
});

describe("creating items", () => {
  it("puts new tags in the same category as the existing ones", async () => {
    insertMock.mockResolvedValue({ data: { id: "t", name: "New", category: "Category" }, error: null });
    await expect(createTag("New")).resolves.toEqual({ id: "t", name: "New", category: "Category", videoCount: 0 });
    expect(insertMock).toHaveBeenCalledWith("tags", { name: "New", category: "Category", owner_id: "owner" });
  });

  it("shows a collection's created date without the time", async () => {
    insertMock.mockResolvedValue({
      data: { id: "c", name: "New", description: "", cover_color: null, created_at: "2026-12-28T07:00:00Z", collection_videos: [] },
      error: null,
    });
    expect((await createCollection("New")).createdAt).toBe("2026-12-28");
  });
});

describe("formatDuration", () => {
  it.each([[0, "0m"], [42, "42s"], [95, "1m"], [3720, "1h 2m"]])("shows %s seconds as %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});
