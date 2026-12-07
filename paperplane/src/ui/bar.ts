// The bar: the fold, Reset, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { FOLDS } from '../glide.ts';
import type { FoldId } from '../glide.ts';
import { renderer, TOY } from '../setup.ts';
import { state } from '../state.ts';
import { reset } from '../hand.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { draw, wake } from '../loop.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const fresh = () => { reset(); wake(); };
const redraw = () => { if (state.ready) draw(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); redraw(); },
});

// The fold persists per browser; storage is optional.
const FOLD_KEY = `stimming.${TOY}.fold`;
const folds = Object.values(FOLDS);
const saved = (() => { try { return localStorage.getItem(FOLD_KEY); } catch { return null; } })();
state.fold = folds.find(f => f.id === saved)?.id ?? state.fold;
const pickFold = (id: string) => {
  state.fold = id as FoldId;
  try { localStorage.setItem(FOLD_KEY, id); } catch { /* storage is optional */ }
  // A new fold comes to the hand.
  fresh();
};

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Fold', value: state.fold, display: 'segments',
    options: folds.map((f, i) => ({ value: f.id, label: f.label, key: String(i + 1) })),
    onPick: pickFold,
  },
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: fresh },
  ],
  help: [['drag back + flick', 'Throw'], ['flick angle', 'Climb or dive'], ['harder', 'Loop'], ['curved flick', 'Turn'], ['1 2 3', 'Dart, glider or looper'], ['R', 'Plane back in hand']],
  quality: true,
  reset: fresh,
  dev: [
    { id: 'power', label: 'Throw strength', type: 'slider' as const, min: 1, max: 7, step: 0.1, value: state.power, persist: true, group: 'Throw',
      onInput: (v: number) => { state.power = v; } },
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; redraw(); } },
    camRow('back', 'Camera along', -12, 6, 0.1, 'Camera'),
    camRow('side', 'Camera distance', 5, 28, 0.1),
    camRow('y', 'Camera height', 1, 16, 0.1),
    camRow('lead', 'Look ahead', -2, 10, 0.1),
    camRow('ly', 'Look at height', 0, 10, 0.1),
    camRow('fov', 'Lens', 20, 70, 1),
    camRow('fit', 'Fit width', 2, 10, 0.1),
  ],
} });
