// 61: long column. An ordinary page that scrolls: the pictures stand in one tall column, and the name beside it keeps up.
import * as lt from './late.js'; import * as kit from './kit.js'; import { mod, next, title } from './mine.js';
const { toys } = kit;
export default lt.make('c39', 'Long column', {
  menu(root, signal, st) {
    let quiet = 0; const low = kit.phone();
    const m = lt.menu(root, signal, st, { html: '<div class="c39-page"><aside><div class="c39-name"></div><div class="c39-set"></div></aside><div class="c39-col"></div></div>', wheel: false, sel: null,
      set(ids) { const s = root.querySelector('.c39-set'); s.style.gridTemplateColumns = low ? '' : `repeat(${Math.max(7, lt.cols(ids.length, s.clientWidth, s.clientHeight))}, minmax(0, 1fr))`; s.innerHTML = ids.map((id) => lt.toy(id)).join(''); root.querySelector('.c39-col').innerHTML = ids.map((id) => `<a class="mn-pic" href="${kit.page(id)}" data-shot="${id}" aria-label="${kit.esc(toys[id].name)}"><img src="${kit.stillOf(id)}" alt="" loading="lazy" draggable="false"></a>`).join(''); },
      hold(id, by) { const n = root.querySelector('.c39-name'); n.innerHTML = title(toys[id].name, kit.nameParts(id)); kit.fitLine(n.firstChild, n.clientWidth, low ? 50 : 150); lt.mark1(root.querySelector('.c39-set'), id); for (const p of root.querySelectorAll('[data-shot]')) p.toggleAttribute('data-movie', p.dataset.shot === id); if (by !== 'read') to(id); } });
    function to(id) { const p = root.querySelector(`[data-shot="${id}"]`); quiet = performance.now() + 160; scrollTo(0, p.getBoundingClientRect().top + scrollY - (low ? root.querySelector('aside').offsetHeight : (innerHeight - 46 - p.offsetHeight) / 2)); }
    addEventListener('scroll', () => { if (performance.now() < quiet) return; const y = low ? innerHeight * 0.6 : innerHeight / 2, p = [...root.querySelectorAll('[data-shot]')].find((x) => x.getBoundingClientRect().bottom > y); if (p && p.dataset.shot !== m.id) m.go(p.dataset.shot, 'read'); }, { signal, passive: true });
    addEventListener('keydown', (e) => { const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); m.go(next(m.ids, m.id, by), by); } }, { signal });
    root.addEventListener('click', (e) => { const s = e.target.closest('.c39-set .mn-toy'); if (s && s.dataset.id !== m.id) { e.preventDefault(); m.go(s.dataset.id); } }, { signal });
    requestAnimationFrame(() => { if (!signal.aborted) to(m.id); });
  },
  annex(root, toy) { lt.annex(root, toy, { cap: 170 }); },
  credits(root, signal) { lt.credits(root, signal, { cap: 150, show(stage, list) { stage.innerHTML = list.map((id) => lt.shot(id, 'c39-tall')).join(''); } }); },
});
