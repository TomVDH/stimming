// Bar rows: turns the settings registry into Signal Stim rows.
// Pure: no DOM and no shell import, so tests can hold it.
import { SETTINGS, byKey, visible } from './settings.ts';
import { rowId } from './rowstore.ts';
import type { ChoiceRow, ControlHandle, SliderRow } from '../../../shared/stim.js';
import type { FlatSettings, Setting, SettingValue } from './settings.ts';

type OnSet = (key: string, v: SettingValue) => void;
type Handle = ControlHandle<SettingValue>;

// Every key here comes from a table that the tests check against the registry.
function settingOf(key: string): Setting {
  const s = byKey[key];
  if (!s) throw new Error(`unknown setting "${key}"`);
  return s;
}

// The Settings sheet: what a player picks.
export const PLAYER: readonly string[] = Object.freeze(['camera.mode', 'camera.edge', 'water.palette']);
// The Performance group: rows that trade looks for speed.
export const SPEED: readonly string[] = Object.freeze(['quality.tier', 'quality.resolution', 'water.mode', 'water.resolution', 'effects.rate', 'quality.frameCap', 'quality.unfocused']);
// The bar's own slider holds the hour.
export const ON_BAR: readonly string[] = Object.freeze(['light.hour']);

// Dev groups: one per part of the scene, each collapsed by the shell.
// '@section' takes every row of a registry section.
export const DEV_GROUPS: readonly (readonly [string, readonly string[]])[] = Object.freeze([
  ['Lens', ['camera.band', 'camera.bokeh', 'camera.crop', 'camera.cropSize', 'camera.edgeWidth']],
  ['Light', ['light.sun', 'light.fill', 'light.cloudShadows', 'light.shadowDepth', 'light.shadowColour']],
  ['Night', ['night.lampLight', 'night.lampGlow', 'night.windowLight', 'night.windowGlow']],
  ['Grade', ['light.exposure', 'camera.saturation', 'camera.bloom', 'camera.ao', 'camera.vignette']],
  ['Classic water', [
    'water.look', 'water.clarity', 'water.tint', 'water.swell', 'water.swellScatter', 'water.ripples', 'water.foam', 'water.foamBreakup',
    'water.glow', 'water.glint', 'water.glassGlow', 'water.caustics', 'water.cutFaces', 'water.volumeFade', 'water.causticPatch', 'water.causticDepth',
  ]],
  ['New sea: water', ['water.seaState', '@aquaSurface', '@aquaVolume', '@aquaGlass']],
  ['New sea: waves', ['@aquaWaves', '@aquaFoam']],
  ['New sea: caustics', ['@aquaCaustics']],
  ['New sea: spectrum', ['@aquaSpectrum']],
  ['Blasts', ['effects.amount', 'effects.size', 'effects.smoke', 'effects.glow', 'water.spray', 'effects.wash', 'effects.impactGlow']],
]);

// Names for the player; the registry keeps its own for the benches.
const NAMES: Record<string, string> = { 'camera.mode': 'Lens', 'quality.tier': 'Detail', 'water.palette': 'Sea' };
const OPTION_NAMES: Record<string, Record<string, string>> = {
  'camera.mode': { default: 'Plain', tiltshift: 'Tilt-shift', iso: 'Iso' },
  'quality.tier': { low: 'Low', medium: 'Medium', high: 'High', max: 'Ultra', xp: 'Extreme' },
};
const HINTS: Record<string, string> = {
  'quality.tier': 'High suits a good graphics card. Extreme may stutter.',
  'water.mode': 'New runs a live sea on the graphics card. It needs WebGPU.',
  'water.resolution': 'A finer grid floods more precisely and costs more.',
  'quality.unfocused': 'What the village does while you work in another window.',
};

export function devKeys(group: string) {
  const keys = DEV_GROUPS.find(([g]) => g === group)?.[1] ?? [];
  return keys.flatMap((k) => (k[0] === '@' ? SETTINGS.filter((s) => s.section === k.slice(1)).map((s) => s.key) : [k]));
}

// The shell holds choices as strings; the registry holds some as numbers.
export const toRow = (key: string, v: SettingValue) => (settingOf(key).type === 'choice' ? String(v) : v);
export function fromRow(key: string, v: SettingValue): SettingValue | undefined {
  const s = settingOf(key);
  return s.type === 'choice' ? s.options.find(([o]) => String(o) === v)?.[0] : v;
}

// One shell row for one setting.
// `value` is what the setting opens on; `onSet` takes the registry's own value.
export function rowOf(key: string, { value, onSet, group }: { value: SettingValue; onSet: OnSet; group?: string }): SliderRow | ChoiceRow {
  const s = settingOf(key);
  const hint = HINTS[key] ?? s.hint;
  const base = { id: rowId(key), label: NAMES[key] ?? s.label, ...(group && { group }), ...(hint && { hint }) };
  if (s.type === 'range') return { ...base, type: 'slider', value: Number(value), min: s.min, max: s.max, step: s.step, onInput: (v) => onSet(key, v) };
  return {
    ...base, type: 'choice', value: String(value),
    options: s.options.map(([v, label]) => ({ value: String(v), label: OPTION_NAMES[key]?.[v] ?? label })),
    onPick: (v) => { const picked = fromRow(key, v); if (picked !== undefined) onSet(key, picked); },
  };
}

// Every registry row, sorted into the sheet's three places.
export function sheetRows({ peek, onSet }: { peek: (key: string) => SettingValue; onSet: OnSet }) {
  const make = (key: string, group?: string) => rowOf(key, { value: peek(key), onSet, group });
  return {
    settings: PLAYER.map((k) => make(k)),
    performance: SPEED.map((k) => make(k)),
    dev: DEV_GROUPS.flatMap(([g]) => devKeys(g).map((k) => make(k, g))),
  };
}

// Puts the live values into the shell's handles.
// A row whose rule fails now shows as off.
export function syncRows(handleOf: (id: string) => Handle | undefined, now: FlatSettings) {
  for (const s of SETTINGS) {
    const h = handleOf(rowId(s.key));
    if (!h) continue;
    const v = toRow(s.key, now[s.key]);
    if (h.value !== v) h.set(v);
    const off = !visible(s, now);
    if (h.disabled !== off) h.disabled = off;
  }
}
