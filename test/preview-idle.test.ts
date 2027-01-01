import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDeps } from "../src/index";
import { initRuntime } from "../src/rt";
import { PREVIEW_FIRST_MS, previewIdle, resetShared, shared } from "../src/state";
import { fakeApi } from "./support/fake-api";

const busy = (on: boolean) => shared().setState({ status: { busy: on, error: null } });

/** Whether `wait` has ended by now. */
async function ended(wait: Promise<void>): Promise<boolean> {
  let over = false;
  void wait.then(() => (over = true));
  await vi.advanceTimersByTimeAsync(0);
  return over;
}

describe("a thumbnail's wait for Develop's preview", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    const rig = fakeApi();
    initRuntime(rig.api);
    resetShared(createDeps(rig.api));
  });
  afterEach(() => vi.useRealTimers());

  it("is none while no preview runs", async () => {
    expect(await ended(previewIdle(new AbortController().signal))).toBe(true);
  });

  it("ends with the preview", async () => {
    busy(true);
    const wait = previewIdle(new AbortController().signal);
    expect(await ended(wait)).toBe(false);
    busy(false);
    expect(await ended(wait)).toBe(true);
  });

  it("ends when stopped, and after a while for a preview that runs on", async () => {
    busy(true);
    const stop = new AbortController();
    const stopped = previewIdle(stop.signal);
    stop.abort();
    expect(await ended(stopped)).toBe(true);
    const long = previewIdle(new AbortController().signal);
    expect(await ended(long)).toBe(false);
    await vi.advanceTimersByTimeAsync(PREVIEW_FIRST_MS);
    expect(await ended(long)).toBe(true);
  });
});
