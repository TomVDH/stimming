// The bar: the Reset action, Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { renderer, stage, TOY } from '../setup.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { RAM } from '../ram.ts';
import { CAN } from '../can.ts';
import { fresh, KINDS, kindOf, press, setKind, thing } from '../thing.ts';
import { WOOD } from '../wood.ts';
import { fill, rim } from '../scene/world.ts';
import { LAMP, setLamp } from '../scene/lamp.ts';
import type { LampKey } from '../scene/lamp.ts';
import { NEEDLE, zeroGauge } from '../scene/gauge.ts';
import { draw, wake } from '../loop.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
// Reset: the ram goes home and a fresh one stands on the bed.
const reset = () => { press.p = press.face = RAM.top; fresh(); zeroGauge(); draw(); wake(); };

// The thing on the bed persists per browser; storage is optional.
const KIND_KEY = `stimming.${TOY}.thing`;
// The stage label names the thing on the bed.
const label = () => stage.setAttribute('aria-label', `A hydraulic press with a ${thing.name.toLowerCase()} on its bed. Hold the pointer down, or hold Space, to drive the ram down and crush it. Let go and the ram rises.`);
setKind(kindOf((() => { try { return localStorage.getItem(KIND_KEY); } catch { return null; } })()));
label();
const pickKind = (id: string) => {
  const k = kindOf(id);
  try { localStorage.setItem(KIND_KEY, k.id); } catch { /* storage is optional */ }
  setKind(k);
  label();
  reset();
  ui.action('thing').label = k.name;
};
const TRAY = KINDS.map(k => ({ value: k.id, label: k.name, about: k.about, preview: k.preview() }));
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); draw(); },
});
type RamKey = keyof typeof RAM;
const ramRow = (id: RamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: RAM[id], persist: true, group,
  onInput: (v: number) => { RAM[id] = v; wake(); },
});
// A change to the can shape needs a fresh can.
type CanKey = 'band' | 'bulge' | 'lobes';
const canRow = (id: CanKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `can-${id}`, label, type: 'slider' as const, min, max, step, value: CAN[id], persist: true, group,
  onInput: (v: number) => { CAN[id] = v; reset(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  actions: [
    { verb: 'thing', label: thing.name, key: 'T', onPress: () => { const t = ui.action('thing').tray; t?.open(!t.isOpen); }, tray: {
      ribbon: true, title: 'Thing', closeKey: 'T', options: TRAY, get: () => thing.id, onPick: pickKind,
    } },
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['hold', 'Drive the ram down'], ['let go', 'The ram rises'], ['Space', 'Hold to press'], ['T', 'Pick a thing'], ['R', 'A fresh one']],
  quality: true,
  reset,
  dev: [
    ramRow('free', 'Approach speed', 0.05, 2, 0.01, 'Ram'),
    ramRow('press', 'Speed under load', 0.01, 0.5, 0.005),
    ramRow('up', 'Return speed', 0.05, 2, 0.01),
    ramRow('slack', 'Frame give', 0, 0.12, 0.002),
    canRow('band', 'Fold size', 0.06, 0.4, 0.005, 'Can'),
    canRow('bulge', 'Fold reach', 0, 1.5, 0.01),
    canRow('lobes', 'Lobes round', 2, 7, 1),
    { id: 'wood-bow', label: 'Wood bow', type: 'slider' as const, min: 0, max: 1.5, step: 0.01, value: WOOD.bow, persist: true, group: 'Wood',
      onInput: (v: number) => { WOOD.bow = v; reset(); } },
    { id: 'spring', label: 'Needle spring', type: 'slider' as const, min: 10, max: 300, step: 1, value: NEEDLE.spring, persist: true, group: 'Gauge',
      onInput: (v: number) => { NEEDLE.spring = v; } },
    { id: 'damp', label: 'Needle damping', type: 'slider' as const, min: 0.1, max: 1.5, step: 0.01, value: NEEDLE.damp, persist: true,
      onInput: (v: number) => { NEEDLE.damp = v; } },
    ...([['power', 'Lamp power', 0, 300, 1], ['angle', 'Lamp cone', 0.2, 1.2, 0.01], ['soft', 'Lamp edge', 0, 1, 0.01]] as [LampKey, string, number, number, number][])
      .map(([id, label, min, max, step], i) => ({
        id: `lamp-${id}`, label, type: 'slider' as const, min, max, step, value: LAMP[id], persist: true, group: i ? undefined : 'Light',
        onInput: (v: number) => { setLamp(id, v); draw(); },
      })),
    { id: 'rim', label: 'Window rim', type: 'slider' as const, min: 0, max: 2, step: 0.01, value: rim.intensity, persist: true,
      onInput: (v: number) => { rim.intensity = v; draw(); } },
    { id: 'fill', label: 'Room fill', type: 'slider' as const, min: 0, max: 2, step: 0.01, value: fill.intensity, persist: true,
      onInput: (v: number) => { fill.intensity = v; draw(); } },
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; draw(); } },
    camRow('az', 'Camera bearing', -90, 90, 1, 'Camera'),
    camRow('dist', 'Camera distance', 2, 20, 0.05),
    camRow('y', 'Camera height', -1, 10, 0.05),
    camRow('lx', 'Look along', -2, 2, 0.01),
    camRow('ly', 'Look at height', -1, 4, 0.01),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('fit', 'Fit width', 0.5, 4, 0.05),
  ],
} });
