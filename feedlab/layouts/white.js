// 49: white room. The flash stays on: a white page, dark type, and a dark box for the thing in hand.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture, title } from './mine.js';
export default lt.make('c27', 'White room', {
  menu(root, signal, st) {
    lt.menu(root, signal, st, { html: '<div class="lt-fix c27-body"><div class="c27-name"></div><a class="mn-pic" data-movie></a><div class="c27-set"></div></div>',
      set(ids) { const s = root.querySelector('.c27-set'); s.style.gridTemplateColumns = kit.phone() ? '' : `repeat(${Math.max(5, lt.cols(ids.length, s.clientWidth, s.clientHeight))}, minmax(0, 1fr))`; s.innerHTML = ids.map((id) => lt.toy(id)).join(''); },
      hold(id) { const n = root.querySelector('.c27-name'); n.innerHTML = title(kit.toys[id].name, kit.nameParts(id)); kit.fitLine(n.firstChild, n.clientWidth, kit.phone() ? 74 : innerHeight * 0.3); picture(root.querySelector('.mn-pic'), id); lt.mark1(root.querySelector('.c27-set'), id); } });
  },
  annex(root, toy) { lt.annex(root, toy, { cap: 300, low: 84 }); },
  credits(root, signal) { lt.credits(root, signal, { cap: 300, show: lt.fillWith() }); },
});
