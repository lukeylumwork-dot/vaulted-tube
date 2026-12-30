import { whileVisible } from "@/lib/pageVisibility";

/** "beach_day-2003.mp4" becomes "beach day 2003". Dates such as 2003-07-04 keep their hyphens. */
export const titleFromFileName = (fileName: string) => {
  const name = fileName.replace(/\.[^.]*$/, "").replace(/_+/g, " ").trim();
  const spaced = fileName.includes(" ")
    ? name
    : name.replace(/(\d?)-+(\d?)/g, (match, before, after) => (before && after ? match : `${before} ${after}`));
  return spaced.replace(/\s+/g, " ").trim() || "Untitled video";
};

const READ_TIMEOUT_MS = 10_000;

const readOnce = (source: File | string) =>
  new Promise<number | null>((resolve) => {
    const url = typeof source === "string" ? source : URL.createObjectURL(source);
    const video = document.createElement("video");

    const finish = (seconds: number | null) => {
      clearTimeout(timer);
      video.onloadedmetadata = video.ondurationchange = video.onerror = null;
      video.removeAttribute("src");
      if (typeof source !== "string") URL.revokeObjectURL(url);
      resolve(seconds);
    };
    const check = () => {
      if (Number.isFinite(video.duration)) finish(Math.max(1, Math.round(video.duration)));
    };
    const timer = setTimeout(() => finish(null), READ_TIMEOUT_MS);

    video.preload = "metadata";
    video.onerror = () => finish(null);
    video.ondurationchange = check;
    video.onloadedmetadata = () => {
      // Browser-recorded files report no length until they are played to the end.
      if (video.duration === Infinity) video.currentTime = Number.MAX_SAFE_INTEGER;
      else check();
    };
    video.src = url;
  });

/** Reads the length of a file or link in whole seconds, or null when the browser can't. Waits while the tab is hidden. */
export const readVideoDuration = (source: File | string, signal?: AbortSignal) => whileVisible(() => readOnce(source), signal);
