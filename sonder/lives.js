// @ts-check
// Sonder: names and lives beside the windows.
// Far off, labels stand in columns beside the tower, each with a line to its window.
// Nearer, they sit under the windows; close up, one card tells of the home in the middle.
// A home's people come from its number and its tower's seed, never from chance.
import { Raycaster, Vector2, Vector3 } from 'three';
import { NAMES, STORIES } from './lives-text.js';

/** Metres across the picture where the close view begins and ends, and the far view. */
const CLOSE = [14, 16], FAR = [44, 40];
/** Pixels a column of labels needs beside the tower. */
const MARGIN = 170;
/** Seconds a set of labels stays, and seconds between two new ones. */
const STAY = 14, EVERY = 0.22;
/** Seconds a home holds the middle before its card shows. */
const SETTLE = 0.35;
/** Seconds a fade takes, and a label's move to a new alignment. */
const FADE = 0.9, SHIFT = 0.22;
/** Pixels between a window and its card, and round each label. */
const GAP = 34, AIR = 8;
/** The most labels at once in each view, on a phone and on a wider screen. The close view's card is the fifth. */
const MOST = { far: [5, 5], near: [4, 5], close: [2, 4] };

/** The same numbers always give the same choice, 0 to 1. */
const hash = (/** @type {number[]} */ ...n) => {
  let a = 0x9E3779B9;
  for (const v of n) { a = Math.imul(a ^ (v | 0), 0x85EBCA6B); a ^= a >>> 13; a = Math.imul(a, 0xC2B2AE35); a ^= a >>> 16; }
  return (a >>> 0) / 4294967296;
};
const pick = (list, v) => list[Math.min(list.length - 1, Math.floor(v * list.length))];

// What a figure in the window asks of the household.
const PAIR = new Set([8, 9, 11, 15, 16, 26]), CHILD = new Set([5, 10, 31]);
const BANDS = { young: [23, 34], mid: [37, 58], old: [69, 86] };
/** @param {import('./lives-text.js').Story} s @param {number} use @param {number} who */
export const fits = (s, use, who) => (!s.use || s.use.includes(use)) && (!s.see || s.see.includes(who)) && holds(s, who);
/** True when the household can have this figure. @param {import('./lives-text.js').Story} s @param {number} who */
export const holds = (s, who) => (!PAIR.has(who) || s.home.includes('b')) && (!CHILD.has(who) || s.home.includes('c'));

/**
 * @typedef {{ name: string, age: string, more: string }} Person
 * @typedef {{ id: number, f: number, col: number, names: string, people: Person[], lit: string, dark: string, story: number, windows: { face: any, col: number, room: number }[] }} Home
 */

/**
 * The household of every flat of a tower; its living room picks the story.
 * @param {{ slot: { cols: number }, faces: any[], plans: any, homes: { room: any, layout: any }[] }} tower
 * @returns {Map<number, Home>} By number: the floor times 1024, plus the column that owns the flat's main room.
 */
export function households(tower) {
  const seed = tower.plans.seed ?? 0, used = STORIES.map(() => 0), homes = new Map();
  const rooms = tower.homes.filter(h => h.room.use >= 1 && h.room.use <= 5 && h.room.suite?.name !== 'lounge').sort((a, b) => a.room.f - b.room.f || a.room.col - b.room.col);
  // Rooms of one flat share their suite; floors may share it too.
  const flats = new Map(), homeOf = new Map();
  for (const h of rooms) {
    const { f, col, suite } = h.room, key = suite ?? h.room;
    if (!flats.has(f)) flats.set(f, new Map());
    const floor = flats.get(f);
    floor.set(key, [...(floor.get(key) ?? []), h]);
  }
  for (const flat of [...flats.values()].flatMap(floor => [...floor.values()])) {
    const main = flat.reduce((a, b) => b.room.use < a.room.use ? b : a);
    const { room, layout } = main, { f, col } = room, who = layout.who[0], h = k => hash(seed, f, col, k);
    let fit = STORIES.map((s, i) => i).filter(i => fits(STORIES[i], room.use, who));
    // A story about the figure in the window comes first.
    const seen = fit.filter(i => STORIES[i].see);
    if (seen.length) fit = seen;
    if (!fit.length) continue;
    // The figures in the other rooms belong to the same people.
    const whole = fit.filter(i => flat.every(o => holds(STORIES[i], o.layout.who[0])));
    if (whole.length) fit = whole;
    // The least told story goes next, so repeats lie far apart.
    const least = Math.min(...fit.map(i => used[i]));
    const i = fit.filter(j => used[j] === least).sort((a, b) => h(a + 100) - h(b + 100))[0], s = STORIES[i];
    used[i]++;
    const kin = pick(NAMES, h(1)), other = h(2) < 0.55 ? kin : pick(NAMES, h(3)), age = s.band === 'old' ? 'old' : 'young';
    const [low, top] = BANDS[s.band], kid = s.home.includes('c'), lo = kid ? Math.max(low, 29) : low, hi = kid ? Math.min(top, 47) : top, first = lo + Math.floor(h(4) * (hi - lo + 1)), taken = [];
    const people = [...s.home].map((p, k) => {
      const list = (p === 'b' ? other : kin)[p === 'c' ? 'young' : age].filter(n => !taken.includes(n)), name = pick(list, h(10 + k));
      taken.push(name);
      const years = p === 'a' ? first : p === 'b' ? Math.max(lo, first + Math.floor(h(5) * 9) - 4) : 6 + Math.floor(h(6) * (s.band === 'young' ? 2 : 5));
      return { name, age: s.age?.[p] ?? String(years), more: s.more[p] ?? '' };
    });
    // A line may name the others in the home: {b} is the second adult.
    const named = Object.fromEntries([...s.home].map((p, k) => [`{${p}}`, taken[k]]));
    for (const p of people) p.more = p.more.replace(/\{[abc]\}/g, m => named[m]);
    const names = taken.length < 3 ? taken.join(' and ') : `${taken.slice(0, -1).join(', ')} and ${taken.at(-1)}`;
    for (const o of flat) homeOf.set(f * 1024 + o.room.col, f * 1024 + col);
    homes.set(f * 1024 + col, { id: f * 1024 + col, f, col, names, people, lit: s.lit, dark: s.dark, story: i, windows: [] });
  }
  // Every window of a flat leads to its one home.
  for (const face of tower.faces) for (let f = 0; f < face.floors; f++) face.cols.forEach((_, c) => {
    const o = tower.plans[(f * tower.slot.cols + face.col0 + c) * 4 + 3];
    if (o >= 0) homes.get(homeOf.get(f * 1024 + o % 1024))?.windows.push({ face, col: face.col0 + c, room: o % 1024 });
  });
  return homes;
}

const V = new Vector3(), N = new Vector3(), E = new Vector3(), ray = new Raycaster(), DOT = new Vector2();
const apart = (a, b) => a.x1 + AIR < b.x0 || b.x1 + AIR < a.x0 || a.y1 + AIR < b.y0 || b.y1 + AIR < a.y0;
const el = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });

/**
 * The layer over the stage.
 * @param {object} o
 * @param {HTMLElement} o.stage
 * @param {() => boolean} o.reduced
 * @param {(slot: any, f: number, c: number) => string} o.state
 * @param {(slot: any, f: number, c: number) => boolean} o.bare True when no cloth hides a window.
 * @param {() => { top: number, bottom: number }} o.cover The strips the bar takes.
 * @param {(at: { yaw: number, x: number, y: number, z: number } | null) => void} o.go Moves the view to a window; null moves it back.
 * @param {() => void} o.wake
 */
export function makeLives({ stage, reduced, state, bare, cover, go, wake }) {
  let on = false, t = 0, next = 0, check = 0, since = 0, came = false, byKey = false;
  let strips = { top: 0, bottom: 0 }, stripsAt = -9;
  /** @type {'far' | 'near' | 'close'} */
  let mode = 'near';
  /** @type {WeakMap<any, Map<number, Home>>} */
  const known = new WeakMap();
  /** @typedef {{ home: Home, at: any, node: HTMLElement, line: HTMLElement, lit: boolean, w: number, h: number, side: number, how: 'under' | 'right' | 'left', rx: number, ry: number, fresh: boolean, born: number, gone: number, box: any }} Label */
  /** @type {Label[]} */
  let labels = [];
  // Homes told this visit; each waits until the others have had a turn.
  const told = new Set();
  const root = el('section', 'lives tx');
  root.setAttribute('role', 'document');
  root.setAttribute('aria-label', 'Lives in the tower');
  root.hidden = true;
  const list = el('ul', 'lives-list'), card = el('article', 'lives-card');
  card.tabIndex = 0;
  card.inert = true;
  card.setAttribute('aria-live', 'polite');
  root.append(list, card);
  stage.append(root);
  // A press on a label is not a press on the window behind it.
  for (const n of ['pointerdown', 'pointerup', 'click']) root.addEventListener(n, e => e.stopPropagation());

  const lit = (tower, h) => h.windows.some(w => shone(tower, h, w));
  // A point of a face in the world: u in windows from its left, y in floors.
  const spot = (tower, y, face, u) => tower.group.localToWorld(V.copy(face.origin).addScaledVector(face.tangent, u * face.pitch).setY(face.origin.y + y * face.floorH));
  const shone = (tower, h, w) => !['dark', 'none'].includes(state(tower.slot, h.f, w.col));
  /**
   * Where a home stands in the picture, through the face and room that show it best; null when none does.
   * A lit room goes first. `only` asks for one room of the flat.
   */
  const place = (tower, h, { camera, W, H }, only = -1) => {
    let best = null, at = -1, most = 0, top = 0, last = null, d = 0;
    for (const w of h.windows) {
      if (only >= 0 && w.room !== only) continue;
      const { face } = w;
      if (face !== last) {
        last = face;
        N.copy(face.normal).transformDirection(tower.group.matrixWorld);
        tower.group.localToWorld(V.copy(face.origin));
        d = N.dot(E.subVectors(camera.position, V).normalize());
      }
      const s = d + (shone(tower, h, w) ? 2 : 0);
      if (d > 0.28 && s > top + 0.001) { top = s; most = d; best = face; at = w.room; }
    }
    if (!best) return null;
    // A lone face holds one window, so a room's front is every lone face on that side.
    const own = h.windows.filter(w => w.room === at && (w.face === best || best.lone && w.face.lone && w.face.rotY === best.rotY) && state(tower.slot, h.f, w.col) !== 'none');
    if (!own.length) return null;
    const dot = (face, u, y) => {
      spot(tower, h.f + y, face, u).project(camera);
      return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H, V.z];
    };
    const ends = own.flatMap(w => [0.1, 0.9].map(u => dot(w.face, w.col - w.face.col0 + u, 0.5))).sort((a, b) => a[0] - b[0]), a = ends[0], b = ends[ends.length - 1];
    if (ends.some(q => q[2] > 1)) return null;
    const mid = own[own.length >> 1], u = mid.col - mid.face.col0 + 0.5, m = dot(mid.face, u, 0.5);
    return { x0: a[0], x1: b[0], y: (a[1] + b[1]) / 2, half: Math.abs(dot(best, 0, 0)[1] - dot(best, 0, 1)[1]) / 2, mx: m[0], my: m[1], face: mid.face, d: most, u, f: h.f, room: at };
  };
  // True when no other face of the tower stands before this one.
  // It tests the flat faces only: a ray at the whole city costs 14 ms.
  const open = (tower, p, { camera, W, H }) => {
    if (!p.face.mesh) return true;
    ray.setFromCamera(DOT.set(p.mx / W * 2 - 1, 1 - p.my / H * 2), camera);
    const hit = ray.intersectObjects(tower.faces.flatMap(q => q.mesh ? [q.mesh] : []), false)[0];
    // A curved pane stands off its face's plane, so a near miss is no wall.
    return !hit || hit.object === p.face.mesh || hit.distance > ray.ray.origin.distanceTo(spot(tower, p.f + 0.5, p.face, p.u)) - 1;
  };
  const glassOf = p => ({ x0: p.x0, x1: p.x1, y0: p.y - p.half * 0.6, y1: p.y + p.half * 0.6 });
  const seen = (p, f) => p.mx > 8 && p.mx < f.W - 8 && p.my > f.top && p.my < f.H - f.bottom;
  const inside = (b, f) => b.x0 > 10 && b.x1 < f.W - 10 && b.y0 > f.top && b.y1 < f.H - f.bottom;
  // The tower's left and right edge in the picture.
  const edges = (tower, { camera, W, H }, y) => {
    let x0 = Infinity, x1 = -Infinity;
    for (const face of tower.faces) if (!face.podium) for (const u of [0, face.width ?? face.cols.length * face.pitch]) {
      tower.group.localToWorld(V.copy(face.origin).addScaledVector(face.tangent, u).setY(y)).project(camera);
      const x = (V.x + 1) / 2 * W;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    }
    return { x0, x1, left: x0 >= MARGIN, right: W - x1 >= MARGIN };
  };

  /* ---------- the places of the labels ---------- */
  // Under its window, or level with it at the right or the left.
  const beside = (l, f, how = l.how) => {
    const p = l.at, ends = how === 'left' || (how === 'under' && p.x0 + l.w > f.W - 12);
    const x0 = how === 'right' ? p.x1 + 12 : how === 'left' ? p.x0 - 12 - l.w : ends ? p.x1 - l.w : Math.max(p.x0, 12), y0 = how === 'under' ? p.y + p.half * 0.66 : p.y - l.h / 2;
    return { x0, x1: x0 + l.w, y0, y1: y0 + l.h, side: ends ? -1 : 1 };
  };
  // Picks the first place that hides no lit window and no other label.
  const settle = (l, f, taken) => {
    for (const how of /** @type {const} */ (['under', 'right', 'left'])) {
      const b = beside(l, f, how);
      if (inside(b, f) && taken.every(o => apart(o, b))) { l.how = how; l.box = b; l.side = b.side; return true; }
    }
    return false;
  };
  const sideOf = (p, e) => !e.left ? 1 : !e.right ? -1 : p.mx < (e.x0 + e.x1) / 2 ? -1 : 1;
  // A column keeps the order of its windows, so no two lines cross.
  const column = (side, e, f) => {
    const own = labels.filter(l => !l.gone && l.side === side).sort((a, b) => a.at.y - b.at.y), low = f.H - f.bottom - 10;
    let y = f.top + 6;
    for (const l of own) { const y0 = Math.max(y, l.at.y - l.h / 2); l.box = { y0, y1: y0 + l.h }; y = l.box.y1 + AIR; }
    y = low;
    for (const l of own.reverse()) { if (l.box.y1 > y) { l.box.y1 = y; l.box.y0 = y - l.h; } y = l.box.y0 - AIR; }
    for (const l of own) { l.box.x0 = side < 0 ? Math.max(12, e.x0 - 34 - l.w) : Math.min(f.W - 12 - l.w, e.x1 + 34); l.box.x1 = l.box.x0 + l.w; }
  };
  const room = (side, f) => labels.filter(l => !l.gone && l.side === side).reduce((s, l) => s + l.h + AIR, 0) < f.H - f.top - f.bottom - 70;

  const write = (l, light) => {
    l.lit = light;
    l.node.replaceChildren(el('b', 'tx-kind', l.home.names), el('span', 'lives-line', light ? l.home.lit : l.home.dark));
    l.node.classList.toggle('is-dark', !light);
    measure(l);
  };
  const measure = l => {
    // A balanced line is narrower than its box: the box shrinks to it.
    l.node.style.width = '';
    const wide = [...l.node.children].map(c => { const g = document.createRange(); g.selectNodeContents(c); return g.getBoundingClientRect().width; });
    l.node.style.width = `${Math.ceil(Math.max(...wide)) + 1}px`;
    l.w = l.node.offsetWidth; l.h = l.node.offsetHeight;
  };
  const retire = l => {
    if (l.gone) return;
    l.gone = t;
    if (l.node.contains(document.activeElement)) stage.focus({ preventScroll: true });
    l.node.inert = true;
    l.node.classList.remove('on');
    l.line.classList.remove('on');
  };
  const visit = (tower, l) => {
    const p = l.at;
    N.copy(p.face.normal).transformDirection(tower.group.matrixWorld);
    spot(tower, l.home.f + 0.5, p.face, p.u);
    came = true;
    go({ yaw: Math.atan2(N.x, N.z) * 180 / Math.PI, x: V.x, y: V.y, z: V.z });
  };
  const shines = (tower, h) => h.windows.some(w => shone(tower, h, w) && bare(tower.slot, h.f, w.col));
  const most = f => MOST[mode][f.W < 640 ? 0 : 1];
  // Adds one label; false when the picture has no place for another.
  const add = (tower, homes, f, e) => {
    const live = labels.filter(l => !l.gone), close = mode === 'close';
    // A set fills in its first half, so each label has time to be read.
    if (live.length >= most(f) || live.length && !reduced() && t - since > STAY / 2) return false;
    const stories = new Set(live.map(l => l.home.story)), here = new Set(labels.map(l => l.home));
    let some = [...homes.values()].filter(h => !here.has(h) && h !== C.home && h !== C.want && !told.has(h.id) && !stories.has(h.story) && (mode !== 'far' || shines(tower, h)))
      .map(h => ({ h, p: place(tower, h, f), s: 0 })).filter(({ p }) => p && p.d > 0.45 && p.x1 - p.x0 > 8 && seen(p, f));
    if (!some.length) { told.clear(); return false; }
    // Even over the picture: the home farthest from the other labels.
    for (const c of some) c.s = Math.min(f.H, ...live.map(l => Math.hypot((l.at.mx - c.p.mx) * 0.6, l.at.my - c.p.my))) + 120 * hash(Math.floor(t * 10), c.p.mx, c.p.my);
    // Nearer, the dark homes come after the lit ones.
    if (mode === 'near') for (const c of some) if (!shines(tower, c.h)) c.s -= f.H * 2;
    some = some.sort((a, b) => b.s - a.s).slice(0, 10);
    // The lit windows in the picture: no caption covers one.
    const glow = mode === 'far' ? [] : [...homes.values()].flatMap(h => [...new Set(h.windows.filter(w => shone(tower, h, w)).map(w => w.room))].map(room => ({ h, p: place(tower, h, f, room) }))).filter(c => c.p && seen(c.p, f)).map(c => ({ h: c.h, room: c.p.room, b: glassOf(c.p) }));
    for (const { h, p } of some) {
      const side = mode === 'far' ? sideOf(p, e) : 1;
      if (mode === 'far' && !room(side, f)) continue;
      if (!close && !open(tower, p, f)) { told.add(h.id); continue; }
      const item = el('li', 'lives-item'), node = /** @type {HTMLButtonElement} */ (el('button', 'lives-label')), line = el('i', 'lives-lead');
      node.type = 'button';
      line.setAttribute('aria-hidden', 'true');
      item.append(line, node);
      list.append(item);
      /** @type {Label} */
      const l = { home: h, at: p, node, line, lit: true, w: 0, h: 0, side, how: 'under', rx: 0, ry: 0, fresh: true, born: t, gone: 0, box: null };
      write(l, lit(tower, h));
      if (mode !== 'far') {
        const others = [...live.map(o => o.box), ...(C.home && C.box ? [C.box] : [])], clear = glow.filter(g => g.h !== h || g.room !== p.room).map(g => g.b);
        // A full house leaves no dark wall: then a caption may stand on a lit window.
        if (!(settle(l, f, [...others, ...clear]) || settle(l, f, others)) || !live.every(o => apart(o.box, glassOf(p)))) { item.remove(); if (!l.lit) told.add(h.id); continue; }
      }
      node.addEventListener('click', ev => { visit(tower, l); byKey = !ev.detail; });
      told.add(h.id);
      if (!live.length) since = t;
      labels.push(l);
      node.getBoundingClientRect();
      node.classList.add('on');
      line.classList.add('on');
      return true;
    }
    // No place for those left: the round starts again.
    if (!live.length) told.clear();
    return false;
  };
  // True when the picture holds a home that has no label now.
  const others = (tower, homes, f) => {
    const here = new Set(labels.map(l => l.home));
    return [...homes.values()].some(h => {
      if (here.has(h) || h === C.home || mode === 'far' && !shines(tower, h)) return false;
      const p = place(tower, h, f);
      return p && p.d > 0.45 && p.x1 - p.x0 > 8 && seen(p, f);
    });
  };
  const drop = l => l.node.parentElement?.remove();
  // Draws a label at its window, with the rest of the way to its place eased.
  const draw = (l, dt) => {
    const p = l.at, b = l.box;
    if (b && !l.gone) {
      const k = l.fresh || reduced() ? 1 : 1 - Math.exp(-dt / SHIFT);
      l.rx += (b.x0 - p.mx - l.rx) * k; l.ry += (b.y0 - p.my - l.ry) * k;
      l.fresh = false;
    }
    const x = p.mx + l.rx, y = p.my + l.ry;
    l.node.dataset.side = l.side > 0 ? 'right' : 'left';
    l.node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    l.line.hidden = mode !== 'far';
    if (mode !== 'far') return;
    // The line runs from the name to the near edge of the window.
    const x0 = l.side > 0 ? x - 6 : x + l.w + 6, y0 = y + 11, x1 = l.side > 0 ? p.x1 + 2 : p.x0 - 2, y1 = p.y;
    l.line.style.width = `${Math.hypot(x1 - x0, y1 - y0).toFixed(1)}px`;
    l.line.style.transform = `translate3d(${x0.toFixed(1)}px, ${y0.toFixed(1)}px, 0) rotate(${Math.atan2(y1 - y0, x1 - x0).toFixed(4)}rad)`;
  };

  /* ---------- the card: the home in the middle of the picture ---------- */
  const C = { home: /** @type {Home | null} */ (null), want: /** @type {Home | null} */ (null), box: /** @type {any} */ (null), room: -1, since: 0, off: -9, look: -9, lit: false, side: -1, w: 0, h: 0 };
  const back = /** @type {HTMLButtonElement} */ (el('button', 'lives-back tx-label', 'Whole tower'));
  back.type = 'button';
  back.addEventListener('click', () => { came = false; stage.focus({ preventScroll: true }); go(null); });
  const fill = (tower, h) => {
    C.lit = lit(tower, h);
    // One person needs no list: the age joins the name.
    const alone = h.people.length < 2, dl = el('dl', 'lives-people');
    for (const p of h.people) {
      const dt = el('dt', 'tx-label', alone ? '' : `${p.name}, ${p.age}`);
      dl.append(...(alone ? [] : [dt]), el('dd', 'tx-read', p.more));
    }
    card.replaceChildren(el('h2', 'tx-kind', alone ? `${h.names}, ${h.people[0].age}` : h.names), el('p', 'lives-line', C.lit ? h.lit : h.dark), dl, ...(came ? [back] : []));
    C.w = card.offsetWidth; C.h = card.offsetHeight;
  };
  const cardOff = () => { C.want = null; if (C.home) { C.home = C.box = null; C.off = t; card.inert = true; card.classList.remove('on'); } };
  const middle = (tower, homes, f) => {
    if (t >= C.look || !C.want) {
      C.look = t + 0.2;
      // The home nearest the middle; the one on show wins a close call.
      let best = null, room = -1, near = f.H * 0.2;
      for (const h of homes.values()) for (const own of new Set(h.windows.map(w => w.room))) {
        const p = place(tower, h, f, own);
        if (!p) continue;
        const d = Math.hypot(Math.max(p.x0 - f.W / 2, 0, f.W / 2 - p.x1), Math.max(Math.abs(p.y - f.H / 2) - p.half, 0)) - (h === C.home && own === C.room ? p.half * 0.5 : 0);
        if (d < near) { near = d; best = h; room = own; }
      }
      if (best !== C.want || room !== C.room) { if (C.home) cardOff(); C.want = best; C.room = room; C.since = t; }
    }
    const h = C.want, at = h && place(tower, h, f, C.room);
    if (!h || !at) { cardOff(); return; }
    if (!C.home && (reduced() || (t - C.since > SETTLE && t - C.off > FADE * 0.6))) {
      C.home = h;
      fill(tower, h);
      // The card takes the darker side; the wider one when both are as dark.
      const lamps = side => [...homes.values()].filter(o => o !== h && o.f === h.f && lit(tower, o)).map(o => place(tower, o, f)).filter(p => p && (side < 0 ? p.x1 < at.x0 && p.x1 > 0 : p.x0 > at.x1 && p.x0 < f.W)).length;
      const left = at.x0 > C.w + GAP + 24, right = f.W - at.x1 > C.w + GAP + 24, bias = lamps(-1) - lamps(1);
      C.side = left !== right ? (left ? -1 : 1) : bias ? (bias < 0 ? -1 : 1) : at.x0 > f.W - at.x1 ? -1 : 1;
      card.inert = false;
      card.classList.add('on');
      // A home opened by key takes the focus, so its card reads on.
      if (byKey) { byKey = false; card.focus({ preventScroll: true }); }
    }
    if (!C.home) return;
    if (lit(tower, h) !== C.lit) fill(tower, h);
    const slim = f.W < 640, low = f.H - f.bottom - C.h - 12;
    const x = slim ? 16 : C.side < 0 ? Math.max(24, at.x0 - GAP - C.w) : Math.min(f.W - C.w - 24, at.x1 + GAP), y = slim ? low : Math.min(low, Math.max(f.top + 12, at.y - C.h / 2));
    C.box = { x0: x, x1: x + C.w, y0: y, y1: y + C.h };
    card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };

  return {
    get on() { return on; },
    get mode() { return mode; },
    /** @param {boolean} [to] @returns {boolean} The new state. */
    toggle(to = !on) {
      on = to;
      root.hidden = !on;
      if (!on) { labels.forEach(drop); labels = []; cardOff(); came = byKey = false; }
      next = 0;
      wake();
      return on;
    },
    /** A new size of the stage: every label is measured again. */
    resize() { stripsAt = -9; if (!on) return; labels.forEach(measure); C.w = card.offsetWidth; C.h = card.offsetHeight; },
    /**
     * Runs inside a drawn frame, so a resting page does nothing here.
     * @param {number} dt
     * @param {{ camera: any, W: number, H: number, span: number, tower: any, quiet: boolean }} view quiet: something else has the stage.
     */
    step(dt, view) {
      if (!on || !view.tower.homes) return;
      t += dt;
      if (t - stripsAt > 1) { stripsAt = t; strips = cover(); }
      const { tower, span, quiet } = view, f = { ...view, top: strips.top, bottom: strips.bottom };
      if (!known.has(tower)) known.set(tower, households(tower));
      const homes = known.get(tower);
      tower.group.updateMatrixWorld();
      // The zoom picks the alignment; the far view needs air beside the tower.
      const look = V.set(0, 0, -1).applyQuaternion(view.camera.quaternion), far = Math.hypot(view.camera.position.x - tower.group.position.x, view.camera.position.z - tower.group.position.z);
      const e = edges(tower, f, view.camera.position.y + look.y * far);
      const to = span < CLOSE[mode === 'close' ? 1 : 0] ? 'close' : span > FAR[mode === 'far' ? 1 : 0] && (e.left || e.right) ? 'far' : 'near';
      let moved = false;
      if (to !== mode) { mode = to; next = 0; root.dataset.view = mode; labels.forEach(measure); moved = true; }
      if (span > CLOSE[1] && C.home) came = false;
      if (mode === 'close' && !quiet) middle(tower, homes, f); else cardOff();
      const now = labels.filter(l => !l.gone || t - l.gone < FADE);
      for (const l of labels) if (!now.includes(l)) drop(l);
      labels = now;
      for (const l of labels) { const p = place(tower, l.home, f); if (p) { if (p.room !== l.at.room) { l.rx += l.at.mx - p.mx; l.ry += l.at.my - p.my; } l.at = p; } if (!p || quiet || !seen(l.at, f) || l.home === C.home) retire(l); }
      if (mode === 'far') {
        for (const l of labels) if (!l.gone) l.side = sideOf(l.at, e);
        column(-1, e, f);
        column(1, e, f);
      }
      const taken = mode === 'close' && C.box ? [C.box] : [];
      for (const l of labels) {
        if (l.gone) continue;
        const light = lit(tower, l.home);
        if (mode !== 'far') { if (!moved || !settle(l, f, taken)) l.box = beside(l, f); l.side = l.box.side; }
        // A caption may hang over the edge a little before it leaves.
        const out = mode === 'far' ? l.box.y0 < f.top : !inside(l.box, f) || !taken.every(o => apart(o, l.box));
        if (out || (!light && mode === 'far')) { retire(l); continue; }
        if (light !== l.lit) write(l, light);
        taken.push(l.box);
      }
      // The whole set makes way for the next; a label in use holds it.
      const live = labels.filter(l => !l.gone);
      if (live.length && t - since > STAY && t >= next && !reduced() && !quiet) {
        next = t + 1;
        if (!live.some(l => l.node === document.activeElement || l.node.matches(':hover')) && others(tower, homes, f)) live.forEach(retire);
      }
      for (const l of labels) draw(l, dt);
      if (quiet) return;
      if (reduced()) { let k = 0; while (k++ < 20 && add(tower, homes, f, e)) { if (mode === 'far') { column(-1, e, f); column(1, e, f); } draw(labels.at(-1), dt); } for (const l of labels) draw(l, dt); return; }
      if (t >= next) next = t + (add(tower, homes, f, e) ? EVERY : 1);
      // One label a second is tested for a tower or a slab in its way.
      if (mode !== 'close' && t >= check && labels.length) { check = t + 1; const l = labels[Math.floor(t) % labels.length]; if (!l.gone && !open(tower, l.at, f)) retire(l); }
    },
  };
}
