// 58: posters. Each toy is a two-ink print: its own ink as the paper, its picture in black.
import * as lt from './late.js'; import * as kit from './kit.js'; import { next } from './mine.js';
const { toys, esc } = kit;
const print = (id, cls = '', sub = true) => `<a class="c36-print ${cls}" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}" style="background:${lt.inkOf(id)}"><span class="c36-ink"><img src="${kit.stillOf(id)}" alt="" draggable="false"></span><span class="c36-name"><b>${esc(toys[id].name)}</b>${sub ? `<i>${esc(toys[id].tag)}</i>` : ''}</span></a>`;
const fitAll = (box) => { for (const b of box.querySelectorAll('.c36-name b')) kit.fitLine(b, b.parentElement.clientWidth, 150); };
export default lt.make('c36', 'Posters', {
  menu(root, signal, st) {
    let last = 0;
    const m = lt.menu(root, signal, st, { html: '<div class="lt-fix c36-body"><div class="c36-row" data-no-deal></div><div class="lt-row c36-set"></div></div>',
      // Large fields of ink change at most three times in a second.
      step(by, ids, id) { const t = performance.now(); if (t - last < 340) return null; last = t; return next(ids, id, by); },
      set(ids) { root.querySelector('.c36-set').innerHTML = ids.map((id) => lt.toy(id)).join(''); },
      hold(id, by, ids) { const r = root.querySelector('.c36-row'), n = kit.phone() ? 1 : 2, l = []; for (let i = -n; i <= n; i++) l.push(print(next(ids, id, i), i ? '' : 'is-held', !i)); r.innerHTML = l.join(''); r.querySelector('.is-held').dataset.movie = ''; fitAll(r); lt.mark1(root.querySelector('.c36-set'), id); if (by) kit.play(170, (k) => { r.style.transform = k === 1 ? '' : `translateX(${Math.sign(by) * (1 - k) ** 2 * 20}%)`; }, signal); } , sel: '.c36-set .mn-toy' });
    root.addEventListener('click', (e) => { const p = e.target.closest('.c36-print:not(.is-held)'); if (p) { e.preventDefault(); m.go(p.dataset.id); } }, { signal });
  },
  annex(root, toy) { lt.annex(root, toy, { stage: print(toy, 'is-held') }); root.querySelector('.lt-name .ly-title').className = 'c36-hid'; root.querySelector('.c36-name b').classList.add('ly-title'); fitAll(root); },
  credits(root, signal) { lt.credits(root, signal, { cap: 170, show(stage, list) { const n = kit.phone() ? 4 : 7; stage.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`; stage.innerHTML = list.slice(0, n).map((id) => print(id, '', false)).join(''); fitAll(stage); } }); },
});
