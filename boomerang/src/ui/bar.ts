// The bar: Reset, the help, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { TOY } from '../setup.ts';
import { FLIGHT } from '../flight.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { draw, reset, wake } from '../loop.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], persist: true, group,
  onInput: (v: number) => { CAM[id] = v; aim(); draw(); },
});
const flightRow = (id: keyof typeof FLIGHT, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: FLIGHT[id], persist: true, group,
  onInput: (v: number) => { FLIGHT[id] = v; wake(); },
});

initPage({ id: TOY, silent: true, bar: {
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['drag down, flick up', 'Throw'], ['flick sideways', 'Aim left or right'], ['tap', 'Catch it as it comes by'], ['R', 'Boomerang back in the hand']],
  quality: true,
  reset,
  dev: [
    flightRow('radius', 'Turn radius, m', 6, 20, 0.5, 'Flight'),
    flightRow('drag', 'Drag', 0, 0.004, 0.0001),
    flightRow('climb', 'Climb', 0.06, 0.2, 0.001),
    camRow('eye', 'Eye height', 1, 2.4, 0.05, 'Camera'),
    camRow('fov', 'Lens', 35, 80, 1),
    camRow('pitch', 'Rest tilt', -0.3, 0.3, 0.01),
    camRow('follow', 'Head speed', 1, 12, 0.5),
  ],
} });
