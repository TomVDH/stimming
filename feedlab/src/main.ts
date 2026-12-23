// Feeder: each reel holds one row of toys, as many as line up in the grid.
// A reel rolls in from the right and unspools: its ring of ticks becomes the belt along the row.
// Each toy flashes white at the exit, rides to its place and becomes its icon. The old row leaves ahead of it.
// The grid, controls and flash are the live menu's own (shared/menu/dial.css).
import { reduced } from './calm.js';
import { UI_FPS } from '../../shared/ui-motion.js';
import { inkOf } from '../../shared/access.js';
import { markLetters } from '../../shared/mark.js';
import { shotIcon } from '../../shared/series/shots.js';
import { frameClock, type CRTClock } from '../../shared/menu/crt.js';
import { mountIcon } from '../../shared/menu/icons/mount.js';
import { makePicture, type Picture } from './picture.js';
import { LAG, beat, clear, lands, pose, type Beat, type Line } from './belt.js';
import { rolls, pageOf, type Roll, type Series, type Side, type Toy } from './shelf.js';

const at = (path: string) => `../${path}`;
const page = (id: string) => at(pageOf(id));
const json = async <T>(path: string): Promise<T> => {
  const res = await fetch(at(path));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return await res.json() as T;
};
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $('app'), sides = $('sides'), strip = $('series'), grid = $('grid'), stage = $('stage'), run = $('run'), was = $('was'), belt = $<HTMLCanvasElement>('belt');
const title = $('title'), motto = $('motto'), open = $<HTMLAnchorElement>('open');

// The pointer rests this long on a toy before its picture runs in, in ms.
const REST = 90;
// Seconds: a landed toy to the next one, and the belt's fade.
const NEXT = 0.085, FADE = 0.7;
// Seconds: a picture after a feed, a picture at a toy's hover, and its way out.
const FIRST = 1.9, SWAP = 0.95, OUT = 0.9;
// Ticks on the belt for one toy.
const TICKS = 14;

type Icon = Awaited<ReturnType<typeof mountIcon>>;
interface Card { id: string; el: HTMLElement; ic: HTMLElement; live: Promise<Icon | null> | null; icon: Icon | null }
interface Fly { el: HTMLElement; card: Card; lit: number; down: boolean }
interface Old { el: HTMLElement; x: number; y: number }
interface Reel { line: Line; fly: Fly[]; old: Old[]; t0: number; end: number }

let toys: Record<string, Toy>, series: Record<string, Series>, shelf: Record<Side, Roll[]>;
let stills = new Set<string>(), icons = new Set<string>();
let side: Side = 'toys', roll: Roll, cards: Card[] = [], reels: Reel[] = [], active = '', time = 0, rest = 0, pace = 1;
let picture: Picture;
// The feed draws at the screen's own rate; the trial control sets it to the menu's 30 fps.
const smooth = frameClock(240), stepped = frameClock(UI_FPS);
let clock: CRTClock = smooth;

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

function load(old: Old[]) {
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
  const r = Math.min(step * 0.36, d.width * 0.2, 104);
  run.style.setProperty('--ic', `${ic}px`);
  const cells = document.createDocumentFragment();
  // Old rows with no new row under them leave with the last one.
  reels = seen.map((row, i): Reel => {
    const line: Line = { x0: spots[0].left + ic / 2 - box.left, pitch, y: spots[row[0]].top + ic / 2 - box.top, cx: d.left + d.width / 2 - box.left, r, n: cols, k: Math.min(0.5, (2 * Math.PI * r) / cols / ic * 0.66), roll: 0 };
    // On a phone the reel stands at the screen's edge, past the last column.
    line.cx = Math.max(line.cx, line.x0 + (cols - 1) * pitch + clear(line));
    line.roll = box.width - line.cx + r * 1.5;
    const fly = row.map((n): Fly => {
      const el = document.createElement('div');
      el.className = 'sm-cell';
      el.innerHTML = flash(cards[n].id);
      cards[n].el.classList.add('is-wait');
      cells.append(el);
      return { el, card: cards[n], lit: -1, down: false };
    });
    return { line, fly, old: old.filter((o) => Math.abs(o.y - line.y) < step / 2 || (i === seen.length - 1 && o.y > line.y)), t0: i * LAG, end: lands(line) + (row.length - 1) * NEXT + FADE };
  });
  was.replaceChildren(...reels.flatMap((reel) => reel.old.map((o) => o.el)));
  run.replaceChildren(cells);
  const dpr = Math.min(2, devicePixelRatio || 1);
  belt.width = Math.round(box.width * dpr);
  belt.height = Math.round(box.height * dpr);
  belt.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// The belt is the dial's ring: a hairline and its ticks. It leaves the reel tick by tick.
function drawBelt(g: CanvasRenderingContext2D, { line: l, fly }: Reel, b: Beat, t: number) {
  const gone = Math.max(0, t - lands(l)), n = fly.length;
  const far = pose(l, -0.5, b), rail = new Path2D(), ticks = new Path2D();
  rail.moveTo(far.x, far.y);
  for (let i = 0; i <= n * TICKS; i++) {
    const p = pose(l, i / TICKS - 0.5, b), long = i % TICKS === 0 ? 7 : 3.5, sin = Math.sin(p.rot), cos = Math.cos(p.rot);
    rail.lineTo(p.x, p.y);
    ticks.moveTo(p.x + sin * long, p.y - cos * long);
    ticks.lineTo(p.x - sin * long, p.y + cos * long);
  }
  g.globalAlpha = Math.max(0, 1 - gone / FADE);
  g.strokeStyle = 'oklch(0.5 0.016 275 / 0.8)';
  g.stroke(rail);
  g.strokeStyle = 'oklch(0.74 0.016 275 / 0.85)';
  g.stroke(ticks);
  // The hub turns with the belt and runs on when the reel is empty.
  const x = l.cx + b.off, y = l.y + l.r, turn = -(b.s * 2 * Math.PI) / l.n + b.off / l.r;
  const hub = new Path2D();
  for (let i = 0; i < 12; i++) {
    const a = turn + i * Math.PI / 6, r0 = l.r * (i % 3 ? 0.27 : 0.2);
    hub.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    hub.lineTo(x + Math.cos(a) * l.r * 0.33, y + Math.sin(a) * l.r * 0.33);
  }
  // The hub goes when the last toy has left the reel.
  g.globalAlpha = Math.min(1, Math.max(0, 1 - (b.s - l.n) / 1.2));
  g.stroke(hub);
}

function place(reel: Reel, t: number) {
  const { line: l, fly, old } = reel, b = beat(l, t), half = fly[0].card.ic.offsetWidth / 2, end = lands(l);
  fly.forEach((f, seat) => {
    if (f.down) return;
    const p = pose(l, seat, b);
    if (f.lit < 0 && b.s >= seat) { f.lit = t; f.el.classList.add('is-lit'); }
    // The flash box springs open at the exit.
    const since = t - f.lit, pop = f.lit < 0 ? 1 : 1 + 0.2 * Math.exp(-6 * since) * Math.cos(11 * since);
    f.el.style.transform = `translate(${(p.x - half).toFixed(2)}px, ${(p.y - half).toFixed(2)}px) rotate(${p.rot.toFixed(4)}rad) scale(${(p.scale * pop).toFixed(4)})`;
    if (t >= end + seat * NEXT) land(f);
  });
  // The first toy pushes the old row out to the left.
  const lead = pose(l, 0, b), last = Math.max(...old.map((o) => o.x)), push = Math.max(0, last + l.pitch - lead.x);
  for (const o of old) {
    const x = o.x - push;
    o.el.style.transform = `translateX(${-push.toFixed(2)}px) rotate(${push ? (0.03 * b.v).toFixed(4) : 0}rad)`;
    o.el.style.opacity = String(Math.min(1, Math.max(0, (x - l.x0 + l.pitch * 0.9) / (l.pitch * 0.6))));
  }
}

// The square is on its card and plays on as the dial's own deal: white, ink, icon.
function land(f: Fly) {
  f.down = true;
  f.el.remove();
  f.card.ic.classList.add('is-intro');
  f.card.el.classList.remove('is-wait');
  f.card.el.classList.add('is-new');
}

function feed(_: number, dt: number): boolean {
  time += dt * pace;
  const g = belt.getContext('2d')!;
  g.clearRect(0, 0, belt.width, belt.height);
  g.lineWidth = 1;
  for (const reel of reels) {
    const t = Math.max(0, time - reel.t0);
    place(reel, t);
    if (t < reel.end) drawBelt(g, reel, beat(reel.line, t), t);
  }
  const last = reels[reels.length - 1];
  // The picture starts as the last row slows down.
  if (!active && time > last.t0 + lands(last.line) - 0.75) select(cards[0], FIRST);
  if (time < last.t0 + last.end) return true;
  done();
  return false;
}

function halt() {
  smooth.remove(feed);
  stepped.remove(feed);
  reels = [];
  was.replaceChildren();
  run.replaceChildren();
  belt.width = belt.width;
}

function done() {
  halt();
  for (const c of cards) c.el.classList.remove('is-wait');
  grid.append(...cards.filter((c) => !c.el.isConnected).map((c) => c.el));
  if (!active && cards.length) select(cards[0], FIRST);
}

// Any input during the feed lands the whole grid at once.
const skip = () => { if (reels.length) done(); };

// The toys on view stay as they are until the new row reaches them.
function lift(): Old[] {
  const box = app.getBoundingClientRect();
  const seen = cards.filter((c) => c.el.isConnected && !c.el.classList.contains('is-wait'))
    .map((c) => ({ c, at: c.el.getBoundingClientRect(), ic: c.ic.getBoundingClientRect() }))
    .filter(({ at }) => at.bottom > box.top && at.top < box.bottom);
  return seen.map(({ c, at, ic }) => {
    c.icon?.leave();
    c.el.className = 'sm-card is-old';
    c.ic.classList.remove('is-intro');
    c.el.style.cssText += `position: absolute; left: ${at.left - box.left}px; top: ${at.top - box.top}px; width: ${at.width}px;`;
    return { el: c.el, x: ic.left + ic.width / 2 - box.left, y: ic.top + ic.height / 2 - box.top };
  });
}

function show(next: Roll, still = false) {
  // A feed that is cut short lands first, so the next belt has a row to push.
  if (reels.length) { halt(); for (const c of cards) c.el.classList.remove('is-wait'); }
  const old = still || reduced() ? [] : lift();
  halt();
  roll = next;
  active = '';
  clearTimeout(rest);
  app.setAttribute('data-standby', '');
  drawTabs();
  build();
  // A sandboxed preview has no address to change.
  try { history.replaceState(null, '', `#${side}/${roll.key}`); } catch { /* The page works without it. */ }
  if (still || reduced()) { done(); return; }
  picture.clear(OUT);
  load(old);
  time = 0;
  feed(0, 0);
  clock.add(feed);
}

/* ---------- the readout ---------- */

const px = (el: Element, name: string) => parseFloat(getComputedStyle(el).getPropertyValue(name));

// The slab has one width for each letter, so the title's size is a sum.
function fitTitle() {
  const room = open.clientWidth - px(open, 'padding-left') - px(open, 'padding-right');
  title.style.setProperty('--fit', `${Math.min(104, open.clientWidth * 0.15, room / ((title.textContent ?? '').length * 0.475 + 0.34)).toFixed(1)}px`);
}

function select(c: Card, secs = SWAP) {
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
  app.style.setProperty('--wait', secs === FIRST ? '0.5s' : '0s');
  if (stills.has(c.id)) void picture.show(at(`shared/stills/${c.id}.webp`), reduced() ? 0 : secs, secs === FIRST ? 1 : 0.35);
  else picture.clear(OUT);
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
  if (b.dataset.pace) {
    pace = Number(b.dataset.pace);
    app.style.setProperty('--slow', String(1 / pace));
    for (const o of b.parentElement!.querySelectorAll<HTMLElement>('[data-pace]')) o.setAttribute('aria-pressed', String(o === b));
  }
  if (b.dataset.do === 'fps') { clock = clock === smooth ? stepped : smooth; b.setAttribute('aria-pressed', String(clock === stepped)); }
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
  picture = await makePicture($<HTMLCanvasElement>('pic'), () => clock, () => pace);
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
