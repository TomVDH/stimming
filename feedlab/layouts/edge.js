// C: a large dial half off the left edge. It turns through the toys, then through the parts of a page.
// Every toy is on it, in order. A phone has the same dial at the foot of the screen.
// 11: the same dial, at the foot of a wide screen too.
import * as kit from './kit.js';
const { toys, series, esc, w, hex, mark, foot } = kit;

const st = { side: 'toys', roll: 'all', at: { toys: 'kaleido', vistas: 'window' } };
const mod = (a, n) => ((a % n) + n) % n;

// items: { key, label, icon?, href? }. onHold(i) runs when an item comes in hand.
function makeDial(root, signal, onHold) {
  const foot = !!root.closest('.sp-c11');
  const box = document.createElement('div');
  box.className = 'c-dial';
  box.innerHTML = '<canvas class="c-face" aria-hidden="true"></canvas><div class="c-slots"></div>';
  root.append(box);
  const face = box.querySelector('canvas'), holder = box.querySelector('.c-slots');
  let items = [], els = [], p = 0, held = 0, loop = true, run = null;
  // Read once for each layout; a resize makes a new dial.
  const thin = kit.phone(), low = thin || foot, W = root.clientWidth, H = innerHeight - 46;
  const R = low && !thin ? W * 0.62 : low ? W * 0.95 : Math.min(H * 0.41, W * 0.27), cx = low ? W / 2 : 0, cy = low ? H * (thin ? 0.72 : 0.79) + R : H * 0.54;
  const gap = low && !thin ? 128 : low ? 88 : Math.max(84, R * 0.265), step = gap / R, reach = low ? 0.75 : 1.4;
  const spot = (i) => {
    let d = i - p;
    if (loop) d = mod(d + items.length / 2, items.length) - items.length / 2;
    const a = d * step;
    return { d, a, x: low ? cx + R * Math.sin(a) : cx + R * Math.cos(a), y: low ? cy - R * Math.cos(a) : cy + R * Math.sin(a) };
  };
  function place() {
    els.forEach((el, i) => {
      const s = spot(i), on = Math.abs(s.a) < reach;
      el.style.visibility = on ? '' : 'hidden';
      // Near the ends the names would cover the next icon.
      el.classList.toggle('is-end', Math.abs(s.a) > 1.12);
      if (on) el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
    });
    // The face: one long tick for each toy, four short ones between.
    const d = Math.min(devicePixelRatio, 2), g = face.getContext('2d'), r = R - (thin ? 44 : 56);
    if (face.width !== Math.round(W * d) || face.height !== Math.round(H * d)) { face.width = Math.round(W * d); face.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const off = mod(p, 1);
    for (let n = -60; n <= 60; n++) {
      const a = (n / 5 - off) * step + (low ? -Math.PI / 2 : 0);
      if (Math.abs((n / 5 - off) * step) > reach) continue;
      const long = n % 5 === 0, r0 = r - (long ? 16 : 7);
      g.strokeStyle = long ? 'oklch(0.94 0.008 275 / 0.8)' : 'oklch(0.94 0.008 275 / 0.28)'; g.lineWidth = long ? 2 : 1;
      g.beginPath(); g.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)); g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); g.stroke();
    }
  }
  function hold(i, quiet) {
    held = i;
    if (quiet) return;
    els.forEach((el, n) => { el.classList.toggle('is-held', n === i); el.classList.remove('is-under'); });
    // The big name covers the labels beside it.
    if (loop || i > 0) els[mod(i - 1, els.length)]?.classList.toggle('is-under', els.length > 2);
    if (loop || i < els.length - 1) els[mod(i + 1, els.length)]?.classList.toggle('is-under', els.length > 2);
    onHold?.(items[i], i, spot(i));
  }
  function turnTo(i, now) {
    run?.abort(); run = new AbortController();
    signal.addEventListener('abort', () => run.abort(), { once: true });
    const from = p, n = items.length;
    let d = i - from;
    if (loop) d = mod(d + n / 2, n) - n / 2;
    if (now || !d) { p = i; place(); hold(i); return; }
    kit.play(Math.min(560, 130 + Math.abs(d) * 40), (k) => {
      p = k === 1 ? i : from + d * (1 - (1 - k) ** 3);
      if (loop) p = mod(p, n);
      place();
      if (k === 1) hold(i);
    }, run.signal);
  }
  function deal(list, opt = {}) {
    items = list; loop = opt.loop ?? true;
    // A short list does not go round.
    if (items.length * step < reach * 2) loop = false;
    holder.innerHTML = items.map((t, i) => `<a class="c-slot${t.icon ? '' : ' is-word'}" ${t.icon && t.href ? `data-id="${t.key}"` : ''} ${t.href ? `href="${t.href}"` : 'href="#" data-go'} data-i="${i}" style="--i:${i % 14}">${t.icon ? `<img src="${t.icon}" alt="" draggable="false">` : ''}<span class="c-lab">${esc(t.label)}</span></a>`).join('');
    els = [...holder.children];
    p = opt.at ?? 0; place(); hold(p, opt.quiet);
  }
  return { box, deal, turnTo, hold, spot, get at() { return Math.round(mod(p, items.length || 1)); }, get held() { return held; }, get items() { return items; }, get loop() { return loop; }, R, cx, cy, low, thin, W, H };
}

// The picture grows outward from the dial. Its near edge is an arc of dots.
function makeField(root, dial, signal) {
  const el = document.createElement('div');
  el.className = 'c-field'; el.innerHTML = '<canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas>';
  root.prepend(el);
  const [under, top] = el.children;
  let run = null, shown = '';
  const left = dial.low ? 0 : dial.R * 0.3;
  const near = dial.R + (dial.low ? 34 : 40), span = dial.low ? dial.H * (dial.thin ? 0.3 : 0.34) : dial.R * 0.8, far = Math.hypot(dial.W, dial.H);
  const size = (x, y) => { const d = Math.hypot(x - dial.cx, y - dial.cy) - near; return Math.min(1, Math.max(0, d / span) ** 0.8 * (dial.low ? 1 : Math.min(1, Math.max(0, (x - left) / (dial.R * 0.6))))); };
  let mask = null;
  return async (src, id) => {
    if (src === shown) return;
    shown = src; run?.abort(); run = new AbortController();
    const mine = run.signal; signal.addEventListener('abort', () => run.abort(), { once: true });
    await kit.picOf(src);
    if (mine.aborted) return;
    under.width = top.width; under.height = top.height;
    if (top.width) under.getContext('2d').drawImage(top, 0, 0);
    kit.play(300, (k) => {
      kit.dots(top, src, (x, y) => {
        const d = Math.hypot(x - dial.cx, y - dial.cy) - near;
        // The picture also thins out toward its own left edge.
        const s = Math.min(1, Math.max(0, d / span) ** 0.8 * (dial.low ? 1 : Math.min(1, Math.max(0, (x - left) / (dial.R * 0.6)))));
        return k === 1 ? s : Math.min(s, (k * far - d) / 90);
      }, { y: dial.low ? 0.2 : 0.5, left });
      if (k !== 1) return;
      under.width = 0;
      // The still goes over into the toy's loop, behind the same dots.
      if (!id || kit.calm()) return;
      mask ??= kit.dotMask(top.clientWidth, top.clientHeight, size);
      const g = top.getContext('2d'), z = top.width / top.clientWidth;
      kit.movie(id, dial.W - left, dial.H, (frame) => { if (mine.aborted) return; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(frame, left * z, 0, top.width - left * z, top.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0, top.width, top.height); g.globalCompositeOperation = 'source-over'; }, signal, { y: dial.low ? 0.2 : 0.5 });
    }, mine);
  };
}

// The name in hand: one white box beside its slot, at any height on the arc.
function makeName(root, dial) {
  const el = document.createElement('div');
  el.className = 'c-name';
  root.append(el);
  return (label, sub, s, icon = true, cap = 116) => {
    el.innerHTML = `<h1 class="ly-title">${esc(label)}</h1><div class="ly-sub">${sub}</div>`;
    const x = dial.thin ? 20 : dial.low ? 0 : s.x + (icon ? 62 : -14), t = el.firstChild;
    kit.fitLine(t, dial.W - x - 44, dial.thin ? 54 : dial.low ? 150 : cap);
    el.style.left = `${Math.round(x)}px`;
    // At the foot, the name stands centred over the apex, or over the toy in hand.
    if (dial.low && !dial.thin) { const wide = el.offsetWidth; el.style.left = `${Math.round(Math.max(44, Math.min(dial.W - wide - 44, s.x - wide / 2)))}px`; }
    if (dial.low) { el.style.bottom = `${Math.round(innerHeight - 46 - (dial.cy - dial.R) + (dial.thin ? 70 : 98))}px`; return; }
    el.style.top = `${Math.round(Math.min(dial.H - t.offsetHeight / 2 - 40, Math.max(100, s.y)) - t.offsetHeight / 2)}px`;
  };
}

/* ---------- menu ---------- */

function menu(root, signal) {
  root.innerHTML = `<header class="c-top">${mark()}</header>`;
  let paint, say;
  const dial = makeDial(root, signal, (t, i, s) => {
    st.at[st.side] = t.key;
    say(t.label, `<span>${esc(toys[t.key].tag)}</span>`, s); paint(kit.stillOf(t.key), t.key);
  });
  paint = makeField(root, dial, signal); say = makeName(root, dial);
  const hub = document.createElement('nav');
  hub.className = 'c-hub'; dial.box.append(hub);
  const items = () => kit.rollIds(st.side, st.roll).map((id) => ({ key: id, label: toys[id].name, icon: kit.iconOf(id), href: kit.page(id) }));
  function drawHub() {
    const keys = ['all', ...kit.seriesOf(st.side)], r = dial.R * 0.56, few = keys.length < 6;
    hub.innerHTML = `<div class="bar c-sides">${w('data-side="toys"', st.side === 'toys', 'Toys')}${w('data-side="vistas"', st.side === 'vistas', 'Vistas')}</div><div class="bar c-ring">${keys.map((k, n) => {
      const a = (n / (keys.length - 1) - 0.5) * (few ? 0.9 : 2.5), pos = dial.low ? '' : `style="transform:translate(${Math.round(dial.cx + r * Math.cos(a))}px,${Math.round(dial.cy + r * Math.sin(a))}px) translate(-50%,-50%)"`;
      return `<span ${pos}>${w(`data-roll="${k}" title="${esc(series[k]?.name ?? 'All')}" aria-label="${esc(series[k]?.name ?? 'All')}"`, st.roll === k, k === 'all' ? 'All' : hex(k))}</span>`;
    }).join('')}</div>`;
  }
  function deal() {
    const list = items(), i = Math.max(0, list.findIndex((t) => t.key === st.at[st.side]));
    drawHub(); dial.deal(list, { at: i });
  }
  deal();
  const turn = (by) => { const n = dial.items.length, i = dial.at + by; dial.turnTo(dial.loop ? mod(i, n) : Math.min(n - 1, Math.max(0, i))); };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-side], [data-roll]');
    if (!b) return;
    if (b.dataset.side) { st.side = b.dataset.side; st.roll = 'all'; } else st.roll = b.dataset.roll;
    deal();
  }, { signal });
  let sum = 0, last = 0;
  root.addEventListener('wheel', (e) => {
    e.preventDefault();
    sum += e.deltaY || e.deltaX;
    if (Math.abs(sum) < 40 || e.timeStamp - last < 70) return;
    turn(Math.sign(sum)); sum = 0; last = e.timeStamp;
  }, { signal, passive: false });
  addEventListener('keydown', (e) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (by) { e.preventDefault(); turn(by); }
  }, { signal });
  // The dial moves under a still pointer. Only a real move takes a toy in hand.
  let px = -1, py = -1;
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || (e.clientX === px && e.clientY === py)) return;
    px = e.clientX; py = e.clientY;
    const s = e.target.closest('.c-slot');
    if (s && +s.dataset.i !== dial.held) dial.hold(+s.dataset.i);
  }, { signal });
  root.addEventListener('focusin', (e) => { const s = e.target.closest('.c-slot'); if (s && s.matches(':focus-visible')) dial.turnTo(+s.dataset.i); }, { signal });
  // A drag turns the dial one toy for each slot's width.
  let grab = null, moved = false;
  root.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { grab = e.clientX; moved = false; } }, { signal });
  root.addEventListener('pointermove', (e) => {
    if (grab === null || Math.abs(e.clientX - grab) < 44) return;
    turn(e.clientX < grab ? 1 : -1); grab = e.clientX; moved = true;
  }, { signal });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grab = null; }, { signal });
  root.addEventListener('click', (e) => { if (moved && e.target.closest('.c-slot')) { e.preventDefault(); moved = false; } }, { signal });
}

/* ---------- the two reading pages: the dial follows the scroll ---------- */

function reading(root, signal, { first, src, hub, parts, html, tail = '' }) {
  root.innerHTML = `<div class="c-pin"></div><main class="c-read"><div class="c-first"></div>${html}${tail}</main>`;
  const pin = root.querySelector('.c-pin'), top = root.querySelector('.c-first');
  let say;
  const dial = makeDial(pin, signal, (t, i, s) => name(i, s));
  const name = (i, s) => { root.classList.toggle('is-first', i === 0); if (i === 0) say(first.label, first.sub, s, !!first.icon); };
  makeField(top, dial, signal)(src);
  say = makeName(pin, dial);
  dial.box.insertAdjacentHTML('beforeend', `<nav class="c-hub">${hub}</nav>`);
  root.style.setProperty('--r', `${Math.round(dial.R)}px`);
  const items = [{ key: 'top', label: first.label, icon: first.icon }, ...parts.map((x) => ({ key: x, label: x }))];
  dial.deal(items, { loop: false });
  const heads = [top, ...root.querySelectorAll('[data-part]')];
  const now = () => { const line = innerHeight * 0.5; let n = 0; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < line) n = i; }); return scrollY + innerHeight >= document.documentElement.scrollHeight - 4 && scrollY > 0 ? heads.length - 1 : n; };
  let cur = 0, away = false;
  const follow = () => { const n = now(); if (n !== cur && !away) { cur = n; dial.turnTo(n); } };
  addEventListener('scroll', follow, { signal, passive: true });
  pin.addEventListener('click', (e) => {
    const s = e.target.closest('[data-go]');
    if (!s || away) return;
    e.preventDefault();
    const i = +s.dataset.i, y = i ? heads[i].getBoundingClientRect().top + scrollY - innerHeight * (dial.low ? 0.12 : 0.3) : 0;
    scrollTo({ top: y, behavior: kit.calm() ? 'auto' : 'smooth' });
  }, { signal });
  return {
    dial,
    // Deals other items on the dial. No list brings the parts back.
    show(list) {
      away = !!list;
      root.classList.toggle('is-away', away);
      if (list) { root.classList.remove('is-first'); dial.deal(list, { loop: false, at: Math.floor((list.length - 1) / 2), quiet: true }); } else { cur = now(); dial.deal(items, { loop: false, at: cur }); }
    },
  };
}

function annex(root, toy, signal) {
  const t = toys[toy], has = kit.words[toy];
  const ps = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');
  const part = (key, head, inner) => `<section class="ly-part" data-part="${key}"><h2 class="ly-lab ly-ink">${head}</h2>${inner}</section>`;
  const html = has
    ? part('Idea', 'Idea', `<div class="rd ly-text">${ps(has.idea)}</div>`) + part('How', 'How', `<div class="rd ly-text">${ps(has.how)}</div>`) + part('Song', 'Made me think of this', kit.song(toy))
      + part('Attributions', 'Attributions', `<ul class="ly-attr">${kit.sourcesOf(toy).map((r) => `<li>${esc(r.what)}<em>${esc(r.lic)}</em></li>`).join('')}</ul>`) + part('Also try', 'Also try', `<div class="c-also">${kit.near(toy).map(kit.card).join('')}</div>`)
    : '';
  root.classList.toggle('is-bare', !has);
  reading(root, signal, {
    first: { label: t.name, icon: kit.iconOf(toy), sub: `<span class="ly-nl">${esc(t.nl)}<i>/${esc(t.ipa)}/</i></span><br><span>${esc(t.tag)}</span>${has ? '' : `<p class="ly-one"><span>${kit.NO_WORDS}</span></p>`}` },
    src: kit.wideOf(toy), parts: has ? ['Idea', 'How', 'Song', 'Attributions', 'Also try'] : [], html, tail: foot(),
    hub: `<div class="bar c-back"><a class="w" href="${kit.page(toy)}">Back to toy</a></div><span class="c-home" title="${esc(series[t.series].name)}">${hex(t.series)}</span>`,
  });
}

// The wall of stills, as one picture.
let wall = null;
export const makeWall = async () => {
  const c = document.createElement('canvas'), n = 11, s = 150, rows = Math.floor(kit.shelf.length / n);
  c.width = n * s; c.height = rows * s;
  const g = c.getContext('2d'), imgs = await Promise.all(kit.shelf.slice(0, n * rows).map((id) => kit.picOf(kit.stillOf(id))));
  imgs.forEach((im, i) => g.drawImage(im, i % n * s, Math.floor(i / n) * s, s, s));
  return c.toDataURL('image/webp', 0.8);
};
async function credits(root, signal) {
  wall ??= await makeWall();
  if (signal.aborted) return;
  const doc = document.createElement('div');
  doc.innerHTML = kit.statement;
  doc.querySelectorAll('h2, h3').forEach((h) => { h.dataset.part = h.textContent.trim(); });
  const said = [...doc.querySelectorAll('[data-part]')].map((h) => h.dataset.part);
  const page = reading(root, signal, {
    first: { label: 'Attributions', sub: '<span>Point at a source to see its toys.</span>' }, src: wall,
    parts: [...said, ...kit.kinds.map((k) => k.head)],
    html: `<div class="rd c-state">${doc.innerHTML}</div>${kit.kinds.map((k, i) => `<section class="ly-kind" data-part="${esc(k.head)}"><h2>${esc(k.head)}</h2><div class="c-cols">${k.rows.map((r, j) => kit.sourceRow(r, `${i}.${j}`)).join('')}</div></section>`).join('')}`,
    tail: foot(), hub: `<div class="c-mark">${mark()}</div>`,
  });
  let last = null;
  kit.pointAtSources(root, signal, (row, el) => {
    if (el === last) return;
    last = el;
    const ids = row ? [...row.ids].slice(0, 9) : [];
    if (ids.length) page.show(ids.map((id) => ({ key: id, label: toys[id].name, icon: kit.iconOf(id), href: kit.page(id) }))); else if (root.classList.contains('is-away')) page.show(null);
  });
}

const make = (key, name) => ({ key, name, by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } });
export default make('c', 'Dial at the edge');
export const edgeFoot = make('c11', 'Dial at the foot');
