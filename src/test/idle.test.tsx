import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import IdleSignOut from "@/components/IdleSignOut";
import { isIdleFor, markActive } from "@/lib/idle";

const state = vi.hoisted(() => ({ idleMinutes: 5, isBusy: false, signedInAt: "", signOut: vi.fn() }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: { id: "owner", last_sign_in_at: state.signedInAt }, signOut: state.signOut }) }));
vi.mock("@/context/SettingsContext", () => ({ useSettings: () => ({ settings: { idleMinutes: state.idleMinutes } }) }));
vi.mock("@/context/UploadQueueContext", () => ({ useUploadQueue: () => ({ isBusy: state.isBusy }) }));

const wait = (minutes: number) => act(async () => { await vi.advanceTimersByTimeAsync(minutes * 60_000); });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-01-01T12:00:00Z") });
  localStorage.clear();
  Object.assign(state, { idleMinutes: 5, isBusy: false, signedInAt: "2026-01-01T12:00:00Z" });
  state.signOut.mockReset().mockResolvedValue(undefined);
  markActive();
});
afterEach(() => { vi.useRealTimers(); });

describe("signing out when idle", () => {
  it("signs out only this browser once the time is up", async () => {
    render(<IdleSignOut />);
    await wait(4.5);
    expect(state.signOut).not.toHaveBeenCalled();
    await wait(1);
    expect(state.signOut).toHaveBeenCalledTimes(1);
    expect(state.signOut).toHaveBeenCalledWith({ onlyHere: true });
  });

  it("starts counting again after a key press", async () => {
    render(<IdleSignOut />);
    await wait(4);
    fireEvent.keyDown(window, { key: "a" });
    await wait(4);
    expect(state.signOut).not.toHaveBeenCalled();
  });

  it("does nothing when switched off, or while files upload", async () => {
    state.idleMinutes = 0;
    const { unmount } = render(<IdleSignOut />);
    await wait(120);
    unmount();
    state.idleMinutes = 5;
    state.isBusy = true;
    markActive();
    render(<IdleSignOut />);
    await wait(120);
    expect(state.signOut).not.toHaveBeenCalled();
  });

  it("signs out straight away when the page is opened again too late", async () => {
    markActive(Date.now() - 60 * 60_000);
    state.signedInAt = "2025-12-31T12:00:00Z";
    render(<IdleSignOut />);
    await act(async () => undefined);
    expect(state.signOut).toHaveBeenCalled();
  });

  it("never signs out someone who has only just signed in", () => {
    markActive(0);
    expect(isIdleFor(5, new Date().toISOString())).toBe(false);
  });
});
