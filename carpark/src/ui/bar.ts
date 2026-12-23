// The bar: Fetch and Reset, Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import type { SettingRow } from '../../../shared/stim.js';
import { TOY } from '../setup.ts';
import { setExposure } from '../scene/tone.ts';
import { aim, CAM, face } from '../view.ts';
import type { CamKey } from '../view.ts';
import { TIME } from '../tower.ts';
import { CARS, fill as fillTower } from '../park.ts';
import { DRIVE, fetch, halt } from '../run.ts';
import { anyCar } from '../auto.ts';
import { renew, setLive, setShine, SHINE } from '../scene/cars.ts';
import { SPRINGS } from '../scene/carkit.js';
import { setSteel, STEEL } from '../scene/steel.ts';
import { CONCRETE, setConcrete } from '../scene/build.ts';
import { LIGHT, setLight } from '../scene/lamps.ts';
import { SENSE, setRest, sleep } from '../sensors.ts';
import { CUT } from '../scene/cut.ts';
import { BEACON } from '../scene/beacon.ts';
import { HEADS } from '../scene/heads.ts';
import { HAZE, RUSHV, setHaze } from '../scene/haze.ts';
import { moduleRows, readRows } from '../../../shared/devrows.js';
import { draw as paint, tv, wake } from '../loop.ts';
import { film, lookRow } from '../film.ts';
import { filmRows } from '../../../shared/film-dev.js';
import { state } from '../state.ts';

// A row never draws before the first frame is ready.
const draw = () => { if (state.ready) paint(); };
const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
// Reset: a new tower on a new seed, with new cars.
const reset = () => {
  halt();
  sleep();
  const seed = 1 + Math.floor(Math.random() * 1e6);
  fillTower(seed);
  for (let c = 0; c < CARS; c++) renew(c, seed);
  draw();
  wake();
};
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { if (id === 'az') face(v); else { CAM[id] = v; aim(); } draw(); },
});
const timeRow = (id: keyof typeof TIME, label: string, min: number, max: number, group?: string) => ({
  id: `time-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: TIME[id], persist: true, group,
  onInput: (v: number) => { TIME[id] = v; },
});
const driveRow = (id: keyof typeof DRIVE, label: string, min: number, max: number, step = 0.1) => ({
  id: `drive-${id}`, label, type: 'slider' as const, min, max, step, value: DRIVE[id], persist: true,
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
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number) => ({
  id: `sense-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true,
  onInput: (v: number) => { SENSE[id] = v; setRest(); wake(); },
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

const cutRow = (id: keyof typeof CUT, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `cut-${id}`, label, type: 'slider' as const, min, max, step, value: CUT[id], persist: true, group,
  onInput: (v: number) => { CUT[id] = v; wake(); },
});

const SETTINGS: SettingRow[] = [
  { type: 'choice', id: 'lean', label: 'Suspension', value: 'baked', persist: true,
    options: [{ value: 'baked', label: 'Baked' }, { value: 'live', label: 'Physics' }],
    onPick: (v: string) => { setLive(v === 'live'); draw(); } },
];
const DEV: SettingRow[] = [
  timeRow('slide', 'Slide one bay (s)', 0.3, 20, 'Tower'),
  timeRow('lift', 'Lift one floor (s)', 0.3, 20),
  timeRow('cross', 'Cross to the other row (s)', 0.3, 20),
  timeRow('pause', 'Pause between moves (s)', 0, 3),
  driveRow('door', 'Door (s)', 0.3, 8),
  driveRow('gate', 'Barrier (s)', 0.3, 6),
  driveRow('leave', 'Drive out to the turntable (s)', 1, 20),
  driveRow('enter', 'Drive in to the turntable (s)', 1, 20),
  driveRow('back', 'Back into the bay (s)', 1, 20),
  driveRow('turn', 'Turntable (degrees a second)', 5, 90, 1),
  cutRow('fade', 'Fade (s)', 0.1, 4, 0.05, 'Cutaway'),
  cutRow('wide', 'Opening, half width (m)', 0, 20, 0.1),
  cutRow('high', 'Opening, half height (m)', 0, 10, 0.1),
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
  senseRow('rest', 'Lamps on at rest (share)', 1, 0.01),
  senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
  senseRow('trail', 'Lamps behind the car stay on (s)', 20, 0.1),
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
  camRow('y', 'Camera height', -2, 60, 0.1),
  camRow('lx', 'Look along', -30, 30, 0.1),
  camRow('ly', 'Look at height', -2, 20, 0.05),
  camRow('fov', 'Lens', 10, 70, 1),
  camRow('fit', 'Fit width', 5, 60, 0.5),
];
export const ui = initPage({ id: TOY, silent: true, bar: {
  actions: [
    { verb: 'fetch', key: 'F', label: 'Fetch', onPress: () => { fetch(anyCar()); wake(); } },
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['click a car', 'Fetch it'], ['drag', 'Turn the tower'], ['← →', 'Turn the tower in steps'], ['Home', 'See the front again'], ['F', 'Fetch a random car'], ['R', 'New tower']],
  settings: SETTINGS,
  performance: [lookRow(draw)],
  quality: true,
  reset,
  dev: DEV,
} });
readRows(ui, 'daytime', LIGHT);
setLight();
readRows(ui, 'rushfog', RUSHV);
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
