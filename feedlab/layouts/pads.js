// 16: pads. The moving picture lights a wall of square pads, and each pad is a toy.
import * as kit from './kit.js';
import { fresh, top, fill, listOf, onControls, onStep, onPoint, name, title, picture, next, inOrder, REST } from './mine.js';
const { toys, esc, mark, foot } = kit;
const st = fresh();
const GAP = 7;

// The grid with near square pads and the fewest blank ones. The picture takes p by q pads.
function plan(n, W, H, low) {
  if (low) { const c = 6, s = (W - 8 + GAP) / c; return { c, r: Math.ceil(n / c) + 5, p: 6, q: 5, x: 0, y: 0, s, t: s }; }
  let best = null;
  for (let c = 6; c <= 16; c++) for (let r = 4; r <= 9; r++) { const s = (W + GAP) / c, t = (H + GAP) / r, p = Math.round(460 / s), q = Math.round(460 / t), left = c * r - p * q - n; if (left < 0) continue; const bad = Math.abs(Math.log(s / t)) * 5 + left * 0.12; if (!best || bad < best.bad) best = { c, r, p, q, s, t, bad }; }
  return { ...best, x: best.c - best.p, y: Math.floor((best.r - best.q) / 2) };
}
function menu(root, signal) {
  const low = kit.phone();
  root.innerHTML = `${top()}<div class="c16-wall"><canvas aria-hidden="true"></canvas><nav class="c16-pads"></nav><div class="c16-win"><a class="mn-pic"></a><div class="mn-name"></div></div></div>`;
  const wall = root.querySelector('.c16-wall'), pads = root.querySelector('.c16-pads'), light = wall.firstChild, win = root.querySelector('.c16-win'), pic = win.firstChild, say = win.lastChild, g = light.getContext('2d'), tiny = document.createElement('canvas'), tg = tiny.getContext('2d', { willReadFrequently: false });
  let ids, G, wave = null, spots = [], shown = '';
  // One pixel of the picture lights one pad. A press sends a ring of light over the wall.
  const paint = (src) => {
    if (!G) return;
    if (src) { const iw = src.width, ih = src.height, k = Math.max(G.c / iw, G.r / ih); tg.imageSmoothingQuality = 'high'; tg.drawImage(src, (G.c - iw * k) / 2, (G.r - ih * k) / 2, iw * k, ih * k); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, light.width, light.height); g.imageSmoothingEnabled = false;
    for (const [x, y] of spots) { let a = 0.4; if (wave) { const d = Math.max(Math.abs(x - wave.x), Math.abs(y - wave.y)) - wave.t; if (d <= 0 && d > -1.6) a = 1; } g.globalAlpha = a; g.drawImage(tiny, x, y, 1, 1, x * G.s, y * G.t, G.s - GAP, G.t - GAP); }
  };
  kit.alsoFilm((frame) => paint(frame), signal);
  const hold = (id, press = true) => {
    st.at[st.side] = id; let el; for (const p of pads.children) { const on = p.dataset.id === id; p.classList.toggle('is-held', on); if (on) el = p; }
    picture(pic, id); say.innerHTML = name(id); kit.fitLine(say.firstChild, low ? innerWidth - 24 : G.p * G.s * 1.16, low ? 46 : 124);
    const src = kit.stillOf(shown = id); kit.picOf(src).then((im) => { if (shown === id && !signal.aborted) paint(im); }, () => {});
    if (press) { const x = +el.dataset.x, y = +el.dataset.y; kit.play(420, (k) => { wave = k === 1 ? null : { x, y, t: k * 11 }; paint(); }, signal); }
  };
  const deal = () => {
    ids = listOf(st); fill(root, st); const W = wall.clientWidth, H = innerHeight - 46 - wall.offsetTop - 8; G = plan(ids.length, W, H, low);
    wall.style.height = `${G.r * G.t - GAP}px`; light.width = W; light.height = Math.round(G.r * G.t); tiny.width = G.c; tiny.height = G.r; spots = []; const free = [];
    for (let y = 0; y < G.r; y++) for (let x = 0; x < G.c; x++) if (!(x >= G.x && x < G.x + G.p && y >= G.y && y < G.y + G.q)) { spots.push([x, y]); free.push([x, y]); }
    win.style.cssText = low ? `height:${G.q * G.t - GAP}px` : `left:${G.x * G.s}px;top:${G.y * G.t}px;width:${G.p * G.s - GAP}px;height:${G.q * G.t - GAP}px`;
    pads.innerHTML = ids.map((id, i) => { const [x, y] = free[i]; return `<a class="c16-pad mn-toy" href="${kit.page(id)}" data-id="${id}" data-x="${x}" data-y="${y}" aria-label="${esc(toys[id].name)}" style="left:${(x * G.s).toFixed(1)}px;top:${(y * G.t).toFixed(1)}px;width:${(G.s - GAP).toFixed(1)}px;height:${(G.t - GAP).toFixed(1)}px"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`; }).join('');
    hold(st.at[st.side], false);
  };
  deal(); onControls(root, st, signal, deal);
  if (!low) onStep(root, signal, (by) => hold(next(ids, st.at[st.side], by)));
  onPoint(root, signal, '.c16-pad', (el) => { if (el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
  root.addEventListener('click', (e) => { const p = low && e.target.closest('.c16-pad'); if (p && p.dataset.id !== st.at[st.side]) { e.preventDefault(); hold(p.dataset.id); } }, { signal });
}
function annex(root, toy) {
  const parts = kit.annexParts(toy), low = kit.phone();
  root.classList.toggle('is-bare', !parts.length);
  // The picture is cut into pads, and each part of the page is one large pad.
  root.innerHTML = `<header class="c16-cut" style="background-image:url(${kit.wideOf(toy)})">${kit.back(toy)}<div class="mn-name">${title(toys[toy].name, kit.nameParts(toy))}</div></header>${parts.length ? `<main class="c16-page">${parts.map(kit.partHtml).join('')}</main>` : `<p class="ly-one">${kit.NO_WORDS}</p>`}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 60 : innerWidth * 0.66, low ? 54 : 160);
}
function credits(root, signal) {
  const ids = inOrder(kit.shelf), low = kit.phone();
  root.innerHTML = `<div class="c16-cred"><aside><nav class="c16-all">${ids.map((id) => `<a class="mn-toy" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join('')}</nav></aside><main>${mark()}<div class="mn-name">${title('Attributions', `<span>${REST}</span>`)}</div><div class="rd">${kit.statement}</div><div class="mn-list">${kit.kinds.map(kit.sourceList).join('')}</div>${foot()}</main></div>`;
  const all = root.querySelector('.c16-all'), sub = root.querySelector('.ly-sub span'); kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : root.querySelector('main').clientWidth - 60, low ? 50 : 150);
  let run = null;
  // The pads of a source light up in a ring from the corner.
  kit.pointAtSources(root, signal, (r) => { run?.abort(); run = new AbortController(); const cells = [...all.children], c = getComputedStyle(all).gridTemplateColumns.split(' ').length; all.classList.toggle('mn-dim', !!r?.ids.size); sub.textContent = r ? r.used.join(', ') : REST; cells.forEach((el) => el.classList.remove('is-lit')); if (r) kit.play(260, (k) => cells.forEach((el, i) => { if (r.ids.has(el.dataset.id) && Math.max(i % c, Math.floor(i / c)) <= k * 16) el.classList.add('is-lit'); }), run.signal); });
}
export default { key: 'c16', name: 'Pads', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
