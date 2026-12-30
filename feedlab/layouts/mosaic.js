// 55: mosaic. The toy fills the screen as large blocks of colour. One window shows it sharp.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
// Paints the toy in blocks of about `cell` px, live from the film.
function blocks(box, pic, signal, cell) {
  const c = document.createElement('canvas'); c.className = 'c33-blocks'; c.setAttribute('aria-hidden', 'true'); box.prepend(c);
  const W = box.clientWidth, H = box.clientHeight; c.width = Math.ceil(W / cell); c.height = Math.ceil(H / cell); Object.assign(c.style, { width: `${c.width * cell}px`, height: `${c.height * cell}px` });
  const g = c.getContext('2d'), small = document.createElement('canvas'), s = small.getContext('2d'); g.imageSmoothingQuality = s.imageSmoothingQuality = 'high';
  const paint = (from, w, h) => { small.width = c.width * 4; small.height = c.height * 4; const k = Math.max(small.width / w, small.height / h); s.drawImage(from, (small.width - w * k) / 2, (small.height - h * k) / 2, w * k, h * k); g.drawImage(small, 0, 0, c.width, c.height); };
  kit.alsoFilm((film) => { if (pic.contains(film)) paint(film, film.width, film.height); }, signal);
  return (id) => { picture(pic, id); const img = pic.firstChild; if (kit.calm() || !c.dataset.on) kit.picOf(kit.stillOf(id)).then((i) => { if (img.isConnected && (kit.calm() || !c.dataset.on)) { c.dataset.on = 1; paint(i, i.width, i.height); } }); };
}
export default lt.make('c33', 'Mosaic', {
  menu(root, signal, st) {
    let show = null; const low = kit.phone(), cell = low ? 39 : Math.round(innerWidth / 24);
    root.style.setProperty('--b', `${cell}px`); root.classList.add('lt-full');
    lt.menu(root, signal, st, { html: '<div class="c33-body"><a class="mn-pic" data-movie></a><div class="mn-name"></div><div class="c33-set"></div></div>',
      set(ids) { const s = root.querySelector('.c33-set'), n = low ? 0 : Math.max(5, Math.ceil(ids.length / Math.floor((innerHeight - 46) / cell - 2.2))); s.style.setProperty('--n', n || ''); s.innerHTML = ids.map((id) => lt.toy(id)).join(''); },
      hold(id) { const b = root.querySelector('.c33-body'); show ??= blocks(b, b.querySelector('.mn-pic'), signal, cell); show(id); const n = b.querySelector('.mn-name'); lt.named(n, id, low ? innerWidth * 0.86 : cell * 13, low ? 60 : 150); lt.mark1(b.querySelector('.c33-set'), id); } });
  },
  annex(root, toy, signal) { root.style.setProperty('--b', `${kit.phone() ? 39 : Math.round(innerWidth / 24)}px`); lt.annex(root, toy, { cap: 170 }); const s = root.querySelector('.lt-stage'); blocks(s, s.querySelector('.mn-pic'), signal, kit.phone() ? 39 : Math.round(innerWidth / 24))(toy); },
  credits(root, signal) {
    lt.credits(root, signal, { cap: 150, async show(stage, list, r) { const c = lt.cols(lt.all.length, stage.clientWidth, stage.clientHeight), lit = new Set(r ? list : []); stage.style.gridTemplateColumns = `repeat(${c}, minmax(0, 1fr))`;
      if (!stage.firstChild) stage.innerHTML = lt.all.map((id) => `<a class="c33-one" href="${kit.page(id)}" data-id="${id}" aria-label="${kit.esc(kit.toys[id].name)}"><canvas width="1" height="1"></canvas><img src="${kit.stillOf(id)}" alt="" draggable="false"></a>`).join('');
      for (const a of stage.children) { a.classList.toggle('is-lit', lit.has(a.dataset.id)); const v = a.firstChild; if (!v.dataset.on) { v.dataset.on = 1; kit.picOf(kit.stillOf(a.dataset.id)).then((i) => { const g = v.getContext('2d'); v.width = v.height = 3; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 3, 3); }, () => {}); } } } });
  },
});
