const isHidden = () => document.visibilityState === "hidden";

const nextChange = (done: () => boolean, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      document.removeEventListener("visibilitychange", check);
      signal?.removeEventListener("abort", cancel);
    };
    const check = () => { if (done()) { stop(); resolve(); } };
    const cancel = () => { stop(); reject(signal!.reason); };
    if (signal?.aborted) return reject(signal.reason);
    document.addEventListener("visibilitychange", check);
    signal?.addEventListener("abort", cancel);
    check();
  });

/** Waits until the owner is looking at this tab. */
export const whenVisible = (signal?: AbortSignal) => nextChange(() => !isHidden(), signal);

/**
 * Runs something that has to open a video. Browsers don't open videos in a tab
 * that isn't being looked at, so this waits for the tab, and tries again if the
 * owner left while it was running. A null result or an error counts as failing.
 */
export async function whileVisible<T>(read: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  for (;;) {
    if (isHidden()) await whenVisible(signal);
    let left = false;
    const note = () => { left ||= isHidden(); };
    document.addEventListener("visibilitychange", note);
    try {
      const result = await read();
      if (result !== null || !left) return result;
    } catch (error) {
      if (!left || signal?.aborted) throw error;
    } finally {
      document.removeEventListener("visibilitychange", note);
    }
  }
}

/** The result, or undefined if the tab is hidden before it is ready. */
export async function unlessHidden<T>(result: Promise<T>): Promise<T | undefined> {
  const waiting = new AbortController();
  try {
    return await Promise.race([
      result,
      nextChange(isHidden, waiting.signal).then(() => undefined, () => undefined),
    ]);
  } finally {
    waiting.abort();
  }
}
