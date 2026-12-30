// 62: one at a time. An almost empty page: the picture at its own size, so it is sharp, and one square per toy.
import * as lt from './late.js'; import * as kit from './kit.js'; import { next } from './mine.js';
const { toys, series, esc } = kit;
const dot = (id) => `<a class="c40-dot" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}" style="--c:${series[kit.homeOf(id)].color}"><i></i></a>`;
export default lt.make('c40', 'One at a time', {
  menu(root, signal, st) {
    const m = lt.menu(root, signal, st, { html: '<div class="lt-fix c40-body"><div class="c40-mid"></div><div class="c40-dots"></div></div>', sel: '.c40-dot',
      set(ids) { root.querySelector('.c40-dots').innerHTML = ids.map(dot).join(''); },
      hold(id, by, ids) { const side = (n, c) => lt.toy(next(ids, id, n), `mn-toy c40-side ${c}`), mid = root.querySelector('.c40-mid'); mid.innerHTML = `${side(-1, '')}<figure>${lt.shot(id, 'mn-pic is-held')}<figcaption class="mn-name"></figcaption></figure>${side(1, 'is-next')}`; mid.querySelector('.mn-pic').dataset.movie = ''; mid.dataset.noDeal = ''; lt.named(mid.querySelector('figcaption'), id, mid.querySelector('figure').clientWidth, 60); lt.mark1(root.querySelector('.c40-dots'), id); } });
    root.addEventListener('click', (e) => { const s = e.target.closest('.c40-side'); if (s) { e.preventDefault(); m.go(s.dataset.id); } }, { signal });
  },
  annex(root, toy) { lt.annex(root, toy, { cap: 60, low: 46 }); },
  credits(root, signal) { lt.credits(root, signal, { cap: 60, low: 46, show(stage, list, r) { if (!stage.firstChild) stage.innerHTML = lt.all.map(dot).join(''); const lit = new Set(r ? list : []); for (const d of stage.children) d.classList.toggle('is-lit', lit.has(d.dataset.id)); } }); },
});
