// What G'MIC runs. Every job is written into a command file loaded with `-m`,
// so the pipeline, a filter's arguments and a script's text never pass through
// gmic's own argument quoting. The photo comes in as a 16-bit PNG: it is
// scaled to G'MIC's 0–255 range, the job runs, and each image it leaves is
// clipped and scaled back for a 16-bit write.

import { guiLines, guiParams } from "./gui";
import type { Param } from "./params";

export const RUN = "_safelight_run";
export const ENTRY = "_safelight_job";

export type Job =
  /** A G'MIC command line: a pipeline, or a filter with its arguments. */
  | { kind: "line"; line: string; name?: string }
  /** A script's source, and the argument list its parameters make. `own`:
   *  the person wrote it, so an error names its line. */
  | { kind: "script"; source: string; args: string; name?: string; own?: boolean };

const DEFINITION = /^[A-Za-z_][A-Za-z0-9_]*\s*:/m;

/** Whether `source` defines commands (a name and a colon at the start of a
 *  line), so it is a command file with `main` as its entry. */
export function definesCommands(source: string): boolean {
  return DEFINITION.test(source);
}

const call = (name: string, args: string) => (args ? `${name} ${args}` : name);
const indent = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => (l.trim() === "" ? "" : `  ${l}`))
    .join("\n");

function runCommandFor(entry: string, inputBits: 8 | 16): string {
  const scale = inputBits === 16 ? ["  div 257"] : [];
  return [`${RUN} :`, ...scale, `  ${entry}`, "  foreach { cut 0,255 mul 257 }", ""].join("\n");
}

/** The command file for `job` on an input PNG of `inputBits` bits. */
export function commandFile(job: Job, inputBits: 8 | 16 = 16): string {
  const runCommand = (entry: string) => runCommandFor(entry, inputBits);
  if (job.kind === "line") return `${runCommand(ENTRY)}\n${ENTRY} :\n${indent(job.line)}\n`;
  if (definesCommands(job.source)) {
    if (!/^main\s*:/m.test(job.source)) {
      throw new Error("This script defines commands, so it needs one called main: that's where it starts.");
    }
    return `${runCommand(call("main", job.args))}\n${job.source}\n`;
  }
  const body = `${ENTRY}_body`;
  return `${runCommand(call(body, job.args))}\n${body} :\n${indent(job.source)}\n`;
}

export const STACK_RUN = "_safelight_stack";

const MAIN = /^main(\s*:)/m;

/** How a stack's image crosses to gmic and back: floats on G'MIC's 0–255
 *  scale, or 16-bit codes, half the bytes, for a result kept as codes. */
export type StackForm = "floats" | "codes";

/** The most bytes core hands back from a run (1 GB), less a file's header. */
const MOST_BYTES = 1024 ** 3 - 1024;

// The end of a stack run on codes. A see-through result that changed the
// photo's size goes onto black here: that is a quarter of its bytes, and of
// Polaroid's frame on a 45-megapixel photo it is what makes the rest fit. One
// that would still be refused leaves its size instead.
const CODES_END = [
  "  if d>1 slices 0 fi",
  "  if s>4 channels 0,3 fi",
  "  if (s==2||s==4)&&(w!=$_sl_width||h!=$_sl_height)",
  "    sh[0] 0,{s-2} sh[0] {0,s-1} div[2] 255 mul[1] [2] rm[1,2] channels 0,{s-2}",
  "  fi",
  "  mul 257 round",
  `  if w*h*s*2>${MOST_BYTES} ({w},{h}) o[-1] too-large.cimg,uint32 else o[0] out.cimg,uint16 fi`,
  "  rm",
];

/** The command file that runs a photo's stack on input.cimg: each job in turn
 *  on G'MIC's 0–255 scale, keeping the first image between them, and `vars` set
 *  first (the ones G'MIC-Qt sets for its filters). */
export function stackFile(jobs: readonly Job[], vars: Readonly<Record<string, string | number>> = {}, form: StackForm = "floats"): string {
  return stackLayout(jobs, vars, form).text;
}

/** A stack's command file, and the file line (from 1) each job's source
 *  starts on. */
function stackLayout(jobs: readonly Job[], vars: Readonly<Record<string, string | number>>, form: StackForm): { text: string; starts: number[] } {
  const calls: string[] = [];
  const definitions: string[] = [];
  /** Lines in each definition before its source: its header, or none. */
  const headers: number[] = [];
  jobs.forEach((raw, i) => {
    const job: Job = raw.kind === "script" ? { ...raw, source: raw.source.replace(/\r\n?/g, "\n") } : raw;
    const step = `_sl_step_${i + 1}`;
    if (job.kind === "line") {
      calls.push(step);
      headers.push(1);
      definitions.push(`${step} :\n${indent(job.line)}\n`);
    } else if (definesCommands(job.source)) {
      if (!MAIN.test(job.source)) throw new Error("A script that defines commands needs one called main: that's where it starts.");
      const main = `_sl_main_${i + 1}`;
      calls.push(call(main, job.args));
      headers.push(0);
      definitions.push(`${job.source.replace(MAIN, `${main}$1`).replace(/\s*$/, "")}\n`);
    } else {
      calls.push(call(step, job.args));
      headers.push(1);
      definitions.push(`${step} :\n${indent(job.source)}\n`);
    }
  });
  const sets = Object.entries(vars).map(([name, value]) => `  ${name}=${value}`);
  const codes = form === "codes";
  const run = [
    `${STACK_RUN} :`,
    ...(codes ? ["  div 257", "  _sl_width={w} _sl_height={h}"] : []),
    ...sets,
    ...calls.flatMap((c) => [`  ${c}`, "  k[0]"]),
    "  cut 0,255",
    ...(codes ? CODES_END : []),
    "",
  ].join("\n");
  const text = [run, ...definitions].join("\n");
  const linesIn = (s: string) => s.split("\n").length - 1;
  let at = linesIn(run) + 2;
  const starts = definitions.map((d, i) => {
    const start = at + headers[i];
    at += linesIn(d) + 1;
    return start;
  });
  return { text, starts };
}

const STEP_ERROR = /\*\*\* Error in \.\/_safelight_stack\/_sl_(?:step|main)_(\d+)\/\S*(?: \(file 'job\.gmic', line #(\d+)\))?/g;

/** G'MIC's error from a stack's run, placed by the step it came from: that
 *  step's name and, in a script the person wrote, its own line. */
export function stackError(message: string, jobs: readonly Job[], vars: Readonly<Record<string, string | number>> = {}, form: StackForm = "floats"): string {
  const { starts } = stackLayout(jobs, vars, form);
  return message.replace(STEP_ERROR, (whole: string, index: string, fileLine?: string) => {
    const i = Number(index) - 1;
    const job = jobs[i];
    if (!job?.name) return whole;
    const line = fileLine === undefined ? 0 : Number(fileLine) - starts[i] + 1;
    const place = job.kind === "script" && job.own && line >= 1 ? `, line ${line}` : "";
    return `*** Error in ${job.name}${place}`;
  });
}

/** The command line that runs a stack's command file on input.cimg. A stack
 *  run on codes writes its own result. */
export function stackArgs(form: StackForm = "floats"): string[] {
  const run = ["-v", "0", "-m", "job.gmic", "input.cimg", STACK_RUN];
  return form === "codes" ? run : [...run, "-o", "out.cimg,float32"];
}

/** The variables G'MIC-Qt sets for a filter run on a `width × height` image
 *  (layer, output and preview geometry), which G'MIC's filters read. A
 *  preview also has its area's size and the preview switch on. */
export function gmicVars(width: number, height: number, preview = false): Record<string, string | number> {
  const vars: Record<string, string | number> = {
    _host: "safelight",
    _input_layers: 1,
    _output_mode: 0,
    _output_messages: 0,
    _preview_x0: 0,
    _preview_y0: 0,
    _preview_x1: width - 1,
    _preview_y1: height - 1,
    _preview_width: width,
    _preview_height: height,
  };
  if (preview) Object.assign(vars, { _preview_area_width: width, _preview_area_height: height, _preview_enabled: 1 });
  return vars;
}

export const CATALOGUE = "_safelight_catalogue";

/** The command file that writes G'MIC's filter definitions, as its `update`
 *  downloads them, to filters.gmic: the file G'MIC-Qt reads its filters from.
 *  It writes nothing until that update has run once. */
export function catalogueFile(): string {
  return [
    `${CATALOGUE} :`,
    "  l[] { i cimgz:${_path_rc}update$_version.gmic onfail l[] { it ${_path_rc}update$_version.gmic onfail } }",
    "  if $! o[-1] raw:filters.gmic,uint8 fi",
    "",
  ].join("\n");
}

/** The command line that runs a command file on input.png and writes out.png
 *  (out_000000.png and on, when the job leaves several images). */
export function runArgs(): string[] {
  return ["-v", "0", "-m", "job.gmic", "input.png", RUN, "-o", "out.png,16"];
}

/** A script's settings, from `#@gui : Name = type(arguments)` lines written
 *  the way G'MIC-Qt reads them. Kinds it can't show are left out. */
export function scriptParams(source: string): Param[] {
  return guiParams(guiLines(source));
}
