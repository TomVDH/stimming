// Feeder: the live dial deals one reel of toys in the centre, with its own ring and flash.
// It moves aside, turns slot by slot, and feeds the toys into the grid from the bottom up.
// The dial, grid, controls and flash are the live menu's own (shared/menu/dial.css).
import { reduced } from './calm.js';
import { UI_FPS } from '../../shared/ui-motion.js';
import { inkOf } from '../../shared/access.js';
import { markLetters } from '../../shared/mark.js';
import { shotIcon } from '../../shared/series/shots.js';
import { makeCRT, frameClock, type CRT } from '../../shared/menu/crt.js';
import { mountIcon } from '../../shared/menu/icons/mount.js';
import { makePicture, type Picture } from './picture.js';
import { beat, plan, pose, stops, type Place, type Plan } from './belt.js';
import { rolls, pageOf, type Roll, type Series, type Side, type Toy } from './shelf.js';

const at = (path: string) => `../${path}`;
const page = (id: string) => at(pageOf(id));
const json = async <T>(path: string): Promise<T> => {
  const res = await fetch(at(path));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return await res.json() as T;
};
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $('app'), sides = $('sides'), strip = $('series'), grid = $('grid'), stage = $('stage'), run = $('run'), was = $('was'), dial = $('dial');
const title = $('title'), motto = $('motto'), open = $<HTMLAnchorElement>('open');

// The pointer rests this long on a toy before its picture runs in, in ms.
const REST = 90;
// Seconds: the live dial's gap between two slots as it deals; the first deal of a visit runs slower.
const DEAL = 0.052, BOOT = 0.11;
// Seconds: the live flash, the full dial's rest, and its move aside.
const FLASH = 0.54, HOLD = 0.45, ASIDE = 0.7;
// Seconds: one beat of the feed, and the whole feed's limit.
const BEAT = 0.3, FEED = 6;
// Seconds: the old toys' way out, a picture after a feed, and a picture at a toy's hover.
const OUT = 0.45, FIRST = 1.5, SWAP = 0.8;

type Icon = Awaited<ReturnType<typeof mountIcon>>;
interface Card { id: string; el: HTMLElement; ic: HTMLElement; live: Promise<Icon | null> | null; icon: Icon | null }
interface Fly { el: HTMLElement; card: Card; state: '' | 'run' | 'land' }
interface Spot { cx: number; cy: number; d: number }
interface Feed { plan: Plan; from: Spot; to: Spot; grid: Omit<Place, 'cx' | 'cy' | 'rad' | 'k'>; ic: number; fly: Fly[]; full: number[]; t0: number; deal: number; beat: number }

let toys: Record<string, Toy>, series: Record<string, Series>, shelf: Record<Side, Roll[]>;
let stills = new Set<string>(), icons = new Set<string>();
let side: Side = 'toys', roll: Roll, cards: Card[] = [], feed: Feed | null = null, active = '', time = 0, rest = 0, pace = 1, first = true;
let picture: Picture, crt: CRT | null = null, tube = document.createElement('i') as HTMLElement;
const clock = frameClock(UI_FPS);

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

/* ---------- the dial and its feed ---------- */

// The live dial's proportions: toys at 85% of its width, each 15% wide. A fuller dial has smaller toys.
const RAD = 0.425, SLOT = 0.15;

function load(wait: number) {
  const box = app.getBoundingClientRect(), d = stage.getBoundingClientRect();
  const spots = cards.filter((c) => c.el.isConnected).map((c) => c.ic.getBoundingClientRect());
  const ic = spots[0].width, top = spots[0].top;
  // The columns and rows are read from the live grid, so one reel fills the view.
  const cols = Math.max(1, spots.filter((s) => Math.abs(s.top - top) < 2).length);
  const pitch = getComputedStyle(grid).gridTemplateColumns.split(' ').map(parseFloat)[0] + px(grid, 'column-gap');
  const step = cards[0].el.offsetHeight + px(grid, 'row-gap');
  const view = Math.max(1, Math.floor((box.bottom - 12 - top - ic) / step) + 1);
  const count = Math.min(cards.length, cols * view);
  const last = spots[0].left + ic / 2 + (cols - 1) * pitch - box.left, y = top + ic / 2 + (view - 1) * step - box.top;

  // The dial opens in the centre of the screen, as in the live menu.
  const size = Math.min(box.height * 0.84, box.width * 0.86, 790), phone = matchMedia('(max-width: 860px)').matches;
  const from: Spot = { cx: box.width / 2, cy: box.height / 2, d: size };
  // Then it stands at the right, with its foot on the grid's bottom row.
  const aside = Math.min(size * (phone ? 0.5 : 0.86), d.width * 0.92);
  const cx = Math.max(phone ? 0 : d.left - box.left + d.width / 2 - 26, last + pitch);
  const to: Spot = { cx, cy: y - aside * RAD, d: aside };

  const way = plan(count, cols, view, Math.max(1, Math.round((cx - last) / pitch)));
  const deal = first ? BOOT : DEAL;
  const cells = document.createDocumentFragment();
  const fly = cards.slice(0, count).map((card, i): Fly => {
    const el = card.ic.cloneNode(true) as HTMLElement;
    // The deal runs clockwise from the top; the toy at 6 o'clock leaves first.
    const slot = ((Math.round(count / 2) - i) % count + count) % count;
    el.style.setProperty('--slot-ink', card.el.style.getPropertyValue('--slot-ink'));
    el.style.setProperty('--stagger', `${(wait + slot * deal) / pace}s`);
    el.classList.add('is-intro');
    cells.append(el);
    return { el, card, state: '' };
  });
  for (const c of cards) c.el.classList.add('is-wait');
  run.style.setProperty('--ic', `${ic}px`);
  run.replaceChildren(cells);
  // The beat after which each row is full.
  const full = Array.from({ length: Math.ceil(count / cols) }, (_, row) => {
    for (let b = 0, runs = 0; ; b++) if (way.beats[b] && ++runs === stops(way, row * cols)) return b + 1;
  });
  feed = { plan: way, from, to, grid: { last, pitch, y, step }, ic, fly, full, t0: wait, deal, beat: Math.min(BEAT, FEED / way.beats.length) };
  first = false;
  dial.classList.remove('is-ring-in', 'is-feed');
  dial.style.setProperty('--left', '1');
  crt?.setStandby(true, true);
  crt?.setSleeping(false);
}

function draw(f: Feed, t: number): boolean {
  const { plan: p, fly, full } = f;
  const dealt = (p.count - 1) * f.deal + FLASH + HOLD, start = dealt + ASIDE, b = (t - start) / f.beat;
  const q = Math.min(1, Math.max(0, (t - dealt) / ASIDE)), go = q * q * (3 - 2 * q);
  const cx = f.from.cx + (f.to.cx - f.from.cx) * go, cy = f.from.cy + (f.to.cy - f.from.cy) * go, d = f.from.d + (f.to.d - f.from.d) * go;
  const now = beat(p, b), runs = p.beats.filter(Boolean).length, left = Math.min(1, Math.max(0, (runs - now.run) / 3));

  // The ring plays the live dial's entrance, then turns with the feed and fades as the dial runs empty.
  if (t >= 0) dial.classList.add(t < 1.25 ? 'is-ring-in' : 'is-feed');
  dial.style.cssText = `width: ${d}px; left: ${cx - d / 2}px; top: ${cy - d / 2}px; --turn: ${(now.run * 360 / p.count).toFixed(2)}deg; --left: ${left.toFixed(2)};`;
  crt?.setSpot(cx, cy, d * 0.6);
  tube.style.opacity = String(Math.min(1, Math.max(0, t / 0.3)) * left);

  const place: Place = { ...f.grid, cx, cy, rad: d * RAD, k: d * Math.min(SLOT, 2 * Math.PI * RAD / p.count * 0.92) / f.ic };
  fly.forEach((o, i) => {
    const at = pose(p, place, i, now), col = i % p.cols;
    if (!o.state && b > 0 && now.run > i) { o.state = 'run'; o.el.classList.replace('is-intro', 'is-run'); }
    if (o.state === 'run' && t >= start + full[Math.floor(i / p.cols)] * f.beat + col * DEAL) {
      o.state = 'land';
      // The flash plays on from its white square.
      o.el.style.setProperty('--stagger', `${-0.076 / pace}s`);
      o.el.classList.replace('is-run', 'is-intro');
    }
    o.el.style.transform = `translate(${(at.x - f.ic / 2).toFixed(1)}px, ${(at.y - f.ic / 2).toFixed(1)}px) scale(${at.scale.toFixed(3)})`;
  });
  // The picture comes as the dial goes.
  if (!active && runs - now.run < 1.5) select(cards[0], FIRST);
  return t < start + Math.max(p.beats.length, full[full.length - 1]) * f.beat + p.cols * DEAL + FLASH;
}

function tick(_: number, dt: number): boolean {
  time += dt * pace;
  if (was.firstChild && time > OUT) was.replaceChildren();
  if (feed && draw(feed, time - feed.t0)) return true;
  if (feed) done();
  return false;
}

function halt() {
  clock.remove(tick);
  feed = null;
  was.replaceChildren();
  run.replaceChildren();
  dial.classList.remove('is-ring-in', 'is-feed');
  tube.style.opacity = '0';
  crt?.setSleeping(true);
}

function done() {
  const fed = feed;
  halt();
  cards.forEach((c, i) => {
    c.el.classList.remove('is-wait');
    // The names open from the bottom row up.
    if (fed && i < fed.plan.count) { c.el.style.setProperty('--late', `${(fed.full.length - 1 - Math.floor(i / fed.plan.cols)) * 0.1 + (i % fed.plan.cols) * 0.03}s`); c.el.classList.add('is-new'); }
  });
  grid.append(...cards.filter((c) => !c.el.isConnected).map((c) => c.el));
  if (!active && cards.length) select(cards[0], FIRST);
}

// Any input during the feed lands the whole grid at once.
const skip = () => { if (feed) done(); };

// The toys on view flash white and go, from the bottom row up.
function lift(): HTMLElement[] {
  const box = app.getBoundingClientRect();
  const seen = cards.filter((c) => c.el.isConnected && !c.el.classList.contains('is-wait'))
    .map((c) => ({ c, at: c.el.getBoundingClientRect() }))
    .filter(({ at }) => at.bottom > box.top && at.top < box.bottom);
  return seen.map(({ c, at }) => {
    c.icon?.leave();
    c.el.className = 'sm-card is-out';
    c.ic.classList.remove('is-intro');
    c.el.style.cssText += `position: absolute; left: ${at.left - box.left}px; top: ${at.top - box.top}px; width: ${at.width}px; --late: ${((box.bottom - at.bottom) / box.height * 0.22 / pace).toFixed(3)}s;`;
    return c.el;
  });
}

function show(next: Roll, still = false) {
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
  was.replaceChildren(...old);
  time = 0;
  load(old.length ? OUT : 0);
  tick(0, 0);
  clock.add(tick);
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
  if (!c || feed || e.pointerType === 'touch' || within(c, e.relatedTarget)) return;
  clearTimeout(rest);
  rest = window.setTimeout(() => { select(c); enliven(c); }, REST);
});
grid.addEventListener('pointermove', (e) => { const c = cardOf(e); c?.icon?.move(c.icon.local(e)); }, { passive: true });
grid.addEventListener('pointerout', (e) => { const c = cardOf(e); if (c && !within(c, e.relatedTarget)) { clearTimeout(rest); c.icon?.leave(); } });
grid.addEventListener('focusin', (e) => { const c = cardOf(e); if (c && !feed) { select(c); enliven(c); } });
grid.addEventListener('focusout', (e) => cardOf(e)?.icon?.leave());
grid.addEventListener('pointerdown', (e) => { tapped = e.pointerType === 'touch' ? active : ''; });
grid.addEventListener('wheel', skip, { passive: true });
grid.addEventListener('click', (e) => {
  if (feed) { e.preventDefault(); skip(); return; }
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
  show(roll);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (feed && [' ', 'Escape', 'Enter'].includes(e.key)) { e.preventDefault(); skip(); return; }
  if (document.activeElement?.closest('button')) return;
  const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
  if (!by || feed) return;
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
  picture = await makePicture($<HTMLCanvasElement>('pic'), clock, () => pace);
  // The dial's tube shows its standby grain, as in the live menu.
  crt = await makeCRT(app, clock, { notch: false }).catch(() => null);
  tube = app.querySelector<HTMLElement>('.sm-crt') ?? tube;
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
