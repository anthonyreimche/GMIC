// Thumbnails: the photo's G'MIC look on its Library and Filmstrip thumbnail.
// Safelight draws thumbnails without the preview's stage (it is view-only), and
// hands each over once the photo's edit has settled. Run on so small a picture,
// a setting in pixels shows larger than in an export, as it does in Develop
// with the whole photo in view.

import { applySteps, type ApplyDeps } from "./apply";
import { photoSteps, type Item, type Step } from "./stack";
import type { ThumbnailFinisherContribution } from "./safelight";

export interface ThumbnailDeps extends ApplyDeps {
  /** Preferences ▸ G'MIC ▸ Show filters on thumbnails. */
  enabled(): boolean;
  installed(): Item[];
  /** Resolves once Develop's preview has gone first, or `signal` aborts. */
  previewIdle(signal: AbortSignal): Promise<void>;
}

/** All a step's result depends on: its name isn't. */
const workOf = (step: Step) => [step.kind === "filter" ? step.command : step.source, step.values, step.data ?? null];

export function thumbnailFinisher(deps: ThumbnailDeps): ThumbnailFinisherContribution {
  return {
    id: "gmic.thumbnail",
    describe({ paramBag }) {
      const steps = deps.enabled() ? photoSteps(deps.installed(), paramBag) : [];
      return steps.length > 0 ? JSON.stringify(steps.map(workOf)) : null;
    },
    async finish({ data, width, height }, { edit, signal }) {
      const steps = photoSteps(deps.installed(), edit.paramBag);
      if (steps.length === 0) return;
      await deps.previewIdle(signal);
      signal.throwIfAborted();
      const shown = await applySteps(deps, steps, { data, width, height, max: 255 }, { preview: true, signal });
      return { data: Uint8ClampedArray.from(shown.rgba, (v) => v * 255), width: shown.width, height: shown.height };
    },
  };
}
