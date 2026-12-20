// The grade's overlays: false colour and clipping, in place of the picture.
// Both backends build their shader code from the bands here. Plain data and maths, no renderer.
// The input is the screen's own sRGB, after the clip and before the dither.
//
// Use:
//   gradeCheck(1, [0.46, 0.46, 0.46]);   // the band of 18 % grey
import type { Rgb } from './colourspace.js';

/** A band: its name, the luma where it starts and ends, and its colour in sRGB. */
export type Band = readonly [name: string, from: number, to: number, colour: Rgb];
/**
 * False colour, after the layout of ARRI's chart: grey outside the bands.
 * The grey and the plus-one-stop bands stand where sRGB puts 18 % and 36 % light.
 */
export const FALSE_BANDS: readonly Band[] = [
  ['Black clip', 0, 0.01, [0.48, 0.2, 0.68]],
  ['Near black', 0.01, 0.04, [0.1, 0.42, 0.85]],
  ['18 % grey', 0.44, 0.48, [0.3, 0.72, 0.3]],
  ['+1 stop', 0.61, 0.66, [0.95, 0.6, 0.66]],
  ['Near white', 0.97, 0.99, [0.98, 0.88, 0.2]],
  ['White clip', 0.99, 2, [0.92, 0.18, 0.14]],
];
/** Clipping: all channels or one, at 255 and at 0. */
export const CLIP_COLOURS = {
  white: [0.92, 0.18, 0.14], high: [0.98, 0.6, 0.15], black: [0.1, 0.32, 0.9], low: [0.25, 0.75, 0.85],
} as const satisfies Record<string, Rgb>;
/** A channel that rounds to 255, and one that rounds to 0. */
export const CLIP_HIGH = 254.5 / 255, CLIP_LOW = 0.5 / 255;
/** The weights of Rec.709 luma, on sRGB values. */
export const LUMA = [0.2126, 0.7152, 0.0722] as const;

/** What an overlay shows for a screen colour: 1 is false colour, 2 clipping. */
export function gradeCheck(kind: number, c: Rgb): Rgb {
  const y = c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];
  if (kind === 1) return FALSE_BANDS.find(b => y >= b[1] && y < b[2])?.[3] ?? [y, y, y];
  const hi = Math.max(c[0], c[1], c[2]), lo = Math.min(c[0], c[1], c[2]);
  if (lo >= CLIP_HIGH) return CLIP_COLOURS.white;
  if (hi < CLIP_LOW) return CLIP_COLOURS.black;
  if (hi >= CLIP_HIGH) return CLIP_COLOURS.high;
  if (lo < CLIP_LOW) return CLIP_COLOURS.low;
  return [y, y, y];
}
