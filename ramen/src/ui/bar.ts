// @ts-nocheck: initPage's bar options are plain JS in shared/stim.js.
// The bar: the Ingredients tray, Clear, the Heat slider and How to play.
// A copy of the cauldron's bar with the ramen's four picks.
import { initPage } from '../../../shared/stim.js';
import { pickIcon } from './picks.ts';

export const HEAT0 = 0.5;

// The four blockout ingredients; Any adds them in turn.
export const PICKS = [['mix', 'Any', ''], ['noodles', 'Noodles', 'Bowl'], ['egg', 'Egg', 'Bowl'], ['mushroom', 'Mushroom', 'Bowl'], ['moon', 'Moon pebble', 'Bowl']];

export function createBar(h: { clear(): void; reset(): void; pick(v: string): void; heat(v: number): void }) {
  const stage = document.getElementById('stage');
  return initPage({ id: 'ramen', bar: {
    choice: { label: 'Ingredients', display: 'tray', ribbon: true, value: 'mix',
      options: PICKS.map(([value, label, group]) => {
        const icon = pickIcon(value);
        // The tile holds the SVG until the cauldron's turning strip has loaded.
        const preview = document.createElement('span');
        preview.className = 'pot-portrait';
        preview.innerHTML = icon.replace(/\bid="([^"]+)"/g, 'id="tray-$1"').replace(/url\(#([^)]+)\)/g, 'url(#tray-$1)');
        if (value !== 'mix') {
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
