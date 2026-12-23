// A style sets every flare part. Only optical profiles change the glass.
import { FLARE_KEYS, LENS_NAMES, LENS_OFF, LENS_RANGE, SPIKE_NAMES } from '../shared/lens-fx.js';
import { FORMULA_GAIN } from '../shared/lens.js';
import { FLARE_BUOY } from '../shared/flare.js';

const defaults = Object.fromEntries(FLARE_KEYS.map(k => [k, LENS_OFF[k]]));
const style = (name, tip, patch) => ({ name, tip, values: { ...defaults, flare: 1, ...patch } });
const cinema = (name, tip, patch) => style(name, tip, { flare: 3, ghostBack: 0, ...patch });
const mesh = { spikes: 6, spikeTwist: 1.2, twistK: 1 };
const glassKeys = ['lens', 'lensK', 'stop', 'blades', 'coat', 'coatNm', 'coatVar', 'coatSat'];
const clear = Object.fromEntries(glassKeys.map(k => [k, LENS_OFF[k]]));
const profile = (name, tip, lens, optics, flare) => ({
  ...style(name, `${tip} Loads ${lens} glass, aperture and coating.`, flare),
  glass: { ...clear, lens: LENS_NAMES.indexOf(lens), ...optics },
});
export const PROFILES = [
  profile('Clean prime', 'Faint, compact reflections with little shadow lift.', 'Planar',
    { lensK: 0.2, coat: 2, stop: 1.5 }, { ghost: 0.55, ghostSize: 0.65, ghostCa: 0.15, veil: 0.14 }),
  profile('Coated prime', 'A trail of cool reflections from a single coating.', 'Planar',
    { lensK: 0.35, coatNm: 350, coatVar: 60, stop: 0.5 }, { ghost: 1.25, ghostSize: 0.95, ghostGap: 1.35, ghostCa: 0.8, veil: 0.23 }),
  profile('Vintage glass', 'Wide open, with overlapping reflections and soft corners.', 'Biotar',
    { lensK: 0.55, coatNm: 355, coatVar: 120 }, { ghost: 1.65, ghostSize: 1.45, ghostGap: 0.8, ghostCa: 0.75, veil: 0.54, size: 1.45 }),
  profile('Backlight', 'Bare glass spreads the light into the shadows.', 'Petzval',
    { lensK: 0.45, coat: 0 }, { ghost: 0.12, ghostSize: 1.7, ghostCa: 0.35, veil: 1.13, size: 2.2 }),
  profile('Stopped down', 'Six rays and small hexagonal reflections, three stops down.', 'Triplet',
    { lensK: 0.6, stop: 3 }, { ghost: 1.6, ghostSize: 1.05, ghostGap: 1.5, ghostCa: 0.55, veil: 0.18, star: 1.1, spikeW: 0.65, spikeLen: 0.67 }),
  profile('Subtle scope', 'A fine line in the colour of the light.', 'Anamorphic',
    { lensK: 0.25, coat: 2, stop: 1 }, { flare: 3, veil: 0.28, streak: 0.16, streakW: 0.7, streakLen: 1.55, streakTint: 0, ghost: 0.55, ghostOval: 1.6, ghostSize: 0.8, ghostCa: 0.25 }),
  profile('Amber scope', 'A soft amber line with tall, warm reflections.', 'Anamorphic',
    { lensK: 0.45, coatNm: 255, coatVar: 20 }, { flare: 3, veil: 0.42, streak: 0.3, streakW: 1.15, streakLen: 2.4, streakTint: 0, warmth: 0.95, ghost: 1.45, ghostOval: 2.1, ghostSize: 1.5, ghostGap: 1.35, ghostCa: 0.6 }),
  profile('Blue scope', 'A long blue line with two faint parallel echoes.', 'Anamorphic',
    { lensK: 0.35, coatNm: 350, coatVar: 15 }, { flare: 3, veil: 0.36, streak: 0.45, streakW: 0.5, streakLen: 3, streakEcho: 0.28, ghost: 1.25, ghostSize: 1.5, ghostGap: 1.35, ghostOval: 2.15, ghostCa: 0.75 }),
];
export const stylePick = s => ({ ...s.glass, ...s.values, beforeOff: null });
export const sameStyle = (v, s) => FLARE_KEYS.every(k => k === 'star' || k === 'spikes' || s.values[k] === v[k])
  && (!s.glass || glassKeys.every(k => s.glass[k] === v[k]));
export const ORIGINALS = {
  'Photographic glass': [
    style('Terrace', 'Six fine rays, a pale blue line and small coated reflections.', { star: 1, veil: 0.48, streak: 0.18, streakTint: 0.9, ghost: 1, ghostSize: 0.7, ghostGap: 1.5, ghostCa: 0.6, ghostBack: 0.65 }),
    style('Sunstar', 'Long, clean rays from the aperture. Almost no scattered light.', { star: 1.7, spikeLen: 1.65, spikeW: 0.55, spikeCa: 0.28, spikeTurn: 15, veil: 0.18, ghost: 0.23, ghostSize: 0.45 }),
    style('Old prime', 'A warm wash with large, widely spaced reflections.', { flare: 2, veil: 0.72, size: 0.93, ghost: 0.94, ghostGap: 1.24, ghostSize: 1.38, ghostCa: 0.18 }),
    style('Soft focus', 'A broad pool of light with a short, soft star at its centre.', { star: 0.65, spikeW: 5, spikeLen: 0.44, veil: 1.7, size: 1.6, ghost: 0.3, ghostSize: 1.8 }),
  ],
  'Cinema anamorphic': [
    cinema('Cobalt', 'A thin blue line with two faint parallel reflections.', { veil: 0.44, streak: 0.7, streakLen: 3.15, streakW: 0.45, streakEcho: 0.35, ghost: 0.24, ghostSize: 0.55, ghostOval: 2 }),
    cinema('Tungsten', 'An amber streak with a thick core and tall oval ghosts.', { veil: 0.95, streak: 0.46, streakW: 1.45, streakLen: 1.85, streakTint: 0, warmth: 0.98, ghost: 0.66, ghostOval: 2.4, ghostSize: 0.7 }),
    cinema('Triplet', 'Three separated lines with a cool outer glow.', { veil: 0.22, streak: 0.55, streakW: 0.34, streakLen: 3.8, streakEcho: 1, streakTint: 0.62, warmth: -0.65 }),
    cinema('Silver screen', 'Cream highlights, a short streak and a trail of pastel reflections.', { veil: 0.75, streak: 0.28, streakW: 0.65, streakTint: 0.18, warmth: -0.9, ghost: 0.86, ghostOval: 1.55, ghostSize: 0.8, ghostCa: 0.72, star: 0.65, spikes: 1, spikeTurn: 30 }),
  ],
  'Optical filters': [
    style('Cross 4', 'Two sets of filter grooves split the light into four rays.', { spikes: 1, star: 1.4, spikeTurn: 26, spikeLen: 1.35, veil: 0.25 }),
    style('Snow 6', 'Six long coloured rays with small internal reflections.', { spikes: 2, star: 1.7, spikeLen: 1.5, spikeTurn: 10, veil: 0.32, ghost: 0.64, ghostSize: 0.5 }),
    style('Star 8', 'Eight points, slightly rotated, with a narrow glow.', { spikes: 3, star: 1.55, spikeCa: 0.55, spikeTurn: 12, veil: 0.6, size: 0.65 }),
    style('Silk', 'Two nearly aligned layers of fine mesh soften the cross.', { ...mesh, star: 1.05, spikeTurn: 35, spikeW: 2.2, spikeLen: 0.85, veil: 0.7, twistK: 0.6, twistGap: 1.16 }),
  ],
  'Expressive effects': [
    style('Prism', 'A spectrum ring and six bright rays from a segmented mirror.', { star: 1.55, spikes: 5, spikeLen: 1.35, veil: 0.38, ring: 1, size: 0.66, ghost: 1.25, ghostGap: 1.8, ghostCa: 1, ghostSize: 0.52 }),
    style('Double weave', 'Two bright diffraction crosses turned apart. Each has a different spacing.', { ...mesh, star: 1.7, spikeTurn: 16, spikeGap: 1.5, spikeTwist: 31, twistGap: 0.74, twistK: 1.2, twistLen: 0.69, veil: 0.23 }),
    cinema('Afterimage', 'Squashed rainbow reflections and a small ring around the source.', { ghost: 1.25, ghostSize: 1.2, ghostGap: 1.45, ghostBack: 0.8, ghostOval: 0.52, ghostCa: 1, ring: 0.95, size: 0.34, veil: 0.72, streak: 0.15, streakLen: 2.75 }),
    cinema('Polar arc', 'An icy horizontal streak cuts through a tilted four-point star.', { star: 1.8, spikes: 4, spikeLen: 1.6, spikeTurn: 45, streak: 0.6, streakLen: 3, streakW: 0.4, streakEcho: 0.55, ring: 0.7, size: 1.12, ghost: 0.56, ghostOval: 2.8, ghostSize: 0.45 }),
  ],
};

// The toys pass shader gains. Undo Lens's equalisation, scaling all three gains
// together if a blast exceeds a slider. Light colour and animation come from the scene.
function toy(name, light, flare, size, gains, patch = {}) {
  const keys = ['veil', 'streak', 'ghost'], amounts = gains.map((g, i) => g / FORMULA_GAIN[flare][i]);
  const scale = Math.max(1, ...amounts.map((x, i) => x / LENS_RANGE[keys[i]][1]));
  const values = Object.fromEntries(keys.map((k, i) => [k, amounts[i] / scale]));
  return { ...style(name, `${name}: ${light}.`, { flare, size, ...values, streakTint: 0, ghostBack: flare === 2 ? 1 : 0, ...patch }), light };
}
const sphere = (name, light, size, gains, patch) => toy(name, light, 2, size, gains, patch);
const buoy = (name, light, size, gains, patch) => toy(name, light, 3, size, gains, patch);
const sun = FLARE_BUOY.sun;
// Custom passes use the nearest Lens parts. These are identified as studies in the picker.
const study = (name, light, values) => ({ ...style(name, `${name}: ${light}. Adapted to the shared lens.`, values), light, study: true });
const wing = { flare: 2, streakLen: 0.2, streakW: 0.8, streakTint: 0 };
export const TOYS = {
  'Railgun': [
    // railgun/src/post/grade.ts: uLF2 is common to the muzzle and beacon.
    sphere('Railgun', 'Muzzle / beacon', 0.8, [0.3, 1.8, 0.5]),
    sphere('Railgun', 'Incoming rock', 1.1, [1.2, 0.9, 0.6]),
    sphere('Railgun', 'Impact', 1.25, [1.7, 0.7, 0.9]),
    study('Railgun', 'Ignition', { flare: 3, streak: 1.15, streakW: 0.36, streakLen: 3.45, size: 0.45, veil: 1.4 }),
  ],
  'Sunlight': [
    sphere('Beach walker', 'Sun', 1, [1, 1, 1]),
    sphere('Ascent', 'Sun', 1, [0.6, 0.55, 0.35]),
    sphere('Calaeno', 'Sun', 1, [0.2, 0, 0.35]),
    buoy('Ship launch', 'Sun', sun.size * 0.5, [sun.orb * 0.4, sun.streak * 0.6, 0], { warmth: 0.4 }),
  ],
  'Fire and stars': [
    // flarestack/src/scene/world.ts at full light. The blast's frame wash stays in the toy.
    sphere('Flare stack', 'Pilot flame', 0.25, [1.5, 0.25, 0.6]),
    sphere('Flare stack', 'Blast', 0.75, [4, 1.6, 2.5]),
    study('Star Chart', 'Planetarium sun', { flare: 3, veil: 0.8, streak: 0.14, streakTint: 0, ghost: 0.36, ghostSize: 0.85, ghostCa: 0.55 }),
    study('Fireworks', 'Coast and meteor', { flare: 3, streak: 1 / (5.6 * 0.7), streakLen: 0.35 / 0.22, streakW: 209 / 160, streakTint: 0, warmth: 0.2, ghost: 0.06 / (3.3 * 0.15), ghostBack: 0 }),
  ],
  'Night lights': [
    buoy('Beer pour', 'Bar lamp', 2.2, [0.05, 0.05, 0.02], { warmth: 0.4 }),
    sphere('Whiteout', 'Pole lamp', 0.32, [0.5, 0.05, 0.12]),
    sphere('Fog horn', 'Beacon', 0.6, [0.28, 0.28, 0.28]),
    sphere('Tornado alley', 'Storm light', 0.8, [0.5, 0.5, 0.5]),
  ],
  'Flight': [
    sphere('Calaeno', 'Ship strobe', 0.22, [0.3, 0, 0.12]),
    sphere('Calaeno', 'Escort strobe', 0.11, [0.3, 0, 0.12]),
    sphere('Ten seconds', 'Ignition', 0.35, [0, 0.55, 0]),
    study('Gas giant dive', 'Probe glint', { flare: 2, size: 0.1, veil: 0.53, streak: 0.86, streakW: 0.3, streakLen: 0.25, ghost: 0.01, ghostSize: 0.25, streakTint: 0 }),
  ],
  'Window and street': [
    study('Window seat', 'Sun', { ...wing, size: 1, veil: 0.8, streak: 0.34, ghost: 0.09 }),
    study('Window seat', 'Wing strobe', { ...wing, size: 0.5, veil: 1.07, streak: 0.69 }),
    study('Tornado alley', 'Headlights', { ghost: 0.86, ghostSize: 0.38, ghostGap: 1.8, ghostCa: 0.6, veil: 0.24, size: 0.25 }),
    study('Broodautomaat', 'Shop light', { flare: 2, veil: 0.5, streak: 0.63, streakLen: 0.8, streakW: 0.38, streakTint: 0.45, ghost: 0.21 }),
  ],
  'Special lights': [
    study('Moire veils', 'Woven sun', { ...mesh, star: 1, veil: 0.4 }),
    study('Beach walker', 'Black hole', { flare: 3, veil: 1, streak: 0.41, streakLen: 4, streakW: 0.95, streakTint: 0 }),
    study('Beach walker', 'End of the world', { flare: 2, veil: 1.33, streak: 0.83, streakW: 4, streakTint: 0, ghost: 0.25 }),
    study('Window seat', 'Navigation lamp', { ...wing, veil: 0.11, size: 0.35 }),
  ],
};

export const RAYS = ['None', ...SPIKE_NAMES].map((name, i) => style(name, '', { star: i ? 1 : 0, spikes: Math.max(0, i - 1) }));
export const STYLES = [PROFILES, ...Object.values(ORIGINALS), ...Object.values(TOYS)].flat();
export const SAMPLES = [...STYLES, ...RAYS];
export const COLUMNS = 4, LAMP_X = 0.346;
export const FIRST = { ...ORIGINALS['Photographic glass'][0].values, coatNm: 350 };
export const amounts = ['star', 'veil', 'streak', 'ghost', 'ring'];
export const off = Object.fromEntries(amounts.map(k => [k, 0]));
export const toggleFlare = v => amounts.some(k => v[k] > 0)
  ? { ...off, beforeOff: Object.fromEntries(amounts.map(k => [k, v[k]])) }
  : { ...(v.beforeOff ?? { star: 1 }), beforeOff: null };
export const rayPick = (v, i) => ({
  // Older Moiré recipes force woven mesh. Release that override on an explicit ray pick.
  ...(v.flare === 4 ? { flare: 1 } : {}), star: i ? v.star || 1 : 0, spikes: i ? i - 1 : v.spikes,
});

// Share the shot, including light overrides, without moving Film's medium into Lens.
export function shareShot(from, to) {
  for (const k of [...FLARE_KEYS, ...glassKeys,
    'sel', 'looks', 'subject', 'backend', 'call', 'view', 'dock', 'kind', 'hour', 'plane', 'lamp', 'speed', 'turns',
    'on1', 'on2', 'on3', 'on4', 'x1', 'x2', 'x3', 'y1', 'y2', 'y3', 'namedModel', 'beforeOff']) {
    if (k in from) to[k] = from[k];
  }
}
