// Where the pointer is over the photo, in the photo's own percent, for the
// points drawn on it.

import { api } from "../rt";
import type { OverlayRect } from "../safelight";

/** The pointer over the photo `image` in `el`'s layout px, as % of the photo, held to `limits`. */
export function percentAt(
  el: Element,
  e: { clientX: number; clientY: number },
  image: OverlayRect,
  limits: readonly [number, number],
): [number, number] {
  const p = api.develop.framePoint(el, e.clientX, e.clientY);
  const held = (v: number) => Math.min(limits[1], Math.max(limits[0], v));
  return [held(((p.x - image.x) / image.w) * 100), held(((p.y - image.y) / image.h) * 100)];
}
