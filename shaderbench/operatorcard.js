// @ts-check
// The Operator camera card's data: the operator, with the whole Lens and the whole Film behind it.
// cards.js hands in its Lens and Film cards, so each row, name, unit and figure has one source.
import { FILM_FX, filmIdle } from '../shared/film.js';
import { LENS_FX, lensIdle } from '../shared/lens-fx.js';
import { LENSES } from '../shared/lens.js';
import { OPERATOR_FX } from '../shared/operatorcam.js';
import { ALBEDO_KNOBS } from './scenes/albedo-knobs.js';

/** The f-number wide open with no lens picked. operate.ts uses it too. */
export const OPEN_F = 2;
/** The f-number at these values. @param {Record<string, number>} v */
export const fOf = v => (v.lens > 0 ? LENSES[v.lens - 1].fno : OPEN_F) * 2 ** (v.stop / 2);

/** @type {readonly any[]} */
const FRONTS = [OPERATOR_FX, LENS_FX, FILM_FX];
const merged = (/** @type {string} */ k) => Object.assign({}, ...FRONTS.map(f => f[k]));
const section = (/** @type {any} */ fx, /** @type {string[]} */ ...names) => fx.sections.filter((/** @type {any} */ s) => names.includes(s[0]));
const FX = {
  units: { ...LENS_FX.units, ...FILM_FX.units, ...OPERATOR_FX.units },
  id: 'operator', role: 'driver', takes: { dt: 'update(dt, subject)' }, partners: ['lens', 'film'], group: 'Operator camera', defaults: merged('defaults'), neutral: merged('neutral'), names: merged('names'), parts: merged('parts'),
  rows: FRONTS.flatMap(f => f.rows),
  sections: [...OPERATOR_FX.sections, ...section(LENS_FX, 'Glass'), ...section(FILM_FX, 'Shutter'), ...section(LENS_FX, 'Lens flare', 'Diffusion and dirt'), ...section(FILM_FX, 'Medium', 'Exposure and tone')],
};

/* ---------- the two rows of presets ---------- */
// A camera sets every lens and film knob, so nothing stays behind from the last.
const BARE = Object.fromEntries([LENS_FX, FILM_FX].flatMap(f => Object.keys(f.defaults).map(k => [k, /** @type {any} */ ({ ...f.defaults, ...f.neutral })[k]])));
const ANAMORPHIC = { flare: 3, veil: 0.3, streak: 0.5, ghost: 0.35, ghostBack: 0, streakTint: 0.85, warmth: 0.3 };
/** @type {[name: string, patch: Record<string, number>, tip: string][]} */
const CAMERAS = [
  ['Clean', { fps: 60, shutter: 0.5 }, '60 fps, 180\u00b0. No lens aberrations, no medium.'],
  ['35 mm', { fps: 24, shutter: 0.5, body: 1, stock: 0, gauge: 2, print: 0.7, ev: -0.3, grain: 0.7, hal: 0.5, lens: 4, split: 0.3 }, '24 fps, 180\u00b0. Super 35 on 50D, printed on 2383, Planar f/1.4.'],
  ['Anamorphic', { fps: 24, shutter: 0.5, body: 1, stock: 1, gauge: 4, print: 0.7, ev: -0.3, grain: 0.7, hal: 0.5, lens: 5, split: 0.4, ...ANAMORPHIC }, '24 fps, 180\u00b0. 65 mm on 250D, printed on 2383, and an anamorphic lens: oval discs and a horizontal streak.'],
  ['16 mm news', { fps: 24, shutter: 0.48, body: 1, stock: 3, gauge: 1, print: 0.6, ev: -0.9, grain: 0.4, hal: 0.6, lens: 3, weave: 0.8, flicker: 0.03, dust: 0.2, split: 0.5 }, '24 fps, 173\u00b0. Super 16 on Double-X black and white, Triplet.'],
  ['Super 8', { fps: 18, shutter: 0.42, body: 1, stock: 6, gauge: 0, ev: -0.4, grain: 0.8, hal: 0.6, lens: 3, stop: 2, weave: 1.6, flicker: 0.06, dust: 0.35, vig: 0.3, split: 0.8 }, '18 fps, 150\u00b0. Kodachrome 64.'],
  ['Sports', { fps: 60, shutter: 0.12, body: 2, sensor: 3, iso: 3, noise: 1, chroma: 0.4 }, '60 fps, 43\u00b0: 1/500 s freezes the subject. Global shutter.'],
  ['Phone', { fps: 30, shutter: 0.15, body: 2, sensor: 2, iso: 2, noise: 1, process: 0.7, codec: 0.25, rollShutter: 20, stop: 6, veil: 0.12 }, '30 fps, 54\u00b0. Small sensor, deep focus, rolling shutter, noise reduction.'],
  ['CCD video', { fps: 30, shutter: 0.5, body: 2, sensor: 4, iso: 5, noise: 1.4, smear: 0.5, process: 0.4, codec: 0.4, stop: 4, star: 0.3 }, '30 fps, 180\u00b0. CCD with vertical smear.'],
];
/** @type {[name: string, patch: Record<string, number>, tip: string][]} */
const HANDS = [
  ['Tripod', { sway: 0, rate: 1, bank: 0, over: 0, fix: 0, lag: 0.25, swing: 0, miss: 0 }, 'No sway, no overshoot, no focus hunt.'],
  ['Shoulder', { sway: 1, rate: 1, bank: 1, over: 0.16, fix: 0.12, lag: 0.4, swing: 0.15, miss: 0.15 }, 'Ten seconds\u2019 operator: the module\u2019s defaults.'],
  ['Handheld', { sway: 2.6, rate: 1.25, bank: 1.6, over: 0.26, fix: 0.2, lag: 0.55, swing: 0.28, miss: 0.35 }, 'More sway, late pans, a longer focus hunt.'],
  ['Running', { sway: 5, rate: 2.2, bank: 3, over: 0.35, fix: 0.25, lag: 0.7, swing: 0.4, miss: 0.5 }, 'Fast, wide sway with roll.'],
];
const chip = (/** @type {Record<string, any>} */ v, /** @type {Record<string, number>} */ all, /** @type {string} */ name, /** @type {string} */ tip) =>
  [name, Object.entries(all).every(([k, x]) => Math.abs(v[k] - x) < 1e-6), all, tip];

const SCENE = ALBEDO_KNOBS.filter(k => ['plane', 'hour', 'rail'].includes(k[0]));
const START = { ...BARE, ...CAMERAS[1][1] };
/**
 * @param {any} lens The Lens card.
 * @param {any} film The Film card.
 * @param {(mod: string) => any[]} bare A module's Dev rows as knobs.
 */
export function operatorCard(lens, film, bare) {
  return {
    name: 'Operator camera', file: 'operatorcam.js', family: 'film', scene: 'Albedo', sheet: true, fx: FX, dev: 'operatorcam',
    load: () => import('./operatorbench.js'), needs: 'WebGL2', run: ['play'], autoplay: true, dragsKnobs: true, start: START,
    off: { sway: 0, over: 0, fix: 0, swing: 0, miss: 0 }, lab: ['tele', 'subject', 'plane', 'hour', 'rail'],
    chips: (/** @type {Record<string, any>} */ v) => [
      ['Camera', 'Sets every lens, shutter and medium knob.', CAMERAS.map(([n, patch, tip]) => chip(v, { ...BARE, ...patch }, n, tip))],
      ['Operator', 'Sets the hand, the snap and the focus hunt.', HANDS.map(([n, patch, tip]) => chip(v, patch, n, tip))],
    ],
    read: (/** @type {Record<string, any>} */ v, /** @type {any} */ { live, inst }) => {
      const o = inst?.optics?.();
      return [
        ...(o ? [['focal length', o.mm.toFixed(0), ' mm', 'On a 24 mm tall frame']] : []),
        ['aperture', `f/${fOf(v).toFixed(1)}`, '', 'Sets the depth of field, the vignetting and the spikes'],
        ...(o ? [['focus', o.focus > 0.002 ? (1 / o.focus).toFixed(o.focus > 0.1 ? 1 : 0) : '\u221e', o.focus > 0.002 ? ' m' : '', 'Where the lens is sharp']] : []),
        ['shutter', (v.shutter * 360).toFixed(0), '\u00b0', 'Shutter angle'],
        ['exposure time', v.shutter > 0 ? `1/${(v.fps / v.shutter).toFixed(0)}` : '0', ' s', 'Shutter angle \u00f7 360 \u00f7 frame rate'],
        ...(live.drawn == null ? [] : [['drawn', live.drawn.toFixed(1), ' fps', 'Frames drawn each second, measured']]),
      ];
    },
    hide: (/** @type {string} */ k, /** @type {Record<string, any>} */ v) => k !== 'stop' && k !== 'blades' && lensIdle(k, v) || filmIdle(k, v),
    rehide: lens.rehide, loads: lens.loads, figs: { ...lens.figs, ...film.figs }, modes: film.modes, marks: film.marks, nameGroups: film.nameGroups,
    nameTips: { ...lens.nameTips, ...film.nameTips, tele: ['The wide view.', 'Zoomed in on the subject.'], subject: ['The camera follows nothing.', 'The tower.', 'The lamp.', 'The pipe.', 'The airplane, while it flies.', 'The point of the last click.'] },
    units: { ...pickKeys({ ...lens.units, ...film.units }, true), rail: [1, ' m', 1] },
    fmt: { ...lens.fmt, ...film.fmt, hour: (/** @type {number} */ x) => { const m = Math.round(x * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; } },
    names: { ...FX.names, tele: ['Out', 'In'], subject: ['None', 'Tower', 'Lamp', 'Pipe', 'Airplane', 'Point'], plane: ['Off', 'Distant', 'Overhead'] },
    tips: { ...Object.fromEntries([...FX.rows, ...SCENE].map(r => [r[0], r[6]])), tele: 'Snaps the zoom in or out; a click on the picture snaps in on that point.',
      subject: 'What the operator follows and focuses on while the zoom is in.',
      stop: 'Stops closed from wide open: a deeper field, less vignetting, stronger spikes.',
      blades: 'Blade count: the shape of blurred highlights and ghosts, and the count of spikes.',
      plane: 'An airplane in the sky; it flies while Play runs.', rail: 'How far the Wide view\u2019s camera stands from the railing.' },
    knobs: [['tele', 'Zoom', 0, 1, 1, 0], ['subject', 'Subject', 0, 5, 1, 4], ...bare('operatorcam'), ...bare('lens'), ...bare('film'), ['plane', 'Airplane', 0, 2, 1, 2], ...SCENE.filter(k => k[0] !== 'plane').map(k => (k[0] === 'rail' ? [k[0], 'Railing distance', ...k.slice(2, 6)] : k[0] === 'hour' ? [k[0], 'Time of day', ...k.slice(2, 6)] : k.slice(0, 6)))],
  };
}
/** Only the units of this card's own knobs. @param {Record<string, any>} units */
const pickKeys = (units, lab = false) => Object.fromEntries(Object.entries(units).filter(([k]) => k in FX.defaults && !(lab && FX.rows.some(r => r[0] === k))));
