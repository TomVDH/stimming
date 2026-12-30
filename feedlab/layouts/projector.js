// 10: one toy fills the screen, on a wall of lamps. A scroll steps to the next one.
import * as kit from './kit.js';
import { fresh, sides, rolls, listOf, onControls, onStep, title } from './mine.js';
import { makeWall } from './edge.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = fresh();

// Draws a picture on lamps: one colour for each lamp, r from 0 (off) to 1.
function lamps(c, img, r, { cell = 9, x = 0.5, fade = 0 } = {}) {
  const W = c.clientWidth, H = c.clientHeight, d = Math.min(devicePixelRatio, 2), n = Math.ceil(W / cell), m = Math.ceil(H / cell), g = c.getContext('2d');
  const s = lamps.s ??= document.createElement('canvas'), sg = s.getContext('2d'), k = Math.max(n / img.width, m / img.height);
  s.width = n; s.height = m; sg.imageSmoothingQuality = 'high'; sg.filter = 'saturate(1.15) brightness(1.12)'; sg.drawImage(img, (n - img.width * k) * x, (m - img.height * k) / 2, img.width * k, img.height * k);
  if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over'; g.drawImage(s, 0, 0, n * cell * d, m * cell * d);
  g.globalCompositeOperation = 'destination-in';
  if (fade) { const f = g.createLinearGradient(0, 0, c.width, 0); f.addColorStop(fade * 0.97, 'transparent'); f.addColorStop(Math.min(1, fade * 1.42), '#000'); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); }
  const t = lamps.t ??= document.createElement('canvas'), q = Math.round(cell * d), tg = t.getContext('2d'); t.width = t.height = q; tg.beginPath(); tg.arc(q / 2, q / 2, Math.max(0.01, q * 0.47 * r), 0, 7); tg.fill();
  g.scale(cell * d / q, cell * d / q); g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
}
// The old picture's lamps go out, then the new ones come on.
function shower(c, signal, opt = {}) {
  let cur = null, run = null, want = '';
  return async (src, id) => {
    if (src === want) return; want = src;
    const img = await kit.picOf(src); if (src !== want || signal.aborted || !c.isConnected) return;
    run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true });
    const old = cur; cur = img;
    kit.play(old ? 330 : 420, (k) => { if (old && k < 0.4) lamps(c, old, 1 - k / 0.4, opt); else lamps(c, img, old ? (k - 0.4) / 0.6 : k, opt);
      // The lamps then play the toy's loop.
      if (k === 1 && id && !kit.calm()) kit.movie(id, Math.ceil(c.clientWidth / (opt.cell ?? 9)) * 2, Math.ceil(c.clientHeight / (opt.cell ?? 9)) * 2, (frame) => { if (cur === img && c.isConnected) lamps(c, frame, 1, opt); }, signal, { x: opt.x ?? 0.5 });
    }, run.signal);
  };
}

function menu(root, signal) {
  const low = kit.phone();
  root.innerHTML = `<canvas class="c10-wall" aria-hidden="true"></canvas><header class="c10-top">${mark()}<div class="bar c10-sides"></div><div class="bar c10-rolls"></div></header><a class="c10-open" aria-hidden="true" tabindex="-1"></a><div class="c10-name"></div><nav class="c10-film"><div></div></nav>`;
  const show = shower(root.firstChild, signal, { cell: low ? 6 : 9 }), film = root.querySelector('.c10-film div'), name = root.querySelector('.c10-name'), step = low ? 58 : 76;
  let ids;
  const hold = (id) => {
    st.at[st.side] = id; show(kit.stillOf(id), id);
    name.innerHTML = title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`); kit.fitLine(name.firstChild, low ? innerWidth - 40 : innerWidth * 0.8, low ? 60 : 190);
    root.querySelector('.c10-open').href = kit.page(id);
    const i = ids.indexOf(id); film.style.transform = `translateX(${-i * step}px)`;
    [...film.children].forEach((e, n) => e.classList.toggle('is-held', n === i));
  };
  const deal = () => { ids = listOf(st); root.querySelector('.c10-sides').innerHTML = sides(st); root.querySelector('.c10-rolls').innerHTML = rolls(st); film.innerHTML = ids.map((id, i) => `<a href="${kit.page(id)}" data-id="${id}" style="left:${i * step}px" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`).join(''); hold(st.at[st.side]); };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(ids[(ids.indexOf(st.at[st.side]) + by + ids.length) % ids.length]), { size: 70 });
  // A click on another toy of the film brings it up. A second click opens it.
  film.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && a.dataset.id !== st.at[st.side]) { e.preventDefault(); hold(a.dataset.id); } }, { signal });
  film.addEventListener('focusin', (e) => { const a = e.target.closest('a'); if (a?.matches(':focus-visible')) hold(a.dataset.id); }, { signal });
}
async function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<div class="c10-back"><canvas class="c10-wall" aria-hidden="true"></canvas></div><header class="c10-top">${kit.back(toy)}<span class="ly-series">${esc(series[toys[toy].series].name)}${hex(toys[toy].series)}</span></header><div class="c10-first"><div class="c10-name">${title(toys[toy].name, kit.nameParts(toy) + (parts.length ? '' : `<p class="ly-one"><span>${kit.NO_WORDS}</span></p>`))}</div></div>${parts.length ? `<main class="c10-read">${parts.map(kit.partHtml).join('')}</main>` : ''}${foot()}`;
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.8, kit.phone() ? 60 : 190);
  const img = await kit.picOf(kit.wideOf(toy)), c = root.querySelector('canvas'), cell = kit.phone() ? 6 : 9; if (signal.aborted) return;
  // The lamps go down to points as the words come up.
  let was = -1; const dim = () => { const k = Math.round(Math.min(1, scrollY / (innerHeight * 0.7)) * 10) / 10; if (k === was) return; was = k; lamps(c, img, 1 - k * 0.8, { cell }); c.style.opacity = 1 - k * 0.62; };
  dim(); addEventListener('scroll', dim, { signal, passive: true });
}
async function credits(root, signal) {
  const REST = 'Point at a source to see its toys.', low = kit.phone();
  root.innerHTML = `<div class="c10-back"><canvas class="c10-wall" aria-hidden="true"></canvas></div><header class="c10-top">${mark()}</header><main class="c10-cred"><div class="c10-name">${title('Attributions', `<span>${REST}</span>`)}</div><div class="rd c10-state">${kit.statement}</div><div class="c10-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}<div class="c10-got"></div>`;
  kit.fitLine(root.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.56, low ? 54 : 150);
  const rest = await makeWall(); if (signal.aborted) return;
  const show = shower(root.querySelector('canvas'), signal, { cell: low ? 6 : 9, x: 0.9, fade: low ? 0 : 0.62 }), sub = root.querySelector('.c10-name .ly-sub span'), got = root.querySelector('.c10-got');
  show(rest);
  kit.pointAtSources(root, signal, (r) => { const ids = r ? [...r.ids] : []; show(ids.length ? kit.stillOf(ids[0]) : rest, ids[0]); sub.textContent = r ? r.used.join(', ') : REST; got.innerHTML = ids.length ? `<b>${esc(toys[ids[0]].name)}</b>${ids.slice(1, 9).map((id) => `<img src="${kit.iconOf(id)}" alt="${esc(toys[id].name)}">`).join('')}` : ''; });
}
export default { key: 'c10', name: 'Projector', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
