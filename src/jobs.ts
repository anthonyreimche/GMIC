// Turning a filter or a script, with its settings, into a job for G'MIC.

import type { Catalogue, Filter, SettingsFile } from "./gmic/catalogue";
import { filterOf, findFilter } from "./gmic/catalogue";
import { argList, argSlots, defaultsOf, isSettable, keyOf, valuesFromAssignments, type Param, type ParamValue, type ParamValues, type SettableParam } from "./gmic/params";
import { scriptParams, type Job } from "./gmic/script";
import { findScript, type Script } from "./scripts";
import { enabledSteps, type Item, type Stack } from "./stack";
import { editorFor } from "./interactive";

export function filterJob(filter: Filter, values: ParamValues, command = filter.command): Job {
  const slots = argSlots(filter.params, values);
  const line = slots.length > 0 ? `${command} ${slots.join(",")}` : command;
  const file = filter.settingsFile;
  if (!file) return { kind: "line", line };
  return { kind: "line", line: `${settingsLine(file, slots.slice(0, -2))}\n${line}` };
}

/** Stands in for a settings file G'MIC-Qt's preview would have written: the
 *  reader then makes the empty file with `row` filled from `slots`, as the
 *  preview command fills it. Each step that reads the file sets it again. */
function settingsLine(file: SettingsFile, slots: readonly string[]): string {
  return `m "${file.reader} : ${file.empty} sh. ${file.row},${file.row},0,0 f. ${slots.join(",")} rm."`;
}

export function scriptJob(source: string, values: ParamValues): Job {
  return { kind: "script", source, args: argList(scriptParams(source), values) };
}

export function namedFilterJob(catalogue: Catalogue, name: string, assignments: readonly string[]): Job {
  const filter = findFilter(catalogue, name);
  if (!filter) throw new Error(`No filter "${name}". gmic filters <words> searches them.`);
  return filterJob(filter, valuesFromAssignments(filter.params, assignments));
}

export function namedScriptJob(scripts: readonly Script[], name: string | null, source: string | null, assignments: readonly string[]): Job {
  let text = source;
  if (text === null) {
    const script = findScript(scripts, name ?? "");
    if (!script) throw new Error(`No script "${name}". gmic scripts lists them.`);
    text = script.source;
  }
  return scriptJob(text, valuesFromAssignments(scriptParams(text), assignments));
}

/** A step's settings: its filter's, from the list, or its script's own. */
export function stepParams(step: Item, catalogue: Catalogue | null): Param[] {
  if (step.kind === "script") return scriptParams(step.source);
  return (catalogue && filterOf(catalogue, step)?.params) || [];
}

const isNumbers = (v: unknown, length?: number): v is number[] =>
  Array.isArray(v) && v.every((n) => typeof n === "number" && Number.isFinite(n)) && (length === undefined || v.length === length);

function fits(p: SettableParam, v: ParamValue | undefined): boolean {
  switch (p.kind) {
    case "float":
    case "int":
    case "choice":
      return typeof v === "number" && Number.isFinite(v);
    case "bool":
      return typeof v === "boolean";
    case "text":
      return typeof v === "string";
    case "color":
      return isNumbers(v) && v.length >= 3;
    case "point":
      return isNumbers(v, 2);
  }
}

/** The defaults, with each stored value that still fits its setting. */
export function stepValues(params: readonly Param[], stored: ParamValues): ParamValues {
  const values = defaultsOf(params);
  for (const p of params) if (isSettable(p) && fits(p, stored[keyOf(p)])) values[keyOf(p)] = stored[keyOf(p)];
  return values;
}

export type { PointMap } from "./interactive/editors";
import type { PointMap } from "./interactive/editors";

function mapPoints(params: readonly Param[], values: ParamValues, map: PointMap | undefined): ParamValues {
  if (!map) return values;
  const out = { ...values };
  for (const p of params) if (p.kind === "point" && isNumbers(out[keyOf(p)], 2)) out[keyOf(p)] = map(out[keyOf(p)] as number[]);
  return out;
}

/** The jobs a stack's enabled steps make, in order. `map` moves points from
 *  the frame to the part of it G'MIC is given (a zoomed preview's window). */
export function stepJobs(stack: Stack, catalogue: Catalogue | null, map?: PointMap): Job[] {
  return enabledSteps(stack).map((step) => {
    if (step.kind === "script") {
      const params = scriptParams(step.source);
      return { kind: "script", source: step.source, args: argList(params, mapPoints(params, stepValues(params, step.values), map)), name: step.name, own: true };
    }
    if (!catalogue) throw new Error("G'MIC's filter list isn't loaded.");
    const filter = filterOf(catalogue, step);
    if (!filter) throw new Error(`This G'MIC has no "${step.name}" filter. Update G'MIC's filters in Preferences.`);
    const values = stepValues(filter.params, step.values);
    if (filter.interactive) {
      const editor = editorFor(filter.command);
      if (!editor) throw new Error(`"${filter.name}" only works in G'MIC's own window, which Safelight doesn't open.`);
      return { ...editor.job(filter, values, step.data, map), name: step.name };
    }
    return { ...filterJob(filter, mapPoints(filter.params, values, map)), name: step.name };
  });
}

/** Whether an enabled step's preview needs the whole photo, not only the
 *  part a zoomed view shows: its editor says so (Colorize, whose colours
 *  fill regions reaching past the view). */
export function needsWholePhoto(stack: Stack, catalogue: Catalogue | null): boolean {
  if (!catalogue) return false;
  return enabledSteps(stack).some((step) => {
    if (step.kind !== "filter") return false;
    const filter = filterOf(catalogue, step);
    return filter?.interactive === true && editorFor(filter.command)?.previewScale === "whole";
  });
}
