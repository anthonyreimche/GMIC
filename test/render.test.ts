// The photo G'MIC reads, rendered through Safelight's export.

import { describe, expect, it } from "vitest";
import { renderPng } from "../src/render";
import type { CatalogPhoto, RenderedPhoto } from "../src/safelight";

const PHOTO = { id: "a", filename: "IMG_1.CR3" } as CatalogPhoto;
const OPTIONS = { longEdge: null, bits: 16 } as const;

const fakeExport = (rendered: Promise<RenderedPhoto[]>) => ({ export: { renderPhotos: () => rendered } });

describe("renderPng", () => {
  it("hands back the rendered PNG's bytes", async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
    const api = fakeExport(Promise.resolve([{ photo: PHOTO, blob, width: 3, height: 1 }]));
    expect([...(await renderPng(api, PHOTO, OPTIONS))]).toEqual([1, 2, 3]);
  });

  it("stops as soon as the signal fires, though core's render of the photo goes on", async () => {
    const stop = new AbortController();
    const api = fakeExport(new Promise<RenderedPhoto[]>(() => {}));
    const rendering = renderPng(api, PHOTO, { ...OPTIONS, signal: stop.signal });
    stop.abort();
    await expect(rendering).rejects.toMatchObject({ name: "AbortError" });
  });

  it("doesn't start waiting on a signal that has already fired", async () => {
    const stop = new AbortController();
    stop.abort();
    const api = fakeExport(new Promise<RenderedPhoto[]>(() => {}));
    await expect(renderPng(api, PHOTO, { ...OPTIONS, signal: stop.signal })).rejects.toMatchObject({ name: "AbortError" });
  });
});
