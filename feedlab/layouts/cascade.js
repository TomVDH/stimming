// 59: cascade. The toys lie over each other as square sheets, each one step down and right. The front one plays.
import * as lt from './late.js'; import * as kit from './kit.js'; import { mod } from './mine.js';
const { toys, esc } = kit;
const sheet = (id, i, n, cls = '') => `<a class="c37-sheet ${cls}" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}" style="--i:${i};--n:${n}"><span class="c37-tab"><img src="${kit.iconOf(id)}" alt="" draggable="false"><b>${esc(toys[id].name)}</b></span><img class="c37-pic" src="${kit.stillOf(id)}" alt="" draggable="false"></a>`;
export default lt.make('c37', 'Cascade', {
  menu(root, signal, st) {
    const n = kit.phone() ? 8 : 12;
    const m = lt.menu(root, signal, st, { html: '<div class="lt-fix c37-pile" data-no-deal></div>', sel: null, touch: 'y',
      hold(id, by, ids) {
        const at = ids.indexOf(id), l = Array.from({ length: Math.min(n, ids.length) }, (_, i) => ids[mod(at + i, ids.length)]).reverse(), box = root.querySelector('.c37-pile'), old = new Map([...box.querySelectorAll('.c37-sheet')].map((s) => [s.dataset.id, s]));
        // A sheet that stays keeps its element, so only the new one loads.
        box.replaceChildren(...l.map((x, i) => { let s = old.get(x); if (!s) { const t = document.createElement('template'); t.innerHTML = sheet(x, i, l.length); s = t.content.firstChild; if (by) s.classList.add('is-new'); } s.style.setProperty('--i', i); s.style.setProperty('--n', l.length); s.classList.toggle('is-held', x === id); return s; }));
        box.insertAdjacentHTML('beforeend', '<div class="mn-name"></div>'); lt.named(box.lastChild, id, box.lastElementChild.previousElementSibling.clientWidth * 1.02, kit.phone() ? 56 : 130);
      } });
    root.addEventListener('click', (e) => { const s = e.target.closest('.c37-sheet:not(.is-held)'); if (s) { e.preventDefault(); m.go(s.dataset.id, 0); } }, { signal });
  },
  annex(root, toy) { lt.annex(root, toy, { stage: Array.from({ length: 6 }, (_, i) => `<a class="mn-pic c37-same" style="--i:${i}" ${i === 5 ? 'data-movie' : ''}><img src="${kit.stillOf(toy)}" alt=""></a>`).join(''), cap: 170 }); },
  credits(root, signal) { lt.credits(root, signal, { cap: 150, show(stage, list) { const l = list.slice(0, 14).reverse(); stage.innerHTML = l.map((id, i) => sheet(id, i, l.length)).join(''); } }); },
});
