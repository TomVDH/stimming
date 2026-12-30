// 57: paint chart. Every toy is a swatch of its own ink, in the order of the colours. The one in hand shows its picture.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
const { toys, esc } = kit;
const hue = (id) => { const [l, c, h] = toys[id].accent.match(/oklch\(([\d.]+)%? ([\d.]+) ([\d.]+)/)?.slice(1).map(Number) ?? [1, 0, 0]; return c < 0.04 ? 400 + l : (h + 340) % 360; };
const byHue = (ids) => [...ids].sort((a, b) => hue(a) - hue(b));
const chip = (id) => `<a class="c35-chip" href="${kit.page(id)}" data-id="${id}"><img src="${kit.iconOf(id)}" alt="" draggable="false"><i style="background:${lt.inkOf(id)}"></i><b>${esc(toys[id].name)}</b></a>`;
export default lt.make('c35', 'Paint chart', {
  menu(root, signal, st) {
    let order = [];
    lt.menu(root, signal, st, { html: '<div class="lt-fix c35-wall" data-no-deal></div>', sel: '.c35-chip',
      step: (by, ids, id) => order[(order.indexOf(id) + by + order.length) % order.length],
      set(ids) {
        order = byHue(ids); const s = root.querySelector('.c35-wall'), low = kit.phone(), hole = low ? [5, 5] : ids.length > 30 ? [4, 4] : [3, 3];
        // The picture takes a hole in the chart, so the free cells count it.
        const c = low ? 5 : lt.cols(ids.length + hole[0] * hole[1], s.clientWidth, s.clientHeight, 0.92), r = Math.ceil((ids.length + hole[0] * hole[1]) / c);
        s.style.gridTemplate = `${low ? `repeat(5, minmax(0, 2.4fr)) repeat(${r - 5}, minmax(0, 1fr))` : `repeat(${r}, minmax(0, 1fr))`} / repeat(${c}, minmax(0, 1fr))`;
        s.innerHTML = `<div class="c35-hole" style="grid-area:1/1/span ${hole[1]}/span ${hole[0]}"><a class="mn-pic" data-movie></a><div class="mn-name"></div></div>${order.map(chip).join('')}`;
      },
      hold(id) { const h = root.querySelector('.c35-hole'); picture(h.firstChild, id); lt.named(h.lastChild, id, h.clientWidth * 0.94, kit.phone() ? 60 : 120); lt.mark1(root.querySelector('.c35-wall'), id); } });
  },
  annex(root, toy) { lt.annex(root, toy, { stage: `<i style="background:${lt.inkOf(toy)}"></i>${lt.shot(toy)}`, cap: 240, low: 84 }); },
  credits(root, signal) {
    lt.credits(root, signal, { cap: 170, show(stage, list, r) { const l = byHue(lt.all), c = lt.cols(l.length, stage.clientWidth, stage.clientHeight), lit = new Set(list); stage.style.gridTemplate = `repeat(${Math.ceil(l.length / c)}, minmax(0, 1fr)) / repeat(${c}, minmax(0, 1fr))`; if (!stage.firstChild) stage.innerHTML = l.map(chip).join(''); for (const a of stage.children) { a.classList.toggle('is-lit', !!r && lit.has(a.dataset.id)); a.classList.toggle('is-off', !!r && !lit.has(a.dataset.id)); } } });
  },
});
