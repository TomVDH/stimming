// 63: blocks. Each series is one flat block in its own colour, as large as its number of toys. The toys stand in it.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
const { series, esc } = kit;
// Splits a box into boxes with areas in the ratio of the counts, cut over the long side each time.
function cut(list, x, y, w, h, out = []) {
  if (list.length === 1) { out.push([list[0][0], x, y, w, h]); return out; }
  const sum = list.reduce((a, b) => a + b[1], 0); let a = 0, i = 0; while (i < list.length - 1 && (i === 0 || a + list[i][1] / 2 < sum / 2)) a += list[i++][1];
  const k = a / sum, one = list.slice(0, i), two = list.slice(i);
  if (w > h) { cut(one, x, y, w * k, h, out); cut(two, x + w * k, y, w * (1 - k), h, out); } else { cut(one, x, y, w, h * k, out); cut(two, x, y + h * k, w, h * (1 - k), out); }
  return out;
}
const fillBox = (box, n, W, H) => { const c = lt.cols(n, W, H); box.style.gridTemplate = `repeat(${Math.ceil(n / c)}, minmax(0, 1fr)) / repeat(${c}, minmax(0, 1fr))`; };
function draw(box, ids, hole) {
  const keys = [...new Set(ids.map(kit.homeOf))], W = box.clientWidth, H = box.clientHeight, of = (k) => ids.filter((id) => kit.homeOf(id) === k);
  // A block of one toy still has room for its icon.
  const list = keys.map((k) => [k, Math.max(of(k).length, 2.4)]); if (hole) list.unshift(['', list.reduce((a, b) => a + b[1], 0) * hole / (1 - hole)]);
  box.innerHTML = cut(list, 0, 0, W, H).map(([k, x, y, w, h]) => `<section class="c41-block" style="left:${x}px;top:${y}px;width:${w - 5}px;height:${h - 5}px;${k ? `background:${series[k].color}` : ''}">${k ? `<h2>${esc(series[k].name)}</h2><div data-n="${of(k).length}">${of(k).map((id) => lt.toy(id)).join('')}</div>` : '<a class="mn-pic" data-movie></a><div class="mn-name"></div>'}</section>`).join('');
  for (const d of box.querySelectorAll('[data-n]')) fillBox(d, +d.dataset.n, d.clientWidth, d.clientHeight);
}
export default lt.make('c41', 'Blocks', {
  menu(root, signal, st) {
    lt.menu(root, signal, st, { html: '<div class="lt-fix"><div class="c41-map"></div></div>',
      set(ids) { draw(root.querySelector('.c41-map'), ids, 0.34); },
      hold(id) { const p = root.querySelector('.mn-pic'), n = root.querySelector('.mn-name'); picture(p, id); lt.named(n, id, p.clientWidth * 0.96, kit.phone() ? 60 : 130); lt.mark1(root.querySelector('.c41-map'), id); } });
  },
  annex(root, toy) { const inks = Object.values(series).map((s) => s.color), at = Object.keys(series).indexOf(kit.homeOf(toy)); lt.annex(root, toy, { cap: 150, part: (p, i) => kit.partHtml(p).replace('<section', `<section style="background:${inks[(at + i) % inks.length]}"`) }); root.querySelector('.lt-head').style.background = inks[at]; },
  credits(root, signal) { lt.credits(root, signal, { cap: 130, show(stage, list, r) { if (!stage.firstChild) { stage.innerHTML = '<div class="c41-map"></div>'; draw(stage.firstChild, lt.all, 0); } const lit = new Set(list); for (const t of stage.querySelectorAll('.mn-toy')) { t.classList.toggle('is-lit', !!r && lit.has(t.dataset.id)); t.classList.toggle('is-off', !!r && !lit.has(t.dataset.id)); } } }); },
});
