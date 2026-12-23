// Film and Lens share this browser. Browsing never changes the picture.
import { COAT_NAMES, LENS_NAMES, SPIKE_NAMES } from '../shared/lens-fx.js';
import { COLUMNS, LAMP_X, ORIGINALS, PROFILES, TOYS, RAYS, STYLES, SAMPLES, amounts, toggleFlare, rayPick, stylePick, sameStyle } from './flarelooks.js';

const books = [
  ['Styles', 'The whole flare. Optical profiles also set the glass, aperture and coating for the camera.', { 'Optical profiles': PROFILES, ...ORIGINALS }],
  ['From toys', 'Flares from the toys, grouped by light. A study adapts a custom shader.', TOYS],
  ['Rays only', 'Diffraction spikes are the rays coming out of the light. Change just their pattern.', null],
];
const series = ['Optical profiles', Object.keys(TOYS)[0]];
let book = 0, expanded = true;
const rows = Math.ceil(SAMPLES.length / COLUMNS);

export function flareGallery({ v, set, id, go, el, word, seg, line, choice, tips }) {
  const host = el('section', { className: 'flare-gallery' });
  host.setAttribute('aria-label', 'Lens flare gallery');
  const button = (n, lit, act, tip, key = n) => {
    const b = word(n, lit, act, tip);
    b.dataset.f = `gallery ${key}`;
    return b;
  };
  const render = () => {
    const focus = document.activeElement?.dataset.f;
    const on = amounts.some(k => v[k] > 0);
    const toggle = () => set(toggleFlare(v));
    const name = el('output');
    const fold = button('Flare gallery', null, () => { expanded = !expanded; render(); },
      'A style changes the whole flare. Rays only changes its diffraction spikes.');
    fold.setAttribute('aria-expanded', String(expanded));
    fold.append(el('i', { className: 'sg-caret' }));
    const power = button(on ? 'Off' : 'On', null, toggle, on ? 'Turn off this flare. Keep its settings.' : 'Restore the flare.', 'power');
    const top = el('div', { className: 'flare-head' }, fold, name, power);
    host.replaceChildren(top);
    const grid = el('div', { className: 'flare-grid' });
    // The glass belongs to the camera, never to an individual lamp.
    const pages = v.sel && book === 0 ? ORIGINALS : books[book][2], rays = !pages;
    const page = pages && (series[book] in pages ? series[book] : Object.keys(pages)[0]);
    const list = rays ? RAYS : pages[page];
    if (expanded) {
      const tabs = seg(books.map(([n, tip], i) => button(n, i === book, () => { book = i; render(); }, tip)));
      tabs.setAttribute('aria-label', 'Flare collection');
      host.append(tabs);
      if (pages) {
        const choices = Object.keys(pages).map(k => [k, k]);
        host.append(choice('Flare series', [{ list: choices }], page, k => { series[book] = k; render(); }, () => v.sel ? 'Select All to load a camera profile.' : 'Optical profiles load the glass and the flare together.'));
      } else {
        host.append(el('div', { className: 'flare-rays', textContent: 'Diffraction spikes', title: books[2][1] }));
        grid.classList.add('rays');
      }
      list.forEach((s, i) => {
        const choose = () => set(rays ? rayPick(v, i) : stylePick(s));
        const tile = button(s.name, false, choose, rays ? (tips[i - 1] ?? 'Remove the rays. Keep the rest of the flare.') : s.tip, `sample ${i}`);
        const p = SAMPLES.indexOf(s), image = el('i', { className: 'flare-image' });
        // Crop the ray tiles around the lamp. Styles show the full frame.
        const width = rays ? 0.5 : 1, left = p % COLUMNS + (rays ? LAMP_X - width / 2 : 0);
        image.style.backgroundSize = `${COLUMNS * 100 / width}% ${rows * 100}%`;
        image.style.backgroundPosition = `${100 * left / (COLUMNS - width)}% ${100 * Math.floor(p / COLUMNS) / (rows - 1)}%`;
        image.prepend(el('span', { className: 'flare-tick', textContent: '✓', ariaHidden: 'true' }));
        tile.prepend(image);
        if (s.glass) tile.append(el('small', { textContent: `${LENS_NAMES[s.glass.lens]} · ${s.glass.coat ? COAT_NAMES[s.glass.coat] : 'Bare'}` }));
        if (s.light) tile.append(el('small', { textContent: s.light + (s.study ? ' · study' : '') }));
        grid.append(tile);
      });
      host.append(grid);
    }
    const link = button(id === 'film' ? 'Tune in Lens ›' : 'View in Film ›', null, () => id === 'film' ? go('lens', 'Lens flare') : go('film'),
      'Carry the same flare and light settings to the other card.');
    const pattern = el('span', { title: books[2][1] });
    if (expanded) host.append(el('div', { className: 'flare-foot' }, pattern, link));
    const refresh = () => {
      const live = amounts.some(k => v[k] > 0);
      if (live !== on) { render(); return; }
      const active = live && STYLES.find(s => sameStyle(v, s));
      const ray = v.star ? (v.flare === 4 ? 6 : v.spikes) + 1 : 0;
      const edited = active && (active.values.star !== v.star || active.values.spikes !== v.spikes);
      name.textContent = !live ? 'Off' : active ? (active.light || active.name) + (edited ? ' *' : '') : 'Custom';
      name.title = edited ? `${active.name} with custom diffraction spikes.` : active?.tip || '';
      pattern.textContent = `Rays: ${ray ? SPIKE_NAMES[ray - 1] : 'None'}`;
      Array.from(grid.children).forEach((b, i) => b.setAttribute('aria-pressed', String(rays ? i === ray : list[i] === active)));
    };
    update = refresh;
    refresh();
    if (focus) host.querySelector(`[data-f="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  };
  let update;
  render();
  const source = line('Flare source', 'Scene lights use the selected style. Highlights traces every bright part of the picture through the lens.',
    seg([button('Lights', !!v.flare, () => { if (!v.flare) set({ flare: v.namedModel || 1 }); }, 'Lights placed in the scene, including the terrace lamp.'),
      button('Highlights', !v.flare, () => { if (v.flare) set({ namedModel: v.flare, flare: 0 }); }, 'Use the traced lens on every highlight. Picking a style returns to scene lights.')]));
  return { rows: v.sel ? [host] : [source, host], update: () => update() };
}
