// Feeder: a roll drops into the drum, the belt pays out, its rows snap into a grid.
// The preview takes the drum's place as the last toy leaves.
import '../../shared/motion.js';
import { markLetters } from '../../shared/mark.js';
import { shotIcon } from '../../shared/series/shots.js';
import { makeCRT, frameClock, type CRT } from '../../shared/menu/crt.js';
import { mountIcon } from '../../shared/menu/icons/mount.js';
import { plan, paid, pose, type Plan, type Row } from './belt.js';
import { rolls, pageOf, type Roll, type Series, type Side, type Toy } from './shelf.js';

const at = (path: string) => `../${path}`;
const page = (id: string) => at(pageOf(id));
const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const stage = $<HTMLElement>('stage'), belt = $<HTMLUListElement>('belt'), rack = $<HTMLElement>('rack'), sides = $<HTMLElement>('sides');
const drumArt = $<SVGSVGElement>('drum'), tv = $<HTMLElement>('tv'), cap = $<HTMLElement>('cap');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 900px)');
const POP = 380;
const MARKS = ['0.72 0.22 328', '0.74 0.16 250', '0.82 0.13 205', '0.84 0.16 150', '0.86 0.16 84', '0.74 0.2 28'].map((c) => `oklch(${c})`);

const json = async <T>(path: string): Promise<T> => {
  const res = await fetch(at(path));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return await res.json() as T;
};

interface Cell { id: string; li: HTMLLIElement; row: Row; col: number; seat: number; cut: boolean | null; live: Promise<Icon | null> | null; icon: Icon | null }
type Icon = Awaited<ReturnType<typeof mountIcon>>;

let toys: Record<string, Toy>, series: Record<string, Series>, shelf: Record<Side, Roll[]>;
let stills = new Set<string>(), loops = new Set<string>(), icons = new Set<string>();
let side: Side = 'toys', roll: Roll, now: Plan, cells: Cell[] = [];
let raf = 0, start = 0, held = '', crt: CRT | null = null, flat: HTMLImageElement | null = null;
const seen = new Set<string>();

/* ---------- the rack ---------- */

// A roll seen from its side: its belt round a hub.
function reel(r: Roll): string {
  const n = Math.min(14, Math.max(5, r.ids.length)), ink = r.series ? [r.color] : MARKS;
  const bits = Array.from({ length: n }, (_, i) =>
    `<rect x="45.5" y="3" width="9" height="15" rx="2" fill="${ink[i % ink.length]}" transform="rotate(${(i * 360) / 14} 50 50)"/>`).join('');
  const hub = r.series ? shotIcon(r.series, series[r.series].icon, { tilt: 'Dutch', frame: 'Hex ring', line: 'Series', c: r.color })
    : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-width="6"/></svg>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="none" stroke="oklch(0.36 0.016 275)" stroke-width="1.6"/><g class="belt">${bits}</g></svg><span class="hub">${hub}</span>`;
}

function drawRack() {
  for (const b of sides.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.side === side));
  rack.replaceChildren(...shelf[side].map((r) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'roll';
    b.dataset.key = r.key;
    b.style.setProperty('--rc', r.color);
    b.innerHTML = `<span class="reel">${reel(r)}</span><span>${r.name}</span>`;
    b.onclick = () => pull(r);
    return b;
  }));
  if (calm.matches) return;
  // The rolls roll in from the right, one after another.
  [...rack.children].forEach((b, i) => {
    const far = innerWidth * 0.7, turns = -far / 27, o = { duration: 560, delay: i * 38, easing: 'cubic-bezier(0.16, 0.9, 0.3, 1)', fill: 'backwards' as const };
    b.animate([{ transform: `translateX(${far}px)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'none' }], o);
    b.querySelector('.reel')?.animate([{ transform: `rotate(${-turns}rad)` }, { transform: 'none' }], o);
  });
}

/* ---------- the feed ---------- */

function layout(quick: boolean): Plan {
  const W = stage.clientWidth, small = narrow.matches, film = side === 'vistas', n = roll.ids.length;
  const pad = parseFloat(getComputedStyle(rack).paddingLeft);
  if (small) {
    const r = Math.min(78, W * 0.2), y = r + 34;
    const p = plan(n, { x: pad, y: y + r + 36, w: W - 2 * pad, h: 0 }, { x: W - pad - r - 18, y, r },
      { ratio: film ? 0.64 : 1.16, max: film ? 220 : 110, min: film ? 160 : 82, scroll: true, quick });
    stage.style.height = `${p.rows.reduce((m, q) => Math.max(m, q.y), 0) + p.h / 2 + 28}px`;
    return p;
  }
  stage.style.height = '';
  const H = stage.clientHeight, foot = 26, headroom = 14;
  const r = Math.min(W * 0.16, (H - foot - headroom) * 0.4);
  const cx = W - pad * 0.6 - r - 44, w = cx - r - 60 - pad;
  const grid = { x: pad, y: headroom, w, h: H - headroom - foot };
  const base = { max: film ? 270 : 132, min: 44, scroll: false, quick };
  let p = plan(n, grid, { x: cx, y: H * 0.47, r }, { ...base, ratio: film ? 0.64 : 1.14 });
  // Small cells drop their names, so they stand square.
  if (!film && p.w < 88) p = plan(n, grid, { x: cx, y: H * 0.47, r }, { ...base, ratio: 1 });
  return p;
}

function build() {
  const film = side === 'vistas';
  belt.classList.toggle('film', film);
  belt.classList.toggle('small', now.w < (film ? 130 : 80));
  belt.style.setProperty('--w', `${now.w}px`);
  belt.style.setProperty('--h', `${now.h}px`);
  stage.style.setProperty('--c', roll.color);
  let seat = 0;
  cells = [];
  for (const row of now.rows) for (let col = 0; col < row.n; col++) {
    const id = roll.ids[row.from + col], li = document.createElement('li'), a = document.createElement('a');
    li.className = 'cell';
    li.dataset.id = id;
    a.href = page(id);
    const still = film && stills.has(id);
    const src = still ? `shared/stills/${id}.webp` : icons.has(id) ? `shared/menu/icons/static/${id}.svg` : `shared/favicons/${id}.png`;
    a.innerHTML = `<i class="plate"></i><i class="link"></i><span class="art"><img class="${still ? '' : 'ico'}" src="${at(src)}" alt="" draggable="false"></span><span class="nm">${toys[id].name}</span>`;
    li.append(a);
    cells.push({ id, li, row, col, seat: seat++, cut: null, live: null, icon: null });
  }
  // The page order is the reading order, not the belt's.
  belt.replaceChildren(...[...cells].sort((a, b) => a.row.from + a.col - b.row.from - b.col).map((c) => c.li));
}

function drawDrum() {
  const { r, x, y } = now.drum, rim = r + (now.h * now.k) / 2 + 9, side2 = rim * 2;
  Object.assign(drumArt.style, { left: `${x - rim}px`, top: `${y - rim}px`, width: `${side2}px`, height: `${side2}px` });
  drumArt.setAttribute('viewBox', `${-rim} ${-rim} ${side2} ${side2}`);
  const teeth = Array.from({ length: 48 }, (_, i) => `<path d="M0 ${-rim + 5}V${-rim}" transform="rotate(${i * 7.5})"/>`).join('');
  drumArt.innerHTML = `<circle r="${rim}" fill="oklch(0.13 0.012 275)" stroke="oklch(0.4 0.016 275)" stroke-width="1.5"/><g stroke="${roll.color}" stroke-width="2" opacity="0.8">${teeth}</g>
    <circle r="${r * 0.3}" stroke="oklch(0.4 0.016 275)" stroke-width="1.5"/>`;
  // The preview is wider than the drum that it replaces.
  const s = r * (narrow.matches ? 1.12 : 1.2);
  Object.assign(tv.style, { left: `${x - s}px`, top: `${y - s}px`, width: `${s * 2}px`, height: `${s * 2}px` });
  crt?.setSpot(s, s, s / 0.98);
  Object.assign(cap.style, narrow.matches
    ? { left: getComputedStyle(rack).paddingLeft, top: `${y - r}px`, width: `${x - r - 44}px` }
    : { left: `${x - r * 1.1}px`, top: `${y + r * 0.36}px`, width: `${r * 2.2}px` });
}

const back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

function draw(t: number) {
  const s = paid(now, t), n = cells.length;
  const q = Math.min(1, Math.max(0, (t + POP) / POP)), pop = back(q), spin = (1 - q) ** 2 * -1.6;
  const { x: cx, y: cy } = now.drum, cos = Math.cos(spin), sin = Math.sin(spin);
  for (const c of cells) {
    const p = pose(now, c.row, c.col, c.seat, s, t);
    let { x, y, rot, scale } = p;
    if (q < 1) {
      const dx = (x - cx) * pop, dy = (y - cy) * pop;
      x = cx + dx * cos - dy * sin;
      y = cy + dx * sin + dy * cos;
      rot += spin;
      scale *= Math.max(0, pop);
    }
    c.li.style.transform = `translate(${(x - now.w / 2).toFixed(2)}px, ${(y - now.h / 2).toFixed(2)}px) rotate(${rot.toFixed(4)}rad) scale(${scale.toFixed(4)})`;
    c.li.style.setProperty('--in', p.landed.toFixed(3));
    const cut = p.cut || c.seat === n - 1;
    if (cut !== c.cut) { c.cut = cut; c.li.classList.toggle('cut', cut); }
  }
  // The empty drum fades; the preview warms up behind it.
  const last = Math.max(1, Math.min(n - 1, paid(now, now.total))), left = Math.max(0, last - s) / last, fade = Math.min(1, left / 0.4);
  drumArt.style.opacity = String(fade * Math.min(1, q * 2));
  drumArt.style.transform = `scale(${Math.max(0, pop)}) rotate(${(spin + (s * now.w * now.k) / now.drum.r).toFixed(4)}rad)`;
  if (left < 0.3 && !held) hold(cells.reduce((a, b) => (a.row.from + a.col < b.row.from + b.col ? a : b)));
}

function land() {
  cancelAnimationFrame(raf);
  raf = 0;
  stage.classList.remove('feeding');
  draw(now.total);
}

function step(time: number) {
  // The first frame sets the clock, so a slow build skips nothing.
  if (!start) start = time;
  const t = time - start - POP;
  if (t >= now.total) { land(); return; }
  draw(t);
  raf = requestAnimationFrame(step);
}

// The old rows run off to the left as the new roll drops in.
function clear() {
  if (calm.matches || !cells.length) return;
  const old = belt.cloneNode(true) as HTMLElement;
  old.removeAttribute('id');
  old.setAttribute('aria-hidden', 'true');
  old.inert = true;
  stage.append(old);
  const run = old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-stage.clientWidth * 0.75}px)`, opacity: 0.2 }], { duration: 300, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)', fill: 'forwards' });
  run.onfinish = () => old.remove();
}

function pull(r: Roll, still = false) {
  cancelAnimationFrame(raf);
  raf = 0;
  clear();
  roll = r;
  const name = `${side}/${r.key}`, quick = seen.has(name);
  seen.add(name);
  history.replaceState(null, '', `#${name}`);
  for (const b of rack.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.key === r.key));
  held = '';
  tv.classList.remove('on');
  cap.classList.remove('on');
  now = layout(quick);
  build();
  drawDrum();
  if (still || calm.matches) { land(); return; }
  stage.classList.add('feeding');
  start = 0;
  draw(-POP);
  raf = requestAnimationFrame(step);
}

/* ---------- the preview ---------- */

let nap = 0;
function wake() {
  clearTimeout(nap);
  crt?.setSleeping(false);
  // The tube sleeps after 15 s with no input, as on the dial.
  nap = window.setTimeout(() => crt?.setSleeping(true), 15000);
}

function hold(c: Cell) {
  wake();
  if (held === c.id) return;
  held = c.id;
  for (const o of cells) o.li.classList.toggle('held', o === c);
  const toy = toys[c.id], still = at(`shared/stills/${c.id}.webp`);
  cap.querySelector('h2')!.textContent = toy.name;
  cap.querySelector('p')!.textContent = toy.tag ?? '';
  const go = cap.querySelector('a')!;
  go.href = page(c.id);
  go.setAttribute('aria-label', `Play ${toy.name}`);
  tv.classList.add('on');
  cap.classList.add('on');
  if (crt) {
    if (stills.has(c.id)) crt.show(still, loops.has(c.id) ? at(`shared/loops/${c.id}.mp4`) : null);
    else crt.setStandby(true);
  } else if (flat) {
    flat.hidden = !stills.has(c.id);
    if (!flat.hidden) flat.src = still;
  }
}

const cellOf = (e: Event) => {
  const li = (e.target as Element).closest<HTMLElement>('.cell');
  return li ? cells.find((c) => c.li === li) : undefined;
};

// The live icon stands in for its still copy at the first touch.
function live(c: Cell) {
  if (side === 'vistas' || calm.matches || !icons.has(c.id)) return;
  c.live ??= (async () => {
    const box = c.li.querySelector('.art')!, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.opacity = '0';
    box.append(svg);
    try {
      c.icon = await mountIcon(svg, c.id);
      box.querySelector('img')?.remove();
      svg.style.opacity = '';
      return c.icon;
    } catch {
      svg.remove();
      return null;
    }
  })();
  void c.live.then((icon) => { if (held === c.id) icon?.enter(null); });
}

let lastTap = '';
stage.addEventListener('pointerover', (e) => {
  const c = cellOf(e);
  if (!c || raf || e.pointerType === 'touch' || c.li.contains(e.relatedTarget as Node | null)) return;
  hold(c);
  live(c);
});
stage.addEventListener('pointermove', (e) => { const c = cellOf(e); c?.icon?.move(c.icon.local(e)); wake(); }, { passive: true });
stage.addEventListener('pointerout', (e) => { const c = cellOf(e); if (c && !c.li.contains(e.relatedTarget as Node | null)) c.icon?.leave(); });
stage.addEventListener('focusin', (e) => { const c = cellOf(e); if (c && !raf) { hold(c); live(c); } });
stage.addEventListener('focusout', (e) => cellOf(e)?.icon?.leave());
stage.addEventListener('pointerdown', (e) => { lastTap = e.pointerType === 'touch' ? held : ''; });
stage.addEventListener('click', (e) => {
  // A press during the feed lands the whole grid at once.
  if (raf) { e.preventDefault(); land(); return; }
  const c = cellOf(e);
  if (!c || (e as PointerEvent).pointerType !== 'touch') return;
  // The first tap shows a toy; the second opens it.
  if (lastTap !== c.id) { e.preventDefault(); hold(c); }
});

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || !roll) return;
  if (raf && (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); land(); return; }
  const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -now.cols, ArrowDown: now.cols }[e.key];
  if (!move || raf) return;
  const inRack = rack.contains(document.activeElement);
  const list = [...(inRack ? rack : belt).children] as HTMLElement[];
  const here = list.findIndex((x) => x.contains(document.activeElement));
  if (inRack && Math.abs(move) > 1 && e.key === 'ArrowUp') return;
  const to = inRack && e.key === 'ArrowDown' ? (belt.children[0] as HTMLElement) : list[here < 0 ? 0 : here + move];
  if (!to) return;
  e.preventDefault();
  (to.querySelector('a') ?? to).focus();
});

/* ---------- start ---------- */

function turn(to: Side, key?: string, still = false) {
  side = to;
  drawRack();
  const list = shelf[side];
  // Vistas open on all of them; toys open on their longest series roll.
  const first = side === 'vistas' ? list[0] : list.slice(1).reduce((a, b) => (b.ids.length > a.ids.length ? b : a));
  pull(list.find((r) => r.key === key) ?? first, still);
}

async function boot() {
  $<HTMLElement>('mark').innerHTML = markLetters();
  const set = async (path: string) => new Set(await json<string[]>(path));
  [toys, series, stills, loops, icons] = await Promise.all([json<Record<string, Toy>>('toys.json'), json<Record<string, Series>>('series.json'),
    set('shared/stills/index.json'), set('shared/loops/index.json'), set('shared/menu/icons/static/index.json')]);
  shelf = rolls(toys, series);
  for (const [key, word] of [['toys', 'Toys'], ['vistas', 'Vistas']] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sg-btn';
    b.dataset.side = key;
    b.innerHTML = `<span>${word}</span>`;
    b.onclick = () => { if (side !== key) turn(key); };
    sides.append(b);
  }
  crt = await makeCRT(tv, frameClock(30), { className: 'fd-crt', notch: false }).catch(() => null);
  // Without WebGL2 the plain still shows.
  if (!crt) flat = tv.appendChild(Object.assign(new Image(), { alt: '' }));
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  const [, s, k] = location.hash.match(/^#(toys|vistas)\/(\w+)$/) ?? [];
  // A return from a toy lands on the grid it left, with no replay.
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  turn(s === 'vistas' ? 'vistas' : 'toys', k, nav?.type === 'back_forward');
  let wide = innerWidth, high = innerHeight;
  addEventListener('resize', () => {
    // A phone's address bar changes the height only.
    if (innerWidth === wide && (narrow.matches || innerHeight === high)) return;
    wide = innerWidth;
    high = innerHeight;
    now = layout(true);
    const was = held;
    build();
    drawDrum();
    held = '';
    land();
    const c = cells.find((x) => x.id === was);
    if (c) hold(c);
  });
}

boot().catch((err) => {
  console.error('Feeder:', err);
  stage.innerHTML = '<p class="fail">The feeder did not load.</p>';
});
