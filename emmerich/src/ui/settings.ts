// Settings registry: every tunable value in one list. The bar's sheets, JSON export and defaults read it.
// A key names the JSON path. A section names the panel group that shows the row.
// `when` lists the choices a row needs. The panel hides the row elsewhere.
// A list in `when` allows any of its choices.
// `mode` ties a row to water modes: 'classic', 'aqua' or 'new'.
// 'aqua' means New Lite and New.
// Copy JSON leaves out rows of other modes.
import { AQUA_ROWS } from '../view/aqua/aquarows.ts';
import { AQUA_DEFAULTS, WATER_MODES, isWaterMode, MODE_LABELS, BAKE_OF, fromBench, toBench, aquaWater } from '../view/aqua/toylook.ts';
import { FRAME_CAPS } from '../view/loopgate.ts';
import { TIERS, TIER_IDS } from '../engine/quality.ts';
import type { App } from '../app/state.ts';
import type { TierName } from '../engine/quality.ts';
import type { AquaRow } from '../view/aqua/aquarows.ts';
import type { WaterMode } from '../view/aqua/toylook.ts';

export type SettingValue = string | number;
// Values by dotted key.
export type FlatSettings = Record<string, SettingValue>;
type ModeTag = 'classic' | 'aqua' | 'new';
type When = Record<string, string | string[]>;

interface SettingBase<V extends SettingValue> {
  key: string;
  label: string;
  hint?: string;
  section: string;
  when?: When;
  mode?: ModeTag;
  read(a: App): V;
  // A saved value arrives as it was stored, so each row trusts its own type.
  apply(a: App, v: V): void;
}
export interface RangeSetting extends SettingBase<number> {
  type: 'range';
  min: number;
  max: number;
  step: number;
  fmt(v: number): string;
}
export interface ChoiceSetting<V extends SettingValue = SettingValue> extends SettingBase<V> {
  type: 'choice';
  options: (readonly [V, string])[];
  // A bench panel draws these options as swatches.
  swatch?: string;
  note?(a: App): string;
}
export type Setting = RangeSetting | ChoiceSetting;
// A row before at() puts it in a section.
type RangeRow = Omit<RangeSetting, 'section' | 'type'> & { section?: string };
type ChoiceRow<V extends SettingValue = SettingValue> = Omit<ChoiceSetting<V>, 'section' | 'type'>;
type Row = (RangeRow & { type: 'range' }) | (ChoiceRow & { type: 'choice' });
const range = (row: RangeRow): Row => ({ ...row, type: 'range' });
// V comes from what the row reads, so its options and its setter must agree.
const choice = <V extends SettingValue>(row: ChoiceRow<V>): Row => ({ ...row, type: 'choice' }) as unknown as Row;

const AQUA = AQUA_ROWS;
function aquaSections() {
  const seen = new Map<string, string>();
  for (const r of AQUA) if (!seen.has(r.section)) seen.set(r.section, r.sectionName);
  return [...seen].map(([id, name]) => ({ id, name }));
}

export const GROUPS = [
  { id: 'look', name: 'Look', sections: [{ id: 'camera', name: 'Camera' }, { id: 'image', name: 'Image' }, { id: 'light', name: 'Light' }, { id: 'night', name: 'Night' }] },
  { id: 'world', name: 'World', sections: [{ id: 'water', name: 'Water' }, ...aquaSections(), { id: 'effects', name: 'Effects' }] },
  { id: 'system', name: 'System', sections: [{ id: 'quality', name: 'Quality' }] },
];

const x2 = (v: number) => `${v.toFixed(2)}×`;
const fixed = (n: number, unit = '') => (v: number) => `${v.toFixed(n)}${unit}`;
const clock = (v: number) => `${String(Math.floor(v)).padStart(2, '0')}:${String(Math.round((v % 1) * 60) % 60).padStart(2, '0')}`;
// A multiplier knob in app.knobs, 0 to max.
type KnobName = keyof App['knobs'];
const knob = (key: string, name: KnobName, label: string, max = 3) => range({
  key, label, min: 0, max, step: 0.01, fmt: x2,
  read: (a) => a.knobs[name].value, apply: (a, v) => { a.knobs[name].value = v; },
});
type PipelineName = keyof App['pipeline']['u'];
const uni = (key: string, label: string, name: PipelineName, min: number, max: number, step: number, fmt: (v: number) => string) => range({
  key, label, min, max, step, fmt,
  read: (a) => a.pipeline.u[name].value, apply: (a, v) => { a.pipeline.u[name].value = v; },
});
// Puts each setting in one panel section.
const at = (section: string, ...list: Row[]): Setting[] => list.map((s) => ({ ...s, section }));

const TILT = { 'camera.mode': 'tiltshift' };
// Rows per water mode.
const MODE_WHEN: Record<ModeTag, string | string[]> = { classic: 'classic', aqua: ['lite', 'new'], new: 'new' };
const forMode = <S extends Row>(mode: ModeTag, ...list: S[]): S[] => list.map((s) => ({ ...s, mode, when: { ...s.when, 'water.mode': MODE_WHEN[mode] } }));
// An Aqua row reads app.aqua.
// That store outlives every water view.
const aquaRow = (r: AquaRow): Setting => ({
  key: `aqua.${r.id}`, label: r.label, hint: r.hint, type: 'range', min: r.min, max: r.max, step: r.step, fmt: fixedStep(r.step), section: r.section,
  read: (a) => a.aqua?.[r.id] ?? AQUA_DEFAULTS[r.id], apply: (a, v) => { a.setAqua?.(r.id, v); },
});
// Two decimals for fine steps, none for whole ones.
const fixedStep = (step: number) => (v: number) => v.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
const SEA_STATE_NAMES: Record<string, string> = { calm: 'Calm', regular: 'Regular', choppy: 'Choppy', stormy: 'Stormy', soup: 'Soup' };
const ISO = { 'camera.mode': 'iso' };

export const SETTINGS: Setting[] = [
  ...at('camera',
    choice({ key: 'camera.mode', label: 'Mode', options: [['default', 'Default'], ['tiltshift', 'Tilt-shift'], ['iso', 'Iso']], read: (a) => a.look.mode, apply: (a, v) => { a.setCameraMode(v); } }),
    range({ key: 'camera.band', label: 'Focus band', min: 0.04, max: 0.4, step: 0.01, fmt: fixed(2), read: (a) => a.look.band, apply: (a, v) => { a.look.band = v; }, when: TILT }),
    { ...uni('camera.bokeh', 'Blur', 'bokeh', 0, 8, 0.1, fixed(1)), when: TILT },
    choice({ key: 'camera.crop', label: 'Crop', options: [['on', 'Square'], ['off', 'Full']], read: (a) => a.look.crop, apply: (a, v) => { a.look.crop = v; }, when: ISO }),
    range({ key: 'camera.cropSize', label: 'Crop size', min: 120, max: 800, step: 10, fmt: (v) => `${v} m`, read: (a) => a.look.cropSize, apply: (a, v) => { a.look.cropSize = v; }, when: { ...ISO, 'camera.crop': 'on' } }),
  ),
  ...at('image',
    range({ key: 'light.exposure', label: 'Exposure', min: 0.4, max: 2, step: 0.01, fmt: x2, read: (a) => a.renderer.toneMappingExposure, apply: (a, v) => { a.renderer.toneMappingExposure = v; } }),
    uni('camera.saturation', 'Saturation', 'sat', 0.6, 1.8, 0.01, fixed(2)),
    uni('camera.bloom', 'Glow', 'bloom', 0, 1.5, 0.01, fixed(2)),
    uni('camera.ao', 'Contact shadow', 'aoRadius', 0.5, 6, 0.1, fixed(1, ' m')),
    uni('camera.vignette', 'Vignette', 'vignette', 0, 0.6, 0.01, fixed(2)),
    // Slab ends at walls and glass cut faces; Fade dissolves the border away.
    choice({ key: 'camera.edge', label: 'Edge', options: [['slab', 'Slab'], ['fade', 'Fade']], read: (a) => a.look.edge, apply: (a, v) => { a.setEdge(v); } }),
    range({ key: 'camera.edgeWidth', label: 'Edge width', min: 20, max: 250, step: 1, fmt: (v) => `${Math.round(v)} m`, read: (a) => a.look.edgeWidth, apply: (a, v) => { a.setEdgeWidth(v); }, when: { 'camera.edge': 'fade' } }),
  ),
  ...at('light',
    range({ key: 'light.hour', label: 'Time of day', min: 4, max: 22, step: 0.1, fmt: clock, read: (a) => a.sky.hour, apply: (a, v) => { a.sky.setHour(v); } }),
    range({ key: 'light.sun', label: 'Sun', min: 0, max: 2, step: 0.01, fmt: x2, read: (a) => a.sky.sunScale, apply: (a, v) => { a.sky.knob('sun', v); } }),
    range({ key: 'light.fill', label: 'Sky fill', min: 0, max: 2, step: 0.01, fmt: x2, read: (a) => a.sky.fillScale, apply: (a, v) => { a.sky.knob('fill', v); } }),
    knob('light.cloudShadows', 'cloud', 'Cloud shadows', 2.5),
    // Depth 0 keeps the old shade; 1 leaves shadows 15% of their light.
    range({ key: 'light.shadowDepth', label: 'Shadow depth', min: 0, max: 1, step: 0.01, fmt: x2, read: (a) => a.look.shadowDepth, apply: (a, v) => { a.setShadowDepth(v); } }),
    choice({ key: 'light.shadowColour', label: 'Shadow colour', options: [['neutral', 'Neutral'], ['cool', 'Cool'], ['slate', 'Slate'], ['violet', 'Violet'], ['teal', 'Teal'], ['warm', 'Warm']], read: (a) => a.look.shadowColour, apply: (a, v) => { a.setShadowColour(v); } }),
  ),
  ...at('night',
    knob('night.lampLight', 'lampLight', 'Street lamps'),
    knob('night.lampGlow', 'lampGlow', 'Lamp heads'),
    knob('night.windowLight', 'windowLight', 'Window spill'),
    knob('night.windowGlow', 'windowGlow', 'Window glow'),
  ),
  ...at('water',
    // A new mode rebuilds the water behind the loader; the world stays.
    choice({ key: 'water.mode', label: 'Water', options: WATER_MODES.map((m) => [m, MODE_LABELS[m]]), note: (a) => a.waterNote ?? '', read: (a) => a.look.water ?? 'classic', apply: (a, v) => { a.setWaterMode?.(v)?.catch(() => {}); } }),
    ...forMode('aqua',
      // The water opens on the saved state.
      // A settings apply at boot does nothing.
      // A failed load logs; it never rejects unhandled.
      choice({ key: 'water.seaState', label: 'Sea state', options: Object.keys(BAKE_OF).map((n) => [n, SEA_STATE_NAMES[n] ?? n]), read: (a) => a.waterView?.seaState ?? a.look.seaState ?? 'regular', apply: (a, v) => { if (a.ui) a.setSeaState?.(v)?.catch((e) => console.error('The sea state failed to load.', e)); } }),
    ),
    // A bench panel draws these options as swatches from the sea palettes.
    choice({ key: 'water.palette', label: 'Sea', swatch: 'sea', options: [['channel', 'Channel'], ['northsea', 'North Sea'], ['atlantic', 'Atlantic'], ['mediterranean', 'Mediterranean'], ['arctic', 'Arctic'], ['tropical', 'Tropical']], read: (a) => a.look.sea, apply: (a, v) => { a.setSea(v); } }),
  ),
  ...at('water', ...forMode('classic',
    choice({ key: 'water.look', label: 'Look', options: [['glass', 'Glass'], ['classic', 'Classic']], read: (a) => a.look.waterLook, apply: (a, v) => { a.setWaterLook(v); } }),
    // Only glass water shows the seabed, so only glass needs clarity.
    { ...knob('water.clarity', 'clarity', 'Clarity', 3), when: { 'water.look': 'glass' } },
    { ...knob('water.tint', 'waterTint', 'Water tint', 3), when: { 'water.look': 'glass' } },
    knob('water.swell', 'swell', 'Swell'),
    knob('water.swellScatter', 'swellScatter', 'Swell scatter', 1),
    knob('water.ripples', 'ripple', 'Ripples'),
    knob('water.foam', 'foam', 'Foam', 2.5),
    knob('water.foamBreakup', 'foamBreakup', 'Foam breakup', 1),
    knob('water.glow', 'waterGlow', 'Backlit glow', 2.5),
    knob('water.glint', 'glint', 'Sun glint', 2.5),
    knob('water.glassGlow', 'glassGlow', 'Glass glow', 3),
    knob('water.caustics', 'caustics', 'Caustics', 3),
    choice({ key: 'water.cutFaces', label: 'Cut faces', options: [['glass', 'Glass'], ['volume', 'Volume']], read: (a) => (a.knobs.volumeOn.value > 0.5 ? 'volume' : 'glass'), apply: (a, v) => { a.knobs.volumeOn.value = v === 'volume' ? 1 : 0; } }),
    { ...knob('water.volumeFade', 'volumeFade', 'Volume fade', 1), when: { 'water.cutFaces': 'volume' } },
    { ...knob('water.causticPatch', 'causticPatch', 'Caustic patch', 1), when: { 'water.cutFaces': 'volume' } },
    { ...knob('water.causticDepth', 'causticDepth', 'Caustic depth', 3), when: { 'water.cutFaces': 'volume' } },
  )),
  ...AQUA.map((r) => forMode(r.spectrum ? 'new' : 'aqua', aquaRow(r))[0]),
  ...at('effects',
    knob('effects.amount', 'fxAmount', 'Amount', 2.5),
    knob('effects.size', 'fxSize', 'Size', 2.5),
    knob('effects.smoke', 'fxSmoke', 'Smoke and dust', 2.5),
    knob('effects.glow', 'fxGlow', 'Spark glow'),
    knob('water.spray', 'spray', 'Water spray', 2.5),
    knob('effects.wash', 'wash', 'Impact wash', 3),
    knob('effects.impactGlow', 'impactGlow', 'Impact glow', 3),
  ),
  ...at('quality',
    // LO to MX trade speed for fidelity. XP turns everything up and may stutter.
    // An unknown stored or pasted tier keeps the current tier.
    choice({ key: 'quality.tier', label: 'Tier', options: TIERS.map((t) => [t.id, t.short]), read: (a) => a.pipeline.tier, apply: (a, v) => { a.setTier(resolveTier({ saved: v, fallback: a.pipeline.tier })); } }),
    choice<'auto' | number>({ key: 'quality.resolution', label: 'Resolution', options: [['auto', 'Auto'], [1, '100%'], [0.85, '85%'], [0.72, '72%'], [0.6, '60%']], read: (a) => a.look.resolution, apply: (a, v) => { a.setResolution(v); } }),
    // A new cell rebuilds the world. 2 m costs four times the work of 4 m.
    choice({ key: 'water.resolution', label: 'Water grid', options: [[8, '8 m'], [4, '4 m'], [2, '2 m']], read: (a) => a.look.fluidCell, apply: (a, v) => { a.setFluidCell(v); } }),
    choice({ key: 'effects.rate', label: 'Particle rate', options: [[30, '30'], [60, '60'], [120, '120'], [0, 'Max']], read: (a) => a.knobs.fxRate.value, apply: (a, v) => { a.knobs.fxRate.value = v; } }),
    // A cap frees the graphics card for other pages.
    choice({ key: 'quality.frameCap', label: 'Frame cap', options: FRAME_CAPS.map((c) => [c, c ? String(c) : 'Off']), read: (a) => a.loopGate?.cap ?? 0, apply: (a, v) => { if (a.loopGate) a.loopGate.cap = v; } }),
    // A hidden page always pauses; this also pauses an unfocused window.
    choice({ key: 'quality.unfocused', label: 'When unfocused', options: [['run', 'Run'], ['pause', 'Pause']], read: (a) => (a.loopGate?.pauseOnBlur ? 'pause' : 'run'), apply: (a, v) => { if (a.loopGate) a.loopGate.pauseOnBlur = v === 'pause'; } }),
  ),
];

export const byKey: Record<string, Setting | undefined> = Object.fromEntries(SETTINGS.map((s) => [s.key, s]));

// True when every choice the row needs holds in `now`.
export const visible = (s: Setting, now: FlatSettings) => Object.entries(s.when ?? {}).every(([k, v]) => (Array.isArray(v) ? v.some((x) => x === now[k]) : now[k] === v));

// True when a row belongs in the given water mode.
export const inMode = (s: Setting, mode: SettingValue) => !s.mode || s.mode === mode || (s.mode === 'aqua' && mode !== 'classic');

// The full default table: defaults.json, then Aqua defaults for rows it lacks.
// page sets water.mode, the page's own default.
export function baseOf(defaults: object, { page = null }: { page?: string | null } = {}): FlatSettings {
  const base = flatten(defaults);
  for (const [id, v] of Object.entries(AQUA_DEFAULTS)) if (!(`aqua.${id}` in base) && byKey[`aqua.${id}`]) base[`aqua.${id}`] = v;
  if (isWaterMode(page)) base['water.mode'] = page;
  return base;
}

// Flat keys from a Toy JSON or a bench Copy JSON.
// Returns only known keys; water.mode moves last, since it rebuilds.
export function parseSettings(text: string): FlatSettings {
  const j: object = JSON.parse(text);
  const flat = (aquaWater(j) ? fromBench(flatten(j)) : flatten(j)) as FlatSettings;
  const known = Object.entries(flat).filter(([k]) => byKey[k]);
  known.sort(([a], [b]) => Number(a === 'water.mode') - Number(b === 'water.mode'));
  return Object.fromEntries(known);
}

// The rows of one water mode, from a flat table.
export function forWaterMode(flat: FlatSettings, mode: SettingValue): FlatSettings {
  return Object.fromEntries(Object.entries(flat).filter(([k]) => { const s = byKey[k]; return !s || inMode(s, mode); }));
}

// A Copy JSON of one water mode, with water.mode always.
// Aqua modes use the bench water.* names.
export function exportSettings(flat: FlatSettings, mode: SettingValue) {
  const rows = { ...forWaterMode(flat, mode), 'water.mode': mode };
  return unflatten(mode === 'classic' ? rows : toBench(rows));
}

// {camera: {band: 1}} <-> {'camera.band': 1}
// The files hold numbers and strings only; tests check defaults.json.
export function flatten(obj: object, prefix = '', out: FlatSettings = {}): FlatSettings {
  for (const [k, v] of Object.entries(obj) as [string, SettingValue | object][]) {
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, `${prefix}${k}.`, out);
    else out[`${prefix}${k}`] = v as SettingValue;
  }
  return out;
}

interface Tree { [key: string]: unknown }
export function unflatten(flat: Record<string, unknown>): Tree {
  const out: Tree = {};
  for (const [key, v] of Object.entries(flat)) {
    const parts = key.split('.');
    let o = out;
    // Only this loop makes the branches, so each one is a tree.
    for (const p of parts.slice(0, -1)) o = (o[p] ??= {}) as Tree;
    o[parts[parts.length - 1]] = v;
  }
  return out;
}

// Entries of `now` that differ from `base`.
export function diff(now: FlatSettings, base: FlatSettings): FlatSettings {
  const out: FlatSettings = {};
  for (const [k, v] of Object.entries(now)) if (v !== base[k]) out[k] = v;
  return out;
}

// The quality tiers the Tier row offers.
export const TIER_NAMES = TIER_IDS;

// The tier to open with: the address, then the saved pick, then the default.
// Unknown names are skipped.
type MaybeTier = SettingValue | null | undefined;
interface TierPick { query?: MaybeTier; saved?: MaybeTier }
const isTier = (t: MaybeTier): t is TierName => TIER_NAMES.some((x) => x === t);
export function resolveTier(pick: TierPick & { fallback: null }): TierName | null;
export function resolveTier(pick?: TierPick & { fallback?: TierName }): TierName;
export function resolveTier({ query = null, saved = null, fallback = 'high' }: TierPick & { fallback?: TierName | null } = {}): TierName | null {
  for (const t of [query, saved]) if (isTier(t)) return t;
  return fallback;
}

// The table boot applies: defaults, then saved changes, then address pins.
export function bootTable(base: FlatSettings, saved: FlatSettings, pins: FlatSettings = {}): FlatSettings {
  return { ...base, ...saved, ...pins };
}

// The table to save.
// A pinned key keeps its saved value, so an address never persists.
export function saveTable(now: FlatSettings, base: FlatSettings, saved: FlatSettings, pins: FlatSettings = {}): FlatSettings {
  const out = diff(now, base);
  for (const k of Object.keys(pins)) {
    if (k in saved) out[k] = saved[k];
    else delete out[k];
  }
  return out;
}

// The water mode's storage key for one page.
// index.html and toy-aqua.html share storageKey, but each keeps its own mode.
export const modeKeyOf = (storageKey: string, page: string | null) => `${storageKey}.water.${page ?? 'classic'}`;
// The New page; an old shared water.mode moves to it.
const AQUA_PAGE = 'new';

// An old store kept water.mode in the shared key.
// It moves to the New page's key, never to Classic's.
export type TextStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export function migrateWaterMode(store: TextStore, storageKey: string) {
  const all = JSON.parse(store.getItem(storageKey) ?? '{}');
  if (!('water.mode' in all)) return;
  const to = modeKeyOf(storageKey, AQUA_PAGE);
  if (store.getItem(to) === null) store.setItem(to, JSON.stringify(all['water.mode']));
  delete all['water.mode'];
  store.setItem(storageKey, JSON.stringify(all));
}

// Blocked site data throws on the localStorage read itself.
const browserStore = (): TextStore | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

// Without storage every call throws, and each caller below already copes.
const blocked = (): never => { throw new Error('storage is blocked'); };
const NO_STORE: TextStore = { getItem: blocked, setItem: blocked, removeItem: blocked };

export interface SettingsStore {
  readonly base: FlatSettings;
  read(): FlatSettings;
  apply(flat: FlatSettings, o?: { persist?: boolean }): void;
  set(key: string, v: SettingValue): void;
  setMany(flat: FlatSettings): void;
  peek(key: string): SettingValue;
  reset(): void;
  boot(): void;
  toJSON(changesOnly?: boolean): string;
  load(text: string): number;
}
interface StoreOpts {
  storageKey?: string;
  page?: string | null;
  pins?: FlatSettings;
  store?: TextStore | null;
}

// Any row takes any stored value.
const applyRow = (s: SettingBase<SettingValue> | undefined, app: App, v: SettingValue) => s?.apply(app, v);

// The live store: reads and applies against the running app.
// store is the browser's localStorage unless a test passes one.
// Pins hold address values; they win until the viewer picks again.
export function createSettings(app: App, defaults: object, { storageKey = 'emmerich.settings', page = null, pins = {}, store: disk = browserStore() }: StoreOpts = {}): SettingsStore {
  const store = disk ?? NO_STORE;
  const base = baseOf(defaults, { page });
  const pinned = { ...pins };
  const modeKey = modeKeyOf(storageKey, page);
  try { migrateWaterMode(store, storageKey); } catch { /* bad or blocked storage */ }
  // The shared table, without water.mode.
  const stored = (): FlatSettings => { try { return JSON.parse(store.getItem(storageKey) ?? '{}') ?? {}; } catch { return {}; } };
  // This page's saved water mode as a one-row table, else empty.
  const storedMode = (): FlatSettings => {
    try { const m = store.getItem(modeKey); return m === null ? {} : { 'water.mode': JSON.parse(m) }; } catch { return {}; }
  };
  const read = (): FlatSettings => Object.fromEntries(SETTINGS.map((s) => [s.key, s.read(app)]));
  // Pinned keys keep their saved values; water.mode goes to this page's key.
  const save = () => {
    try {
      const now = saveTable(read(), base, { ...stored(), ...storedMode() }, pinned), mode = now['water.mode'];
      delete now['water.mode'];
      store.setItem(storageKey, JSON.stringify(now));
      if (mode === undefined) store.removeItem(modeKey);
      else store.setItem(modeKey, JSON.stringify(mode));
    } catch { /* storage may be blocked */ }
  };
  const apply: SettingsStore['apply'] = (flat, { persist = true } = {}) => {
    for (const [k, v] of Object.entries(flat)) applyRow(byKey[k], app, v);
    if (persist) save();
  };
  return {
    base,
    read,
    apply,
    // A viewer pick ends the address pin for that key.
    set(key, v) { delete pinned[key]; apply({ [key]: v }); },
    // Several picks in one save; a look uses this.
    setMany(flat) { for (const k of Object.keys(flat)) delete pinned[k]; apply(flat); },
    // The pinned value for a key, else the saved value, else its default.
    // water.mode reads this page's own key.
    peek(key) {
      if (key in pinned) return pinned[key];
      const saved = key === 'water.mode' ? storedMode() : stored();
      return key in saved ? saved[key] : base[key];
    },
    reset() { apply(base, { persist: false }); try { store.removeItem(storageKey); store.removeItem(modeKey); } catch { /* storage may be blocked */ } },
    // Defaults, then saved changes, then this page's water mode, then the address pins.
    // One pass applies each key once, so the tier builds once.
    boot() {
      apply(bootTable(base, { ...stored(), ...storedMode() }, pinned), { persist: false });
    },
    // The active water mode's rows only.
    toJSON(changesOnly = false) {
      const now = read();
      return JSON.stringify(exportSettings(changesOnly ? diff(now, base) : now, now['water.mode']), null, 2);
    },
    // Accepts nested, dotted or bench JSON.
    // Unknown keys are ignored.
    load(text) {
      const known = parseSettings(text);
      for (const k of Object.keys(known)) delete pinned[k];
      apply(known);
      return Object.keys(known).length;
    },
  };
}
