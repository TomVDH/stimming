// 52: echo. One loop in twelve boxes, each some frames behind the last. A new toy runs through them in turn.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
const LAG = 5;
// Fills `box` with n boxes. The first is the film itself; the others play it later.
function echo(box, n, signal) {
  box.innerHTML = `<div class="c30-cells"><a class="mn-pic" data-movie></a>${'<canvas aria-hidden="true"></canvas>'.repeat(n - 1)}</div>`;
  const pic = box.querySelector('.mn-pic'), cells = [...box.querySelectorAll('canvas')], tape = []; let head = 0, end = 0;
  const size = (c) => { const W = 400, H = Math.round(W * pic.clientHeight / Math.max(1, pic.clientWidth)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } return c; };
  const copy = (c, from) => { size(c); c.getContext('2d').drawImage(from, 0, 0, c.width, c.height); };
  // When the film stops, every box takes its last frame.
  const settle = () => { const last = tape[(head - 1 + tape.length) % tape.length]; if (last) cells.forEach((c) => copy(c, last)); };
  kit.alsoFilm((film) => {
    if (!pic.contains(film)) return; const room = (n - 1) * LAG + 1; tape[head] ??= document.createElement('canvas'); copy(tape[head], film); head = (head + 1) % room;
    cells.forEach((c, i) => { const f = tape[(head - 1 - (i + 1) * LAG + room * 2) % room]; if (f) copy(c, f); });
    clearTimeout(end); end = setTimeout(settle, 700);
  }, signal);
  signal.addEventListener('abort', () => clearTimeout(end), { once: true });
  return { pic, show(id) { picture(pic, id); const img = pic.firstChild, first = !tape.length; if (first || kit.calm()) kit.picOf(kit.stillOf(id)).then((i) => { if (!img.isConnected || (!kit.calm() && tape.length)) return; for (const c of cells) { size(c); const k = Math.max(c.width / i.width, c.height / i.height); c.getContext('2d').drawImage(i, (c.width - i.width * k) / 2, (c.height - i.height * k) / 2, i.width * k, i.height * k); } }); } };
}
export default lt.make('c30', 'Echo', {
  menu(root, signal, st) {
    let e = null;
    lt.menu(root, signal, st, { html: '<div class="lt-fix c30-body"><div class="c30-box"></div><div class="mn-name"></div><div class="c30-set"></div></div>',
      set(ids) { const s = root.querySelector('.c30-set'); s.innerHTML = ids.map((id) => lt.toy(id)).join(''); },
      hold(id) { e ??= echo(root.querySelector('.c30-box'), 12, signal); e.show(id); const n = root.querySelector('.mn-name'); lt.named(n, id, root.querySelector('.c30-box').clientWidth * (kit.phone() ? 0.92 : 0.7), kit.phone() ? 62 : 190); lt.mark1(root.querySelector('.c30-set'), id); } });
  },
  annex(root, toy, signal) { lt.annex(root, toy, { stage: '', cap: 190 }); echo(root.querySelector('.lt-stage'), kit.phone() ? 6 : 12, signal).show(toy); },
  credits(root, signal) { lt.credits(root, signal, { cap: 170, show(stage, list) { const n = kit.phone() ? 12 : 24; stage.innerHTML = Array.from({ length: n }, (_, i) => lt.shot(list[i % Math.min(list.length, n)], 'c30-shot')).join(''); } }); },
});
