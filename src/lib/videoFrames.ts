import { FaceFinder, loadFaceFinder } from "@/lib/faceFinder";
import { scoreFrame } from "@/lib/frameScore";
import { whileVisible } from "@/lib/pageVisibility";

const OPEN_TIMEOUT_MS = 20_000;
const SEEK_TIMEOUT_MS = 15_000;
const MAX_WIDTH = 1280;
const SCORE_WIDTH = 320;

export const STILL_COUNT = 12;

/** Evenly spaced moments across the last third, stopping short of the very end. */
export const lastThirdTimes = (duration: number, count = STILL_COUNT) =>
  Array.from({ length: count }, (_, i) => duration * (2 / 3 + (0.97 - 2 / 3) * (count > 1 ? i / (count - 1) : 0)));

/** Why frames can't be taken from a video. */
export const frameProblem = (isLinked: boolean) =>
  isLinked
    ? "The site this video is linked from doesn't allow pictures to be taken from it. Upload a thumbnail image instead."
    : "This browser can't open the video to take pictures from it. Upload a thumbnail image instead.";

const drawToCanvas = (source: HTMLVideoElement | HTMLCanvasElement, sourceWidth: number, sourceHeight: number, maxWidth: number) => {
  if (!sourceWidth || !sourceHeight) throw new Error("The video has no picture.");
  const scale = Math.min(1, maxWidth / sourceWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sourceWidth * scale);
  canvas.height = Math.round(sourceHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw pictures.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
};

/** The picture a video element is showing now. */
export const captureFrame = (video: HTMLVideoElement, maxWidth = MAX_WIDTH) =>
  drawToCanvas(video, video.videoWidth, video.videoHeight, maxWidth);

export const canvasToThumbnail = (canvas: HTMLCanvasElement) =>
  new Promise<File>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], "thumbnail.jpg", { type: "image/jpeg" }));
      else reject(new Error("The picture could not be saved."));
    }, "image/jpeg", 0.85);
  });

export interface OpenedVideo {
  duration: number;
  frameAt: (seconds: number, maxWidth?: number) => Promise<HTMLCanvasElement>;
  close: () => void;
}

/** Opens a chosen file, or a link whose site allows it, so frames can be read from it. Close it when done. */
export async function openVideo(source: File | string): Promise<OpenedVideo> {
  const video = document.createElement("video");
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  // Without this the browser refuses to read pictures from another site's video.
  if (typeof source === "string") video.crossOrigin = "anonymous";
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  const close = () => {
    video.removeAttribute("src");
    video.load(); // Stops any download still running.
    if (typeof source !== "string") URL.revokeObjectURL(url);
  };

  /** Starts something, then waits for the video to report the event. */
  const waitFor = (event: string, timeoutMs: number, start: () => void, isReady = () => true) =>
    new Promise<void>((resolve, reject) => {
      const finish = (error?: Error) => {
        clearTimeout(timer);
        video.removeEventListener(event, check);
        video.removeEventListener("error", fail);
        if (error) reject(error);
        else resolve();
      };
      const check = () => { if (isReady()) finish(); };
      const fail = () => finish(new Error("The video could not be opened."));
      const timer = setTimeout(() => finish(new Error("The video took too long to open.")), timeoutMs);
      video.addEventListener(event, check);
      video.addEventListener("error", fail);
      start();
    });

  try {
    await waitFor("loadeddata", OPEN_TIMEOUT_MS, () => { video.src = url; });
    if (!Number.isFinite(video.duration)) {
      // Browser-recorded files report no length until they are played to the end.
      await waitFor("durationchange", OPEN_TIMEOUT_MS, () => { video.currentTime = Number.MAX_SAFE_INTEGER; }, () => Number.isFinite(video.duration));
    }
  } catch (error) {
    close();
    throw error;
  }

  return {
    duration: video.duration,
    frameAt: async (seconds, maxWidth) => {
      await waitFor("seeked", SEEK_TIMEOUT_MS, () => { video.currentTime = seconds; });
      return captureFrame(video, maxWidth);
    },
    close,
  };
}

const toGrey = (picture: HTMLCanvasElement) => {
  const small = drawToCanvas(picture, picture.width, picture.height, SCORE_WIDTH);
  const { width, height } = small;
  const rgba = small.getContext("2d")!.getImageData(0, 0, width, height).data;
  const data = new Uint8ClampedArray(width * height);
  for (let i = 0; i < data.length; i++) {
    data[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  }
  return { data, width, height };
};

async function pickThumbnail(source: File | string, signal?: AbortSignal): Promise<File> {
  // A thumbnail without face finding is better than none.
  const faceFinder = loadFaceFinder().catch(() => null);
  const video = await openVideo(source);
  try {
    let findFaces: FaceFinder | null = await faceFinder;
    let best: { picture: HTMLCanvasElement; score: number } | undefined;
    for (const time of lastThirdTimes(video.duration)) {
      signal?.throwIfAborted();
      let picture: HTMLCanvasElement;
      try {
        picture = await video.frameAt(time);
      } catch (error) {
        // A damaged ending shouldn't lose the frames already read.
        if (best) break;
        throw error;
      }
      const faces = findFaces ? await findFaces(picture).catch(() => { findFaces = null; return []; }) : [];
      const score = scoreFrame(toGrey(picture), faces);
      if (!best || score > best.score) best = { picture, score };
    }
    signal?.throwIfAborted();
    if (!best) throw new Error("The video has no picture.");
    return await canvasToThumbnail(best.picture);
  } finally {
    video.close();
  }
}

/**
 * Picks a thumbnail from the last third of a video: a large, sharp face turned to
 * the camera if there is one, otherwise the sharpest well-lit frame. Waits while
 * the tab is hidden.
 */
export const makeThumbnail = (source: File | string, signal?: AbortSignal) =>
  whileVisible(() => pickThumbnail(source, signal), signal);
