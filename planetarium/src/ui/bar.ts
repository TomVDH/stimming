// The bar: World (worlds and moons), Filter, Camera, Turn, Info, Settings, How to play; camera tuning stays under Dev.
import { initPage } from '../../../shared/stim.js';
import { TOY, save } from '../setup.ts';
import { state } from '../state.ts';
import { MOONS, ORDER, WORLDS, homeOf, type WorldId } from '../world/bodies.ts';
import { RATES } from '../turn.ts';
import { glyph } from './glyphs.ts';
import { drawing, duo, hasDrawing } from '../drawings.ts';
import { CARD_STYLES } from '../../../shared/catalog/card.js';
import { CUTS } from '../view/cuts.ts';
import { DEV_ROWS, readRows } from '../../../shared/devrows.js';
import { PROBE_BANDS, PROBE_LOOKS, bandFlat, bandUniforms, probeBand, probeExport, probeFlat, probeLook, probeUniforms, type BandNumbers, type ProbeNumbers } from '../../../shared/probecam.js';
import { WHEEL } from './lineup.ts';
import type { TrayItem } from '../../../shared/signal-tray.js';


const item = (id: WorldId, group = WORLDS[id].group) => {
  const w = WORLDS[id];
  return { value: id, label: w.name, group, colour: w.colour, size: 1, preview: hasDrawing(id) ? duo(id, 96) : glyph(id), aria: w.name };
};
const TRAY = ORDER.map(id => {
  const children = (MOONS[id] ?? []).map(moon => item(moon));
  return { ...item(id), ...(children.length ? { children } : {}) };
});

const TURN_ICON = '<svg class="pl-turn" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 3.8v3.4h-3.4"/></svg>';
// Every speed's word stands in one cell, so the button keeps the widest's width.
// A narrower word would re-centre the bar under the pointer.
const rateLabel = () => `${TURN_ICON}<span class="pl-rate">${RATES.map(([id, label]) => `<span${id === state.rate ? '' : ' aria-hidden="true"'}>${label}</span>`).join('')}</span>`;
const bodyLabel = (id: WorldId) => {
  const w = WORLDS[id];
  // The tray and the bar show each world's filmic drawing, all one size (Tom, 2026-12-07); the mono icon is the fallback.
  if (hasDrawing(w.id)) return drawing(w.id, 18, 'pl-glyph pl-bar-glyph pl-draw') + `<span>${w.name}</span>`;
  return glyph(w.id, 'pl-glyph pl-bar-glyph').replace('<svg ', `<svg style="color: color-mix(in oklch, ${w.colour}, white 25%)" `) + `<span>${w.name}</span>`;
};
// The World word always names the selected body, including a moon.
const worldLabel = () => bodyLabel(state.world);

// The scene binds these once it stands.
export const H = { world(_id: WorldId) {}, rate() {}, info() {}, card() {}, pose() {}, tray(_on: boolean) {}, escape() { return false; }, lens() {}, views() {}, zoom(_dz: number) {}, camera() {}, cut(_w: WorldId, _id: string) {}, cutStep() {}, earth() {}, moon() {}, sun() {}, post() {} };

// The camera's point of view per stop, for Tom to tune under ?dev.
// Each entry: id, label, min, max, step, value.
type Cam = [string, string, number, number, number, number];
const CAM: [string, Cam[]][] = [
  ['Long lens', [['longPhase', 'Phase angle', 90, 178, 1, 160], ['longLens', 'Lens', 3, 30, 0.5, 9], ['longSize', 'Size', 0.4, 3, 0.05, 1.8],
    ['longAcross', 'Across', -1.5, 1.5, 0.05, 0.8], ['longUp', 'Up', -1.5, 1.5, 0.05, -0.75], ['blade', 'Blade', 0, 20, 0.5, 4]]],
  ['Wide', [['widePhase', 'Phase angle', 60, 178, 1, 115], ['wideLens', 'Lens', 4, 30, 0.5, 16], ['wideSize', 'Size', 0.3, 2.5, 0.05, 0.95],
    ['wideAcross', 'Across', -1.5, 1.5, 0.05, 0.45], ['wideUp', 'Up', -1.5, 1.5, 0.05, -0.35], ['wideSink', 'Sink', 0, 1, 0.05, 0.55]]],
];
const HINTS: Record<string, string> = {
  Phase: 'The angle between the Sun and the eye, seen from the world, in degrees.',
  Lens: 'The field of view, in degrees; smaller is a longer lens.',
  Size: "The world's radius in short half-sides of the open stage.",
  Across: "Moves the world's centre right, in half-widths.",
  Up: "Moves the world's centre up, in half-heights.",
  Blade: "How far the equator plane opens on the long lens, in degrees.",
  Sink: 'How far the eye sinks toward the equator plane: 0 none, 1 to the blade.',
};


// The probe camera's Dev rows: four groups, each a DEV_ROWS module.
const PROBE_MODS = ['probe', 'probeTone', 'probeFilm', 'probeFaults'] as const;
// The rows' values, as readRows() fills them.
const probeKnobs: Record<string, number> = {};
const readProbe = () => { for (const m of PROBE_MODS) readRows(ui, m, probeKnobs); };
// The Camera ribbon and Dev selector share this non-persistent pick.
let shown = 'off';
// The picked probe camera's numbers; null is off.
export function probeNow(): ProbeNumbers | null {
  readProbe();
  const look = probeLook(shown);
  return look ? probeUniforms(look, probeKnobs) : null;
}

// Each camera keeps its own Dev knobs (Tom, 2026-12-06): "edit per preset".
const KNOBS_KEY = `stimming.${TOY}.probe.presets`;
const knobStore = (): Record<string, Record<string, number>> => {
  try { return JSON.parse(localStorage.getItem(KNOBS_KEY) ?? '{}'); } catch { return {}; }
};
type Handle = { value: unknown; set(v: unknown, fire?: boolean): void };
const row = (id: string) => (ui.setting as (id: string) => Handle | undefined)(id);
// Only the rows an edit moved off the preset; a preset change reaches the rest.
const edits = (now: Record<string, number>, preset: Record<string, number>) =>
  Object.fromEntries(Object.entries(now).filter(([k, v]) => Math.abs(v - (preset[k] ?? NaN)) > 1e-6 || !(k in preset)));
const keepStore = (key: string, all: Record<string, Record<string, number>>, id: string, own: Record<string, number>) => {
  if (Object.keys(own).length) all[id] = own; else delete all[id];
  try { localStorage.setItem(key, JSON.stringify(all)); } catch { /* storage is optional */ }
};
// Saves the sliders' edits under the camera they show, on an edit only.
function keepKnobs() {
  const look = probeLook(shown);
  if (!look) return;
  readProbe();
  keepStore(KNOBS_KEY, knobStore(), shown, edits(probeKnobs, probeFlat(look)));
}
// Fills the rows with the camera's saved values, else its preset.
function loadKnobs(cam: string) {
  const look = probeLook(cam);
  if (!look) return;
  const own = { ...probeFlat(look), ...knobStore()[cam] };
  for (const m of PROBE_MODS) for (const [id, , , , , value] of DEV_ROWS[m].rows) row(`${m}.${id}`)?.set(own[id] ?? value);
}
// Picks a camera from the ribbon or Dev; its own values fill the rows.
function pickProbe(cam: string) {
  shown = cam;
  row('probeCam')?.set(cam);
  loadKnobs(cam);
  setLabel('filter', opticsLabel());
  trayOf('filter')?.sync();
  H.post();
}

// Copies the picked camera's parameters, then saves them as a file.
function exportProbe() {
  readProbe();
  const look = probeLook(shown) ?? PROBE_LOOKS[0];
  const text = JSON.stringify(probeExport(look, probeKnobs), null, 2) + '\n';
  navigator.clipboard?.writeText(text).catch(() => {});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = `probe-${look.id}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const PROBE_OPTIONS = [{ value: 'off', label: 'Off' }, ...PROBE_LOOKS.map(l => ({ value: l.id, label: l.name }))];
const CAMERA_GROUPS: [string, string[]][] = [
  ['First pictures', ['explorer6', 'luna3', 'tiros1', 'mariner4', 'ranger', 'orbiter', 'ats3', 'zond7', 'apollo']],
  ['Planetary flybys', ['mariner10', 'pioneer', 'viking', 'voyager', 'vega']],
  ['Digital explorers', ['galileo', 'near', 'moc', 'cassini', 'lorri', 'epic', 'junocam']],
];
// The tray names each camera by its craft; the bar and screen readers keep the instrument (Tom, 2026-12-07).
const CRAFT: Record<string, string> = {
  lorri: 'New Horizons', vega: 'Vega', near: 'NEAR', pioneer: 'Pioneer', voyager: 'Voyager', galileo: 'Galileo',
  cassini: 'Cassini', junocam: 'Juno', apollo: 'Apollo', viking: 'Viking', moc: 'Mars Global Surveyor', epic: 'DSCOVR',
};
// Each craft's launch year and country, for the tray's subtitle (Tom, 2026-12-08: 'the year and the country (as a flag and text)').
const US = '🇺🇸 USA', SU = '🇷🇺 USSR';
const ORIGIN: Record<string, [number, string]> = {
  explorer6: [1959, US], luna3: [1959, SU], tiros1: [1960, US], mariner4: [1964, US], ranger: [1964, US], orbiter: [1966, US],
  ats3: [1967, US], zond7: [1969, SU], apollo: [1968, US], mariner10: [1973, US], pioneer: [1972, US], viking: [1975, US],
  voyager: [1977, US], vega: [1984, SU], galileo: [1989, US], near: [1996, US], moc: [1996, US], cassini: [1997, US],
  lorri: [2006, US], epic: [2015, US], junocam: [2011, US],
};
const originOf = (id: string, name: string) => { const o = ORIGIN[id]; return o ? `${name} · ${o[0]} · ${o[1]}` : name; };
const CAMERA_TRAY = CAMERA_GROUPS.flatMap(([group, ids]) => ids.flatMap(id => {
  const look = probeLook(id);
  return look ? [{ value: id, label: CRAFT[id] ?? look.name, about: originOf(id, look.name), group, aria: look.name, preview: `<span class="pl-probe" style="--m: url(icons/probes/${id}.webp)"></span>` }] : [];
}));
CAMERA_TRAY.unshift({ value: 'off', label: 'Off', about: '', group: '', aria: 'Off', preview: '' });

// The wavelength filter (Tom, 2026-12-06): its own pick, apart from the camera.
const bandKnobs: Record<string, number> = {};
// The picked band's numbers; null is off.
export function bandNow(): BandNumbers | null {
  readRows(ui, 'probeBand', bandKnobs);
  const b = probeBand(bandShown);
  return b ? bandUniforms(b, bandKnobs) : null;
}
// Each band keeps its own Dev values, as each camera does.
const BANDS_KEY = `stimming.${TOY}.probe.bands`;
const bandStore = (): Record<string, Record<string, number>> => {
  try { return JSON.parse(localStorage.getItem(BANDS_KEY) ?? '{}'); } catch { return {}; }
};
// The picked band: the bar's Filter and the Dev row share it; not stored.
let bandShown = 'off';
export const bandId = () => bandShown;
function keepBand() {
  const b = probeBand(bandShown);
  if (!b) return;
  readRows(ui, 'probeBand', bandKnobs);
  keepStore(BANDS_KEY, bandStore(), bandShown, edits(bandKnobs, bandFlat(b)));
}
function loadBand(id: string) {
  const b = probeBand(id);
  if (!b) return;
  const own = { ...bandFlat(b), ...bandStore()[id] };
  for (const [k, , , , , value] of DEV_ROWS.probeBand.rows) row(`probeBand.${k}`)?.set(own[k] ?? value);
}
function pickBand(id: string) {
  bandShown = id;
  row('bandPick')?.set(id);
  loadBand(id);
  setLabel('filter', opticsLabel());
  trayOf('filter')?.sync();
  H.post();
}

// A world switch turns the camera and the filter off.
// Tom, 2026-12-07: "always be disabled when switching objects".
export function filtersOff() {
  if (shown !== 'off') pickProbe('off');
  if (bandShown !== 'off') pickBand('off');
}
// A camera's or a band's numbers with its saved Dev values, for First light.
export const probeOf = (cam: string): ProbeNumbers | null => { const l = probeLook(cam); return l ? probeUniforms(l, knobStore()[cam] ?? {}) : null; };
// A camera's own preset, with no Dev edits: First light shows the camera as it was.
export const probePreset = (cam: string): ProbeNumbers | null => { const l = probeLook(cam); return l ? probeUniforms(l, {}) : null; };
export const bandOf = (id: string): BandNumbers | null => { const b = probeBand(id); return b ? bandUniforms(b, bandStore()[id] ?? {}) : null; };
const BAND_OPTIONS = [{ value: 'off', label: 'Off' }, ...PROBE_BANDS.map(b => ({ value: b.id, label: b.name }))];

// The Filter ribbon: Off, then the bands by kind.
const BAND_GROUPS: [string, string[]][] = [
  ['', ['off']],
  ['Ultraviolet', ['lya', 'uv']],
  ['Visible', ['clear', 'violet', 'blue', 'green', 'orange', 'red']],
  ['Narrow', ['sodium', 'halpha', 'ch4w', 'ch4m', 'ch4s']],
  ['Infrared', ['nir', 'hot5', 'thermal']],
  ['Composite', ['cir', 'ch4rgb', 'sho', 'enhanced', 'uvfalse']],
];
const BAND_SHORT: Record<string, string> = {
  off: 'Off', uv: 'UV 350', clear: 'Clear', violet: 'Violet 410', blue: 'Blue 450', green: 'Green 550', orange: 'Orange 615', red: 'Red 650',
  sodium: 'Sodium 589', halpha: 'H-alpha 656', ch4w: 'Methane 619', ch4m: 'Methane 727', ch4s: 'Methane 889', nir: 'Near IR',
  cir: 'Colour IR', ch4rgb: 'Methane RGB', sho: 'Hubble', enhanced: 'Enhanced', uvfalse: 'UV false',
  lya: 'Lyman-alpha', hot5: '5 µm', thermal: 'Thermal 10 µm',
};
// A band this list leaves out still shows, at the end.
const listed = new Set(BAND_GROUPS.flatMap(([, ids]) => ids));
BAND_GROUPS.push(['More', PROBE_BANDS.map(b => b.id).filter(id => !listed.has(id))]);
const bandInk = (id: string) => { const h = probeBand(id)?.hue ?? [1, 1, 1]; return `rgb(${h.map(v => Math.round(v * 255)).join(' ')})`; };
// A filter in the tray icons' language: a mount, its glass, a glint.
const INK = 'currentColor';
const GLINT = `<path d="M20 26a14 14 0 0 1 10-8" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity="0.9"/>`;
const MOUNT = `<circle cx="32" cy="32" r="19" stroke="${INK}" stroke-width="3" opacity="0.85"/>`;
const bandGlyph = (id: string) => {
  const b = probeBand(id);
  // Off is the bare mount; a composite shows three glasses.
  const glass = !b ? '' : b.m
    ? [[26, 28], [38, 28], [32, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${INK}" opacity="0.4"/>`).join('')
    : `<circle cx="32" cy="32" r="16" fill="${INK}" opacity="0.35"/><circle cx="29" cy="29" r="9" fill="${INK}" opacity="0.3"/>${GLINT}`;
  return `<svg class="pl-glyph" viewBox="0 0 64 64" fill="none" aria-hidden="true">${glass}${MOUNT}</svg>`;
};
const BAND_TRAY = BAND_GROUPS.flatMap(([group, ids]) => ids.filter(id => id === 'off' || probeBand(id)).map(id => ({
  value: id, label: BAND_SHORT[id] ?? probeBand(id)?.name ?? id, group, colour: bandInk(id), size: 0.55, preview: bandGlyph(id), aria: probeBand(id)?.name ?? 'Off',
})));
// Each camera opens on its own filter wheel: a child picks the camera and that band together.
// Tom, 2026-12-07: 'Nested: camera > filters' (stimming-wh6o). Wheels: lineup.ts.
const SEP = '|';
for (const c of CAMERA_TRAY as TrayItem[]) {
  const wheel = WHEEL[c.value] ?? [];
  if (wheel.length > 1) c.children = wheel.filter(id => probeBand(id)).map(id => ({
    value: c.value + SEP + id, label: BAND_SHORT[id] ?? probeBand(id)?.name ?? id, colour: bandInk(id), size: 0.55, preview: bandGlyph(id), aria: `${c.label}, ${probeBand(id)?.name ?? id}`,
  }));
}
// Optics: one tray for the wavelength filters on their own, then each camera with its wheel.
// Tom, 2026-12-07: camera and filter in one button, in the Filter slot with its icon, named Optics.
// Off, the naked eye with every filter under it, then each camera with its own wheel under it.
const OPTICS_TRAY: TrayItem[] = [
  { value: 'off', label: 'Off', group: '', aria: 'Off' },
  ...(CAMERA_TRAY as TrayItem[]).filter(o => o.value !== 'off'),
  { value: SEP + 'clear', label: 'Filters', about: 'Without a camera', group: 'More', aria: 'Filters without a camera', preview: bandGlyph('clear'),
    children: BAND_TRAY.filter(o => o.value !== 'off').map(o => ({ ...o, value: SEP + o.value, group: undefined })) },
];
const opticsPicked = () => shown === 'off' ? (bandShown === 'off' ? 'off' : SEP + bandShown) : cameraPicked();
function pickOptics(v: string) {
  if (v === 'off') { pickProbe('off'); pickBand('off'); return; }
  if (v.startsWith(SEP)) { if (shown !== 'off') pickProbe('off'); pickBand(v.slice(1)); return; }
  pickCamera(v);
}
const cameraPicked = () => shown !== 'off' && bandShown !== 'off' && WHEEL[shown]?.includes(bandShown) ? shown + SEP + bandShown : shown;
function pickCamera(v: string) {
  const [cam, band] = v.split(SEP);
  // The camera itself clears its filter; its filter picked again clears it too (Tom, 2026-12-08).
  const again = band && cam === shown && band === bandShown;
  pickProbe(cam);
  pickBand(band && !again ? band : 'off');
}
const FILTER_ICON = '<svg class="pl-turn" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M8.6 10.2a4 4 0 0 1 2.6-2.4"/></svg>';
// Off reads Filter; a band reads its short name, the icon in its colour.
const filterLabel = () => bandShown === 'off' ? `${FILTER_ICON}<span>Filter</span>`
  : FILTER_ICON.replace('<svg ', `<svg style="color: color-mix(in oklch, ${bandInk(bandShown)}, white 25%)" `) + `<span>${BAND_SHORT[bandShown] ?? bandShown}</span>`;
// Off reads Optics; else the camera's name, the icon in the band's colour when one is on.
const opticsLabel = () => {
  const look = probeLook(shown);
  if (!look) return bandShown === 'off' ? `${FILTER_ICON}<span>Optics</span>` : filterLabel();
  const icon = bandShown === 'off' ? FILTER_ICON : FILTER_ICON.replace('<svg ', `<svg style="color: color-mix(in oklch, ${bandInk(bandShown)}, white 25%)" `);
  return `${icon}<span>${look.name}${bandShown === 'off' ? '' : ' · ' + (BAND_SHORT[bandShown] ?? bandShown)}</span>`;
};

export const ui = initPage({ id: TOY, bar: {
  actions: [
    { verb: 'world', label: worldLabel(), onPress: () => trayOf('world')?.toggle(), tray: {
      ribbon: true, title: 'World', options: TRAY, closeKey: 'W', get: () => state.world, onPick: (v: string) => pickWorld(v as WorldId),
      onOpen: (on: boolean) => H.tray(on),
    } },
    // Tom, 2026-12-07: the filters as a bar control, a word and a ribbon.
    { verb: 'filter', label: opticsLabel(), key: 'F', onPress: () => trayOf('filter')?.toggle(), tray: {
      ribbon: true, title: 'Optics', options: OPTICS_TRAY, closeKey: 'F', get: opticsPicked, onPick: (v: string) => pickOptics(v),
      onOpen: (on: boolean) => H.tray(on),
    } },
    { verb: 'turn', label: rateLabel(), key: 'T', onPress: () => cycleRate(), onLong: () => lockTurn() },
    { verb: 'info', label: 'Info', key: 'I', onPress: () => H.info() },
  ],
  // Settings > Detail replaces the site's Quality row here.
  quality: false,
  // Tom, 2026-12-07: Motion and Detail under Settings > Performance.
  performance: [
    // Tom, 2026-12-07: 'The Motion Setting will be rebranded as Look'; Slow became the battery saver, the cap its own row.
    { type: 'choice', id: 'look', label: 'Look', hint: 'Film: a light blend between frames and a touch of shutter blur.', value: state.look, persist: true,
      options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: (v: string) => { state.look = v as typeof state.look; H.post(); } },
    { type: 'choice', id: 'fps', label: 'Frame rate', hint: 'Frames a second: 30, 60, or ∞, as fast as the screen.', value: state.fps, persist: true,
      options: [{ value: 'capped', label: '30' }, { value: 'smooth', label: '60' }, { value: 'max', label: '∞' }], onPick: (v: string) => { state.fps = v as typeof state.fps; H.post(); } },
    { type: 'toggle', id: 'saver', label: 'Battery saver', hint: 'A slower drift, gentler motion, and 30 frames a second at most.', value: state.saver, persist: true,
      onToggle: (on: boolean) => { state.saver = on; H.post(); } },
    { type: 'choice', id: 'detail', label: 'Detail', hint: 'How many pixels the world draws with.', value: state.detail, persist: true,
      options: [{ value: 'low', label: 'Low' }, { value: 'std', label: 'Standard' }, { value: 'high', label: 'High' }], onPick: (v: string) => { state.detail = v as typeof state.detail; H.post(); } },
  ],
  settings: [
    // Tom, 2026-12-07: a longer lens for the orbit view.
    // Each value is the vertical view in degrees on a 35 mm frame.
    { type: 'choice', id: 'lens', label: 'Lens', hint: 'A longer lens stands farther out and flattens the globe.', value: '27', persist: true,
      options: [{ value: '27', label: '50 mm' }, { value: '6.87', label: '200 mm' }, { value: '0.917', label: '1500 mm' }], onPick: () => H.camera() },
    // Tom, 2026-12-07: optional darkening under the card and the article, with a blur.
    { type: 'choice', id: 'cardShade', label: 'Card backdrop', hint: 'Dims and blurs the world behind the card and the article.', value: 'off', persist: true,
      options: [{ value: 'off', label: 'Off' }, { value: 'on', label: 'Dim + blur' }] },
  ],
  dev: [
    { type: 'choice', id: 'spinHold', group: 'Turn', label: 'Globe', hint: "Held: the globe stands still; its clock, clouds and winds run on.", value: 'turns',
      options: [{ value: 'turns', label: 'Turns' }, { value: 'held', label: 'Held' }], onPick: () => { syncLock(); H.camera(); } },
    { type: 'choice', id: 'views', group: 'Zoom', label: 'Views', hint: 'Orbit: a plain orbit and zoom. Crest: the long lens, wide and full stops.', value: 'orbit', persist: true,
      options: [{ value: 'orbit', label: 'Orbit' }, { value: 'crest', label: 'Crest' }], onPick: () => H.views() },
    // Weight 2 is the house zoom, as Star Chart's.
    { type: 'slider', id: 'zoomWeight', group: 'Zoom', label: 'Zoom weight', hint: 'How heavy the zoom feels: each step settles over about 1.1 s times this.', min: 0.3, max: 3, step: 0.05, value: 2, persist: true },
    ...CAM.flatMap(([group, rows]) => rows.map(([id, label, min, max, step, value]) => ({
      type: 'slider' as const, id, group, label, hint: HINTS[label.split(' ')[0]], min, max, step, value, persist: true, onInput: () => H.camera() }))),
    { type: 'choice', id: 'season', group: 'Earth', label: 'Season', hint: "The land's colour: Today blends January and July by the date.", value: 'today', persist: true,
      options: [{ value: 'today', label: 'Today' }, { value: 'jan', label: 'January' }, { value: 'jul', label: 'July' }], onPick: () => H.earth() },
    { type: 'slider', id: 'glint', group: 'Earth', label: 'Glint', hint: "The sea's roughness: smaller gives a tighter, brighter glint.", min: 0.05, max: 0.6, step: 0.01, value: 0.25, persist: true, onInput: () => H.earth() },
    { type: 'slider', id: 'air', group: 'Earth', label: 'Air', hint: "The air's light: 1 matches the Sun's.", min: 0, max: 4, step: 0.05, value: 1, persist: true, onInput: () => H.earth() },
    { type: 'slider', id: 'clouds', group: 'Earth', label: 'Clouds', hint: "The clouds' thickness: 0 clears the sky; 1 is twice NASA's map.", min: 0, max: 2, step: 0.05, value: 1, persist: true, onInput: () => H.earth() },
    { type: 'slider', id: 'aurora', group: 'Earth', label: 'Aurora', hint: "The aurora's brightness: 0 hides it.", min: 0, max: 4, step: 0.05, value: 1, persist: true, onInput: () => H.earth() },
    { type: 'slider', id: 'lightning', group: 'Earth', label: 'Lightning', hint: "The flashes' brightness: 0 hides them.", min: 0, max: 4, step: 0.05, value: 1, persist: true, onInput: () => H.earth() },
    { type: 'slider', id: 'relief', group: 'Earth', label: 'Relief', hint: 'How strongly the mountains shade the light.', min: 0, max: 4, step: 0.05, value: 1, persist: true, onInput: () => H.earth() },
    { type: 'slider', id: 'moonRelief', group: 'Moon', label: 'Relief', hint: 'How strongly the craters and mountains shade the light.', min: 0, max: 3, step: 0.05, value: 1, persist: true, onInput: () => H.moon() },
    { type: 'slider', id: 'sun', group: 'Sun', label: 'Flare', hint: "The flare's strength round the Sun; 0 hides the Sun.", min: 0, max: 3, step: 0.05, value: 1, persist: true, onInput: () => H.sun() },
    { type: 'choice', id: 'cardStyle', group: 'Card', label: 'Card style', hint: 'How the card looks when it plays.', value: 'intro', persist: true,
      options: CARD_STYLES.map(([value, label]) => ({ value, label })), onPick: () => H.card() },
    { type: 'choice', id: 'cardLayout', group: 'Card', label: 'Layout', hint: 'A: the orbit under the title. C: each chart in its row. E: two columns.', value: 'a', persist: true,
      options: [{ value: 'a', label: 'A' }, { value: 'c', label: 'C' }, { value: 'e', label: 'E' }], onPick: () => H.card() },
    // Tom, 2026-12-08: a readout of the view against the world, to copy as a starting camera.
    { type: 'button', id: 'poseJson', group: 'Card', label: 'View', hint: 'Copies the view against the world as JSON: a First light pose or a starting camera.', text: 'Copy', onClick: () => H.pose() },
    { type: 'button', id: 'cardShow', group: 'Card', label: 'Card', hint: 'Plays the card now.', text: 'Show', onClick: () => H.card() },
    { type: 'slider', id: 'dof', group: 'Post', label: 'Depth of field', hint: 'On a moon, its world behind goes soft; bright points open into bokeh.', min: 0, max: 3, step: 0.05, value: 1, persist: true, onInput: () => H.post() },
    { type: 'slider', id: 'split', group: 'Post', label: 'Colour split', hint: "Red and blue fringes toward the frame's edge, as a lens splits colour.", min: 0, max: 4, step: 0.05, value: 1, persist: true, onInput: () => H.post() },
    { type: 'slider', id: 'halation', group: 'Post', label: 'Halation', hint: 'The red glow film gives round bright light.', min: 0, max: 3, step: 0.05, value: 1, persist: true, onInput: () => H.post() },
    { type: 'slider', id: 'dirt', group: 'Post', label: 'Lens dirt', hint: "Smudges on the glass that catch the Sun's light.", min: 0, max: 4, step: 0.05, value: 1, persist: true, onInput: () => H.post() },
    { type: 'slider', id: 'grain', group: 'Post', label: 'Grain', hint: 'Film grain, even over the whole frame, still while the toy sleeps.', min: 0, max: 5, step: 0.05, value: 1, persist: true, onInput: () => H.post() },
    // Star Chart's Frames rows; Film overrides both.
    { type: 'slider', id: 'frameBlend', group: 'Frames', label: 'Frame blending', hint: 'How much of the last frame stays in the new one; 0 is off.', min: 0, max: 0.9, step: 0.05, value: 0, persist: true, onInput: () => H.post() },
    { type: 'slider', id: 'motionBlur', group: 'Frames', label: 'Motion blur', hint: 'The shutter: a share of the camera move between frames. 0 is off.', min: 0, max: 1, step: 0.05, value: 0, persist: true, onInput: () => H.post() },
    // The same pick as the Camera ribbon: step the cameras here to tune each.
    { type: 'choice', id: 'probeCam', group: DEV_ROWS.probe.group, label: 'Camera', hint: 'The camera these rows tune; each camera keeps its own.', value: 'off',
      options: PROBE_OPTIONS, onPick: (v: string) => pickProbe(v) },
    // The module's own rows, as moduleRows() builds them, typed for the bar.
    ...PROBE_MODS.flatMap(m => DEV_ROWS[m].rows.map(([id, label, min, max, step, value, hint]) => ({
      type: 'slider' as const, id: `${m}.${id}`, group: DEV_ROWS[m].group, label, hint, min, max, step, value, persist: true,
      onInput: () => { keepKnobs(); H.post(); } }))),
    // The same pick as the bar's Filter: step the bands here to tune each.
    { type: 'choice', id: 'bandPick', group: DEV_ROWS.probeBand.group, label: 'Filter', hint: 'The band these rows tune; each band keeps its own.', value: 'off',
      options: BAND_OPTIONS, onPick: (v: string) => pickBand(v) },
    ...DEV_ROWS.probeBand.rows.map(([id, label, min, max, step, value, hint]) => ({
      type: 'slider' as const, id: `probeBand.${id}`, group: DEV_ROWS.probeBand.group, label, hint, min, max, step, value, persist: true,
      onInput: () => { keepBand(); H.post(); } })),
    { type: 'button', id: 'probeJson', group: DEV_ROWS.probe.group, label: 'Export', hint: 'Copies and saves the camera\u2019s parameters as JSON.', text: 'JSON', onClick: () => exportProbe() },
    // Each world's camera cuts; C steps the shown world's.
    ...(Object.keys(CUTS) as WorldId[]).map(w => ({
      type: 'choice' as const, id: `cut_${w}`, group: 'Cameras', label: WORLDS[w].name, value: 'free',
      hint: `${WORLDS[w].name}'s fixed shots. C steps them; a drag orbits, the wheel moves in or out; L goes back to Free.`,
      options: [{ value: 'free', label: 'Free' }, ...(CUTS[w] ?? []).map(c => ({ value: c.id, label: c.label }))], onPick: (v: string) => H.cut(w, v) })),
  ],
  help: [
    ['W/M', 'Pick a world'],
    ['[/]', 'Previous or next world'],
    ['F', 'Open Optics'],
    ['T', 'Change the speed'],
    ['H', 'Lock the turn'],
    ['long-press Turn', 'Lock the turn'],
    ['L', 'Back to full view'],
    ['C', 'Next camera cut'],
    ['scroll', 'Zoom'],
    ['-/=', 'Zoom out or in'],
    ['drag', 'Orbit'],
    ['I', 'Card, then article'],
  ],
} });

// The Dev row starts on the non-persistent Camera pick; the rows take its values.
row('probeCam')?.set(shown);
loadKnobs(shown);
row('bandPick')?.set(bandShown);
loadBand(bandShown);

type Tray = { open(on?: boolean): void; toggle(): void; sync(): void; readonly isOpen: boolean };
// The tray's handle comes with the Signal bar; before then there is none.
const trayOf = (verb: string): Tray | null => {
  try { return (ui.action(verb)?.tray ?? null) as Tray | null; } catch { return null; }
};
// The open tray, else the world tray.
export function tray(): Tray | null {
  const f = trayOf('filter');
  return f?.isOpen ? f : trayOf('world');
}
const setLabel = (verb: string, html: string) => { const a = ui.action(verb); if (a) a.label = html; };

export function pickWorld(id: WorldId) {
  if (id === state.world) return;
  state.world = id;
  save('world', id);
  setLabel('world', worldLabel());
  trayOf('world')?.sync();
  H.world(id);
}

function cycleRate() {
  const i = RATES.findIndex(r => r[0] === state.rate);
  state.rate = RATES[(i + 1) % RATES.length][0];
  setLabel('turn', rateLabel());
  H.rate();
}

// Locked, the globe stands still; its clock, clouds and winds run on.
const syncLock = () => { const a = ui.action('turn'); if (a) a.pressed = ui.setting('spinHold').value === 'held' ? true : null; };
function lockTurn() {
  ui.setting('spinHold').set(ui.setting('spinHold').value === 'held' ? 'turns' : 'held');
  syncLock();
  H.camera();
}

// W and M open the World tray; [ and ] step through planets; Escape shuts the article.
// L steps the stops; C steps the cuts; H locks the turn; - and = zoom.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented || tray()?.isOpen) return;
  if ((e.target as Element | null)?.closest?.('input, textarea, select, .sg-sheet')) return;
  const step = e.key === ']' ? 1 : e.key === '[' ? -1 : 0;
  if (e.key === 'w' || e.key === 'W') tray()?.open(true);
  else if (e.key === 'm' || e.key === 'M') trayOf('world')?.toggle();
  else if (e.key === 'Escape' && H.escape()) { /* The article shut. */ }
  else if (step) pickWorld(ORDER[(ORDER.indexOf(homeOf(state.world)) + step + ORDER.length) % ORDER.length]);
  else if (e.key === 'l' || e.key === 'L') H.lens();
  else if (e.key === 'c' || e.key === 'C') H.cutStep();
  else if (e.key === 'h' || e.key === 'H') lockTurn();
  else if (e.key === '-' || e.key === '_') H.zoom(0.25);
  else if (e.key === '=' || e.key === '+') H.zoom(-0.25);
  else return;
  e.preventDefault();
});
