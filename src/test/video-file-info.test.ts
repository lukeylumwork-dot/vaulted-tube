import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readVideoDuration, titleFromFileName } from "@/lib/videoFileInfo";

describe("titleFromFileName", () => {
  it.each([
    ["beach_day.mp4", "beach day"],
    ["skate-park-session.webm", "skate park session"],
    ["2003-07-04_pool-party.mov", "2003-07-04 pool party"],
    ["Garage band - take 2.mp4", "Garage band - take 2"],
    ["no extension", "no extension"],
    ["v1.2 final.mp4", "v1.2 final"],
    [".mp4", "Untitled video"],
  ])("turns %s into %s", (fileName, title) => {
    expect(titleFromFileName(fileName)).toBe(title);
  });
});

describe("readVideoDuration", () => {
  let video: HTMLVideoElement;
  const file = new File(["x"], "clip.mp4", { type: "video/mp4" });
  const setDuration = (duration: number) => Object.defineProperty(video, "duration", { value: duration, configurable: true });

  beforeEach(() => {
    vi.useFakeTimers();
    video = document.createElement("video");
    vi.spyOn(document, "createElement").mockReturnValue(video);
    URL.createObjectURL = vi.fn(() => "blob:clip");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("returns whole seconds and releases the file", async () => {
    const result = readVideoDuration(file);
    setDuration(83.6);
    video.onloadedmetadata?.(new Event("loadedmetadata"));
    await expect(result).resolves.toBe(84);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:clip");
  });

  it("waits for the real length of a browser recording", async () => {
    const result = readVideoDuration(file);
    setDuration(Infinity);
    video.onloadedmetadata?.(new Event("loadedmetadata"));
    setDuration(12);
    video.ondurationchange?.(new Event("durationchange"));
    await expect(result).resolves.toBe(12);
  });

  it("returns null when the file can't be read", async () => {
    const result = readVideoDuration(file);
    video.onerror?.(new Event("error"));
    await expect(result).resolves.toBeNull();
  });

  it("gives up on a file that never loads", async () => {
    const result = readVideoDuration(file);
    vi.advanceTimersByTime(10_000);
    await expect(result).resolves.toBeNull();
  });
});
