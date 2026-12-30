// 56: through the name. The name fills the screen and the toy plays inside its letters.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
const { toys, esc } = kit;
// Short words share a line. A long word breaks in two.
const lines = (s, max) => { const out = []; for (const w of s.split(' ').flatMap((x) => x.length > max ? [x.slice(0, Math.ceil(x.length / 2)), x.slice(Math.ceil(x.length / 2))] : [x])) { const l = out.at(-1); if (l && (l + w).length < max) out[out.length - 1] = `${l} ${w}`; else out.push(w); } return out; };
function knock(box, id, text, long) {
  box.innerHTML = `<div class="c34-cut"><a class="mn-pic" data-movie></a><u></u><h1 class="ly-title">${lines(text, long ?? (kit.phone() ? 6 : 9)).map((l) => `<span>${esc(l)}</span>`).join('')}</h1><i></i></div>`;
  if (id) picture(box.querySelector('.mn-pic'), id);
  const cut = box.firstChild, W = cut.clientWidth, spans = [...box.querySelectorAll('.ly-title span')], size = spans.map((s) => 100 * W / s.offsetWidth), room = cut.clientHeight * 0.93 / 0.8, sum = size.reduce((a, b) => a + b), k = Math.min(1, room / sum);
  // Every line is as wide as the box, or all shrink by one factor.
  spans.forEach((s, i) => { s.style.fontSize = `${Math.floor(size[i] * k)}px`; });
}
export default lt.make('c34', 'Through the name', {
  menu(root, signal, st) {
    lt.menu(root, signal, st, { html: '<div class="lt-fix c34-body"><div class="c34-box"></div><div class="c34-foot"><p class="c34-line"></p><div class="lt-row c34-set"></div></div></div>',
      set(ids) { const s = root.querySelector('.c34-set'); s.style.gridTemplateRows = `repeat(${ids.length > 40 ? 2 : 1}, 44px)`; s.innerHTML = ids.map((id) => lt.toy(id)).join(''); },
      hold(id) { knock(root.querySelector('.c34-box'), id, toys[id].name); root.querySelector('.c34-line').innerHTML = kit.nameParts(id).replace('<br>', ' '); lt.mark1(root.querySelector('.c34-set'), id); } });
  },
  annex(root, toy) { lt.annex(root, toy, { stage: '' }); root.querySelector('.lt-name .ly-title').remove(); knock(root.querySelector('.lt-stage'), toy, toys[toy].name); },
  credits(root, signal) {
    lt.credits(root, signal, { show(stage, list) { if (!stage.firstChild) { root.querySelector('.lt-name .ly-title').remove(); knock(stage, list[0], 'Attributions', 99); const p = stage.querySelector('.mn-pic'); p.className = 'c34-many'; delete p.dataset.movie; } const p = stage.querySelector('.c34-many'); p.removeAttribute('href'); const l = list.slice(0, 24); p.style.gridTemplateColumns = `repeat(${l.length}, minmax(0, 1fr))`; p.innerHTML = l.map((id) => `<img src="${kit.stillOf(id)}" alt="">`).join(''); } });
  },
});
