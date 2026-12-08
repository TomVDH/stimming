// The bar: the Reset action, help, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { sim } from '../state.ts';
import { H_START, restart, setHeight } from '../pattern.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { fill, spot } from '../scene/world.ts';
import { wake } from '../loop.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
// Three balls at the start height.
const reset = () => { setHeight(sim, H_START); restart(sim); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['tap', 'Add a ball'], ['drag up or down', 'Throw higher or lower'], ['Space', 'Add a ball'], ['↑ ↓', 'Throw height'], ['R', 'Back to three balls']],
  quality: true,
  reset,
  dev: [
    { id: 'spot', label: 'Spotlight', type: 'slider' as const, min: 0, max: 250, step: 1, value: spot.intensity, persist: true, group: 'Light',
      onInput: (v: number) => { spot.intensity = v; wake(); } },
    { id: 'fill', label: 'Room fill', type: 'slider' as const, min: 0, max: 2, step: 0.01, value: fill.intensity, persist: true,
      onInput: (v: number) => { fill.intensity = v; wake(); } },
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    camRow('fov', 'Lens', 10, 70, 1, 'Camera'),
    camRow('lift', 'Eye height', -1, 2, 0.05),
    camRow('fit', 'Fit width', 0.4, 2, 0.02),
    camRow('foot', 'Look below', -1, 0.8, 0.05),
    camRow('head', 'Head room', 0, 1.5, 0.02),
  ],
} });
