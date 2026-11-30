// @ts-nocheck: initPage's bar options are plain JS in shared/stim.js.
// The bar: the Ingredients tray, Throw out, the Heat slider, settings and How to play.
// The same as index.html, Dev rows aside.
import { initPage } from '../../../shared/stim.js';
import { PICKS, pickIcon } from './picks.ts';

export const HEAT0 = 0.5;

export function createBar(h: { down(): void; up(): void; clear(): void; reset(): void; pick(v: string): void; heat(v: number): void }) {
  const stage = document.getElementById('stage');
  return initPage({ id: 'cauldron', bar: {
    // The list opens the shared Bar v3 ribbon tray, one group at a time.
    choice: { label: 'Ingredients', display: 'tray', ribbon: true, value: 'mix',
      options: PICKS.map(([value, label, group]) => {
        const icon = pickIcon(value === 'chillioil' ? 'chilli_oil' : value);
        // The tile holds the SVG until its prebaked turning strip has loaded.
        const preview = document.createElement('span');
        preview.className = 'pot-portrait';
        preview.innerHTML = icon.replace(/\bid="([^"]+)"/g, 'id="tray-$1"').replace(/url\(#([^)]+)\)/g, 'url(#tray-$1)');
        if (value !== 'hole' && value !== 'mix') {
          const url = new URL(`previews/${value}.webp`, location.href).href, img = new Image();
          img.onload = () => { preview.innerHTML = ''; preview.style.backgroundImage = `url(${url})`; preview.classList.add('baked'); };
          img.src = url;
        }
        return { value, label, group, icon, preview, size: 0.68 };
      }),
      onPick: v => { h.pick(v); stage?.focus?.({ preventScroll: true }); },
    },
    actions: [
      // Tom's labels (2026-11-17): Ingredients for T, Throw out for C.
      // Press to toss one; hold to toss a handful (Tom, 2026-11-29).
      { verb: 'add', noun: 'Ingredients', key: 'T', hold: true, onDown: () => h.down(), onUp: () => h.up() },
      { verb: 'clear', label: 'Throw out', key: 'C', onPress: () => h.clear() },
    ],
    slider: { label: 'Heat', min: 0, max: 1, step: 0.01, value: HEAT0, onInput: v => h.heat(v) },
    settings: [{ type: 'toggle', id: 'simmer', label: 'Simmer sound', value: true, persist: true }],
    reset: () => h.reset(),
    quality: true,
    keys: [['drag', 'stir the soup'], ['drag an ingredient', 'move it'], ['click', 'add an ingredient'], ['← →', 'stir the soup']],
    // Bar v3 lists every input in How to play: one instruction per row.
    help: [['click', 'Add an ingredient'], ['click', 'Push an ingredient down'], ['drag', 'Stir the soup'], ['drag', 'Move an ingredient'],
      ['drag', 'Pour the liquid'], ['← →', 'Stir the soup'], ['T', 'Add an ingredient; hold for more'], ['C', 'Throw out the soup']],
  } });
}
