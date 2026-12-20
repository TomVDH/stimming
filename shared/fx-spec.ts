// The front every shared effect exports as <NAME>_FX (docs/standards/shared-fx.md, Module front).
// Types only: no toy loads this file.

/** One knob: key, label, low, high, step, default, hint, and the call it belongs to. */
export type FxRow = readonly [key: string, label: string, lo: number, hi: number, step: number, def: number, hint?: string, call?: string];

export type FxSpec = {
  /** The module's key in FX_PRESETS, and the first half of a Dev row's id. */
  readonly id: string;
  /** The heading over its Dev rows. */
  readonly group: string;
  /** The one place a default number is written. */
  readonly defaults: Readonly<Record<string, number>>;
  /** Where a knob leaves the picture alone, for a default that does not. A group's Reset goes here. */
  readonly neutral?: Readonly<Record<string, number>>;
  readonly rows: readonly FxRow[];
  /** Keys another module held before, and that module: its saved values still count. */
  readonly was?: Readonly<Record<string, string>>;
  /** The rows in order, under headings. Every key stands in one. */
  readonly sections?: readonly (readonly [name: string, keys: readonly string[]])[];
  /** An amount, and its own settings: a panel shows them under it. Each section lists both. */
  readonly parts?: Readonly<Record<string, readonly string[]>>;
  /** A knob that counts choices, with a name for each number from 0. */
  readonly names?: Readonly<Record<string, readonly string[]>>;
  /** A pair's two files in shared/. Both take the same keys. */
  readonly backends?: { readonly webgl2: string; readonly webgpu: string };
};
