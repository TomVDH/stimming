// The bar: Settings with Quality, and the camera and hour rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { TOY } from '../setup.ts';
import { hour, setHour } from '../world.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { redraw } from '../loop.ts';

const camRow = (id: CamKey, label: string, min: number, max: number, step: number) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group: 'Camera',
  onInput: (v: number) => { CAM[id] = v; aim(); redraw(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  quality: true,
  dev: [
    { id: 'hourAt', label: 'Hour', type: 'slider' as const, min: 0, max: 24, step: 0.05, value: hour, group: 'Time',
      onInput: (v: number) => { setHour(v); redraw(); } },
    camRow('h', 'Camera height', 120, 1200, 1),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('az', 'Bearing', -180, 180, 1),
  ],
} });
