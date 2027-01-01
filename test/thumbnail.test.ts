import { describe, expect, it } from "vitest";
import { thumbnailFinisher, type ThumbnailDeps } from "../src/thumbnail";
import type { Codes } from "../src/gmic/cimg";
import type { Catalogue } from "../src/gmic/catalogue";
import type { Job } from "../src/gmic/script";
import type { Item } from "../src/stack";
import type { CatalogPhoto, DevelopParams, ThumbnailPicture } from "../src/safelight";

const BLUR: Item = { id: "a", kind: "filter", name: "Blur", command: "fx_blur" };
const GLOW: Item = { id: "s", kind: "script", name: "Glow", source: "blur 1" };
const catalogue: Catalogue = {
  version: "4.0.7",
  categories: [{ name: "D", filters: [{ name: "Blur", category: "D", command: "fx_blur", previewScale: "any", params: [{ kind: "float", name: "R", pos: 1, default: 1, min: 0, max: 9 }] }] }],
};
const ON = { "gmic.f.a": { on: true, values: { R: 3 } } };

const edit = (paramBag: Record<string, unknown>) => ({ params: {} as DevelopParams, paramBag });
const picture = (): ThumbnailPicture => ({ data: new Uint8ClampedArray([255, 0, 51, 255, 0, 255, 0, 255]), width: 2, height: 1 });
const context = (paramBag: Record<string, unknown>, signal = new AbortController().signal) => ({ photo: { id: "p1" } as CatalogPhoto, edit: edit(paramBag), signal });

function deps(over: Partial<ThumbnailDeps> = {}) {
  const runs: { input: Codes; jobs: readonly Job[]; vars?: Readonly<Record<string, string | number>>; signal?: AbortSignal }[] = [];
  const order: string[] = [];
  const d: ThumbnailDeps = {
    enabled: () => true,
    installed: () => [BLUR, GLOW],
    catalogue: async () => catalogue,
    previewIdle: async () => void order.push("idle"),
    runCodes: async (input, jobs, options) => {
      order.push("run");
      runs.push({ input, jobs, vars: options?.vars, signal: options?.signal });
      return { width: 4, height: 3, data: new Uint16Array(48).fill(51 * 257 + 100) };
    },
    ...over,
  };
  return { finisher: thumbnailFinisher(d), runs, order };
}

describe("what it says it does to a thumbnail", () => {
  it("is nothing without a switched-on filter, or with thumbnails turned off", () => {
    expect(deps().finisher.describe(edit({}))).toBeNull();
    expect(deps().finisher.describe(edit({ "gmic.f.a": { on: false, values: {} } }))).toBeNull();
    expect(deps({ enabled: () => false }).finisher.describe(edit(ON))).toBeNull();
    expect(deps({ installed: () => [GLOW] }).finisher.describe(edit(ON))).toBeNull();
  });

  it("changes with a setting, a script's text and the order, and not with a name", () => {
    const both = { ...ON, "gmic.f.s": { on: true, values: {} } };
    const of = (items: Item[], bag: Record<string, unknown> = both) => deps({ installed: () => items }).finisher.describe(edit(bag));
    const first = of([BLUR, GLOW]);
    expect(first).toEqual(expect.any(String));
    expect(of([BLUR, GLOW])).toBe(first);
    expect(of([{ ...BLUR, name: "Renamed" }, GLOW])).toBe(first);
    expect(of([GLOW, BLUR])).not.toBe(first);
    expect(of([BLUR, { ...GLOW, source: "blur 2" } as Item])).not.toBe(first);
    expect(of([BLUR, GLOW], { ...both, "gmic.f.a": { on: true, values: { R: 4 } } })).not.toBe(first);
  });
});

describe("finishing a thumbnail", () => {
  it("runs the photo's filters on it as the preview does, and hands back G'MIC's picture at its size", async () => {
    const { finisher, runs } = deps();
    const { signal } = new AbortController();
    const out = (await finisher.finish(picture(), context(ON, signal))) as ThumbnailPicture;
    expect(runs).toHaveLength(1);
    expect(runs[0].jobs).toEqual([{ kind: "line", line: "fx_blur 3", name: "Blur" }]);
    expect(runs[0].input).toMatchObject({ width: 2, height: 1, max: 255 });
    expect(Array.from(runs[0].input.data)).toEqual([255, 0, 51, 255, 0, 255, 0, 255]);
    expect(runs[0].vars).toMatchObject({ _preview_width: 2, _preview_height: 1, _preview_enabled: 1 });
    expect(runs[0].signal).toBe(signal);
    expect([out.width, out.height, out.data.length]).toEqual([4, 3, 48]);
    expect([...out.data.slice(0, 4)]).toEqual([51, 51, 51, 51]);
  });

  it("waits for the preview in Develop, which goes first", async () => {
    const { finisher, order } = deps();
    await finisher.finish(picture(), context(ON));
    expect(order).toEqual(["idle", "run"]);
  });

  it("starts nothing once stopped", async () => {
    const stop = new AbortController();
    const { finisher, runs } = deps({ previewIdle: async () => stop.abort() });
    await expect(finisher.finish(picture(), context(ON, stop.signal))).rejects.toThrow();
    expect(runs).toHaveLength(0);
  });

  it("reads no filter list for scripts alone, and passes G'MIC's error on", async () => {
    const { finisher } = deps({
      catalogue: async () => {
        throw new Error("asked");
      },
      runCodes: async () => {
        throw new Error("G'MIC: no");
      },
    });
    await expect(finisher.finish(picture(), context({ "gmic.f.s": { on: true, values: {} } }))).rejects.toThrow("G'MIC: no");
  });
});
