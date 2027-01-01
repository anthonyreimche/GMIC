// The gmic program, through api.programs: runs a job on a photo's pixels and
// reads G'MIC's filter definitions, version and help. The program is the one the
// person chose for this extension (the first one kept).

import { parseFilterFile, type Catalogue } from "./catalogue";
import { decodeCimg, decodeCodes, encodeCimg, encodeCodes, type Codes, type Codes16, type Planar } from "./cimg";
import { CATALOGUE, catalogueFile, commandFile, runArgs, stackArgs, stackError, stackFile, type Job, type StackForm } from "./script";
import type { KeptProgram, ProgramRunOptions, ProgramRunResult, ProgramsAPI } from "../safelight";

export type Programs = Pick<ProgramsAPI, "list" | "run">;

export class NotSetUpError extends Error {
  constructor() {
    super("G'MIC isn't set up. Set it up in Preferences ▸ G'MIC, or from the G'MIC store.");
    this.name = "NotSetUpError";
  }
}

export class NeedsUpdateError extends Error {
  constructor() {
    super("G'MIC has no filter list yet: it comes with G'MIC's update. Run gmic update, or choose Download filters in the G'MIC store.");
    this.name = "NeedsUpdateError";
  }
}

/** A result of `width × height`, more than Safelight reads back from a run. */
export class TooLargeError extends Error {
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    super(`G'MIC's result is ${width} × ${height} pixels, too large to bring back.`);
    this.name = "TooLargeError";
  }
}

export interface RunOptions {
  signal?: AbortSignal;
  onOutput?: ProgramRunOptions["onOutput"];
}

export interface StackRunOptions extends RunOptions {
  /** Variables set before the first step, as G'MIC-Qt sets them. */
  vars?: Readonly<Record<string, string | number>>;
}

export interface GmicEngine {
  program(): Promise<KeptProgram | null>;
  /** Runs `job` on a PNG and returns the PNGs it leaves, in order. */
  run(input: Uint8Array, job: Job, options?: RunOptions): Promise<Uint8Array[]>;
  /** Runs `jobs` in turn on a float image on G'MIC's 0–255 scale and
   *  returns the image the last leaves. */
  runStack(input: Planar, jobs: readonly Job[], options?: StackRunOptions): Promise<Planar>;
  /** The same on a picture's codes, its result in 16-bit codes: for a picture
   *  kept as codes, at half the memory. */
  runCodes(input: Codes, jobs: readonly Job[], options?: StackRunOptions): Promise<Codes16>;
  catalogue(options?: RunOptions): Promise<Catalogue>;
  /** Downloads G'MIC's latest filter definitions, then reads the list again. */
  update(options?: RunOptions): Promise<Catalogue>;
  version(): Promise<string>;
  help(topic: string): Promise<string>;
  /** Forget the cached filter list (after the program changes). */
  reset(): void;
}

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const RUN_TIMEOUT_MS = 60 * 60 * 1000;
const QUICK_TIMEOUT_MS = 5 * 60 * 1000;

export function pngBitDepth(bytes: Uint8Array): number {
  const isPng = bytes.length > 24 && PNG_SIGNATURE.every((b, i) => bytes[i] === b);
  if (!isPng) throw new Error("Safelight's render isn't a PNG.");
  return bytes[24];
}

const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;
const clean = (text: string) => text.replace(ANSI, "").replace(/\r/g, "");

/** What went wrong in a run, in G'MIC's own words where it gave some. */
export function gmicError(result: ProgramRunResult): string {
  if (result.killed === "timeout") return "G'MIC took too long and was stopped.";
  if (result.killed === "cancelled") return "Stopped.";
  const lines = clean(result.stderr)
    .split("\n")
    .map((l) => l.replace(/^\s*\[gmic\]\s?/, "").trim())
    .filter(Boolean);
  const errors = lines.filter((l) => l.includes("***"));
  const shown = errors.length > 0 ? errors : lines.slice(-6);
  if (shown.length > 0) return `G'MIC: ${shown.join("\n")}`;
  return `G'MIC stopped with exit code ${result.exitCode ?? "unknown"}.`;
}

const utf8 = (text: string) => new TextEncoder().encode(text);

/** out.png, or out_000000.png and on, in order. */
function images(files: Record<string, Uint8Array>): Uint8Array[] {
  return Object.keys(files)
    .filter((name) => /^out(_\d+)?\.png$/.test(name))
    .sort()
    .map((name) => files[name]);
}

/** `onChange` is called when what failed before may work now: another program
 *  was chosen, or the filter list was downloaded. */
export function createEngine(programs: Programs, onChange: () => void = () => {}): GmicEngine {
  let cached: { token: string; catalogue: Promise<Catalogue> } | null = null;

  async function program(): Promise<KeptProgram | null> {
    const [first] = await programs.list();
    return first ?? null;
  }

  async function token(): Promise<string> {
    const p = await program();
    if (!p) throw new NotSetUpError();
    return p.token;
  }

  async function exec(args: string[], options: ProgramRunOptions): Promise<ProgramRunResult> {
    const result = await programs.run(await token(), args, options);
    if (result.killed === "cancelled") throw new DOMException("Stopped.", "AbortError");
    if (result.exitCode !== 0 || result.killed) throw new Error(gmicError(result));
    return result;
  }

  async function execStack(input: Uint8Array, jobs: readonly Job[], options: StackRunOptions, form: StackForm): Promise<Record<string, Uint8Array>> {
    const result = await exec(stackArgs(form), {
      files: { "input.cimg": input, "job.gmic": utf8(stackFile(jobs, options.vars, form)) },
      outputs: form === "codes" ? ["out.cimg", "too-large.cimg"] : ["out.cimg"],
      timeoutMs: RUN_TIMEOUT_MS,
      signal: options.signal,
      onOutput: options.onOutput,
    }).catch((e: unknown) => {
      throw e instanceof Error && e.constructor === Error ? new Error(stackError(e.message, jobs, options.vars, form)) : e;
    });
    return result.files;
  }

  async function readCatalogue(options: RunOptions): Promise<Catalogue> {
    const result = await exec(["-v", "0", "-m", "catalogue.gmic", CATALOGUE], {
      files: { "catalogue.gmic": utf8(catalogueFile()) },
      outputs: ["filters.gmic"],
      timeoutMs: QUICK_TIMEOUT_MS,
      signal: options.signal,
    });
    const file = result.files["filters.gmic"];
    const catalogue = file ? parseFilterFile(new TextDecoder().decode(file)) : null;
    if (!catalogue || catalogue.categories.length === 0) throw new NeedsUpdateError();
    return catalogue;
  }

  async function catalogue(options: RunOptions = {}): Promise<Catalogue> {
    const current = await token();
    if (cached?.token !== current) {
      const pending = readCatalogue(options);
      cached = { token: current, catalogue: pending };
      pending.catch(() => {
        if (cached?.catalogue === pending) cached = null;
      });
    }
    return cached.catalogue;
  }

  return {
    program,
    async run(input, job, options = {}) {
      const bits = pngBitDepth(input) === 16 ? 16 : 8;
      const result = await exec(runArgs(), {
        files: { "input.png": input, "job.gmic": utf8(commandFile(job, bits)) },
        outputs: ["out.png", "out_*"],
        timeoutMs: RUN_TIMEOUT_MS,
        signal: options.signal,
        onOutput: options.onOutput,
      });
      const out = images(result.files);
      if (out.length === 0) throw new Error("G'MIC left no image to save.");
      return out;
    },
    async runStack(input, jobs, options = {}) {
      const file = (await execStack(encodeCimg(input), jobs, options, "floats"))["out.cimg"];
      const [first] = file ? decodeCimg(file) : [];
      if (!first) throw new Error("G'MIC left no image.");
      return first;
    },
    async runCodes(input, jobs, options = {}) {
      const files = await execStack(encodeCodes(input), jobs, options, "codes");
      const tooLarge = files["too-large.cimg"];
      if (tooLarge) {
        const [width, height] = decodeCimg(tooLarge)[0].data;
        throw new TooLargeError(width, height);
      }
      const file = files["out.cimg"];
      const picture = file ? decodeCodes(file, input) : null;
      if (!picture) throw new Error("G'MIC left no image.");
      return picture;
    },
    catalogue,
    async update(options = {}) {
      await exec(["-v", "0", "update"], { timeoutMs: QUICK_TIMEOUT_MS, signal: options.signal, onOutput: options.onOutput });
      cached = null;
      const updated = await catalogue(options);
      onChange();
      return updated;
    },
    async version() {
      const result = await exec(["version"], { timeoutMs: QUICK_TIMEOUT_MS });
      return /(\d+\.\d+\.\d+)/.exec(clean(result.stdout + result.stderr))?.[1] ?? "unknown";
    },
    async help(topic) {
      const result = await exec(["help", topic], { timeoutMs: QUICK_TIMEOUT_MS });
      return clean(result.stdout || result.stderr).replace(/^\n+|\s+$/g, "");
    },
    reset() {
      cached = null;
      onChange();
    },
  };
}
