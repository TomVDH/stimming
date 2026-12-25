// Bokeh's front: the knobs of makeBokeh() in bokeh-tsl.ts, and no renderer.
// hotT, hotW and rim match BOKEH in bokeh.js.
import type { FxSpec } from './fx-spec.js';

const D = { radius: 0.018, focus: 6, range: 10, blades: 0, hotT: 1, hotW: 2, rim: 0.3, edge: 0, res: 1 };

export const BOKEH_FX = {
  id: 'bokeh', role: 'pass', group: 'Bokeh', defaults: D,
  neutral: { radius: 0 },
  units: { radius: [100, ' %', 2], focus: [1, ' m', 1], range: [1, ' m', 1], res: [100, ' %', 0] },
  rows: [
    ['radius', 'Disc size', 0, 0.06, 0.0005, D.radius, 'The largest disc, as a share of the frame height.'],
    ['focus', 'Focus distance', 0.5, 60, 0.1, D.focus, 'The distance where the picture is sharp.'],
    ['range', 'Range', 0.5, 60, 0.1, D.range, 'How far from the focus distance the disc reaches full size.'],
    ['blades', 'Blades', 0, 9, 1, D.blades, '0 to 2 keep the disc round. 3 to 9 give an aperture polygon.'],
    ['hotT', 'Hot point', 0, 4, 0.01, D.hotT, 'The brightness where a pixel counts as a light.'],
    ['hotW', 'Hot weight', 0, 20, 0.1, D.hotW, 'Brightens lights before the blur, so they open into bright discs.'],
    ['rim', 'Rim', 0, 1, 0.01, D.rim, '0 gives an even disc. 1 gives a bright ring at the edge.'],
    ['edge', 'Edges', 0, 1, 0.01, D.edge, 'Keeps sharp things out of the blur. Above 0 frays half-sharp lamps.'],
    ['res', 'Resolution', 0.25, 1, 0.25, D.res, 'The blur buffer\u2019s size, as a share of the frame.'],
  ],
  sections: [['Depth of field', ['radius', 'focus', 'range']], ['Disc', ['blades', 'rim', 'hotT', 'hotW']], ['Quality', ['edge', 'res']]],
  // One file draws on both backends.
  backends: { webgl2: 'bokeh-tsl.js', webgpu: 'bokeh-tsl.js' },
} as const satisfies FxSpec;

/** The disc's radius toward an angle, against a round one: bokehGather()'s blades. */
export function bokehBlade(blades: number, angle: number): number {
  if (blades < 2.5) return 1;
  const s = 2 * Math.PI / blades, a = ((angle % s) + s) % s;
  return Math.cos(s / 2) / Math.cos(a - s / 2);
}
/** The blur at a distance in metres: 0 is sharp, 1 is the full disc. */
export const bokehBlur = (v: { focus: number; range: number }, metres: number): number => Math.min(1, Math.abs(metres - v.focus) / Math.max(v.range, 0.01));
