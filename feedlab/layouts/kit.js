// The parts every layout spike shares: the real toys, series, words and sources (stimming-ly3t).
import { markLetters } from '../../shared/mark.js';
import { shotIcon } from '../../shared/series/shots.js';

import { at, calm } from './base.js';
export { at, calm };
// kit.movie(id, w, h, paint, signal): the moving picture of a toy, for a canvas of your own.
// kit.alsoFilm(paint, signal): the frames of the picture in hand, to draw them a second time.
export { movie, alsoFilm } from './live.js';
const json = async (path) => (await fetch(at(path))).json();
const text = async (path) => (await fetch(at(path))).text();
const [toys, series, statics, pop, creditsHtml] = await Promise.all([json('toys.json'), json('series.json'), json('shared/menu/icons/static/index.json'), json('pop/annex.json'), text('credits/index.html')]);

export { toys, series };
// The private copy of the viewer has no toys beside it, so its links go to the site.
export const page = (id) => /^(localhost|127\.)/.test(location.hostname) ? at(`${id}/`) : `https://tomvdh.github.io/stimming/${id}/`;
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const phone = () => innerWidth <= 860;

/* ---------- toys and vistas ---------- */

const VISTAS = new Set(['vistas', 'outthere']), PLACED = { gasgiant: 'outthere', icebreach: 'vistas', rosewindow: 'light' };
export const homeOf = (id) => PLACED[id] ?? toys[id].series;
export const isVista = (id) => VISTAS.has(homeOf(id));
// Every main-shelf toy, in shelf order.
export const shelf = Object.keys(toys).filter((id) => toys[id].version && !toys[id].archive && !toys[id].slate).sort((a, b) => (toys[a].number ?? 999) - (toys[b].number ?? 999));
// side: 'toys' or 'vistas'. roll: 'all' or a series key.
export const rollIds = (side, roll = 'all') => shelf.filter((id) => isVista(id) === (side === 'vistas') && (roll === 'all' || homeOf(id) === roll));
export const seriesOf = (side) => Object.keys(series).filter((k) => rollIds(side, k).length);
// Three toys of the same series, for Also try.
export const near = (id, n = 3) => shelf.filter((x) => x !== id && homeOf(x) === homeOf(id)).slice(0, n);

/* ---------- pictures ---------- */

const hasIcon = new Set(statics);
export const stillOf = (id) => at(`shared/stills/${id}.webp`);
// Robot car park has only a drawn icon module, so its still stands in.
export const iconOf = (id) => id === 'carpark' ? stillOf(id) : at(hasIcon.has(id) ? `shared/menu/icons/static/${id}.svg` : `shared/favicons/${id}.png`);
// The toy's logo in white on black, as the intro cuts it out. A url() takes no # part.
export const emblemOf = (id) => `url("${(toys[id].emblem ? at(toys[id].emblem) : iconOf(id)).replace(/^(blob:[^#]*)#.*$/, '$1')}")`;
// The toy's ink on an element, by the names that signal.css reads.
export const ink = (el, id) => { const a = toys[id].accent, stops = a.match(/oklch\([^)]*\)/g), img = a.includes('gradient(') ? a : `linear-gradient(${a}, ${a})`; for (const [k, v] of [['--acc-img', img], ['--acc-fill', img], ['--acc-ink', stops[0]], ['--acc-on', 'var(--bg)']]) el.style.setProperty(k, v); };
// The annex has two wide pictures: Pop field and Pin art.
export const wideOf = (id) => at(`feedlab/shots/${id}.jpg`);
const pics = new Map();
export const picOf = (src) => {
  if (!pics.has(src)) pics.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }));
  return pics.get(src);
};

/* ---------- markup: the live menu's own parts ---------- */

export const mark = () => `<div class="title" role="img" aria-label="Stimmings">${markLetters().replaceAll('<span ', '<span class="l" ')}</div>`;
export const hex = (key) => `<span class="sm-hex-chip" aria-hidden="true">${shotIcon(key, series[key].icon, { tilt: 'Dutch', frame: 'Hex ring', line: 'Series', c: series[key].color })}</span>`;
export const card = (id) => `<div class="sm-card" data-id="${id}"><div class="sm-card-ic"><a class="toy" href="${page(id)}" aria-label="${esc(toys[id].name)}"><span class="obj"><img src="${iconOf(id)}" alt="" draggable="false" loading="lazy"></span></a></div><span class="sm-card-name">${esc(toys[id].name)}</span></div>`;
// A Signal Stim control. Put it in a .bar.
export const w = (attr, on, body) => `<button type="button" class="w" ${attr} aria-pressed="${on}">${body}</button>`;
export const foot = () => '<footer class="ly-foot"><span>2026 · GPL-3.0</span><span>Attributions</span></footer>';

/* ---------- words ---------- */

export const NO_WORDS = 'Musings are always around the corner somewhere....';
// Pop field has words. Pin art has none, as 150 of 155 toys do.
export const words = { pop };

const doc = new DOMParser().parseFromString(creditsHtml, 'text/html');
const byName = new Map(shelf.map((id) => [toys[id].name, id]));
const every = () => true;
const BROAD = { 'Most 3D toys': (id) => toys[id].tech?.tier === 'three', 'Toys with sound': (id) => toys[id].sound, 'Every page': every, 'Many toys': every, 'The shared shell': every, 'The menu': every, "Every toy's annex": every };
// The statement is Tom's to write. This is the live placeholder.
export const statement = doc.querySelector('.statement').innerHTML;
// Each source: what, by, lic, used (names as written), ids (shelf toys that use it).
export const kinds = [...doc.querySelectorAll('.credit-section')].map((s) => ({
  head: s.querySelector('h2').textContent.trim(),
  rows: [...s.querySelectorAll('article.cr')].map((r) => {
    const dd = [...r.querySelectorAll('.meta dd')], used = (dd.at(-1)?.textContent ?? '').split(/,\s*(?![^()]*\))/).map((x) => x.trim());
    const ids = new Set();
    for (const u of used) { const id = byName.get(u) ?? byName.get(u.replace(/\s*\(.*\)$/, '')); if (id) ids.add(id); if (BROAD[u]) shelf.filter(BROAD[u]).forEach((x) => ids.add(x)); }
    return { what: r.querySelector('h3').textContent.trim(), by: r.querySelector('.by')?.textContent.trim() ?? '', lic: dd[0]?.textContent.trim() ?? '', used, ids };
  }),
}));
export const sourceAt = (key) => { const [i, j] = key.split('.'); return kinds[i].rows[j]; };
export const sourceRow = (r, key) => `<button type="button" class="ly-src" data-src="${key}"><b>${esc(r.what)}.</b> ${esc(r.by)}. ${esc(r.lic)}</button>`;
export const sourceList = (k, i) => `<section class="ly-kind"><h2>${esc(k.head)}</h2>${k.rows.map((r, j) => sourceRow(r, `${i}.${j}`)).join('')}</section>`;
// The sources one toy names itself.
export const sourcesOf = (id) => kinds.flatMap((k) => k.rows).filter((r) => r.used.some((u) => u === toys[id].name || u.startsWith(`${toys[id].name} (`)));

// Calls light(row, el) for the source under the pointer or focus, or the one held by a click.
export function pointAtSources(root, signal, light) {
  let held = null;
  const show = (el) => light(el ? sourceAt(el.dataset.src) : null, el);
  const over = (e) => show(e.target.closest?.('.ly-src') ?? held);
  root.addEventListener('pointerover', over, { signal });
  root.addEventListener('focusin', over, { signal });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.ly-src');
    if (!b) return;
    held?.classList.remove('is-held'); held = held === b ? null : b; held?.classList.add('is-held'); show(held);
  }, { signal });
}

const wave = (seed) => `<span class="ly-wave" aria-hidden="true">${Array.from({ length: 56 }, (_, i) => `<i style="height:${4 + Math.abs(Math.sin(i * 1.7 + seed) * Math.cos(i * 0.6)) * 22 | 0}px"></i>`).join('')}</span>`;
export const song = (id) => `<div class="ly-song"><div>${esc(words[id].pairing.title)}<br><span>${esc(words[id].pairing.artist)}</span></div>${wave(3)}</div>`;

/* ---------- motion and size ---------- */

// Runs draw(k) with k from 0 to 1 at 30 fps, then stops. Reduced motion jumps to the end.
export function play(ms, draw, signal) {
  if (calm()) { draw(1); return; }
  const t0 = performance.now(); let last = -1;
  const tick = (t) => {
    if (signal?.aborted) return;
    const n = Math.floor((t - t0) / 33.4);
    if (n !== last) { last = n; draw(Math.min(1, Math.max(0, n * 33.4 / ms))); }
    if (n * 33.4 < ms) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// Sizes el's type so its one line fills `room` px, up to `cap` px.
export function fitLine(el, room, cap) {
  el.style.setProperty('--fit', '100px');
  el.style.setProperty('--fit', `${Math.min(cap, Math.floor(100 * room / el.offsetWidth))}px`);
}
// The mask of a dot field, for a moving picture: draw it over each frame with destination-in.
export function dotMask(W, H, size, { cell = 11 } = {}) {
  const c = document.createElement('canvas'), d = Math.min(devicePixelRatio, 2), g = c.getContext('2d'), row = cell * 0.866;
  c.width = W * d; c.height = H * d; g.scale(d, d); g.beginPath();
  for (let v = 0, n = 0; v < H + row; v += row, n++) for (let u = n % 2 ? cell / 2 : 0; u < W + cell; u += cell) { const k = size(u, v); if (k >= 1) g.rect(u - cell / 2 - 0.5, v - row / 2 - 0.5, cell + 1, row + 1); else if (k > 0.02) { const r = cell * 0.6 * k; g.moveTo(u + r, v); g.arc(u, v, r, 0, 7); } }
  g.fill('nonzero'); return c;
}
// Draws a picture that breaks into dots. size(x, y) is the dot size from 0 (no dot) to 1 (solid).
// The picture fills the canvas from `left` px to its right edge.
export async function dots(canvas, src, size, { cell = 11, x = 0.5, y = 0.5, zoom = 1, left = 0 } = {}) {
  canvas.dataset.src = src;
  const img = await picOf(src);
  if (canvas.dataset.src !== src || !canvas.isConnected) return;
  const W = canvas.clientWidth, H = canvas.clientHeight, d = Math.min(devicePixelRatio, 2), g = canvas.getContext('2d'), row = cell * 0.866;
  canvas.width = W * d; canvas.height = H * d; g.scale(d, d); g.beginPath();
  for (let v = 0, n = 0; v < H + row; v += row, n++) for (let u = n % 2 ? cell / 2 : 0; u < W + cell; u += cell) {
    const k = size(u, v);
    // A full cell is a box, so solid parts show no seams.
    if (k >= 1) g.rect(u - cell / 2 - 0.5, v - row / 2 - 0.5, cell + 1, row + 1); else if (k > 0.02) { const r = cell * 0.6 * k; g.moveTo(u + r, v); g.arc(u, v, r, 0, 7); }
  }
  g.clip('nonzero');
  const k = Math.max((W - left) / img.width, H / img.height) * zoom, iw = img.width * k, ih = img.height * k;
  g.imageSmoothingQuality = 'high'; g.drawImage(img, left + (W - left - iw) * x, (H - ih) * y, iw, ih);
}

/* ---------- the annex, ready to lay out ---------- */

const ps = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');
// The name parts under the title: Flemish name, IPA, motto.
export const nameParts = (id) => `<span class="ly-nl">${esc(toys[id].nl)}<i>/${esc(toys[id].ipa)}/</i></span><br><span>${esc(toys[id].tag)}</span>`;
// The parts of a toy's annex in order: { key, head, html }. A toy with no words has none.
export const annexParts = (id) => words[id] ? [
  { key: 'Idea', head: 'Idea', html: `<div class="rd ly-text">${ps(words[id].idea)}</div>` },
  { key: 'How', head: 'How', html: `<div class="rd ly-text">${ps(words[id].how)}</div>` },
  { key: 'Song', head: 'Made me think of this', html: song(id) },
  { key: 'Attributions', head: 'Attributions', html: `<ul class="ly-attr">${sourcesOf(id).map((r) => `<li>${esc(r.what)}<em>${esc(r.lic)}</em></li>`).join('')}</ul>` },
  { key: 'Also try', head: 'Also try', html: `<div class="ly-also">${near(id).map(card).join('')}</div>` },
] : [];
export const partHtml = (p) => `<section class="ly-part" data-part="${p.key}"><h2 class="ly-lab ly-ink">${p.head}</h2>${p.html}</section>`;
export const back = (id) => `<div class="bar ly-back"><a class="w" href="${page(id)}"><b>↑</b>Back to toy</a></div>`;
