// The bar: Reset, Settings, and the Dev tuning rows.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { state } from '../state.ts';
import { freshCone } from '../meat.ts';
import { KNIFE } from '../knife.ts';
import { MEAT, setMeat } from '../flesh.ts';
import type { MeatKey } from '../flesh.ts';
import type { KnifeKey } from '../knife.ts';
import { aim, BOARD_CAM, CAM } from '../view.ts';
import type { BoardCamKey, CamKey } from '../view.ts';
import { clearWrap, pack, STEPS } from '../wrap.ts';
import { SPIN, wake } from '../loop.ts';
import { SLICE, sweep } from '../slices.ts';
import { fill, lamp } from '../scene/world.ts';
import { HEAT, setHeat } from '../scene/heater.ts';
import type { HeatKey } from '../scene/heater.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
// Reset puts fresh meat on the spit and clears the tray.
const fresh = () => { freshCone(); sweep(); ui.action('pack').label = clearWrap(); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});
const boardRow = (id: BoardCamKey, label: string, min: number, max: number, step: number) => ({
  id, label, type: 'slider' as const, min, max, step, value: BOARD_CAM[id],
  onInput: (v: number) => { BOARD_CAM[id] = v; aim(); wake(); },
});
const heatRow = (id: HeatKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: HEAT[id], persist: true, group,
  onInput: (v: number) => { HEAT[id] = v; setHeat(); wake(); },
});
const meatRow = (id: MeatKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: MEAT[id], persist: true, group,
  onInput: (v: number) => { MEAT[id] = v; setMeat(); wake(); },
});
const knifeRow = (id: KnifeKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: KNIFE[id], persist: true, group,
  onInput: (v: number) => { KNIFE[id] = v; },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  actions: [
    // The label names the next step.
    { verb: 'pack', key: 'P', label: STEPS[0], onPress: () => { ui.action('pack').label = pack(); wake(); } },
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: fresh },
  ],
  help: [['press + drag down', 'Shave a slice'], ['drift in', 'Cut thicker'], ['P', 'Pack a dürüm, one step a tap'], ['R', 'Fresh meat']],
  quality: true,
  reset: fresh,
  dev: [
    { id: 'turn', label: 'Spin, seconds a turn', type: 'slider' as const, min: 5, max: 90, step: 1, value: Math.round(1 / state.rps), persist: true, group: 'Spit',
      onInput: (v: number) => { state.rps = 1 / v; wake(); } },
    { id: 'ease', label: 'Stop, seconds', type: 'slider' as const, min: 0.2, max: 10, step: 0.1, value: SPIN.ease, persist: true,
      onInput: (v: number) => { SPIN.ease = v; wake(); } },
    heatRow('rate', 'Browning', 0, 2, 0.01, 'Heat'),
    { id: 'half', label: 'Heat width, degrees', type: 'slider' as const, min: 10, max: 120, step: 1, value: Math.round(HEAT.half * 180 / Math.PI), persist: true,
      onInput: (v: number) => { HEAT.half = v * Math.PI / 180; wake(); } },
    heatRow('glow', 'Burner glow', 0, 3, 0.01),
    heatRow('light', 'Burner light', 0, 8, 0.05),
    meatRow('layers', 'Layers', 10, 120, 1, 'Meat'),
    meatRow('fat', 'Fat', 0, 1.5, 0.01),
    meatRow('char', 'Char', 0, 1.5, 0.01),
    meatRow('bump', 'Relief', 0, 0.015, 0.0005),
    meatRow('shine', 'Shine', 0, 1.5, 0.01),
    knifeRow('thin', 'Slice', 0.002, 0.04, 0.001, 'Knife'),
    knifeRow('drift', 'Drift to thick', 0, 1.5, 0.01),
    { id: 'curl', label: 'Curl', type: 'slider' as const, min: 0, max: 3, step: 0.01, value: SLICE.curl, persist: true, group: 'Slices',
      onInput: (v: number) => { SLICE.curl = v; } },
    { id: 'fill', label: 'Fill', type: 'slider' as const, min: 0, max: 1.5, step: 0.01, value: fill.intensity, persist: true, group: 'Light',
      onInput: (v: number) => { fill.intensity = v; wake(); } },
    { id: 'lamp', label: 'Counter lamp', type: 'slider' as const, min: 0, max: 30, step: 0.1, value: lamp.intensity, persist: true,
      onInput: (v: number) => { lamp.intensity = v; wake(); } },
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    camRow('az', 'Camera bearing', -90, 90, 1, 'Camera'),
    camRow('dist', 'Camera distance', 1, 10, 0.05),
    camRow('y', 'Camera height', -1, 4, 0.05),
    camRow('lx', 'Look along', -1, 1, 0.01),
    camRow('ly', 'Look at height', -1, 1, 0.01),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('fit', 'Fit width', 0.3, 2, 0.01),
    boardRow('baz', 'Board bearing', -90, 90, 1),
    boardRow('bdist', 'Board distance', 0.5, 4, 0.05),
    boardRow('bup', 'Board height', 0, 2, 0.05),
    boardRow('bfit', 'Board fit width', 0.15, 1.5, 0.01),
  ],
} });
