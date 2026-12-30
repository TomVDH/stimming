// 50: object. The live icon itself, as large as the screen allows. A drawing stays sharp at every size.
import * as lt from './late.js'; import * as kit from './kit.js'; import { next } from './mine.js';
const big = (id, cls) => `<a class="c28-obj ${cls}" href="${kit.page(id)}" data-id="${id}" aria-label="${kit.esc(kit.toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;
export default lt.make('c28', 'Object', {
  menu(root, signal, st) {
    const m = lt.menu(root, signal, st, { html: '<div class="lt-fix"><div class="c28-three" data-no-deal></div><div class="mn-name"></div><div class="lt-row c28-set"></div></div>',
      set(ids) { const s = root.querySelector('.c28-set'); s.style.gridTemplateRows = `repeat(${ids.length > 40 ? 2 : 1}, auto)`; s.innerHTML = ids.map((id) => lt.toy(id)).join(''); },
      hold(id, by, ids) { root.querySelector('.c28-three').innerHTML = big(next(ids, id, -1), 'is-side') + big(id, 'is-held') + big(next(ids, id, 1), 'is-side is-next'); const n = root.querySelector('.mn-name'); lt.named(n, id, n.parentElement.clientWidth * (kit.phone() ? 0.9 : 0.42), kit.phone() ? 64 : 150); lt.mark1(root.querySelector('.c28-set'), id); } });
    root.addEventListener('click', (e) => { const s = e.target.closest('.is-side'); if (s) { e.preventDefault(); m.go(s.dataset.id); } }, { signal });
  },
  annex(root, toy) { lt.annex(root, toy, { stage: big(toy, 'is-held'), cap: 170 }); },
  credits(root, signal) { lt.credits(root, signal, { show: lt.fillWith((id) => big(id, '')), cap: 130 }); },
});
