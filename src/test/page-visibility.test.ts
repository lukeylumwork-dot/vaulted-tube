import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { unlessHidden, whileVisible } from "@/lib/pageVisibility";
import { setTabHidden } from "@/test/tab";

beforeEach(() => setTabHidden(false));
afterEach(() => setTabHidden(false));

describe("whileVisible", () => {
  it("waits for a hidden tab to be looked at before reading", async () => {
    setTabHidden(true);
    const read = vi.fn().mockResolvedValue(95);
    const result = whileVisible(read);
    await Promise.resolve();
    expect(read).not.toHaveBeenCalled();

    setTabHidden(false);
    await expect(result).resolves.toBe(95);
  });

  it.each([
    ["finds nothing", () => Promise.resolve(null)],
    ["fails", () => Promise.reject(new Error("took too long"))],
  ])("tries again when it %s because the owner left", async (_case, fail) => {
    const read = vi.fn()
      .mockImplementationOnce(() => { setTabHidden(true); return fail(); })
      .mockResolvedValueOnce(95);
    const result = whileVisible<number | null>(read);
    await new Promise((resolve) => setTimeout(resolve));
    expect(read).toHaveBeenCalledTimes(1);

    setTabHidden(false);
    await expect(result).resolves.toBe(95);
  });

  it("doesn't repeat a failure the owner was there for", async () => {
    const read = vi.fn().mockResolvedValue(null);
    await expect(whileVisible(read)).resolves.toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("stops waiting when cancelled", async () => {
    setTabHidden(true);
    const controller = new AbortController();
    const result = whileVisible(vi.fn(), controller.signal);
    controller.abort();
    await expect(result).rejects.toThrow();
  });
});

describe("unlessHidden", () => {
  it("gives the result, or nothing once the tab is hidden", async () => {
    await expect(unlessHidden(Promise.resolve(95))).resolves.toBe(95);
    const waiting = unlessHidden(new Promise(() => undefined));
    setTabHidden(true);
    await expect(waiting).resolves.toBeUndefined();
  });
});
