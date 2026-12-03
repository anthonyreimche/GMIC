// G'MIC's colours (0-255 per channel) as the hue, saturation and lightness
// api.ui.ColourField takes.

import { React } from "./rt";
import type { ColourValue, Hsl } from "./safelight";

/** ColourField's eyedropper samples a capture, which never draws G'MIC's
 *  preview: the photo without G'MIC. */
export const OWN_EFFECT_LEFT_OUT = { paramBag: {} };

export function hslOf(rgb: readonly number[]): Hsl {
  const [r, g, b] = [0, 1, 2].map((i) => Math.max(0, Math.min(255, rgb[i] ?? 0)) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { hue: 0, saturation: 0, lightness: lightness * 100 };
  const saturation = d / (1 - Math.abs(2 * lightness - 1));
  const sector = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: sector * 60, saturation: saturation * 100, lightness: lightness * 100 };
}

export function hslTo255(c: Hsl): number[] {
  const s = Math.max(0, Math.min(100, c.saturation)) / 100;
  const l = Math.max(0, Math.min(100, c.lightness)) / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + (((c.hue % 360) + 360) % 360) / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

const sameRgb = (a: readonly number[], b: readonly number[]) => [0, 1, 2].every((i) => a[i] === b[i]);

/** A colour field's channels for `rgb`. They are kept as last set while they
 *  still make `rgb`: derived afresh, a grey's hue would fall to 0 mid-drag. */
export function useHsl(rgb: readonly number[]): [Hsl, (c: ColourValue) => number[]] {
  const [kept, setKept] = React.useState(() => hslOf(rgb));
  const hsl = sameRgb(hslTo255(kept), rgb) ? kept : hslOf(rgb);
  const change = (c: ColourValue): number[] => {
    const next = { hue: c.hue, saturation: c.saturation ?? hsl.saturation, lightness: c.lightness ?? hsl.lightness };
    setKept(next);
    return hslTo255(next);
  };
  return [hsl, change];
}
