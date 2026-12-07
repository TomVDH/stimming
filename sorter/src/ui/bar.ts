// The bar: the pace, Reset, help, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { PACES } from '../belts.ts';
import type { PaceId } from '../belts.ts';
import { state } from '../state.ts';
import { renderer, TOY } from '../setup.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { SPRING } from '../scene/gates.ts';
import { fill, key } from '../scene/world.ts';
import { hazeAmount, LAMP, setLampPower } from '../scene/lamps.ts';
import { reset, wake } from '../loop.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';

// The pace persists per browser; storage is optional.
const PACE_KEY = `stimming.${TOY}.pace`;
const saved = (() => { try { return localStorage.getItem(PACE_KEY); } catch { return null; } })();
if (saved && saved in PACES) state.pace = saved as PaceId;
const pickPace = (id: string) => {
  state.pace = id as PaceId;
  // A new pace starts its own ramp.
  state.world.t = 0;
  try { localStorage.setItem(PACE_KEY, id); } catch { /* storage is optional */ }
  wake();
};

const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Pace', value: state.pace, display: 'segments',
    options: [{ value: 'calm', label: 'Calm' }, { value: 'busy', label: 'Busy' }, { value: 'rush', label: 'Rush' }],
    onPick: pickPace,
  },
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['tap a gate', 'Flip it'], ['1 2', 'Flip the far or near gate'], ['colours', 'Send each parcel to its cage'], ['in a row', 'A wrong cage ends the run'], ['jam', 'An arm that closes on a box sticks: tap it'], ['R', 'Start again']],
  quality: true,
  reset,
  dev: [
    { id: 'spring', label: 'Gate snap', type: 'slider' as const, min: 8, max: 50, step: 1, value: SPRING.rate, persist: true, group: 'Gates',
      onInput: (v: number) => { SPRING.rate = v; } },
    { id: 'damp', label: 'Gate bounce, less is more', type: 'slider' as const, min: 0.2, max: 1, step: 0.01, value: SPRING.damp, persist: true,
      onInput: (v: number) => { SPRING.damp = v; } },
    { id: 'key', label: 'Key light', type: 'slider' as const, min: 0, max: 4, step: 0.05, value: key.intensity, persist: true, group: 'Light',
      onInput: (v: number) => { key.intensity = v; wake(); } },
    { id: 'fill', label: 'Room fill', type: 'slider' as const, min: 0, max: 2, step: 0.05, value: fill.intensity, persist: true,
      onInput: (v: number) => { fill.intensity = v; wake(); } },
    { id: 'lamps', label: 'Work lamps', type: 'slider' as const, min: 0, max: 2.5, step: 0.05, value: LAMP.power, persist: true,
      onInput: (v: number) => { setLampPower(v); wake(); } },
    { id: 'haze', label: 'Haze in the beams', type: 'slider' as const, min: 0, max: 0.3, step: 0.005, value: LAMP.haze, persist: true,
      onInput: (v: number) => { LAMP.haze = hazeAmount.value = v; wake(); } },
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true,
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    camRow('az', 'Camera bearing', -60, 60, 1, 'Camera'),
    camRow('el', 'Camera elevation', 20, 85, 1),
    camRow('dist', 'Camera distance', 8, 30, 0.1),
    camRow('lx', 'Look across', -3, 3, 0.05),
    camRow('lz', 'Look along', -4, 4, 0.05),
    camRow('fov', 'Lens', 15, 60, 1),
    camRow('fit', 'Fit width', 2, 6, 0.05),
  ],
} });
