// @ts-check
// Shared Dev rows: one group per shared module, the same in every toy.
// Each row sets one module argument. fxlab/bench.js reads the same table.
// Lab-only knobs stay in bench.js.
// Wires is the reference.
//
// Use:
//   const post = { threshold: 0.8, vig: 0.5, exposure: 1 };
//   dev: [...toyRows, ...moduleRows('glow', post, repaint, { only: ['threshold'] })]
//   after initPage: readRows(ui, 'glow', post);
// Toy rows come first, in groups named for the toy. Module groups follow.

import { SM_FIRE } from './smoke.js';
import { PF_SNOW } from './precipfield.js';

/**
 * One argument: key, label, low, high, step, module default, hint, call.
 * call names the one call a key belongs to, where a module has two.
 * @typedef {[string, string, number, number, number, number, string?, string?]} DevArg
 */

/** @type {Record<string, { group: string, rows: DevArg[] }>} */
export const DEV_ROWS = {
  glow: { group: 'Glow', rows: [
    ['threshold', 'Threshold', 0, 2, 0.001, 0.8, 'Light above this level blooms.'],
    ['cap', 'Cap', 1, 64, 0.1, 6, 'The most one pixel adds to the bloom.'],
    ['levels', 'Levels', 2, 5, 1, 5, 'Blur steps. More steps make a wider glow.'],
    ['strength', 'Strength', 0, 2, 0.001, 0.6, 'How much bloom the toy mixes in.'],
  ] },
  grade: { group: 'Grade', rows: [
    ['tintR', 'Tint R', 0, 0.01, 0.0001, 0, 'Lifts the red in the blacks.'],
    ['tintG', 'Tint G', 0, 0.01, 0.0001, 0, 'Lifts the green in the blacks.'],
    ['tintB', 'Tint B', 0, 0.01, 0.0001, 0, 'Lifts the blue in the blacks.'],
    ['vig', 'Vignette', 0, 1, 0.01, 0.5, 'Darkens the corners.'],
    ['vigIn', 'Inner edge', 0, 1, 0.01, 0.4, 'Where the vignette starts.'],
    ['grain', 'Grain', 0, 0.3, 0.001, 0.03, 'Film grain. It eases off in the shadows.'],
  ] },
  output: { group: 'Output', rows: [
    ['exposure', 'Exposure', 0.2, 3, 0.01, 1, 'Scales the light before the tone curve.'],
  ] },
  // flFlare(size, vec3(veil, streak, ghost)); flBuoy(size, vec3(orb, streak, ghost), vec4(thin, len, orbFall, spread), warmth).
  flare: { group: 'Flare', rows: [
    ['size', 'Size', 0.1, 3, 0.01, 1, 'flFlare: the whole flare. flBuoy: the orb only.'],
    ['veil', 'Veil', 0, 2, 0.01, 0.4, 'The haze round the light.', 'flare'],
    ['orb', 'Orb', 0, 3, 0.01, 0.5, 'The bright orb on the light.', 'buoy'],
    ['streak', 'Streak', 0, 2, 0.01, 0.6, 'The flat line through the light.'],
    ['ghost', 'Ghosts', 0, 1.5, 0.01, 0.4, 'The rings across the frame.'],
    ['warmth', 'Warmth', -1, 1, 0.01, 0, 'Above 0 pulls to orange; below 0, to cream.', 'buoy'],
    ['thin', 'Thinness', 20, 400, 1, 209, 'FL_BB.x: the streak line.', 'buoy'],
    ['len', 'Length', 0.05, 1, 0.01, 0.22, 'FL_BB.y: the streak length.', 'buoy'],
    ['orbFall', 'Orb fall', 2, 60, 0.1, 20, 'FL_BB.z: low is a wide orb.', 'buoy'],
    ['spread', 'Spread', 0, 2, 0.01, 1, 'FL_BB.w: ghosts along the line.', 'buoy'],
  ] },
  // dayAt(hour), dayClock({ tau }), photocell(dark, mark, cell).
  daytime: { group: 'Daytime', rows: [
    ['hour', 'Hour', 0, 24, 0.01, 23, 'The time of day.'],
    ['tau', 'Ease (tau)', 0.1, 3, 0.01, 0.6, 'dayClock() eases the hour; low is quick.'],
    ['cell', 'Lamp switch', 0.005, 0.2, 0.001, 0.025, 'photocell() width: how fast each lamp comes on.'],
  ] },
  // clShaftLook k = clShaftGate() × gain; clShaftsField(base, top, ext, reach).
  clouds: { group: 'Clouds', rows: [
    ['gain', 'Ray gain', 0, 3, 0.05, 1.6, 'The toy\u2019s gain; k = gain × clShaftGate().'],
    ['ext', 'Extinction', 1, 20, 0.1, 7, 'How fast the cloud shade darkens the veil.'],
    ['reach', 'Reach', 0.1, 3, 0.01, 0.8, 'How far the shafts reach.'],
    ['base', 'Deck base', 0.5, 3, 0.01, 1.5, 'The cloud deck floor, in the toy\u2019s units.'],
    ['top', 'Deck top', 1, 5, 0.01, 2.7, 'The cloud deck roof, in the toy\u2019s units.'],
  ] },
  // SmLook: the smoke's light. Defaults are SM_FIRE.
  smoke: { group: 'Smoke', rows: [
    ['absorb', 'Absorb', 0, 4, 0.01, SM_FIRE.absorb, 'How fast the smoke drinks the light.'],
    ['ambient', 'Ambient', 0, 1, 0.01, SM_FIRE.ambient, 'The floor of light in the shade.'],
    ['powder', 'Powder', 0, 1, 0.01, SM_FIRE.powder, 'Darker thin edges toward the light.'],
    ['multi', 'Multi', 0, 1, 0.01, SM_FIRE.multi, 'Light that bounces inside the smoke.'],
    ['g', 'Phase g', -0.9, 0.95, 0.01, SM_FIRE.g, 'Above 0 glows toward the light; below 0, away.'],
  ] },
  // PfPreset: drops in the air. Defaults are PF_SNOW.
  precip: { group: 'Precip', rows: [
    ['fall', 'Fall (m/s)', 0, 12, 0.01, PF_SNOW.fall, 'How fast the drops fall.'],
    ['radius', 'Radius (m)', 0, 0.004, 0.0001, PF_SNOW.radius, 'The drop size.'],
    ['radiusVar', 'Radius spread', 0, 0.004, 0.0001, PF_SNOW.radiusVar, 'How much the drop size varies.'],
    ['flutter', 'Flutter (m)', 0, 1, 0.01, PF_SNOW.flutter, 'How far a flake drifts side to side.'],
    ['rate', 'Rate (rad/s)', 0, 4, 0.01, PF_SNOW.rate, 'How fast a flake drifts.'],
    ['rateVar', 'Rate spread', 0, 4, 0.01, PF_SNOW.rateVar, 'How much the drift speed varies.'],
    ['lobe', 'Lobe g', -0.5, 0.95, 0.01, PF_SNOW.lobe, 'Above 0, drops shine when the lamp is behind them.'],
    ['expo', 'Exposure (s)', 0, 0.1, 0.001, PF_SNOW.expo, 'The streak: one exposure of travel.'],
  ] },
  // skyAt(skHour), skClouds(cover), skHaze(hazeD, hazeH), skSky(stars).
  sky: { group: 'Sky', rows: [
    ['skHour', 'Hour', 0, 24, 0.01, 21.5, 'The hour skyAt() colours the sky for.'],
    ['skCover', 'Cloud cover', 0, 1, 0.01, 0.4, '0 is clear; 1 is overcast.'],
    ['stars', 'Stars', 0, 2, 0.01, 1, 'How bright the stars are.'],
    ['hazeD', 'Haze density', 0, 0.01, 0.00001, 0.0008, 'Haze per metre at sea level, in the toy\u2019s units.'],
    ['hazeH', 'Haze height', 1, 500, 1, 150, 'Where the haze thins to a third.'],
  ] },
  // wtWaves(swell, chop, sets); wtRings(rain, size).
  water: { group: 'Water', rows: [
    ['swell', 'Swell', 0, 0.04, 0.001, 0.012, 'The long waves\u2019 slope.'],
    ['chop', 'Chop', 0, 0.4, 0.01, 0.16, 'The fine waves\u2019 slope.'],
    ['sets', 'Wave sets', 0, 1, 0.01, 0.5, '0 is even waves; 1 is groups with calm between.'],
    ['rain', 'Rain rings', 0, 1, 0.01, 0, 'How hard the rain falls on the water.'],
    ['ringSize', 'Ring size', 0.1, 3, 0.01, 0.6, '1 makes rings up to 1.4 m wide.'],
  ] },
};

/**
 * Dev rows for one module, in the table's order.
 * @param {keyof typeof DEV_ROWS} mod The module: a key of DEV_ROWS.
 * @param {Record<string, number>} values The toy's values; a row writes its key here.
 * @param {(key: string, value: number) => void} onChange Runs after a row writes.
 * @param {{ only?: string[], call?: string, range?: Record<string, [number, number, number]>, persist?: boolean }} [opts]
 *   only: the keys the toy uses. call: drops keys of the other call.
 *   range: low, high, step for a key in the toy's own scale.
 * @returns {object[]} Slider rows for the shell's dev list.
 */
export function moduleRows(mod, values, onChange, { only, call, range = {}, persist = true } = {}) {
  const m = DEV_ROWS[mod];
  return m.rows.filter(([k, , , , , , , c]) => (!only || only.includes(k)) && (!call || !c || c === call)).map(([k, label, lo, hi, step, def, hint]) => {
    const [min, max, st] = range[k] ?? [lo, hi, step];
    return {
      type: 'slider', id: `${mod}.${k}`, group: m.group, label, hint, min, max, step: st, value: values[k] ?? def, persist,
      onInput: (/** @type {number} */ v) => { values[k] = v; onChange(k, v); },
    };
  });
}

/**
 * Copies restored row values back into the toy's values.
 * Call it once after initPage.
 * @param {{ setting: (id: string) => ({ value: unknown } | null | undefined) }} ui
 * @param {keyof typeof DEV_ROWS} mod
 * @param {Record<string, number>} values
 */
export function readRows(ui, mod, values) {
  for (const [k] of DEV_ROWS[mod].rows) {
    const h = ui.setting(`${mod}.${k}`);
    if (h) values[k] = Number(h.value);
  }
}
