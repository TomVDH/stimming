// The bar: Reset, the help rows, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { FLICK } from '../flick.ts';
import { wake } from '../loop.ts';
import { AIM } from '../scene/aim.ts';
import { setSun, SUN } from '../scene/world.ts';
import { renderer, TOY } from '../setup.ts';
import { STONES } from '../skip.ts';
import type { StoneId } from '../skip.ts';
import { state } from '../state.ts';
import { resetThrow } from '../throw.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const reset = () => { resetThrow(); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});
const row = <T extends object>(obj: T, key: keyof T, id: string, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: obj[key] as number, persist: true, group,
  onInput: (v: number) => { (obj[key] as number) = v; wake(); },
});
const sun = { bearing: Math.atan2(SUN.x, -SUN.z) * 180 / Math.PI, height: Math.asin(SUN.y) * 180 / Math.PI };
const sunRow = (id: keyof typeof sun, label: string, min: number, max: number, group?: string) => ({
  id: `sun-${id}`, label, type: 'slider' as const, min, max, step: 0.5, value: sun[id], persist: true, group,
  onInput: (v: number) => { sun[id] = v; setSun(sun.bearing, sun.height); wake(); },
});

// The stone persists per browser; storage is optional.
const STONE_KEY = `stimming.${TOY}.stone`;
const LABELS: Record<StoneId, string> = { flat: 'Flat', round: 'Round', heavy: 'Heavy' };
const ids = Object.keys(LABELS) as StoneId[];
const saved = (() => { try { return localStorage.getItem(STONE_KEY); } catch { return null; } })();
state.stone = ids.find(id => id === saved) ?? state.stone;
const pickStone = (id: string) => {
  state.stone = id as StoneId;
  try { localStorage.setItem(STONE_KEY, id); } catch { /* storage is optional */ }
  wake();
};

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Stone', value: state.stone, display: 'segments',
    options: ids.map((id, i) => ({ value: id, label: LABELS[id], key: String(i + 1) })),
    onPick: pickStone,
  },
  actions: [{ verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset }],
  help: [['point left or right', 'Aim the dotted line'], ['flick up', 'Throw: faster goes further'], ['1 2 3', 'Flat, round or heavy stone'], ['R', 'Calm the lake']],
  quality: true,
  reset,
  dev: [
    row(FLICK, 'gain', 'gain', 'Flick strength', 2, 12, 0.1, 'Throw'),
    row(FLICK, 'pitch', 'pitch', 'Launch angle', 0, 30, 0.5),
    row(STONES.flat, 'keep', 'keep', 'Flat: speed kept', 0.6, 0.97, 0.01),
    row(STONES.flat, 'lift', 'lift', 'Flat: bounce', 0.2, 0.8, 0.01),
    row(STONES.round, 'keep', 'round-keep', 'Round: speed kept', 0.6, 0.97, 0.01),
    row(STONES.round, 'lift', 'round-lift', 'Round: bounce', 0.2, 0.8, 0.01),
    row(STONES.heavy, 'keep', 'heavy-keep', 'Heavy: speed kept', 0.6, 0.97, 0.01),
    row(STONES.heavy, 'lift', 'heavy-lift', 'Heavy: bounce', 0.2, 0.8, 0.01),
    row(AIM, 'strength', 'aim', 'Aim line', 0, 1, 0.05),
    sunRow('bearing', 'Sun bearing', -60, 60, 'Light'),
    sunRow('height', 'Sun height', 1, 25),
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true,
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    camRow('y', 'Camera height', 0.4, 3, 0.01, 'Camera'),
    camRow('tilt', 'Camera tilt', -5, 30, 0.5),
    camRow('fov', 'Lens', 25, 75, 1),
    camRow('fit', 'Fit width', 0.2, 0.8, 0.01),
  ],
} });
