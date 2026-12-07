// The bar: the Reset action, Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { state } from '../state.ts';
import { newLump, potMaterial, RINGS } from '../pot.ts';
import { FOLD, PULL, WOBBLE } from '../clay.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { WHEEL, wake } from '../loop.ts';
import { key, sky } from '../world.ts';
import { placeRuler, RULER } from '../ruler.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const lump = () => { newLump(); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], persist: true, group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});
const slider = (id: string, label: string, min: number, max: number, step: number, value: number, set: (v: number) => void, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value, persist: true, group,
  onInput: (v: number) => { set(v); wake(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: lump },
  ],
  help: [['hold + drag up', 'Pull the clay taller'], ['tap', 'Fresh lump after a fold'], ['↑', 'Hold to pull the clay taller'], ['← →', 'Drift off the centre line'], ['R', 'Fresh lump']],
  quality: true,
  reset: lump,
  dev: [
    slider('rps', 'Spin, turns a second', 0.2, 4, 0.05, state.rps, v => { state.rps = v; }, 'Wheel'),
    slider('up', 'Run-up, seconds', 0.2, 5, 0.1, WHEEL.up, v => { WHEEL.up = v; }),
    slider('down', 'Run-down, seconds', 0.2, 8, 0.1, WHEEL.down, v => { WHEEL.down = v; }),
    slider('rate', 'Pull strength', 0.2, 5, 0.05, PULL.rate, v => { PULL.rate = v; }, 'Pull'),
    slider('reach', 'Hand reach', 0.03, 0.4, 0.01, PULL.reach, v => { PULL.reach = v; }),
    slider('min', 'Thinnest wall', 0.02, 0.15, 0.005, PULL.min, v => { PULL.min = v; }),
    slider('dead', 'Safe drift from centre', 0, 0.4, 0.01, WOBBLE.dead, v => { WOBBLE.dead = v; }, 'Wobble'),
    slider('drift', 'Drift push', 0, 3, 0.05, WOBBLE.drift, v => { WOBBLE.drift = v; }),
    slider('safe', 'Safe pull speed', 0.2, 6, 0.1, WOBBLE.safe, v => { WOBBLE.safe = v; }),
    slider('yank', 'Yank push', 0, 0.5, 0.01, WOBBLE.yank, v => { WOBBLE.yank = v; }),
    slider('grow', 'Wobble growth', 0, 2, 0.05, WOBBLE.grow, v => { WOBBLE.grow = v; }),
    slider('tip', 'Slenderness that starts it', 1, 5, 0.05, WOBBLE.tip, v => { WOBBLE.tip = v; }),
    slider('centre', 'Centring', 0, 10, 0.1, WOBBLE.centre, v => { WOBBLE.centre = v; }),
    slider('max', 'Largest rim shift', 0.05, 1, 0.01, WOBBLE.max, v => { WOBBLE.max = v; }),
    slider('buckle', 'Flop, seconds', 0.2, 3, 0.05, FOLD.buckle, v => { FOLD.buckle = v; }, 'Fold'),
    slider('slump', 'Slump, seconds', 0.3, 5, 0.05, FOLD.slump, v => { FOLD.slump = v; }),
    slider('angle', 'Flop angle', 0.5, 2.6, 0.05, FOLD.angle, v => { FOLD.angle = v; }),
    slider('heap', 'Heap height', 0.1, 0.5, 0.01, FOLD.heap, v => { FOLD.heap = v; }),
    slider('rx', 'Ruler across', -1.6, 1.6, 0.01, RULER.x, v => { RULER.x = v; placeRuler(); }, 'Ruler'),
    slider('rz', 'Ruler depth', -1.8, 1.2, 0.01, RULER.z, v => { RULER.z = v; placeRuler(); }),
    slider('slope', 'Ring depth', 0, 1.5, 0.01, RINGS.uSlope.value, v => { RINGS.uSlope.value = v; }, 'Clay'),
    slider('gap', 'Ring gap', 0.015, 0.15, 0.001, RINGS.uGap.value, v => { RINGS.uGap.value = v; }),
    slider('wet', 'Wet shine', 0, 1, 0.01, potMaterial.clearcoat, v => { potMaterial.clearcoat = v; }),
    slider('film', 'Film roughness', 0, 1, 0.01, potMaterial.clearcoatRoughness, v => { potMaterial.clearcoatRoughness = v; }),
    slider('rough', 'Body roughness', 0, 1, 0.01, potMaterial.roughness, v => { potMaterial.roughness = v; }),
    slider('key', 'Key light', 0, 5, 0.05, key.intensity, v => { key.intensity = v; }, 'Light'),
    slider('sky', 'Soft fill', 0, 3, 0.05, sky.intensity, v => { sky.intensity = v; }),
    slider('expo', 'Exposure', 0.3, 3, 0.01, 1, v => { renderer.toneMappingExposure = v; }),
    camRow('az', 'Camera bearing', -180, 180, 1, 'Camera'),
    camRow('dist', 'Camera distance', 1, 10, 0.05),
    camRow('y', 'Camera height', -1, 6, 0.05),
    camRow('lx', 'Look across', -1, 1, 0.01),
    camRow('ly', 'Look at height', -0.5, 1.5, 0.01),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('fit', 'Fit width', 0.4, 3, 0.05),
    camRow('follow', 'Rise with the clay', 0, 1, 0.01),
    camRow('back', 'Step back with the clay', 0, 4, 0.05),
  ],
} });
aim();
