// The bar: Fetch and Reset, Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { TIME } from '../tower.ts';
import { CARS, fill as fillTower } from '../park.ts';
import { DRIVE, fetch, halt } from '../run.ts';
import { anyCar } from '../input.ts';
import { renew, setShine, SHINE } from '../scene/cars.ts';
import { setSteel, STEEL } from '../scene/steel.ts';
import { CONCRETE, setConcrete } from '../scene/build.ts';
import { fill, key } from '../scene/world.ts';
import { draw, wake } from '../loop.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
// Reset: a new tower on a new seed, with new cars.
const reset = () => {
  halt();
  const seed = 1 + Math.floor(Math.random() * 1e6);
  fillTower(seed);
  for (let c = 0; c < CARS; c++) renew(c, seed);
  draw();
};
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); draw(); },
});
const timeRow = (id: keyof typeof TIME, label: string, min: number, max: number, group?: string) => ({
  id: `time-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: TIME[id], persist: true, group,
  onInput: (v: number) => { TIME[id] = v; },
});
const driveRow = (id: 'door' | 'out' | 'wait' | 'in', label: string, min: number, max: number) => ({
  id: `drive-${id}`, label, type: 'slider' as const, min, max, step: 0.1, value: DRIVE[id], persist: true,
  onInput: (v: number) => { DRIVE[id] = v; },
});

const steelRow = (id: keyof typeof STEEL, label: string, max: number, group?: string) => ({
  id: `steel-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: STEEL[id], persist: true, group,
  onInput: (v: number) => { setSteel(id, v); draw(); },
});

const castRow = (id: keyof typeof CONCRETE, label: string, max: number, group?: string) => ({
  id: `cast-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: CONCRETE[id], persist: true, group,
  onInput: (v: number) => { setConcrete(id, v); draw(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  actions: [
    { verb: 'fetch', key: 'F', label: 'Fetch', onPress: () => { fetch(anyCar()); wake(); } },
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['tap a car', 'Fetch it'], ['F', 'Fetch a random car'], ['R', 'New tower']],
  quality: true,
  reset,
  dev: [
    timeRow('slide', 'Slide one bay (s)', 0.3, 20, 'Tower'),
    timeRow('lift', 'Lift one floor (s)', 0.3, 20),
    timeRow('pause', 'Pause between moves (s)', 0, 3),
    driveRow('door', 'Door (s)', 0.3, 8),
    driveRow('out', 'Drive out (s)', 1, 20),
    driveRow('wait', 'Empty street (s)', 0, 10),
    driveRow('in', 'Back in (s)', 1, 20),
    steelRow('light', 'Paint brightness', 3, 'Steel'),
    steelRow('chips', 'Rust chips', 1),
    steelRow('shine', 'Steel reflections', 2),
    castRow('light', 'Concrete brightness', 3, 'Concrete'),
    castRow('wear', 'Stains and wear', 1),
    castRow('relief', 'Relief', 2),
    { id: 'key', label: 'Key light', type: 'slider' as const, min: 0, max: 6, step: 0.05, value: key.intensity, persist: true, group: 'Light',
      onInput: (v: number) => { key.intensity = v; draw(); } },
    { id: 'fill', label: 'Sky fill', type: 'slider' as const, min: 0, max: 2, step: 0.01, value: fill.intensity, persist: true,
      onInput: (v: number) => { fill.intensity = v; draw(); } },
    { id: 'shine', label: 'Car reflections', type: 'slider' as const, min: 0, max: 2, step: 0.01, value: SHINE.value, persist: true,
      onInput: (v: number) => { setShine(v); draw(); } },
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; draw(); } },
    camRow('az', 'Camera bearing', -90, 90, 1, 'Camera'),
    camRow('dist', 'Camera distance', 10, 150, 0.5),
    camRow('y', 'Camera height', -2, 60, 0.1),
    camRow('lx', 'Look along', -30, 30, 0.1),
    camRow('ly', 'Look at height', -2, 20, 0.05),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('fit', 'Fit width', 5, 60, 0.5),
  ],
} });
