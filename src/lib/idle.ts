const KEY = "vaulted-last-active";

// Shared through storage, so using one tab keeps the others signed in.
let fallback: number | null = null;

export const markActive = (now = Date.now()) => {
  fallback = now;
  try {
    localStorage.setItem(KEY, String(now));
  } catch {
    // Without storage each tab counts for itself.
  }
};

const lastActive = () => {
  try {
    return Number(localStorage.getItem(KEY)) || fallback;
  } catch {
    return fallback;
  }
};

/**
 * Whether the owner has been away too long. A sign-in counts as activity, so
 * coming back after a long break never signs a fresh session straight out.
 */
export function isIdleFor(minutes: number, signedInAt?: string, now = Date.now()) {
  const last = Math.max(lastActive() ?? 0, signedInAt ? Date.parse(signedInAt) || 0 : 0);
  return minutes > 0 && last > 0 && now - last >= minutes * 60_000;
}
