// The photo G'MIC reads, rendered through Safelight's export.

import { describe, expect, it } from "vitest";
import { renderPng } from "../src/render";
import type { CatalogPhoto, RenderedPhoto } from "../src/safelight";

const PHOTO = { id: "a", filename: "IMG_1.CR3" } as CatalogPhoto;
const OPTIONS = { longEdge: null, bits: 16 } as const;

const fakeExport = (rendered: Promise<RenderedPhoto[]>) => ({ export: { renderPhotos: () => rendered } });

/** Core's render from Safelight 3.2.10: it runs until its signal fires, then
 *  resolves at once without the photo it was partway through. */
const stoppableExport = () => {
  const signals: (AbortSignal | undefined)[] = [];
  const renderPhotos = (_photos: CatalogPhoto[], _settings: unknown, _progress: unknown, options?: { signal?: AbortSignal }) => {
    signals.push(options?.signal);
    return new Promise<RenderedPhoto[]>((resolve) => {
      if (options?.signal?.aborted) resolve([]);
      options?.signal?.addEventListener("abort", () => resolve([]), { once: true });
    });
  };
  return { api: { export: { renderPhotos } }, signals };
};

describe("renderPng", () => {
  it("hands back the rendered PNG's bytes", async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
    const api = fakeExport(Promise.resolve([{ photo: PHOTO, blob, width: 3, height: 1 }]));
    expect([...(await renderPng(api, PHOTO, OPTIONS))]).toEqual([1, 2, 3]);
  });

  it("stops core's render of the photo as soon as the signal fires", async () => {
    const stop = new AbortController();
    const { api, signals } = stoppableExport();
    const rendering = renderPng(api, PHOTO, { ...OPTIONS, signal: stop.signal });
    stop.abort();
    await expect(rendering).rejects.toMatchObject({ name: "AbortError" });
    expect(signals).toEqual([stop.signal]);
  });

  it("says it was stopped for a signal that has already fired", async () => {
    const stop = new AbortController();
    stop.abort();
    const { api } = stoppableExport();
    await expect(renderPng(api, PHOTO, { ...OPTIONS, signal: stop.signal })).rejects.toMatchObject({ name: "AbortError" });
  });

  it("says it couldn't render a photo core couldn't decode", async () => {
    const api = fakeExport(Promise.resolve([{ photo: PHOTO, blob: null, width: 0, height: 0 }]));
    await expect(renderPng(api, PHOTO, OPTIONS)).rejects.toThrow("Safelight couldn't render the photo.");
  });
});
