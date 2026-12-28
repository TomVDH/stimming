// @ts-nocheck: initPage's bar options are plain JS in shared/stim.js.
// The bar: the Ingredients tray, Clear, the Heat slider and How to play.
import { initPage } from '../../../shared/stim.js';
import { pickIcon } from './picks.ts';
import { KIND } from '../things/kinds.ts';

export const HEAT0 = 0.5;

const RAMEN = ['naruto', 'scallions', 'gyoza', 'nori', 'chashu', 'noodles', 'egg', 'mushroom'];
const SPACE = ['planet', 'comet', 'moon'];
export const ORDER = [...RAMEN, ...SPACE];
const PICKS = [['mix', 'Any', ''], ...ORDER.map(id => [id, KIND[id].label, SPACE.includes(id) ? 'Space' : 'Ramen'])];
const PORTRAITS = new Set(['noodles', 'egg', 'mushroom', 'moon']);

export function createBar(h: { clear(): void; reset(): void; pick(v: string): void; heat(v: number): void }) {
  const stage = document.getElementById('stage');
  return initPage({ id: 'ramen', bar: {
    choice: { label: 'Ingredients', display: 'tray', ribbon: true, value: 'mix',
      options: PICKS.map(([value, label, group]) => {
        const icon = pickIcon(value);
        // Only the original four have turning portraits.
        const preview = document.createElement('span');
        preview.className = 'pot-portrait';
        preview.innerHTML = icon.replace(/\bid="([^"]+)"/g, 'id="tray-$1"').replace(/url\(#([^)]+)\)/g, 'url(#tray-$1)');
        if (PORTRAITS.has(value)) {
          const url = new URL(`../cauldron/previews/${value}.webp`, location.href).href, img = new Image();
          img.onload = () => { preview.innerHTML = ''; preview.style.backgroundImage = `url(${url})`; preview.classList.add('baked'); };
          img.src = url;
        }
        return { value, label, group, icon, preview, size: 0.68 };
      }),
      onPick: v => { h.pick(v); stage?.focus?.({ preventScroll: true }); },
    },
    actions: [{ verb: 'clear', label: 'Clear', key: 'C', onPress: () => h.clear() }],
    slider: { label: 'Heat', min: 0, max: 1, step: 0.01, value: HEAT0, onInput: v => h.heat(v) },
    reset: () => h.reset(),
    quality: true,
    keys: [['click', 'add an ingredient'], ['drag', 'stir the broth'], ['drag an ingredient', 'move it'], ['← →', 'stir the broth']],
    help: [['click', 'Add an ingredient'], ['click', 'Push an ingredient down'], ['drag', 'Stir the broth'], ['drag', 'Move an ingredient'],
      ['← →', 'Stir the broth'], ['T', 'Add an ingredient; hold for more'], ['C', 'Clear the bowl']],
  } });
}
