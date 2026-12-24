// The bar: Reset, the help rows, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { RULE } from '../curl.ts';
import { renderer, TOY } from '../setup.ts';
import { state } from '../state.ts';
import { draw, pickPencil, reset, wake } from '../loop.ts';
import { PENCILS, setPaint } from '../scene/pencil.ts';
import { aim, CAM, type CamKey } from '../view.ts';
import { fill, lamp } from '../scene/world.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const redraw = () => { if (state.ready) draw(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); redraw(); },
});
const ruleRow = (id: 'max' | 'jump' | 'perTurn' | 'turns', label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: RULE[id], persist: true, group,
  onInput: (v: number) => { RULE[id] = v; wake(); },
});

// The pencil colour persists per browser; storage is optional.
const KEY = `stimming.${TOY}.pencil`;
const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
let colour = PENCILS.find(p => p.value === saved)?.value ?? PENCILS[0].value;
setPaint(colour);
const pick = (id: string) => {
  if (id === colour) return;
  colour = id;
  try { localStorage.setItem(KEY, id); } catch { /* storage is optional */ }
  pickPencil(id);
};

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Pencil', value: colour, display: 'segments',
    options: PENCILS.map((p, i) => ({ value: p.value, label: p.label, key: String(i + 1) })),
    onPick: pick,
  },
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['drag in circles', 'Turn the pencil'], ['← →', 'Hold for an even turn'], ['slow and even', 'One long curl'], ['jerk or rush', 'It breaks'], ['1 2 3', 'Yellow, red or green'], ['R', 'Clean desk, fresh pencil']],
  quality: true,
  reset,
  dev: [
    ruleRow('max', 'Fastest, turns a second', 0.5, 4, 0.05, 'Curl'),
    ruleRow('jump', 'Jerk limit', 0.2, 2, 0.05),
    ruleRow('perTurn', 'Curl a turn, cm', 0.5, 3, 0.1),
    ruleRow('turns', 'Turns to a point', 4, 24, 1),
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1.05, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; redraw(); } },
    { id: 'power', label: 'Lamp power', type: 'slider' as const, min: 0, max: 900, step: 5, value: lamp.intensity, persist: true, group: 'Light',
      onInput: (v: number) => { lamp.intensity = v; redraw(); } },
    { id: 'fill', label: 'Room fill', type: 'slider' as const, min: 0, max: 1.5, step: 0.01, value: fill.intensity, persist: true,
      onInput: (v: number) => { fill.intensity = v; redraw(); } },
    camRow('az', 'Camera bearing', -60, 60, 1, 'Camera'),
    camRow('dist', 'Camera distance', 5, 40, 0.5),
    camRow('y', 'Camera height', 3, 35, 0.5),
    camRow('lx', 'Look along', -6, 6, 0.1),
    camRow('ly', 'Look at height', 0, 6, 0.1),
    camRow('lz', 'Look near or far', -4, 5, 0.1),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('fit', 'Fit width', 3, 12, 0.1),
    camRow('slim', 'Tall: fit width', 2.5, 9, 0.1),
    camRow('slimx', 'Tall: look along', -4, 2, 0.1),
    camRow('slimy', 'Tall: camera height', 3, 35, 0.5),
    camRow('slimd', 'Tall: camera distance', 5, 40, 0.5),
  ],
} });
