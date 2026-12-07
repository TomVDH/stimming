// The bar: the axle choice, Reset, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { FEEL } from '../input.ts';
import { resetRig, rig } from '../rig.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { wake } from '../loop.ts';
import { TAU } from '../yoyo.ts';
import { backdrop, LENS } from '../scene/backdrop.ts';
import { ambient } from '../scene/room.ts';
import type { AxleKind } from '../yoyo.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const again = () => { resetRig(); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});
const tauRow = (id: AxleKind, label: string, group?: string) => ({
  id: `tau-${id}`, label, type: 'slider' as const, min: 0.5, max: 20, step: 0.1, value: TAU[id], persist: true, group,
  onInput: (v: number) => { TAU[id] = v; wake(); },
});
const feelRow = (id: keyof typeof FEEL, label: string, min: number, max: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step: 0.05, value: FEEL[id], persist: true, group,
  onInput: (v: number) => { FEEL[id] = v; },
});

// The axle persists per browser; storage is optional.
const AXLE_KEY = `stimming.${TOY}.axle`;
const saved = (() => { try { return localStorage.getItem(AXLE_KEY); } catch { return null; } })();
const axle0: AxleKind = saved === 'fixed' ? 'fixed' : 'bearing';
rig.yoyo.axle = axle0;

initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Axle', value: axle0, display: 'segments',
    options: [{ value: 'fixed', label: 'Fixed', key: '1' }, { value: 'bearing', label: 'Bearing', key: '2' }],
    onPick: (id: string) => {
      rig.yoyo.axle = id === 'fixed' ? 'fixed' : 'bearing';
      try { localStorage.setItem(AXLE_KEY, id); } catch { /* storage is optional */ }
      wake();
    },
  },
  actions: [{ verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: again }],
  help: [['drag down fast', 'Throw'], ['wait', 'It sleeps'], ['flick up', 'Tug it home'], ['drag up slowly', 'Wind a dead one'], ['1 2', 'Fixed or bearing axle'], ['R', 'Reset']],
  quality: true,
  reset: again,
  dev: [
    tauRow('fixed', 'Fixed spin life, seconds', 'Axle'),
    tauRow('bearing', 'Bearing spin life, seconds'),
    feelRow('throwAt', 'Throw from, m/s', 0.3, 3, 'Hand'),
    feelRow('tugAt', 'Tug from, m/s', 0.2, 3),
    feelRow('power', 'Throw power', 0.3, 2),
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    { id: 'blur', label: 'Room blur', type: 'slider' as const, min: 0, max: 0.05, step: 0.001, value: LENS.blur, persist: true, group: 'Room',
      onInput: (v: number) => { LENS.blur = v; backdrop.dirty = true; wake(); } },
    { id: 'ambient', label: 'Room fill', type: 'slider' as const, min: 0, max: 2, step: 0.01, value: ambient.intensity, persist: true,
      onInput: (v: number) => { ambient.intensity = v; backdrop.dirty = true; wake(); } },
    camRow('x', 'Camera across', -0.6, 0.6, 0.01, 'Camera'),
    camRow('y', 'Camera height', -0.6, 0.6, 0.01),
    camRow('dist', 'Camera distance', 1, 6, 0.02),
    camRow('fov', 'Lens', 15, 60, 1),
  ],
} });
