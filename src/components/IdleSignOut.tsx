import { useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { useUploadQueue } from "@/context/UploadQueueContext";
import { useToast } from "@/hooks/use-toast";
import { isIdleFor, markActive } from "@/lib/idle";

const CHECK_EVERY_MS = 15_000;
const RECORD_EVERY_MS = 5_000;
const ACTIVITY = ["pointerdown", "pointermove", "keydown", "wheel", "touchmove"] as const;

const isVideoPlaying = () => [...document.querySelectorAll("video")].some((video) => !video.paused && !video.ended);

/** Signs this browser out after the chosen time without activity. Watching and uploading count as activity. */
export default function IdleSignOut() {
  const { user, signOut } = useAuth();
  const { settings: { idleMinutes } } = useSettings();
  const { isBusy } = useUploadQueue();
  const { toast } = useToast();
  const signedInAt = user?.last_sign_in_at;

  // Read through a ref, so an upload's progress doesn't restart the timer.
  const latest = useRef({ isBusy, signOut, toast });
  latest.current = { isBusy, signOut, toast };

  useEffect(() => {
    if (!idleMinutes) return;
    let isLeaving = false;
    let recordedAt = 0;

    const check = async () => {
      if (isLeaving) return;
      if (latest.current.isBusy || isVideoPlaying()) {
        markActive();
        return;
      }
      if (!isIdleFor(idleMinutes, signedInAt)) return;
      isLeaving = true;
      try {
        await latest.current.signOut({ onlyHere: true });
        latest.current.toast({ title: "Signed out", description: `Nothing happened for ${idleMinutes} minutes.` });
      } catch {
        // Offline, most likely. The next check tries again.
        isLeaving = false;
      }
    };

    const record = () => {
      // Someone back after too long is signed out first, not let in by their first tap.
      if (isLeaving || Date.now() - recordedAt < RECORD_EVERY_MS) return;
      if (isIdleFor(idleMinutes, signedInAt)) {
        void check();
        return;
      }
      recordedAt = Date.now();
      markActive(recordedAt);
    };

    void check();
    const timer = window.setInterval(() => void check(), CHECK_EVERY_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", onVisible);
    ACTIVITY.forEach((event) => window.addEventListener(event, record, { passive: true, capture: true }));
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      ACTIVITY.forEach((event) => window.removeEventListener(event, record, { capture: true }));
    };
  }, [idleMinutes, signedInAt]);

  return null;
}
