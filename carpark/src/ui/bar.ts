// The bar: the garage, Fetch and Reset, Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import type { SettingRow } from '../../../shared/stim.js';
import { TOY } from '../setup.ts';
import { setExposure } from '../scene/tone.ts';
import { aim, CAM, face } from '../view.ts';
import type { CamKey } from '../view.ts';
import { garage, site } from '../site.ts';
import { GARAGES, swap } from '../pick.ts';
import { fullness } from '../fullness.ts';
import { DRIVE } from '../street.ts';
import { TABLES } from '../lane.ts';
import { renew, setLive, setShine, SHINE } from '../scene/cars.ts';
import { SPRINGS } from '../scene/carkit.js';
import { setSteel, STEEL } from '../scene/steel.ts';
import { CONCRETE, setConcrete } from '../scene/cast.ts';
import { LIGHT, setLight } from '../scene/light.ts';
import { BEACON } from '../scene/beacon.ts';
import { HEADS } from '../scene/heads.ts';
import { HAZE, RUSHV, setHaze } from '../scene/haze.ts';
import { moduleRows, readRows } from '../../../shared/devrows.js';
import { draw as paint, tv, wake } from '../loop.ts';
import { film, lookRow } from '../film.ts';
import { filmRows } from '../../../shared/film-dev.js';
import { RIDE, setView, VIEWS, viewNow } from '../ride.ts';
import { state } from '../state.ts';
import { still } from '../picture.ts';

// A row never draws before the first frame is ready.
const draw = () => { if (state.ready) paint(); };
const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
// Reset: a new garage on a new seed, with new cars.
const reset = () => {
  const seed = 1 + Math.floor(Math.random() * 1e6);
  garage.fill(seed, fullness());
  for (let c = 0; c < site.cars; c++) renew(c, seed);
  draw();
  wake();
};
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { if (id === 'az') face(v); else { CAM[id] = v; aim(); } draw(); },
});
const driveRow = (id: keyof typeof DRIVE, label: string, min: number, max: number, step = 0.1, group?: string) => ({
  id: `drive-${id}`, label, type: 'slider' as const, min, max, step, value: DRIVE[id], persist: true, group,
  onInput: (v: number) => { DRIVE[id] = v; },
});

const springRow = (id: keyof typeof SPRINGS, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `spring-${id}`, label, type: 'slider' as const, min, max, step, value: SPRINGS[id], persist: true, group,
  onInput: (v: number) => { SPRINGS[id] = v; },
});

const steelRow = (id: keyof typeof STEEL, label: string, max: number, group?: string) => ({
  id: `steel-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: STEEL[id], persist: true, group,
  onInput: (v: number) => { setSteel(id, v); draw(); },
});

const relight = () => { setLight(); draw(); };
const lightRow = (id: 'lamp' | 'bounce' | 'fade' | 'key' | 'fill', label: string, max: number, group?: string) => ({
  id, label, type: 'slider' as const, min: 0, max, step: 0.01, value: LIGHT[id], persist: true, group,
  onInput: (v: number) => { LIGHT[id] = v; relight(); },
});
const beaconRow = (id: keyof typeof BEACON, label: string, min: number, max: number, step: number) => ({
  id: `beacon-${id}`, label, type: 'slider' as const, min, max, step, value: BEACON[id], persist: true,
  onInput: (v: number) => { BEACON[id] = v; },
});
const thicken = () => { setHaze(); draw(); };
const hazeRow = (id: keyof typeof HAZE, label: string, max: number, step: number, group?: string) => ({
  id: `haze-${id}`, label, type: 'slider' as const, min: 0, max, step, value: HAZE[id], persist: true, group,
  onInput: (v: number) => { HAZE[id] = v; draw(); },
});
const castRow = (id: keyof typeof CONCRETE, label: string, max: number, group?: string) => ({
  id: `cast-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: CONCRETE[id], persist: true, group,
  onInput: (v: number) => { setConcrete(id, v); draw(); },
});

// A garage's own row changes a number; the loop then shows it.
const own = (row: SettingRow): SettingRow => (row.type === 'slider' ? { ...row, onInput: v => { row.onInput?.(v); wake(); } } : row);

const look = (v: string) => { setView(v); draw(); wake(); };
// The V key goes through the views.
addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'v' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target as Element).closest?.('input, textarea, select')) return;
  const v = VIEWS[(VIEWS.findIndex(o => o.value === viewNow()) + 1) % VIEWS.length].value;
  look(v);
  ui.setting('view')?.set(v, false);
});
const rideRow = (id: keyof typeof RIDE, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `ride-${id}`, label, type: 'slider' as const, min, max, step, value: RIDE[id], persist: true, group,
  onInput: (v: number) => { RIDE[id] = v; draw(); },
});
const SETTINGS: SettingRow[] = [
  { type: 'choice', id: 'view', label: 'Camera', hint: 'It goes with each car that a machine moves, until the car stands or is gone.', value: 'garage', options: VIEWS, onPick: look },
  { type: 'choice', id: 'lean', label: 'Suspension', value: 'baked', persist: true,
    options: [{ value: 'baked', label: 'Baked' }, { value: 'live', label: 'Physics' }],
    onPick: (v: string) => { setLive(v === 'live'); draw(); } },
];
// A row with no group belongs to the group of the row above it.
const underGroup = (rows: SettingRow[]): SettingRow[] => {
  let at: string | undefined;
  return rows.map(row => { at = row.group ?? at; return row.group ? row : { ...row, group: at }; });
};
const DEV: SettingRow[] = underGroup([
  ...garage.rows.map(own),
  driveRow('door', 'Door (s)', 0.3, 8, 0.1, 'Street'),
  driveRow('gate', 'Barrier (s)', 0.3, 6),
  ...(TABLES.length ? [
    driveRow('leave', 'Drive out to the turntable (s)', 1, 20),
    driveRow('enter', 'Drive in to the turntable (s)', 1, 20),
    driveRow('back', 'Back into the bay (s)', 1, 20),
    driveRow('turn', 'Turntable (degrees a second)', 5, 90, 1),
  ] : [driveRow('enter', 'Drive in (s)', 1, 20)]),
  springRow('rate', 'Spring rate (Hz)', 0.5, 4, 0.05, 'Suspension'),
  springRow('damp', 'Dampers', 0.05, 1, 0.01),
  springRow('high', 'Centre of mass (m)', 0, 1.2, 0.01),
  steelRow('light', 'Paint brightness', 3, 'Steel'),
  steelRow('chips', 'Rust chips', 1),
  steelRow('shine', 'Steel reflections', 2),
  castRow('light', 'Concrete brightness', 3, 'Concrete'),
  castRow('wear', 'Stains and wear', 1),
  castRow('relief', 'Relief', 2),
  lightRow('lamp', 'Lamps', 12, 'Light'),
  lightRow('bounce', 'Lamp bounce', 3),
  lightRow('fade', 'Lamp fade (s)', 3),
  beaconRow('light', 'Beacon', 0, 30, 0.1),
  beaconRow('turn', 'Beacon turn (s)', 1, 6, 0.1),
  { id: 'heads', label: 'Headlights', type: 'slider' as const, min: 0, max: 100, step: 0.5, value: HEADS.light, persist: true,
    onInput: (v: number) => { HEADS.light = v; draw(); } },
  lightRow('key', 'Key light', 12),
  lightRow('fill', 'Sky fill', 5),
  { id: 'shine', label: 'Car reflections', type: 'slider' as const, min: 0, max: 2, step: 0.01, value: SHINE.value, persist: true,
    onInput: (v: number) => { setShine(v); draw(); } },
  ...moduleRows('daytime', LIGHT, relight, { only: ['hour'] }) as SettingRow[],
  hazeRow('light', 'Haze light', 4, 0.01, 'Haze'),
  hazeRow('drift', 'Haze drift (m/s)', 1, 0.01),
  ...moduleRows('rushfog', RUSHV, thicken, { only: ['puff', 'curtain', 'bank', 'cover', 'size', 'drift', 'driftH', 'driftRun', 'steps'] }) as SettingRow[],
  { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
    onInput: (v: number) => { setExposure(v); draw(); } },
  ...filmRows(() => film, TOY, draw) as SettingRow[],
  ...tv.devRows(),
  camRow('az', 'Camera bearing', -180, 180, 1, 'Camera'),
  camRow('dist', 'Camera distance', 10, 150, 0.5),
  camRow('y', 'Camera height', -40, 60, 0.1),
  camRow('lx', 'Look along', -30, 30, 0.1),
  camRow('ly', 'Look at height', -40, 20, 0.05),
  camRow('fov', 'Lens', 10, 70, 1),
  camRow('fit', 'Fit width', 5, 60, 0.5),
  rideRow('gap', 'From one ride to the next in Slow TV (s)', 5, 300, 1, 'Camera with a car'),
  rideRow('seats', "Rides in the driver's seat (share)", 0, 1, 0.01),
  rideRow('away', 'Beside the car: distance (m)', 3, 30, 0.1),
  rideRow('high', 'Beside the car: height (m)', -1, 12, 0.1),
  rideRow('lens', 'Beside the car: lens', 10, 80, 1),
  rideRow('wide', "Driver's seat: lens", 30, 100, 1),
  rideRow('down', "Driver's seat: look down (degrees)", -10, 25, 0.5),
]);
export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: { label: 'Garage', value: site.id, options: GARAGES, onPick: (id: string) => swap(id, () => { if (state.ready) paint(); return still(); }) },
  actions: [
    { verb: 'fetch', key: 'F', label: 'Fetch', onPress: () => { garage.fetch(garage.anyCar()); wake(); } },
    ...(garage.rush ? [{ verb: 'rush', key: 'H', label: 'Rush hour', onPress: () => { garage.rush!.start(); wake(); } }] : []),
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['click a car', 'Fetch it'], ['drag', 'Turn the garage'], ['← →', 'Turn the garage in steps'], ['scroll or pinch', 'Zoom in and out'], ['+ −', 'Zoom in steps'], ['Home', 'See the whole front again'], ['F', 'Fetch a random car, or let one in when the garage is empty'], ...(garage.rush ? [['H', 'Rush hour: a line of cars at each door'] as [string, string]] : []), ['V', "Ride along: beside the car, or in the driver's seat"], ['R', 'New garage, emptier or fuller']],
  settings: SETTINGS,
  performance: [lookRow(draw)],
  quality: true,
  reset,
  dev: DEV,
} });
readRows(ui, 'daytime', LIGHT);
setLight();
readRows(ui, 'rushfog', RUSHV);
garage.restore?.(ui);
setHaze();

/** The shell restores the rows only. This gives the stored values to the toy. */
export function applyStored() {
  for (const row of [...SETTINGS, ...DEV]) {
    if (row.type !== 'slider' && row.type !== 'choice' || !row.id || !row.persist) continue;
    const v = ui.setting(row.id)?.value;
    if (v == null || v === row.value) continue;
    if (row.type === 'slider') row.onInput?.(Number(v)); else row.onPick?.(String(v));
  }
}
