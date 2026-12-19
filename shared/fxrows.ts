// A toy's values and Dev rows for any shared effect with a front (shared/fx-spec.ts).
// It loads no effect: only the presets table.
//
// Use:
//   const v = fxValues(FILM_FX, 'window');                 // default, then preset, then Dev row
//   dev: [...fxRows(FILM_FX, v, () => wake())]             // the effect's group in the Dev sheet
import { fxPreset, fxStored } from './fx-presets.js';
import type { FxSpec } from './fx-spec.js';

export type FxRowOptions = {
  /** The keys the toy uses. */
  only?: readonly string[];
  /** Drops the keys of every other call. */
  call?: string;
  /** Low, high and step for a key in the toy's own scale. */
  range?: Record<string, [number, number, number]>;
  persist?: boolean;
};

/** One toy's values: the defaults, then FX_PRESETS, then its stored Dev rows. */
export function fxValues(fx: FxSpec, toy: string): Record<string, number> {
  return { ...fx.defaults, ...fxPreset(toy, fx.id), ...fxStored(toy, fx.id, fx.rows.map(r => r[0])) };
}

/** The effect's rows for the shell's Dev list, a group for each section. A row writes to values, then calls onChange. */
export function fxRows(fx: FxSpec, values: Record<string, number>, onChange: (key: string, value: number) => void, { only, call, range = {}, persist = true }: FxRowOptions = {}) {
  return fx.rows
    .filter(([k, , , , , , , c]) => (!only || only.includes(k)) && (!call || !c || c === call))
    .map(([k, label, lo, hi, step, def, hint]) => {
      const [min, max, st] = range[k] ?? [lo, hi, step], part = fx.sections?.find(x => x[1].includes(k))?.[0], names = fx.names?.[k];
      const base = { id: `${fx.id}.${k}`, group: part ? `${fx.group}: ${part}` : fx.group, label, hint, persist };
      const put = (v: number) => { values[k] = v; onChange(k, v); };
      // A choice stores its number, as a slider does, so fxStored() reads both.
      if (names) return { ...base, type: 'choice' as const, options: names.map((name, i) => ({ value: String(i), label: name })), value: String(Math.round(values[k] ?? def)), onPick: (v: string) => put(Number(v)) };
      return { ...base, type: 'slider' as const, min, max, step: st, value: values[k] ?? def, onInput: put };
    });
}
