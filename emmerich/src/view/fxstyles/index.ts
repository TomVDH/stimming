// FX style registry: every particle look, in Settings order.
// A field a style omits falls back to Toy.
import { uniform } from 'three/tsl';
import toy, { PRESETS } from './toy.ts';
import pyro from './pyro.ts';
import bench from './bench.ts';
import ink from './ink.ts';
import clay from './clay.ts';
import paper from './paper.ts';
import voxel from './voxel.ts';
import documentary from './documentary.ts';
import glass from './glass.ts';
import shippedFile from '../../config/fx.json' with { type: 'json' };
import type { FxFile, FxStyle, Preset, Slot, StyleKnobs } from './types.ts';

export const STYLES: readonly FxStyle[] = [toy, pyro, bench, ink, clay, paper, voxel, documentary, glass];

// Unknown ids and stubs load Toy, so bad saved ids are safe.
export function getStyle(id: string): FxStyle {
  return STYLES.find((s) => s.id === id && s.ready !== false) ?? toy;
}

// Shipped FX values from src/config/fx.json: only differences from code.
// The bench swaps in a new copy after Ship or Reset to shipped.
// The file is checked by tests, so its loose JSON type narrows here.
let shipped = shippedFile as unknown as FxFile;
export const getShipped = () => shipped;
export function setShipped(obj: FxFile | null) { shipped = obj ?? {}; }

// Copies a preset, so array fields never share with PRESETS or a module.
// Toy or a `from` pool fills every field, so the copy is a whole preset.
const copy = (P: Partial<Preset> | null | undefined) => Object.fromEntries(Object.entries(P ?? {}).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v])) as unknown as Preset;

// Presets: Toy, then the style's overrides, then fx.json, per pool and field.
// A pool that Toy lacks becomes a new pool.
// A style that carries its own `shipped` uses it instead of the file.
export function resolvePresets(style: FxStyle, fx: FxFile = style.shipped ?? shipped): Record<string, Preset> {
  const over = style.presets ?? {};
  const ship = fx?.[style.id]?.presets ?? {};
  const names = [...new Set([...Object.keys(PRESETS), ...Object.keys(over), ...Object.keys(ship)])];
  const out = Object.fromEntries(names.map((name) => [name, copy({ ...PRESETS[name], ...over[name], ...ship[name] })]));
  // New pools copy their `from` pool, then take their own fields.
  // Style and preset edits for the new name still win.
  for (const [name, def] of Object.entries(fx?.[style.id]?.pools ?? {})) {
    const src = fromPreset(def.from);
    if (!src) continue;
    const { from, ...own } = def;
    out[name] = copy({ ...src, ...own, ...over[name], ...ship[name], from });
  }
  return out;
}

// The code preset a `style:pool` name points at, or null.
export function fromPreset(from: string | undefined) {
  const [sid, pool] = String(from ?? '').split(':');
  const style = STYLES.find((s) => s.id === sid);
  if (!style || !pool) return null;
  const P = { ...PRESETS[pool], ...style.presets?.[pool] };
  return Object.keys(P).length ? P : null;
}

// Slots an fx.json effect can fill.
export const SLOTS: readonly Slot[] = ['blast', 'water', 'trail', 'impact', 'splash'];
// Slots the bench switches off for a while; the file keeps them.
const muted = new Set<Slot>();
export function muteSlot(slot: Slot, on: boolean) { if (on) muted.add(slot); else muted.delete(slot); }
export const mutedSlots = () => [...muted];

// The effect a slot plays, or null for the style's own recipe.
// A missing effect name falls back to the recipe.
export function slotFor(style: FxStyle, fx: FxFile, slot: Slot) {
  const entry = fx?.[style.id];
  const use = entry?.use?.[slot];
  if (!use || muted.has(slot)) return null;
  const effect = entry.effects?.[use.effect];
  if (!effect) return null;
  return { name: use.effect, effect, mode: use.mode === 'replace' ? 'replace' : 'add' };
}

// The effects a style ships, by name.
export function effectsFor(style: FxStyle, fx: FxFile = style.shipped ?? shipped) {
  return { ...(fx?.[style.id]?.effects ?? {}) };
}

// Each knob's module value, then the fx.json value.
export function knobDefaults(style: FxStyle, fx: FxFile = style.shipped ?? shipped) {
  const ship = fx?.[style.id]?.knobs ?? {};
  return Object.fromEntries((style.knobs ?? []).map((k) => [k.key, ship[k.key] ?? k.value]));
}

// The shipped look rig values for a style.
export function shippedLook(id: string, fx: FxFile = shipped) {
  return { ...(fx?.[id]?.look ?? {}) };
}

// The cache keeps each knob's uniform, and its live value, across rebuilds.
const knobCache = new WeakMap<FxStyle, StyleKnobs>();

// Choice knobs get a uniform too, holding their numeric value.
export function knobUniforms(style: FxStyle): StyleKnobs {
  let made = knobCache.get(style);
  if (!made) {
    made = Object.fromEntries(Object.entries(knobDefaults(style)).map(([k, v]) => [k, uniform(v)]));
    knobCache.set(style, made);
  }
  return made;
}
