// A photo's G'MIC look applied to pixels Safelight hands over: an export's, or
// a thumbnail's.

import type { Codes, Codes16 } from "./gmic/cimg";
import type { Catalogue } from "./gmic/catalogue";
import type { StackRunOptions } from "./gmic/engine";
import { gmicVars, type Job } from "./gmic/script";
import { stepJobs } from "./jobs";
import type { Step } from "./stack";

export interface ApplyDeps {
  catalogue(): Promise<Catalogue>;
  runCodes(input: Codes, jobs: readonly Job[], options?: StackRunOptions): Promise<Codes16>;
}

/** What `steps` make of `codes`, at the size G'MIC gives. */
export async function applySteps(deps: ApplyDeps, steps: readonly Step[], codes: Codes, options: { preview?: boolean; signal?: AbortSignal } = {}): Promise<Codes16> {
  const catalogue = steps.some((s) => s.kind === "filter") ? await deps.catalogue() : null;
  options.signal?.throwIfAborted();
  const jobs = stepJobs(steps, catalogue);
  return deps.runCodes(codes, jobs, { vars: gmicVars(codes.width, codes.height, options.preview), signal: options.signal });
}
