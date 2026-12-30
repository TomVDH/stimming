// 54: shelves. Each series is one shelf, and its toys stand on the line. The open shelf is deep.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
const { series, esc } = kit;
export default lt.make('c32', 'Shelves', {
  menu(root, signal, st) {
    let ids0 = [];
    const m = lt.menu(root, signal, st, { html: '<div class="lt-fix c32-case"></div>', sel: '.c32-shelf.is-open .mn-toy', touch: 'y',
      set(ids) { ids0 = ids; root.querySelector('.c32-case').innerHTML = [...new Set(ids.map(kit.homeOf))].map((k) => { const l = ids.filter((id) => kit.homeOf(id) === k); return `<section class="c32-shelf" data-key="${k}" style="--c:${series[k].color}"><button type="button" class="c32-key" data-open="${l[0]}"><b>${esc(series[k].name)}</b></button><a class="mn-pic"></a><div class="mn-name"></div><div class="c32-set">${l.map((id) => lt.toy(id)).join('')}</div></section>`; }).join(''); },
      hold(id) {
        const k = kit.homeOf(id); let open;
        for (const s of root.querySelectorAll('.c32-shelf')) { const on = s.dataset.key === k; if (on !== s.classList.contains('is-open')) { s.classList.toggle('is-open', on); if (!on) { s.querySelector('.mn-pic').replaceChildren(); s.querySelector('.mn-name').replaceChildren(); } } if (on) open = s; }
        const pic = open.querySelector('.mn-pic'); pic.dataset.movie = ''; picture(pic, id); lt.named(open.querySelector('.mn-name'), id, pic.clientWidth * 1.1, kit.phone() ? 54 : 110);
        for (const t of root.querySelectorAll('.mn-toy')) t.classList.toggle('is-held', t.dataset.id === id);
        // Large when the shelf holds few.
        const set = open.querySelector('.c32-set'), n = set.children.length; set.style.setProperty('--n', kit.phone() ? '' : lt.cols(n, set.clientWidth, set.clientHeight));
      } });
    // A closed shelf opens on a press, so nothing moves under a passing pointer.
    root.addEventListener('click', (e) => { const s = e.target.closest('.c32-shelf:not(.is-open)'); if (!s) return; e.preventDefault(); m.go(e.target.closest('.mn-toy')?.dataset.id ?? s.querySelector('[data-open]').dataset.open); }, { signal });
  },
  annex(root, toy, signal) {
    lt.annex(root, toy, { cap: 190, part: (p, i) => `<section class="ly-part c32-part${i ? '' : ' is-open'}" data-part="${p.key}"><button type="button" class="c32-key"><b>${p.head}</b></button><div class="c32-in">${p.html}</div></section>` });
    root.addEventListener('click', (e) => { const b = e.target.closest('.c32-key'); if (b) { const p = b.parentElement, on = p.classList.contains('is-open'); for (const s of root.querySelectorAll('.c32-part')) s.classList.toggle('is-open', s === p && !on); } }, { signal });
  },
  credits(root, signal) {
    lt.credits(root, signal, { cap: 170, list: (k, i) => `<section class="ly-kind c32-part${i ? '' : ' is-open'}"><button type="button" class="c32-key"><b>${esc(k.head)}</b></button><div class="c32-in">${k.rows.map((r, j) => kit.sourceRow(r, `${i}.${j}`)).join('')}</div></section>`, show: lt.fillWith() });
    root.addEventListener('click', (e) => { const b = e.target.closest('.c32-key'); if (b) b.parentElement.classList.toggle('is-open'); }, { signal });
  },
});
