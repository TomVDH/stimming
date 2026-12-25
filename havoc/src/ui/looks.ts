// Looks: one-tap sets of light and grade values.
// Pure: a look is a flat table of settings keys.

import type { FlatSettings, SettingValue } from './settings.ts';

// Every key a look sets, so a pick never leaves half of the last look behind.
export const LOOK_KEYS = Object.freeze([
  'light.hour', 'light.sun', 'light.fill', 'light.cloudShadows', 'light.shadowDepth', 'light.shadowColour',
  'light.exposure', 'camera.saturation', 'camera.bloom', 'camera.vignette', 'night.lampLight',
]);

export interface LookSet {
  readonly id: string;
  readonly name: string;
  readonly dot: string;
  readonly values: Readonly<FlatSettings>;
}
const look = (id: string, name: string, dot: string, v: SettingValue[]): LookSet => Object.freeze({ id, name, dot, values: Object.freeze(Object.fromEntries(LOOK_KEYS.map((k, i) => [k, v[i]]))) });

export const LOOKS = Object.freeze([
  //                                                       hour  sun   fill  cloud depth colour     exp   sat   bloom vig   lamps
  look('afternoon', 'Fair afternoon', 'oklch(0.84 0.14 90)', [15.6, 1.25, 0.62, 0.9, 0.4, 'cool', 1.02, 1.22, 0.3, 0.16, 0.25]),
  look('noon', 'High noon', 'oklch(0.88 0.09 220)', [12.5, 1.1, 0.7, 0.8, 0.35, 'neutral', 0.95, 1.2, 0.25, 0.12, 0.25]),
  look('overcast', 'Grey morning', 'oklch(0.75 0.02 240)', [9.5, 0.45, 1.15, 1.6, 0.1, 'slate', 1.05, 0.95, 0.2, 0.2, 0.25]),
  look('golden', 'Golden hour', 'oklch(0.78 0.15 60)', [17.3, 1.45, 0.75, 0.7, 0.45, 'violet', 1.15, 1.18, 0.4, 0.2, 0.4]),
  // Tom's tuned opening values from 2026-10, kept exactly.
  look('last-light', 'Last light', 'oklch(0.55 0.14 40)', [17.9, 1.42, 0, 2.42, 0.8, 'neutral', 1, 1.3, 0.35, 0.2, 0.25]),
  look('night', 'Lamplight', 'oklch(0.5 0.12 275)', [19.5, 1, 2, 0.8, 0.1, 'cool', 1.95, 1.05, 0.3, 0.2, 0.3]),
]);

const byId: Record<string, LookSet | undefined> = Object.fromEntries(LOOKS.map((l) => [l.id, l]));
export const lookValues = (id: string) => byId[id]?.values ?? null;

// The look the values match, else ''.
// The hour stays out: the bar's own slider moves it.
export function lookOf(now: FlatSettings) {
  const same = (l: LookSet) => LOOK_KEYS.every((k) => k === 'light.hour' || now[k] === l.values[k]);
  return LOOKS.find(same)?.id ?? '';
}
