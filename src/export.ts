// Export: the photo's G'MIC look applied to the exported pixels at their own
// size, so pixel-sized settings act at true scale. The live view's stage never
// draws in an export (it is view-only); this is where the look is made.

import { applySteps, type ApplyDeps } from "./apply";
import { photoSteps, type Item } from "./stack";
import type { EditState, ExportFrame, ExportProcessorContribution } from "./safelight";

export interface ExportDeps extends ApplyDeps {
  installed(): Item[];
  editState(photoId: string): Promise<EditState | null>;
}

const MAX = 65535;

/** The bag at the edit's cursor, as Develop and Export open it. */
function savedBag(edit: EditState | null): Record<string, unknown> | null {
  if (!edit || edit.stack.length === 0) return null;
  const index = typeof edit.currentIndex === "number" ? Math.trunc(edit.currentIndex) : NaN;
  const at = Number.isNaN(index) ? edit.stack.length - 1 : Math.min(Math.max(index, 0), edit.stack.length - 1);
  return edit.stack[at].paramBag ?? null;
}

export function exportProcessor(deps: ExportDeps): ExportProcessorContribution {
  return {
    id: "gmic.export",
    label: "G'MIC",
    settings: [{ key: "enabled", label: "Apply G'MIC filters", hint: "Each photo's G'MIC panels, as it shows them in Develop.", type: "boolean", default: true }],
    async processPixels(frame, photo, settings): Promise<ExportFrame | void> {
      if (settings.enabled === false) return;
      const steps = photoSteps(deps.installed(), savedBag(await deps.editState(photo.id)));
      if (steps.length === 0) return;
      const { data: codes, width, height } = frame;
      const shown = await applySteps(deps, steps, { data: codes, width, height, max: MAX });
      const data = new Uint16Array(shown.rgba.length);
      for (let i = 0; i < data.length; i++) data[i] = Math.round(Math.min(1, Math.max(0, shown.rgba[i])) * MAX);
      return { ...frame, data, width: shown.width, height: shown.height };
    },
  };
}
