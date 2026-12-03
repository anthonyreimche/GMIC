// A photo as the PNG G'MIC reads, through Safelight's own render.

import type { CatalogPhoto, SafelightAPI } from "./safelight";

type Settings = Pick<SafelightAPI["settings"], "get" | "set">;

export const SIZES: readonly { value: string; label: string }[] = [
  { value: "full", label: "Full size" },
  { value: "4096", label: "4096 px" },
  { value: "2048", label: "2048 px" },
  { value: "1024", label: "1024 px" },
];

/** The long edge results are rendered at, or null for the photo's own size. */
export function renderSize(settings: Settings): number | null {
  const stored = settings.get<unknown>("size", null);
  return typeof stored === "number" && stored > 0 ? stored : null;
}

export function setRenderSize(settings: Settings, value: string): void {
  settings.set("size", value === "full" ? null : Number(value));
}

export const PREVIEW_SIZE = 1024;

/** `work`, or an AbortError as soon as `signal` fires. Core's render checks its
 *  signal only between photos, so a one-photo render would otherwise hold a
 *  stop until it ends; the abandoned render finishes unseen. */
function untilStopped<T>(work: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (!signal) return work;
  return new Promise<T>((resolve, reject) => {
    const stop = () => reject(new DOMException("Stopped", "AbortError"));
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
    if (signal.aborted) stop();
    else signal.addEventListener("abort", stop, { once: true });
  });
}

export async function renderPng(
  api: { export: Pick<SafelightAPI["export"], "renderPhotos"> },
  photo: CatalogPhoto,
  options: { longEdge: number | null; bits: 8 | 16; signal?: AbortSignal },
): Promise<Uint8Array> {
  const rendering = api.export.renderPhotos(
    [photo],
    {
      format: "image/png",
      pngBitDepth: options.bits,
      colorSpace: "srgb",
      includeMetadata: false,
      sharpenAmount: 0,
      longEdge: options.longEdge,
    },
    undefined,
    { processors: false, signal: options.signal },
  );
  const [rendered] = await untilStopped(rendering, options.signal);
  if (!rendered?.blob) throw new Error("Safelight couldn't render the photo.");
  return new Uint8Array(await rendered.blob.arrayBuffer());
}
