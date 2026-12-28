// The front of clouds.js, and the Clouds card's front: the deck's knobs and the light's. No renderer.
import { CLOUDDECK_FX } from './clouddeck-fx.js';
import type { FxSpec } from './fx-spec.js';

const D = { base: 1.5, top: 2.7, gain: 1.6, ext: 7, reach: 0.8 };
const SHAFTS = ['gain', 'ext', 'reach'] as const;
/** Cloud light: clShaftLook() takes k = clShaftGate() × gain; clShaftsField() takes base, top, ext and reach. */
export const CLOUDLIGHT_FX = {
  id: 'clouds', group: 'Clouds', defaults: D,
  neutral: { gain: 0 },
  rows: [
    // The shafts' rows stand first: CLOUDS_FX takes them.
    ['gain', 'Shaft intensity', 0, 3, 0.05, D.gain, 'How bright the light shafts are. 0 is off.'],
    ['ext', 'Extinction', 1, 20, 0.1, D.ext, 'How fast the cloud shade darkens the veil.'],
    ['reach', 'Shade depth', 0.1, 3, 0.01, D.reach, 'The longest path through cloud that counts as shade. It keeps a low sun from full shade.'],
    ['base', 'Cloud base', 0.5, 3, 0.01, D.base, 'The cloud deck floor, in the toy\u2019s units.'],
    ['top', 'Cloud top', 1, 5, 0.01, D.top, 'The cloud deck roof, in the toy\u2019s units.'],
  ],
  sections: [['Low cloud', ['base', 'top']], ['Light shafts', SHAFTS]],
  parts: { gain: ['reach'] },
  units: { gain: [1, '\u00d7', 2] },
} as const satisfies FxSpec;

const B = { folds: 0.34, span: 1, wall: 0.55, grazing: 1, updraftRim: 0 };
/** A part of the low deck. A host with its own cloud march can use this part alone. */
export const STORMBASE_FX = {
  id: 'stormbase', group: 'Clouds', role: 'part', defaults: B,
  neutral: { folds: 0, wall: 0, grazing: 0 },
  rows: [
    ['folds', 'Fold depth', 0, 0.6, 0.01, B.folds, 'How far the broad rolls hang below the cloud base.'],
    ['span', 'Fold width', 0.5, 3, 0.05, B.span, 'Spreads the rolls apart without changing their depth.'],
    ['wall', 'Wall cloud drop', 0, 0.7, 0.01, B.wall, 'How far the rotating cloud lowers over each updraft.'],
    ['grazing', 'Edge light', 0, 2, 0.01, B.grazing, 'Lights the folds facing the sun, most strongly at sunset.'],
    ['updraftRim', 'Updraft rim', 0, 2, 0.01, B.updraftRim, 'Brightens the sunlit outline of a wall cloud or funnel.'],
  ],
  sections: [['Storm base', ['folds', 'span', 'wall', 'grazing', 'updraftRim']]],
  parts: { folds: ['span'] },
  units: { folds: [1000, ' m', 0], span: [1, '×', 2], wall: [1000, ' m', 0], grazing: [1, '×', 2], updraftRim: [1, '×', 2] },
  backends: { webgpu: 'stormbase-tsl.js', webgl2: 'stormbase.js' },
} as const satisfies FxSpec;

/** Base and top take the deck's rows: the light has its own on the card. */
export const CLOUDS_FX = {
  id: 'clouds-card', role: 'effect', partners: ['volnoise'], of: ['clouddeck', 'stormbase'], group: 'Clouds', defaults: { ...CLOUDDECK_FX.defaults, ...B, gain: D.gain, ext: D.ext, reach: D.reach },
  neutral: { ...CLOUDDECK_FX.neutral, ...CLOUDLIGHT_FX.neutral, ...STORMBASE_FX.neutral },
  rows: [...CLOUDDECK_FX.rows, ...STORMBASE_FX.rows, ...CLOUDLIGHT_FX.rows.slice(0, SHAFTS.length)],
  sections: [...STORMBASE_FX.sections, ...CLOUDDECK_FX.sections, ['Light shafts', SHAFTS]],
  parts: { ...CLOUDDECK_FX.parts, ...CLOUDLIGHT_FX.parts, ...STORMBASE_FX.parts },
  units: { ...CLOUDDECK_FX.units, ...CLOUDLIGHT_FX.units, ...STORMBASE_FX.units },
  backends: CLOUDDECK_FX.backends,
} as const satisfies FxSpec;

/** True when the open model does not read the setting now. */
export function cloudIdle(k: string, v: Record<string, number>): boolean {
  if (k in B && !(v.cover > 0)) return true;
  if (k === 'span') return !(v.folds > 0);
  if (k === 'updraftRim') return !(v.wall > 0);
  if (k === 'sheet') return !(v.high > 0);
  if (k === 'reach') return !(v.gain > 0);
  return (CLOUDDECK_FX.parts.cover as readonly string[]).includes(k) && !(v.cover > 0);
}
