// FX look rig: every look constant of the FX, as live values.
// Built once; it outlives every rebuild, like knobs.js.
// Each default is the old constant, so the look is unchanged at rest.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { isColour } from './tsl.ts';
import type { Dial, UC, UF } from './tsl.ts';

// Each timed element and its six envelope keys, in order:
// delay, rise, hold, fade (the main fall), tail share, tail fade.
// Delay, rise and hold run first; a fade of 0 means no fall.
export const ENVELOPES = {
  blastLight: ['flashDelay', 'flashRise', 'flashHold', 'flashDecay', 'afterShare', 'afterDecay'],
  fireLight: ['fireDelay', 'fireRise', 'fireHold', 'fireFade', 'fireTail', 'fireTailFade'],
  wash: ['washDelay', 'washRise', 'washHold', 'washDecay', 'washTail', 'washTailDecay'],
  glow: ['glowDelay', 'glowRise', 'glowHold', 'glowDecay', 'glowTail', 'glowTailDecay'],
  haze: ['hazeDelay', 'hazeRise', 'hazeHold', 'hazeFade', 'hazeTail', 'hazeTailFade'],
  streak: ['streakDelay', 'streakRise', 'streakHold', 'streakFade', 'streakTail', 'streakTailFade'],
  ghost: ['ghostDelay', 'ghostRise', 'ghostHold', 'ghostFade', 'ghostTail', 'ghostTailFade'],
} as const;

export type EnvelopeId = keyof typeof ENVELOPES;

// Groups in panel order: key, label, default, then min, max, step.
// A string default is a colour.
export const LOOK_GROUPS = [
  { id: 'blastLight', name: 'Blast light', env: 'blastLight', fields: [
    ['blastIntensity', 'Intensity', 18, 0, 80, 0.5],
    ['flashColour', 'Flash colour', '#FFE6BC'],
    ['fireColour', 'Fire colour', '#FF8A3A'],
    ['colourFade', 'Colour fade (s)', 0.5, 0.02, 3, 0.01],
    ['reach', 'Reach (radii)', 8, 1, 20, 0.1],
    // The flash fade and its afterglow keep their first names.
    ['flashDelay', 'Flash delay (s)', 0, 0, 3, 0.01],
    ['flashRise', 'Flash rise (s)', 0, 0, 3, 0.01],
    ['flashHold', 'Flash hold (s)', 0, 0, 3, 0.01],
    ['flashDecay', 'Flash fade (s)', 0.35, 0, 8, 0.005],
    ['afterShare', 'Flash tail share', 0.22, 0, 1.5, 0.01],
    ['afterDecay', 'Flash tail fade (s)', 3, 0, 12, 0.01],
  ] },
  { id: 'fireLight', name: 'Fire light', env: 'fireLight', fields: [
    ['fireFollow', 'Follow fire', 0, 0, 2, 0.01],
    ['fireFlicker', 'Flicker', 0, 0, 1.5, 0.01],
    ['groundGlow', 'Ground glow', 0, 0, 4, 0.01],
    ['groundGlowRadius', 'Glow radius (radii)', 0.6, 0.1, 2, 0.01],
    ['fireLights', 'Fire lights (0 off)', 0, 0, 1, 1],
    ['fireLightIntensity', 'Fire light power', 4000, 0, 40000, 100],
    // A fade of 0 keeps the fire light on for as long as the fire burns.
    ['fireDelay', 'Fire light delay (s)', 0, 0, 3, 0.01],
    ['fireRise', 'Fire light rise (s)', 0, 0, 3, 0.01],
    ['fireHold', 'Fire light hold (s)', 0, 0, 3, 0.01],
    ['fireFade', 'Fire light fade (s)', 0, 0, 8, 0.005],
    ['fireTail', 'Fire light tail share', 0, 0, 1.5, 0.01],
    ['fireTailFade', 'Fire light tail fade (s)', 1, 0, 12, 0.01],
  ] },
  { id: 'meteorLight', name: 'Meteor light', fields: [
    ['meteorIntensity', 'Intensity', 1.6e5, 0, 6e5, 1000],
    ['meteorReach', 'Reach (m)', 700, 50, 2000, 10],
    ['meteorColour', 'Colour', '#FFC27A'],
  ] },
  { id: 'wash', name: 'Impact wash', env: 'wash', fields: [
    ['washStrength', 'Wash', 1, 0, 3, 0.01],
    ['offscreenShare', 'Off-screen share', 0.35, 0, 1, 0.01],
    ['warmColour', 'Warm colour', '#FFE6C8'],
    ['liftNear', 'Lift near', 0.9, 0, 3, 0.01],
    ['liftBase', 'Lift all', 0.6, 0, 2, 0.01],
    ['bleach', 'Bleach', 0.22, 0, 1, 0.01],
    ['bleachMax', 'Bleach cap', 0.5, 0, 1, 0.01],
    ['veilNear', 'Veil near', 0.5, 0, 2, 0.01],
    ['veilBase', 'Veil all', 0.18, 0, 1, 0.01],
    ['washDelay', 'Wash delay (s)', 0, 0, 3, 0.01],
    ['washRise', 'Wash rise (s)', 0, 0, 3, 0.01],
    ['washHold', 'Wash hold (s)', 0, 0, 3, 0.01],
    ['washDecay', 'Wash fade (s)', 0.1, 0, 8, 0.005],
    ['washTail', 'Wash tail share', 0.3, 0, 1.5, 0.01],
    ['washTailDecay', 'Wash tail fade (s)', 0.9, 0, 12, 0.01],
  ] },
  { id: 'glow', name: 'Impact glow', env: 'glow', fields: [
    ['glowStrength', 'Glow', 1, 0, 3, 0.01],
    ['glowFalloff', 'Glow falloff', 7, 1, 20, 0.1],
    ['glowGain', 'Glow gain', 0.9, 0, 4, 0.01],
    ['glowAspect', 'Glow squash', 1, 0.2, 1, 0.01],
    ['glowDelay', 'Glow delay (s)', 0, 0, 3, 0.01],
    ['glowRise', 'Glow rise (s)', 0, 0, 3, 0.01],
    ['glowHold', 'Glow hold (s)', 0, 0, 3, 0.01],
    ['glowDecay', 'Glow fade (s)', 0.25, 0, 8, 0.005],
    ['glowTail', 'Glow tail share', 0.3, 0, 1.5, 0.01],
    ['glowTailDecay', 'Glow tail fade (s)', 1.5, 0, 12, 0.01],
  ] },
  { id: 'haze', name: 'Bloom haze', env: 'haze', fields: [
    // A bloom boost after an impact, over the base bloom; 0 is off.
    ['hazeStrength', 'Haze', 0, 0, 3, 0.01],
    ['hazeDelay', 'Haze delay (s)', 0, 0, 3, 0.01],
    ['hazeRise', 'Haze rise (s)', 0.05, 0, 3, 0.01],
    ['hazeHold', 'Haze hold (s)', 0, 0, 3, 0.01],
    ['hazeFade', 'Haze fade (s)', 0.6, 0, 8, 0.005],
    ['hazeTail', 'Haze tail share', 0.3, 0, 1.5, 0.01],
    ['hazeTailFade', 'Haze tail fade (s)', 2, 0, 12, 0.01],
  ] },
  { id: 'shake', name: 'Shake', fields: [
    ['shakeAmount', 'Shake', 0.6, 0, 1, 0.01],
  ] },
  { id: 'ring', name: 'Shock ring', fields: [
    ['ringColour', 'Ring colour', '#E9D6B6'],
    ['ringOpacity', 'Ring opacity', 0.5, 0, 1, 0.01],
    ['ringWidth', 'Ring inner edge', 0.78, 0.3, 0.97, 0.01],
    ['skirtColour', 'Skirt colour', '#CDB79B'],
    ['skirtOpacity', 'Skirt opacity', 0.75, 0, 1, 0.01],
    ['skirtBase', 'Skirt height (m)', 6, 0, 40, 0.1],
    ['skirtGrow', 'Skirt growth', 0.12, 0, 0.6, 0.005],
  ] },
  { id: 'embers', name: 'Scar embers', fields: [
    ['emberDecay', 'Ember decay (s)', 10, 0.5, 40, 0.1],
    ['trickleAmount', 'Trickle', 40, 0, 200, 1],
    ['emberGlow', 'Scar glow', 2.5, 0, 10, 0.05],
    ['emberColour', 'Scar colour', '#FF4A0A'],
  ] },
  // The meteor head is a low-poly rock; its leading face burns.
  { id: 'meteorHead', name: 'Meteor head', fields: [
    ['rockSize', 'Rock size', 1, 0.2, 3, 0.01],
    ['rockColour', 'Rock colour', '#2E2A27'],
    ['heatColour', 'Heat colour', '#FF7A2A'],
    ['rockHeat', 'Heat', 1.6, 0, 8, 0.05],
    ['rockCracks', 'Cracks', 0.5, 0, 1, 0.01],
    ['rockTumble', 'Tumble', 1, 0, 4, 0.01],
    ['rockGlow', 'Glow', 1, 0, 4, 0.01],
  ] },
  // The meteor tail: the fire behind the rock and the smoke trail.
  { id: 'meteorTail', name: 'Meteor tail', fields: [
    ['tailFireLength', 'Fire length', 1, 0.2, 3, 0.01],
    ['tailFireAmount', 'Fire amount', 1, 0, 3, 0.01],
    ['tailFireHeat', 'Fire heat', 1, 0, 4, 0.01],
    ['tailFireWidth', 'Fire width', 1, 0.3, 3, 0.01],
    ['tailCooling', 'Cooling', 1, 0.3, 3, 0.01],
    ['tailSmokeAmount', 'Smoke amount', 1, 0, 3, 0.01],
  ] },
  { id: 'bloom', name: 'Bloom', fields: [
    ['bloomRadius', 'Radius', 0.5, 0, 1, 0.01],
    ['bloomThreshold', 'Threshold', 0.9, 0, 3, 0.01],
  ] },
  { id: 'flare', name: 'Flare streak', env: 'streak', fields: [
    ['flare', 'Streak', 0, 0, 3, 0.01],
    ['flareLength', 'Streak length', 0.35, 0.02, 1.5, 0.01],
    ['flareThin', 'Streak thinness', 160, 20, 600, 1],
    // The impact light colours the flare; warmth shifts it, warm only.
    ['flareWarmth', 'Warmth', 0, -1, 1, 0.01],
    // The streak starts on the impact glow's curve.
    ['streakDelay', 'Streak delay (s)', 0, 0, 3, 0.01],
    ['streakRise', 'Streak rise (s)', 0, 0, 3, 0.01],
    ['streakHold', 'Streak hold (s)', 0, 0, 3, 0.01],
    ['streakFade', 'Streak fade (s)', 0.25, 0, 8, 0.005],
    ['streakTail', 'Streak tail share', 0.3, 0, 1.5, 0.01],
    ['streakTailFade', 'Streak tail fade (s)', 1.5, 0, 12, 0.01],
  ] },
  { id: 'ghostsCard', name: 'Flare ghosts', env: 'ghost', fields: [
    ['ghosts', 'Ghosts', 0, 0, 3, 0.01],
    ['ghostDelay', 'Ghost delay (s)', 0, 0, 3, 0.01],
    ['ghostRise', 'Ghost rise (s)', 0, 0, 3, 0.01],
    ['ghostHold', 'Ghost hold (s)', 0, 0, 3, 0.01],
    ['ghostFade', 'Ghost fade (s)', 0.25, 0, 8, 0.005],
    ['ghostTail', 'Ghost tail share', 0.3, 0, 1.5, 0.01],
    ['ghostTailFade', 'Ghost tail fade (s)', 1.5, 0, 12, 0.01],
  ] },
] as const;

// The envelope value at `t` seconds: 0 before the delay, a smooth rise,
// a hold at the peak, then fade plus tail. `tailMul` scales the tail.
// With delay, rise and hold at 0 it is exp(-t / fade) + tail * exp(-t / tailFade).
export function envAt(t: number, [delay, rise, hold, fade, tail, tailFade]: readonly number[], tailMul = 1) {
  const a = t - delay;
  if (a < 0) return 0;
  const f = fade > 0 ? fade : Infinity, tf = tailFade > 0 ? tailFade : Infinity;
  const peak = (b: number) => Math.exp(-b / f) + tail * Math.exp(-b / tf) * tailMul;
  if (a < rise) { const u = a / rise; return peak(0) * u * u * (3 - 2 * u); }
  if (a < rise + hold) return peak(0);
  return peak(a - rise - hold);
}

// The live envelope of one element, from the rig.
export const envelope = (id: EnvelopeId) => ENVELOPES[id].map((k) => fxLook[k].value);

// One field of the table above.
type Field = (typeof LOOK_GROUPS)[number]['fields'][number];
export type LookKey = Field[0];
export type LookValues = { [P in Field as P[0]]: P[2] extends string ? string : number };

// The table holds every key, so the cast is exact.
export const LOOK_DEFAULTS = Object.fromEntries(LOOK_GROUPS.flatMap((g) => g.fields.map(([k, , v]) => [k, v]))) as LookValues;

// One uniform per field; colours hold a THREE.Color.
export const fxLook = Object.fromEntries(Object.entries(LOOK_DEFAULTS).map(([k, v]) => [k, typeof v === 'string' ? uniform(new THREE.Color(v)) : uniform(v)])) as { [P in Field as P[0]]: P[2] extends string ? UC : UF };

// The same tables for callers that hold a key as a plain string.
const dials: Record<string, Dial | undefined> = fxLook;
const defaults: Record<string, number | string> = LOOK_DEFAULTS;
const hex = (c: THREE.Color) => `#${c.getHexString().toUpperCase()}`;

// Sets one field; a colour takes a hex string.
export function setLook(key: string, value: number | string) {
  const u = dials[key];
  if (!u) throw new Error(`unknown look field "${key}"`);
  if (isColour(u)) u.value.set(value);
  else u.value = Number(value);
}

// Plain numbers and hex strings.
export function lookValues(): Record<string, number | string> {
  return Object.fromEntries(Object.entries<Dial>(fxLook).map(([k, u]) => [k, isColour(u) ? hex(u.value) : u.value]));
}

// The fields that differ from the defaults.
export function lookDiff() {
  const now = lookValues();
  return Object.fromEntries(Object.entries(now).filter(([k, v]) => { const was = defaults[k]; return v !== (typeof was === 'string' ? was.toUpperCase() : was); }));
}

// The flash Tom asked for: brighter, wider, with an anamorphic blowout.
// The values come from the hvc-uyze wash patch.
export const DRAMATIC_FLASH = {
  liftNear: 1.4, liftBase: 0.85, bleach: 0.32, bleachMax: 0.65, veilNear: 0.6, veilBase: 0.22,
  glowAspect: 0.45, glowFalloff: 6, glowGain: 1.5, flare: 1.4, ghosts: 2.2,
};

// Fire that gives light: the light follows and flickers, the ground glows.
export const FIRE_LIGHT = { fireFollow: 1, fireFlicker: 0.6, groundGlow: 1.2, fireLights: 1 };
