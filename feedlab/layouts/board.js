// 8: a departures board. The name in hand flips across the whole screen.
import * as kit from './kit.js';
import { fresh, sides, rolls, listOf, onControls, onStep, onPoint, inOrder } from './mine.js';
const { toys, series, esc, hex, mark, foot } = kit;
const st = fresh(), ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const flaps = (n, cls = '') => `<span class="c8-line ${cls}" style="--n:${n}">${'<b></b>'.repeat(n)}</span>`;
// Sets lines of text on flaps. Each flap runs through a few letters, then stops.
function flip(jobs, signal, ms = 420) {
  const cells = jobs.flatMap(([line, text]) => { const t = String(text).toUpperCase(); line.setAttribute('aria-label', text); return [...line.children].map((b, i) => ({ b, i, to: t[i] ?? '', at: Math.min(0.96, 0.25 + i / line.children.length * 0.55 + (i * 7 % 5) * 0.03) })); }).filter((c) => c.b.dataset.c !== c.to);
  cells.forEach((c) => { c.b.dataset.c = c.to; c.b.classList.toggle('is-on', !!c.to.trim()); });
  let f = 0;
  kit.play(ms, (k) => { f++; for (const c of cells) if (!c.done) { if (k >= c.at || k === 1) { c.b.textContent = c.to; c.done = true; } else if (c.b.dataset.c === c.to) c.b.textContent = ABC[(f * 5 + c.i * 7) % 36]; } }, signal);
}
// The picture is on flaps too: they turn over in a wave.
const lines = (g, W, H, n, m) => { const s = W / n, t = H / m; g.fillStyle = 'oklch(0.13 0.012 275)'; for (let y = 0; y < m; y++) { g.fillRect(0, y * t + t / 2 - 0.75, W, 1.5); g.fillRect(0, (y + 1) * t - 1, W, 2); } for (let x = 1; x < n; x++) g.fillRect(x * s - 1, 0, 2, H); };
async function flipPic(c, src, signal, n = 8, id = '') {
  c.dataset.src = src; const img = await kit.picOf(src); if (c.dataset.src !== src || !c.isConnected) return;
  const W = c.clientWidth, H = c.clientHeight, d = Math.min(devicePixelRatio, 2), g = c.getContext('2d'), m = Math.max(1, Math.round(n * H / W)), s = W / n, t = H / m, k = Math.max(W / img.width, H / img.height), dx = (W - img.width * k) / 2, dy = (H - img.height * k) / 2;
  if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  const done = new Set();
  kit.play(330, (q) => { if (c.dataset.src !== src) return; g.setTransform(d, 0, 0, d, 0, 0); for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const i = y * n + x, at = (x + y) / (n + m) * 0.7; if (done.has(i) || q < at) continue; g.save(); g.beginPath(); const half = q < at + 0.2 && q < 1; g.rect(x * s, y * t, s, half ? t / 2 : t); g.clip(); g.drawImage(img, dx, dy, img.width * k, img.height * k); g.restore(); if (!half) { g.fillStyle = 'oklch(0.13 0.012 275)'; g.fillRect(x * s, y * t + t / 2 - 0.75, s, 1.5); g.fillRect((x + 1) * s - 1, y * t, 2, t); g.fillRect(x * s, (y + 1) * t - 1, s, 2); done.add(i); } } if (q === 1 && id && !kit.calm()) kit.movie(id, W, H, (frame) => { if (c.dataset.src !== src || !c.isConnected) return; g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(frame, 0, 0, W, H); lines(g, W, H, n, m); }, signal); }, signal);
}

function menu(root, signal) {
  const low = kit.phone(), per = low ? 9 : Math.floor((innerHeight - 46 - 92 - 190) / 42) * 2;
  root.innerHTML = `<header class="c8-top">${mark()}<div class="bar c8-sides"></div><div class="bar c8-rolls"></div></header><a class="c8-big">${flaps(18, 'is-big')}</a><p class="c8-tag"></p><div class="c8-main"><a class="c8-pic"><canvas aria-hidden="true"></canvas></a><div class="c8-rows">${Array.from({ length: per }, () => `<a class="c8-row"><img alt="">${flaps(18)}<i></i></a>`).join('')}</div></div>`;
  const rows = [...root.querySelectorAll('.c8-row')], big = root.querySelector('.is-big'), tag = root.querySelector('.c8-tag'), pic = root.querySelector('canvas');
  let ids, pageAt = -1, run = null;
  const hold = (id) => {
    const p = Math.floor(ids.indexOf(id) / per), jobs = [[big, toys[id].name]];
    st.at[st.side] = id;
    if (p !== pageAt) { pageAt = p; rows.forEach((r, i) => { const x = ids[p * per + i]; jobs.push([r.querySelector('.c8-line'), x ? toys[x].name : '']); r.dataset.id = x ?? ''; r.classList.toggle('is-none', !x); if (x) { r.href = kit.page(x); r.querySelector('img').src = kit.iconOf(x); r.querySelector('i').innerHTML = hex(kit.homeOf(x)); } }); }
    rows.forEach((r) => r.classList.toggle('is-held', r.dataset.id === id));
    run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true });
    // A stopped run leaves no half-turned flap behind.
    root.querySelectorAll('.c8-line b').forEach((b) => { if (b.dataset.c !== undefined) b.textContent = b.dataset.c; });
    flip(jobs, run.signal, jobs.length > 1 ? 700 : 380);
    tag.textContent = toys[id].tag; root.querySelector('.c8-big').href = root.querySelector('.c8-pic').href = kit.page(id);
    flipPic(pic, kit.stillOf(id), signal, 8, id);
  };
  const deal = () => { ids = listOf(st); pageAt = -1; root.querySelector('.c8-sides').innerHTML = sides(st); root.querySelector('.c8-rolls').innerHTML = rolls(st); hold(st.at[st.side]); };
  deal(); onControls(root, st, signal, deal);
  onStep(root, signal, (by) => hold(ids[(ids.indexOf(st.at[st.side]) + by + ids.length) % ids.length]), { touch: 'y', size: 34 });
  onPoint(root, signal, '.c8-row[data-id]', (el) => { if (el.dataset.id && el.dataset.id !== st.at[st.side]) hold(el.dataset.id); });
}
// Breaks a line into rows that fit n flaps.
const wrap = (t, n) => t.split(' ').reduce((a, x) => { const l = a.at(-1); if (l !== undefined && (l + ' ' + x).length <= n) a[a.length - 1] = `${l} ${x}`; else a.push(x); return a; }, []);
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), t = toys[toy], n = kit.phone() ? 11 : 18, say = parts.length ? [] : wrap(kit.NO_WORDS, n);
  root.classList.toggle('is-bare', !parts.length);
  root.innerHTML = `<header class="c8-top">${kit.back(toy)}<span class="ly-series">${esc(series[t.series].name)}${hex(t.series)}</span></header>${flaps(n, 'is-big')}<div class="c8-info">${[t.nl, t.tag].map((x, i) => `<p class="${i ? '' : 'ly-nl'}">${esc(x)}${i ? '' : `<i>/${esc(t.ipa)}/</i>`}</p>`).join('')}</div>
    ${parts.length ? `<canvas class="c8-wide" aria-hidden="true"></canvas><main class="c8-read">${parts.map(kit.partHtml).join('')}</main>` : `<div class="c8-say">${say.map(() => flaps(n, 'is-big is-dark')).join('')}</div>`}${foot()}`;
  const big = [...root.querySelectorAll('.is-big')];
  flip([[big[0], t.name], ...say.map((x, i) => [big[i + 1], x])], signal, say.length ? 1100 : 600);
  if (parts.length) flipPic(root.querySelector('.c8-wide'), kit.wideOf(toy), signal, kit.phone() ? 8 : 18);
}
function credits(root, signal) {
  const REST = 'Point at a source to see its toys.', n = kit.phone() ? 12 : 18;
  root.innerHTML = `<header class="c8-top">${mark()}</header><div class="c8-pin">${flaps(n, 'is-big')}<div class="c8-got"><p>${REST}</p></div></div><main class="c8-cred"><div class="rd c8-state">${kit.statement}</div><div class="c8-list">${kit.kinds.map(kit.sourceList).join('')}</div></main>${foot()}`;
  const big = root.querySelector('.is-big'), got = root.querySelector('.c8-got'); let run = null;
  const say = (t) => { run?.abort(); run = new AbortController(); signal.addEventListener('abort', () => run.abort(), { once: true }); [...big.children].forEach((b) => { if (b.dataset.c !== undefined) b.textContent = b.dataset.c; }); flip([[big, t]], run.signal, 380); };
  say('Attributions'); let last = null;
  // The board calls the first toy, and the others stand under it.
  kit.pointAtSources(root, signal, (r) => { if (r === last) return; last = r; const ids = r ? inOrder([...r.ids]) : []; say(ids.length ? toys[ids[0]].name : 'Attributions'); got.innerHTML = ids.length ? ids.slice(0, 24).map((id) => `<a href="${kit.page(id)}" title="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="${esc(toys[id].name)}"></a>`).join('') : `<p>${r ? esc(r.used.join(', ')) : REST}</p>`; });
}
export default { key: 'c8', name: 'Flap board', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
