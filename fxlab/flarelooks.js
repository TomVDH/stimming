// The Lens card's gallery: the shared styles, and studies of the toys' own flares.
// The styles live in shared/lens-styles.ts.
import { FLARE_KEYS, LENS_NAMES, LENS_RANGE } from '../shared/lens-fx.js';
import { BARE as bare, GLASS_KEYS as glassKeys, GROUPS, MESH as mesh, RAYS, flareStyle as style } from '../shared/lens-styles.js';
import { FORMULA_GAIN } from '../shared/lens.js';
import { FLARE_BUOY } from '../shared/flare.js';

export { GROUPS, RAYS };
// One light keeps the camera glass. Cinema ghosts need the anamorphic lens.
export const groupsFor = v => v.sel && LENS_NAMES[v.lens] !== 'Anamorphic'
  ? Object.fromEntries(Object.entries(GROUPS).filter(([k]) => k !== 'Cinema')) : GROUPS;
// The glass belongs to the camera, never to one light.
export const stylePick = (s, one) => ({ ...(one ? {} : s.glass), ...s.values, beforeOff: null });
export const sameStyle = (v, s, one) => FLARE_KEYS.every(k => k === 'star' || k === 'spikes' || s.values[k] === v[k])
  && (one || glassKeys.every(k => s.glass[k] === v[k]));
// The toys pass shader gains. Undo Lens's equalisation, scaling all three gains
// together if a blast exceeds a slider. Light colour and animation come from the scene.
function toy(name, light, flare, size, gains, patch = {}) {
  const keys = ['veil', 'streak', 'ghost'], amounts = gains.map((g, i) => g / FORMULA_GAIN[flare][i]);
  const scale = Math.max(1, ...amounts.map((x, i) => x / LENS_RANGE[keys[i]][1]));
  const values = Object.fromEntries(keys.map((k, i) => [k, amounts[i] / scale]));
  return { ...style(name, `${name}: ${light}.`, { flare, size, ...values, streakTint: 0, ghostBack: flare === 2 ? 1 : 0, ...patch }), light, glass: bare };
}
const sphere = (name, light, size, gains, patch) => toy(name, light, 2, size, gains, patch);
const buoy = (name, light, size, gains, patch) => toy(name, light, 3, size, gains, patch);
const sun = FLARE_BUOY.sun;
// Custom passes use the nearest Lens parts. These are identified as studies in the picker.
const study = (name, light, values) => ({ ...style(name, `${name}: ${light}. Adapted to the shared lens.`, values), light, glass: bare, study: true });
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

export const STYLES = [...Object.values(GROUPS), ...Object.values(TOYS)].flat();
export const SAMPLES = [...STYLES, ...RAYS];
export const COLUMNS = 4, LAMP_X = 0.346;
export const OPENING = GROUPS.Glass.find(s => s.name === 'Stopped down');
export const FIRST = { ...OPENING.glass, ...OPENING.values };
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
