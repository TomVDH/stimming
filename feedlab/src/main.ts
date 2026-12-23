// Feeder: each reel holds one row of toys, as many as line up in the grid.
// A reel pops in at the right, its string of flash squares runs left, and each square becomes its icon.
// The grid, controls, flash and ring are the live menu's own (shared/menu/dial.css).
import { reduced } from './calm.js';
import { UI_FPS } from '../../shared/ui-motion.js';
import { inkOf } from '../../shared/access.js';
import { markLetters } from '../../shared/mark.js';
import { shotIcon } from '../../shared/series/shots.js';
import { frameClock } from '../../shared/menu/crt.js';
import { mountIcon } from '../../shared/menu/icons/mount.js';
import { makePicture } from './picture.js';
import { clear, full, pose, pull, type Line } from './belt.js';
import { rolls, pageOf, type Roll, type Series, type Side, type Toy } from './shelf.js';

const at = (path: string) => `../${path}`;
const page = (id: string) => at(pageOf(id));
const json = async <T>(path: string): Promise<T> => {
  const res = await fetch(at(path));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return await res.json() as T;
};
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $('app'), sides = $('sides'), strip = $('series'), grid = $('grid'), stage = $('stage'), run = $('run');
const title = $('title'), motto = $('motto'), open = $<HTMLAnchorElement>('open');

// Times in ms: a reel's pop, its run, and the gap to the next reel.
const POP = 100, RUN = 235, GAP = 50;
// The pointer rests this long on a toy before its picture runs in.
const REST = 60;

type Icon = Awaited<ReturnType<typeof mountIcon>>;
interface Card { id: string; el: HTMLElement; ic: HTMLElement; live: Promise<Icon | null> | null; icon: Icon | null }
interface Reel { line: Line; cards: Card[]; fly: HTMLElement[]; ring: HTMLElement; t0: number; stage: 0 | 1 | 2 }

let toys: Record<string, Toy>, series: Record<string, Series>, shelf: Record<Side, Roll[]>;
let stills = new Set<string>(), icons = new Set<string>();
let side: Side = 'toys', roll: Roll, cards: Card[] = [], reels: Reel[] = [], active = '', began = 0, rest = 0, pace = 1;
const clock = frameClock(UI_FPS);
const picture = makePicture($<HTMLCanvasElement>('pic'), clock, () => pace);

/* ---------- tabs ---------- */

const hex = (key: string) => `<span class="sm-hex-chip" aria-hidden="true">${shotIcon(key, series[key].icon, { tilt: 'Dutch', frame: 'Hex ring', line: 'Series', c: series[key].color })}</span>`;

const pick = (attr: string, on: boolean, body: string, cls = '') => `<button type="button" class="w${cls}" ${attr} aria-pressed="${on}">${body}</button>`;

function drawTabs() {
  sides.innerHTML = pick('data-side="toys"', side === 'toys', 'Toys') + '<span class="sl">/</span>' + pick('data-side="vistas"', side === 'vistas', 'Vistas');
  strip.innerHTML = shelf[side].map((r) => pick(`data-roll="${r.key}" aria-label="${r.name}"`, r === roll, r.series ? `<span class="fd-name">${r.name}</span>${hex(r.series)}` : r.name, r.series ? ' sm-ser-tab' : '')).join('');
}

/* ---------- the grid ---------- */

const iconFile = (id: string) => at(icons.has(id) ? `shared/menu/icons/static/${id}.svg` : `shared/favicons/${id}.png`);

// The dial's flash: a white square with the toy's emblem cut out.
function flash(id: string): string {
  const emblem = toys[id].emblem;
  return `<div class="sm-flash" aria-hidden="true"><div class="sm-flash-frame">${emblem ? `<i style="--em: url('${new URL(at(emblem), document.baseURI).href}')"></i>` : `<i class="sm-no-em">${toys[id].name[0]}</i>`}</div></div>`;
}

function build() {
  cards = roll.ids.map((id): Card => {
    const el = document.createElement('div');
    el.className = 'sm-card';
    el.style.setProperty('--slot-ink', inkOf(toys[id].accent ?? ''));
    el.innerHTML = `<div class="sm-card-ic sm-cell"><div class="sm-live"><a class="toy" href="${page(id)}" aria-label="${toys[id].name}"><span class="obj"><img src="${iconFile(id)}" alt="" draggable="false"></span></a></div>${flash(id)}</div><span class="sm-card-name">${toys[id].name}</span>`;
    return { id, el, ic: el.firstElementChild as HTMLElement, live: null, icon: null };
  });
  // The cards below the view wait until the feed is done.
  grid.replaceChildren(...cards.slice(0, Math.ceil(innerHeight / 150) * 8).map((c) => c.el));
  grid.scrollTop = 0;
}

/* ---------- the reels ---------- */

function load() {
  const box = app.getBoundingClientRect(), d = stage.getBoundingClientRect(), view = grid.getBoundingClientRect();
  const spots = cards.filter((c) => c.el.isConnected).map((c) => c.ic.getBoundingClientRect());
  // The rows are read from the live grid, so a reel always holds one full row.
  const rows: number[][] = [];
  spots.forEach((s, i) => {
    const row = rows[rows.length - 1];
    if (row && Math.abs(spots[row[0]].top - s.top) < 2) row.push(i); else rows.push([i]);
  });
  const seen = rows.filter((row) => spots[row[0]].top < view.bottom - 20);
  const ic = spots[0].width, cols = rows[0].length;
  const pitch = cols > 1 ? spots[1].left - spots[0].left : ic * 1.3;
  const step = rows.length > 1 ? spots[rows[1][0]].top - spots[0].top : ic * 1.5;
  const r = Math.min(step * 0.38, d.width * 0.2, 104);
  run.style.setProperty('--ic', `${ic}px`);
  const cells = document.createDocumentFragment();
  reels = seen.map((row, i): Reel => {
    const line: Line = { x0: spots[0].left + ic / 2 - box.left, pitch, y: spots[row[0]].top + ic / 2 - box.top, cx: d.left + d.width / 2 - box.left, r, n: cols, k: Math.min(0.42, (2 * Math.PI * r) / cols / ic * 0.62) };
    // On a phone the reel stands at the screen's edge, past the last column.
    line.cx = Math.max(line.cx, line.x0 + (cols - 1) * pitch + clear(line));
    const ring = document.createElement('div');
    ring.className = 'fd-reel sm-dial-wrap';
    // The dial's ring stands inside its toys: 61% of the wrap, toys at 85%.
    const w = (r * 2) / 0.85;
    ring.style.cssText = `width: ${w}px; left: ${line.cx - w / 2}px; top: ${line.y + r - w / 2}px;`;
    cells.append(ring);
    const mine = row.map((n) => cards[n]);
    const fly = mine.map((c, seat) => {
      const el = document.createElement('div');
      el.className = 'sm-cell';
      el.style.visibility = 'hidden';
      el.innerHTML = flash(c.id);
      c.el.classList.add('is-wait');
      cells.append(el);
      return el;
    });
    const reel: Reel = { line, cards: mine, fly, ring, t0: i * GAP, stage: 0 };
    place(reel, 0);
    return reel;
  });
  run.replaceChildren(cells);
}

function place(reel: Reel, s: number) {
  const half = reel.cards[0].ic.offsetWidth / 2;
  reel.fly.forEach((el, seat) => {
    const p = pose(reel.line, seat, s);
    el.style.transform = `translate(${(p.x - half).toFixed(1)}px, ${(p.y - half).toFixed(1)}px) rotate(${p.rot.toFixed(3)}rad) scale(${p.scale.toFixed(3)})`;
  });
}

// The square stops on its card and plays on as the dial's own deal: white, ink, icon.
function settle(reel: Reel) {
  reel.stage = 2;
  reel.fly.forEach((el) => el.remove());
  reel.ring.remove();
  reel.cards.forEach((c, i) => {
    c.ic.style.setProperty('--stagger', `${i * 17 - 130}ms`);
    c.ic.classList.add('is-intro');
    c.el.classList.remove('is-wait');
    c.el.classList.add('is-new');
  });
}

function feed(now: number): boolean {
  began ||= now;
  let busy = false;
  for (const reel of reels) {
    const t = (now - began) * pace - reel.t0;
    if (reel.stage === 0 && t >= 0) {
      reel.stage = 1;
      reel.ring.classList.add('is-ring-in');
      reel.fly.forEach((el) => { el.style.visibility = ''; });
    }
    if (reel.stage === 1 && t >= POP) {
      const q = (t - POP) / RUN;
      if (q >= 1) settle(reel); else place(reel, full(reel.line) * pull(q));
    }
    busy ||= reel.stage < 2;
  }
  if (!busy) done();
  return busy;
}

function done() {
  reels = [];
  run.replaceChildren();
  // The picture runs in as the last reel goes.
  grid.append(...cards.filter((c) => !c.el.isConnected).map((c) => c.el));
  if (!active && cards.length) select(cards[0]);
}

// Any input during the feed lands the whole grid at once.
function skip() {
  if (!reels.length) return;
  clock.remove(feed);
  for (const c of cards) c.el.classList.remove('is-wait');
  done();
}

function show(next: Roll, still = false) {
  clock.remove(feed);
  reels = [];
  run.replaceChildren();
  roll = next;
  active = '';
  clearTimeout(rest);
  app.setAttribute('data-standby', '');
  picture.clear();
  drawTabs();
  build();
  // A sandboxed preview has no address to change.
  try { history.replaceState(null, '', `#${side}/${roll.key}`); } catch { /* The page works without it. */ }
  if (still || reduced()) { done(); return; }
  load();
  began = 0;
  clock.add(feed);
}

/* ---------- the readout ---------- */

const px = (el: Element, name: string) => parseFloat(getComputedStyle(el).getPropertyValue(name));

// The slab has one width for each letter, so the title's size is a sum.
function fitTitle() {
  const room = open.clientWidth - px(open, 'padding-left') - px(open, 'padding-right');
  title.style.setProperty('--fit', `${Math.min(104, open.clientWidth * 0.15, room / ((title.textContent ?? '').length * 0.475 + 0.34)).toFixed(1)}px`);
}

function select(c: Card) {
  if (active === c.id) return;
  active = c.id;
  const toy = toys[c.id];
  for (const o of cards) o.el.classList.toggle('is-act', o === c);
  app.removeAttribute('data-standby');
  title.textContent = toy.name;
  fitTitle();
  title.classList.remove('is-unfurl');
  if (!reduced()) { void title.offsetWidth; title.classList.add('is-unfurl'); }
  motto.textContent = toy.tag ?? '';
  open.href = page(c.id);
  // The strip names the toy's own series.
  const own = shelf[side].find((r) => r.series && r.ids.includes(c.id))?.key;
  for (const b of strip.querySelectorAll<HTMLElement>('button')) b.classList.toggle('is-own', b.dataset.roll === own);
  void picture.show(stills.has(c.id) ? at(`shared/stills/${c.id}.webp`) : null, reduced());
}

// The live icon stands in for its still copy at the first touch.
function enliven(c: Card) {
  if (reduced() || !icons.has(c.id)) return;
  c.live ??= (async () => {
    const obj = c.el.querySelector('.obj')!, box = document.createElement('span'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    box.style.cssText = 'position: absolute; inset: 0; display: grid; place-items: center; opacity: 0;';
    box.append(svg);
    obj.append(box);
    try {
      c.icon = await mountIcon(svg, c.id);
      obj.querySelector('img')?.remove();
      box.style.opacity = '';
      return c.icon;
    } catch {
      box.remove();
      return null;
    }
  })();
  void c.live.then((icon) => { if (active === c.id) icon?.enter(null); });
}

/* ---------- input ---------- */

const cardOf = (e: Event) => {
  const el = (e.target as Element).closest('.sm-card');
  return el ? cards.find((c) => c.el === el) : undefined;
};
const within = (c: Card, to: EventTarget | null) => c.el.contains(to as Node | null);

let tapped = '';
grid.addEventListener('pointerover', (e) => {
  const c = cardOf(e);
  if (!c || reels.length || e.pointerType === 'touch' || within(c, e.relatedTarget)) return;
  clearTimeout(rest);
  rest = window.setTimeout(() => { select(c); enliven(c); }, REST);
});
grid.addEventListener('pointermove', (e) => { const c = cardOf(e); c?.icon?.move(c.icon.local(e)); }, { passive: true });
grid.addEventListener('pointerout', (e) => { const c = cardOf(e); if (c && !within(c, e.relatedTarget)) { clearTimeout(rest); c.icon?.leave(); } });
grid.addEventListener('focusin', (e) => { const c = cardOf(e); if (c && !reels.length) { select(c); enliven(c); } });
grid.addEventListener('focusout', (e) => cardOf(e)?.icon?.leave());
grid.addEventListener('pointerdown', (e) => { tapped = e.pointerType === 'touch' ? active : ''; });
grid.addEventListener('wheel', skip, { passive: true });
grid.addEventListener('click', (e) => {
  if (reels.length) { e.preventDefault(); skip(); return; }
  const c = cardOf(e);
  if (!c) return;
  // The first tap shows a toy; the second opens it.
  if ((e as PointerEvent).pointerType === 'touch' && tapped !== c.id) { e.preventDefault(); select(c); return; }
  if (!(e.target as Element).closest('a')) c.el.querySelector('a')!.click();
});
function turn(e: Event) {
  const b = (e.target as Element).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.side) side = b.dataset.side as Side;
  show(shelf[side].find((r) => r.key === b.dataset.roll) ?? shelf[side][0]);
  // The buttons are new elements, so the focus moves to the held one.
  stage.parentElement!.querySelector<HTMLElement>(b.dataset.side ? `[data-side="${side}"]` : `[data-roll="${roll.key}"]`)?.focus({ preventScroll: true });
}
sides.addEventListener('click', turn);
strip.addEventListener('click', turn);
$('trial').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.do === 'slow') { pace = pace === 1 ? 0.2 : 1; b.setAttribute('aria-pressed', String(pace < 1)); }
  show(roll);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (reels.length && [' ', 'Escape', 'Enter'].includes(e.key)) { e.preventDefault(); skip(); return; }
  if (document.activeElement?.closest('button')) return;
  const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
  if (!by || reels.length) return;
  const here = cards.findIndex((c) => within(c, document.activeElement)), to = cards[here < 0 ? 0 : here + by];
  if (!to) return;
  e.preventDefault();
  to.el.querySelector('a')!.focus();
});

/* ---------- start ---------- */

async function boot() {
  $('mark').innerHTML = markLetters();
  const set = async (path: string) => new Set(await json<string[]>(path));
  [toys, series, stills, icons] = await Promise.all([json<Record<string, Toy>>('toys.json'), json<Record<string, Series>>('series.json'),
    set('shared/stills/index.json'), set('shared/menu/icons/static/index.json')]);
  shelf = rolls(toys, series);
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  const [, s, k] = location.hash.match(/^#(toys|vistas)\/(\w+)$/) ?? [];
  if (s) side = s as Side;
  // A return from a toy lands on the grid it left, with no replay.
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  show(shelf[side].find((r) => r.key === k) ?? shelf[side][0], nav?.type === 'back_forward');
  addEventListener('resize', () => { skip(); fitTitle(); picture.size(); });
}

boot().catch((err) => {
  console.error('Feeder:', err);
  app.innerHTML = '<p class="fd-fail">The feeder did not load.</p>';
});
