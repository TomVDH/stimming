// A toy's values and Dev rows for any shared effect with a front (shared/fx-spec.ts).
// It loads no effect: only the presets table.
//
// Use:
//   const v = fxValues(FILM_FX, 'window');                 // default, then preset, then Dev row
//   dev: [...fxRows(FILM_FX, v, () => wake())]             // the effect's group in the Dev sheet
import { fxDev, fxPreset, fxRead, fxStored } from './fx-presets.js';
import type { FxSpec } from './fx-spec.js';

export type FxRowOptions = {
  /** The keys the toy uses. */
  only?: readonly string[];
  /** Drops the keys of every other call. */
  call?: string;
  /** Low, high and step for a key in the toy's own scale. */
  range?: Record<string, [number, number, number]>;
  persist?: boolean;
  /** The toy's own start values, when they are not the front's. A function: the toy drives the key. */
  start?: Readonly<Record<string, number | (() => number)>>;
};

// The start values of each object that fxValues() gave.
const starts = new WeakMap<object, Record<string, number>>();
// The same by row id: a copy of the object ({ ...fxValues() }) is not in the map above.
const startOf = new Map<string, number>();

/** Moves a stored Dev value from a key's old module to its new one, so Reset and Copy FX see it. */
function moveStored(toy: string, fx: FxSpec): void {
  if (!fxDev() || !fx.was) return;
  try {
    for (const [k, mod] of Object.entries(fx.was)) {
      const from = `stimming.${toy}.${mod}.${k}`, to = `stimming.${toy}.${fx.id}.${k}`, x = localStorage.getItem(from);
      if (x === null) continue;
      if (localStorage.getItem(to) === null) localStorage.setItem(to, x);
      localStorage.removeItem(from);
    }
  } catch { /* storage is off */ }
}

/** One toy's values: the defaults, then FX_PRESETS, then its stored Dev rows. */
export function fxValues(fx: FxSpec, toy: string): Record<string, number> {
  moveStored(toy, fx);
  const old = Object.entries(fx.was ?? {});
  /** @param from One module's values: a key it held before counts under its new home's own. */
  const held = (from: (mod: string, keys: string[]) => Record<string, number>) => {
    const out: Record<string, number> = {};
    for (const [k, mod] of old) { const x = from(mod, [k])[k]; if (x !== undefined) out[k] = x; }
    return Object.assign(out, from(fx.id, fx.rows.map(r => r[0])));
  };
  const start = { ...fx.defaults, ...held(mod => fxPreset(toy, mod)) }, out = { ...start, ...held((mod, keys) => fxStored(toy, mod, keys)) };
  starts.set(out, start);
  for (const [k, v] of Object.entries(start)) startOf.set(`${fx.id}.${k}`, v);
  return out;
}

/** One toy's start values: the defaults, then FX_PRESETS. A stored Dev row does not count. */
export function fxStart(fx: FxSpec, toy: string): Record<string, number> {
  const start = fxValues(fx, toy);
  return starts.get(start) ?? start;
}

/** The effect's rows for the shell's Dev list, a group for each section. A row writes to values, then calls onChange. */
export function fxRows(fx: FxSpec, values: Record<string, number>, onChange: (key: string, value: number) => void, { only, call, range = {}, persist = true, start }: FxRowOptions = {}) {
  // The groups stand in the order of the sections, as on the effect's card.
  const order = fx.sections?.flatMap(x => x[1]), at = (k: string) => { const i = order?.indexOf(k) ?? 0; return i < 0 ? Infinity : i; };
  const rows = fx.rows.filter(([k, , , , , , , c]) => (!only || only.includes(k)) && (!call || !c || c === call));
  return (order ? [...rows].sort((a, b) => (at(a[0]) < at(b[0]) ? -1 : at(a[0]) > at(b[0]) ? 1 : 0)) : rows)
    .map(([k, label, lo, hi, step, def, hint]) => {
      const [min, max, st] = range[k] ?? [lo, hi, step], part = fx.sections?.find(x => x[1].includes(k))?.[0], names = fx.names?.[k];
      const base = { id: `${fx.id}.${k}`, group: part ? `${fx.group}: ${part}` : fx.group, label, hint, persist };
      const put = (v: number) => { values[k] = v; onChange(k, v); };
      // The row's start: the toy's own, then what fxValues() kept, then the value the toy gives.
      // A value that fxStored() gave is not a start: the front's default stands in.
      const from = start?.[k] ?? starts.get(values)?.[k] ?? startOf.get(base.id) ?? (fxRead(base.id) ? undefined : values[k]) ?? fx.defaults?.[k] ?? def;
      const whole = typeof from === 'function' ? () => String(Math.round(from())) : String(Math.round(from));
      // A choice stores its number, as a slider does, so fxStored() reads both.
      if (names) return { ...base, type: 'choice' as const, options: names.map((name, i) => ({ value: String(i), label: name })), value: String(Math.round(values[k] ?? def)), start: whole, onPick: (v: string) => put(Number(v)) };
      return { ...base, type: 'slider' as const, min, max, step: st, value: values[k] ?? def, start: from, onInput: put, unit: fx.units?.[k] };
    });
}
