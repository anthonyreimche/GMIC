// A photo's G'MIC look applied to pixels Safelight hands over: an export's, or
// a thumbnail's.

import { fromRgba, type Planar } from "./gmic/cimg";
import type { Catalogue } from "./gmic/catalogue";
import type { StackRunOptions } from "./gmic/engine";
import { gmicVars, type Job } from "./gmic/script";
import { stepJobs } from "./jobs";
import { composite, type Picture } from "./preview";
import type { Step } from "./stack";

export interface ApplyDeps {
  catalogue(): Promise<Catalogue>;
  runStack(input: Planar, jobs: readonly Job[], options?: StackRunOptions): Promise<Planar>;
}

/** RGBA codes, 0 to `max`. */
export interface Codes {
  data: ArrayLike<number>;
  width: number;
  height: number;
  max: number;
}

/** What `steps` make of `codes`, as RGBA floats 0–1 at the size G'MIC gives. */
export async function applySteps(deps: ApplyDeps, steps: readonly Step[], codes: Codes, options: { preview?: boolean; signal?: AbortSignal } = {}): Promise<Picture> {
  const { data, width, height, max } = codes;
  const catalogue = steps.some((s) => s.kind === "filter") ? await deps.catalogue() : null;
  options.signal?.throwIfAborted();
  const jobs = stepJobs(steps, catalogue);
  const result = await deps.runStack(fromRgba(data, width, height, 255 / max), jobs, { vars: gmicVars(width, height, options.preview), signal: options.signal });
  const rgba = new Float32Array(data.length);
  for (let i = 0; i < rgba.length; i++) rgba[i] = data[i] / max;
  return composite(result, { rgba, width, height });
}
