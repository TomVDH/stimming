// The front every shared effect exports as <NAME>_FX (docs/standards/shared-fx.md, Module front).
// Types only: no toy loads this file.
import type { SignalName } from './signals.js';

/** One knob: key, label, low, high, step, default, hint, and the call it belongs to. */
export type FxRow = readonly [key: string, label: string, lo: number, hi: number, step: number, def: number, hint?: string, call?: string];

/** A value's display: value × scale, to the decimals, then the suffix. `[100, ' %', 0]` shows 0.4 as 40 %. */
export type FxUnit = readonly [scale: number, suffix: string, decimals: number];

/** What a module is, in the words of the standard. */
export type FxRole = 'part' | 'effect' | 'bundle' | 'driver' | 'pass' | 'runner';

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
  /** How a knob's value shows: a scale, a suffix and the decimals. A card and a Dev row both read it. */
  readonly units?: Readonly<Record<string, FxUnit>>;
  /** A tip for each name of a knob in names. */
  readonly nameTips?: Readonly<Record<string, readonly string[]>>;
  /** A pair's two files in shared/. Both take the same keys. */
  readonly backends?: { readonly webgl2: string; readonly webgpu: string };
  readonly role?: FxRole;
  /** A standalone call for the Wiring tab. */
  readonly example?: { readonly name: string; readonly code: string };
  /** The signals the module reads, and its own call or key for each. */
  readonly takes?: Readonly<Partial<Record<SignalName, string>>>;
  /** The signals the module provides. */
  readonly gives?: readonly SignalName[];
  /** The fronts it works with, by id. Each is optional. */
  readonly partners?: readonly string[];
  /** The fronts it cannot run without, by id. */
  readonly needs?: readonly string[];
  /** A card's front that joins other fronts names them here, by id. Their wiring is the card's. */
  readonly of?: readonly string[];
};

/** A named set of modules that work together. A toy joins only the ones it made. */
export type FxSystem = {
  readonly id: string;
  readonly name: string;
  /** The fronts that give the signals, by id. */
  readonly drivers: readonly string[];
  /** Every front that can join, by id. The drivers stand in it too. */
  readonly modules: readonly string[];
  /** The system's own rows in a Dev sheet, as `<front id>.<key>`. */
  readonly roots: readonly string[];
  /** The code that brings each front in, by id. A driver: its import and its option. A module: its join line. */
  readonly use: Readonly<Record<string, readonly string[]>>;
  /** The signals the system adds itself, after the drivers' ones. */
  readonly gives?: readonly SignalName[];
  /** The passes of a chain, from the scene to the screen, by front id. */
  readonly order?: readonly string[];
};
