// Ant farm: the colony on K7. Layout, the dig grid, chambers, digging, leaves.
// World units: the slab is 320 x 200, y points down, the sand starts near y 34.
import { makeLine } from './k7.js';

export const W = 320, H = 200, SURF = 34, GATE_X = 150;
export const MAX_ANTS = 400;
// Chamber kinds, as the shaders read them.
export const K = { STORE: 1, GARDEN: 2, NURSERY: 3, QUEEN: 4, DUMP: 5, NOOK: 6 };
// Item kinds a worker carries, as the sprite shader reads them.
export const ITEM = { piece: 1, food: 2, egg: 3, waste: 4, spoil: 5, brood: 6 };

// Every chamber the colony can have. start: dug in a new colony.
const CHAMBERS = {
  store: { x: 98, y: 70, rx: 20, ry: 9, kind: K.STORE, from: 'j1', via: [[124, 66]], start: true },
  garden: { x: 178, y: 100, rx: 31, ry: 13.5, kind: K.GARDEN, from: 'j1', via: [[156, 76]], start: true },
  nursery: { x: 84, y: 134, rx: 22, ry: 9.5, kind: K.NURSERY, from: 'garden', via: [[140, 116], [110, 126]], start: true },
  queen: { x: 172, y: 162, rx: 17, ry: 8.5, kind: K.QUEEN, from: 'garden', via: [[192, 128], [182, 148]], start: true },
  dump: { x: 274, y: 152, rx: 22, ry: 11, kind: K.DUMP, from: 'garden', via: [[214, 116], [250, 136]] },
  garden2: { x: 262, y: 80, rx: 25, ry: 11.5, kind: K.GARDEN, from: 'j1', via: [[190, 60], [232, 70]] },
  royal: { x: 104, y: 180, rx: 20, ry: 8.5, kind: K.QUEEN, from: 'nursery', via: [[92, 158]] },
  nursery2: { x: 36, y: 100, rx: 18, ry: 8.5, kind: K.NURSERY, from: 'store', via: [[64, 84]] },
  garden3: { x: 232, y: 184, rx: 24, ry: 9, kind: K.GARDEN, from: 'queen', via: [[204, 176]] },
};
// The order the colony grows in, and what triggers each step.
const GROWTH = [
  { id: 'dump', test: (L, F) => F.wasteAll() >= 3 },
  { id: 'garden2', test: (L, F) => F.made('food') >= 60 || (F.made('food') >= 30 && L.fill('stack') > 0.8) },
  { id: 'royal', test: L => L.workers.length >= 60 },
  { id: 'nursery2', test: L => L.workers.length >= 110 },
  { id: 'garden3', test: L => L.workers.length >= 170 },
];

/* ---------- small helpers ---------- */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }
// The sand line: a soft wave and the spoil mound round the gate. The scene shader repeats it.
export function surfY(x, mound) {
  const m = mound * Math.exp(-(((x - GATE_X) / 30) ** 2)) * (1 - 0.55 * Math.exp(-(((x - GATE_X) / 6) ** 2)));
  return SURF + 1.1 * Math.sin(x * 0.071) + 0.7 * Math.sin(x * 0.193 + 1.3) - m;
}
// Mound height from the spoil the colony brought up.
export const moundOf = spoil => Math.min(11, 1.3 * Math.sqrt(Math.max(0, spoil)));

// A road between two points through bends, with a small wobble so tunnels look dug.
function wobble(pts, seed) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 4));
    const nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1);
    for (let j = 0; j < n; j++) {
      const k = j / n, w = Math.sin(k * Math.PI) * (Math.sin((i * 7 + j) * 0.9 + seed) * 1.4);
      out.push(ax + (bx - ax) * k + nx * w, ay + (by - ay) * k + ny * w);
    }
  }
  const e = pts[pts.length - 1];
  out.push(e[0], e[1]);
  return out;
}
// A chamber's place sits on its floor, a little up from the bottom.
const floorOf = c => [c.x, c.y + c.ry * 0.55];
function floorSpot(c) {
  return rnd => {
    const u = (rnd() * 2 - 1) * 0.72;
    const fy = c.y + c.ry * Math.sqrt(1 - u * u) - 1.6;
    // A garden's ants stand on the fungus, higher up.
    const lift = c.kind === K.GARDEN ? c.ry * 0.7 : c.kind === K.STORE || c.kind === K.DUMP ? c.ry * 0.25 : 0;
    return [c.x + u * c.rx, fy - lift * (1 - u * u)];
  };
}

/* ---------- the dig grid ---------- */
// R: open, 0 is sand and 255 is a tunnel. G: fresh, 255 just dug, fades in about a minute.
function makeGrid() {
  const data = new Uint8Array(W * H * 2);
  let dirty = true;
  function carve(x, y, r) {
    const x0 = Math.max(0, Math.floor(x - r - 2)), x1 = Math.min(W - 1, Math.ceil(x + r + 2));
    const y0 = Math.max(0, Math.floor(y - r - 2)), y1 = Math.min(H - 1, Math.ceil(y + r + 2));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(i + 0.5 - x, j + 0.5 - y);
      const v = clamp((r - d) / 1.4 + 0.5, 0, 1) * 255;
      const k = (j * W + i) * 2;
      if (v > data[k]) { data[k] = v; data[k + 1] = 255; dirty = true; }
    }
  }
  // An oval room with a slightly uneven wall; k grows it from 0 to 1.
  function room(c, k = 1, seed = 0) {
    const rx = c.rx * k, ry = c.ry * Math.min(1, 0.4 + k * 0.6);
    const x0 = Math.max(0, Math.floor(c.x - rx - 2)), x1 = Math.min(W - 1, Math.ceil(c.x + rx + 2));
    const y0 = Math.max(0, Math.floor(c.y - ry - 2)), y1 = Math.min(H - 1, Math.ceil(c.y + c.ry + 2));
    // The room grows up from its floor.
    const cy = c.y + c.ry - ry;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const dx = (i + 0.5 - c.x) / Math.max(0.1, rx), dy = (j + 0.5 - cy) / Math.max(0.1, ry);
      const a = Math.atan2(dy, dx);
      const wob = 1 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 7 + seed * 2.1);
      const d = Math.hypot(dx, dy);
      const v = clamp((wob - d) * Math.min(rx, ry) / 1.4 + 0.5, 0, 1) * 255;
      const q = (j * W + i) * 2;
      if (v > data[q]) { data[q] = v; data[q + 1] = 255; dirty = true; }
    }
  }
  function line(pts, r, upto = Infinity) {
    let s = 0;
    for (let i = 0; i < pts.length - 2; i += 2) {
      const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3];
      const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 0.8));
      for (let j = 0; j <= n; j++) {
        if (s + L * j / n > upto) return;
        carve(ax + (bx - ax) * j / n, ay + (by - ay) * j / n, r);
      }
      s += L;
    }
  }
  // Fresh sand dries: called every couple of seconds.
  function dry(step = 6) {
    let any = false;
    for (let k = 1; k < data.length; k += 2) if (data[k]) { data[k] = Math.max(0, data[k] - step); any = true; }
    if (any) dirty = true;
  }
  const open = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= W || j >= H ? 0 : data[(j * W + i) * 2] / 255; };
  // Saved as two bits a cell, base64.
  function save() {
    const b = new Uint8Array(Math.ceil(W * H / 4));
    for (let i = 0; i < W * H; i++) b[i >> 2] |= (data[i * 2] >> 6) << ((i & 3) * 2);
    let s = '';
    for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096));
    return btoa(s);
  }
  function load(str) {
    const s = atob(str);
    if (s.length !== Math.ceil(W * H / 4)) return false;
    for (let i = 0; i < W * H; i++) { const q = (s.charCodeAt(i >> 2) >> ((i & 3) * 2)) & 3; data[i * 2] = Math.round(q * 85); data[i * 2 + 1] = 0; }
    dirty = true;
    return true;
  }
  return { data, carve, room, line, dry, open, save, load, get dirty() { return dirty; }, clean() { dirty = false; } };
}

/* ---------- the colony ---------- */
export function makeFarm({ seed = (Math.random() * 1e9) | 0 } = {}) {
  const line = makeLine({ speed: 7, seed });
  const grid = makeGrid();
  const rnd = line.rnd;
  const F = {
    line, grid, rnd, seed,
    chambers: [],          // open chambers: { id, ...def, called, flash }
    projects: [],          // digs in progress
    marks: [],             // the hand's marked tunnels, as dots
    extra: [],             // roads the hand added: { a, b, pts }
    nooks: [],             // small rooms at the end of a marked tunnel
    leaves: [],            // whole leaves on the surface
    falling: [],           // leaves in the air
    beats: [],             // milestone beats: { x, y, t0, k }
    queenAt: 'queen',
    queen: { x: 0, y: 0 },
    day: 0.12,
    nid: 1,
  };
  const ev = {};
  F.on = (n, fn) => { (ev[n] ??= []).push(fn); return F; };
  const emit = (n, ...a) => { for (const f of ev[n] ?? []) f(...a); };
  F.made = kind => {
    let n = 0;
    for (const s of line.stores.values()) if (s.kind === kind) n += s.made;
    return n;
  };
  F.wasteAll = () => { let n = 0; for (const s of line.stores.values()) if (s.kind === 'waste' && s.id !== 'd.waste') n += s.n; return n; };
  const st = (id, o, kind) => { const s = line.store(id, o); s.kind = kind; return s; };

  /* ---------- the fixed part: surface, gate, first junction ---------- */
  // On the surface an ant heads for a leaf that lies there, if any.
  line.place('surface', { x: GATE_X, y: SURF - 1.5, spot: r => {
    const free = F.leaves.filter(l => !l.by && !l.spare);
    const l = free.length ? free[Math.floor(r() * free.length)] : null;
    const x = l ? l.x + (r() < 0.5 ? -3 : 3) : GATE_X + (r() * 2 - 1) * 46;
    return [x, surfY(x, F.mound()) - 1.4];
  } });
  line.place('gate', { x: GATE_X, y: SURF + 10 });
  line.place('j1', { x: 146, y: 56 });
  const gatePts = [GATE_X, SURF - 1.5, GATE_X + 0.5, SURF + 4, GATE_X, SURF + 10];
  line.road('surface', 'gate', gatePts);
  const j1Pts = wobble([[GATE_X, SURF + 10], [148, 48], [146, 56]], 1);
  line.road('gate', 'j1', j1Pts);
  st('leaf', { at: 'surface', cap: 30 }, 'leaf');
  st('cut', { at: 'surface', cap: 24 }, 'piece');
  st('mound', { at: 'surface' }, 'spoil');
  F.mound = () => moundOf(line.stores.get('mound').n);
  line.step('cut', { at: 'surface', takes: { leaf: 1 }, gives: { cut: 2 }, time: 3, hands: 5, job: 'cut' });

  function carveFixed() {
    grid.line(gatePts, 2.8);
    grid.line(j1Pts, 3.0);
    grid.carve(GATE_X, SURF - 2, 3.4);
  }

  /* ---------- chambers ---------- */
  function roadPts(c) {
    const from = line.places.get(c.from);
    return wobble([[from.x, from.y], ...c.via, floorOf(c)], hash(c.x + c.y) * 6);
  }
  // Opens a chamber: its place, road, stocks, steps and hauls.
  function open(id, { dig = false } = {}) {
    const c = { id, ...CHAMBERS[id], called: 0, flash: 0 };
    const [fx, fy] = floorOf(c);
    line.place(id, { x: fx, y: fy, spot: floorSpot(c) });
    const pts = roadPts(c);
    line.road(c.from, id, pts, { id: `r:${id}` });
    if (dig) { grid.line(pts, 3.0); grid.room(c, 1, hash(c.x) * 6); }
    F.chambers.push(c);
    build(c);
    wire();
    return c;
  }
  function build(c) {
    const id = c.id;
    if (c.kind === K.STORE) st('stack', { at: id, cap: 40 }, 'piece');
    if (c.kind === K.GARDEN) {
      st(`${id}.leaf`, { at: id, cap: 14 }, 'piece');
      st(`${id}.food`, { at: id, cap: 12 }, 'food');
      st(`${id}.waste`, { at: id, cap: 10 }, 'waste');
      line.step(`${id}.tend`, { at: id, takes: { [`${id}.leaf`]: 1 }, gives: { [`${id}.food`]: 1, [`${id}.waste`]: 0.25 }, time: 4, hands: 5, job: 'garden' });
    }
    if (c.kind === K.NURSERY) {
      st(`${id}.food`, { at: id, cap: 12 }, 'food');
      st(`${id}.egg`, { at: id, cap: 16 }, 'egg');
      st(`${id}.brood`, { at: id, cap: 20 }, 'brood');
      line.step(`${id}.nurse`, { at: id, takes: { [`${id}.egg`]: 1, [`${id}.food`]: 3 }, gives: { [`${id}.brood`]: 1 }, time: 5, hands: 3, job: 'nurse' });
      // A larva turns into a worker by itself, given time.
      line.step(`${id}.hatch`, { at: id, takes: { [`${id}.brood`]: 1 }, gives: {}, time: 32, auto: 8, done: () => hatch(id) });
    }
    if (c.kind === K.QUEEN && !line.stores.has('q.food')) {
      st('q.food', { at: id, cap: 6 }, 'food');
      st('q.egg', { at: id, cap: 10 }, 'egg');
      // She lays faster as her food store fills.
      line.step('q.lay', { at: id, takes: { 'q.food': 2 }, gives: { 'q.egg': 1 }, time: 9, auto: 1, pace: L => 0.55 + 1.3 * L.fill('q.food') + (F.queenAt === 'royal' ? 0.5 : 0) });
    }
    if (c.kind === K.DUMP) st('d.waste', { at: id }, 'waste');
  }
  const ofKind = k => F.chambers.filter(c => c.kind === k);
  // Hauls join every chamber to the chambers it feeds. Ids repeat, so wiring twice is safe.
  function wire() {
    const H = (from, to, item, o = {}) => { if (line.stores.has(from) && line.stores.has(to) && !line.hauls.has(`${from}>${to}`)) line.haul(`${from}>${to}`, { from, to, item: ITEM[item], ...o }); };
    for (const s of ofKind(K.STORE)) H('cut', 'stack', 'piece', { slack: 6 });
    for (const g of ofKind(K.GARDEN)) {
      H('stack', `${g.id}.leaf`, 'piece', { slack: 5 });
      if (!ofKind(K.STORE).length) H('cut', `${g.id}.leaf`, 'piece');
      for (const n of ofKind(K.NURSERY)) H(`${g.id}.food`, `${n.id}.food`, 'food', { prio: 1.1 });
      H(`${g.id}.food`, 'q.food', 'food', { prio: 1.3 });
      for (const d of ofKind(K.DUMP)) H(`${g.id}.waste`, 'd.waste', 'waste', { job: 'waste', prio: 1.2 });
    }
    for (const n of ofKind(K.NURSERY)) H('q.egg', `${n.id}.egg`, 'egg', { prio: 1.4 });
  }
  function hatch(at) {
    if (line.workers.length >= MAX_ANTS) return;
    const w = hire(at, rnd());
    const c = F.chambers.find(c => c.id === at);
    if (line.workers.length === 25 || line.workers.length % 50 === 0) beat(c.x, c.y, 0.8, 'worker');
    emit('hatch', w);
  }

  // Leafcutters come in sizes: small gardeners, middle carriers, big cutters and diggers.
  function hire(at, r) {
    const size = r < 0.35 ? 0.72 + r * 0.3 : r < 0.88 ? 0.95 + (r - 0.35) * 0.35 : 1.25 + (r - 0.88) * 2;
    const small = size < 0.85, big = size > 1.2;
    const home = small ? (ofKind(K.NURSERY)[0] && r < 0.15 ? ofKind(K.NURSERY)[0].id : 'garden') : big ? 'surface' : 'gate';
    const jobs = small ? new Set(['garden', 'nurse', 'carry', 'waste']) : big ? new Set(['cut', 'carry', 'dig', 'waste']) : null;
    return line.hire({ at, size, home, jobs });
  }

  /* ---------- digging ---------- */
  // A dig runs a tunnel along pts, then grows the room at its end.
  function dig({ id, from, pts, room = null, end = null, prio = 1 }) {
    const face = `face:${id}`;
    const p = { id, from, pts, room, end, prio, prog: 0, roomK: 0, len: 0, face };
    for (let i = 2; i < pts.length; i += 2) p.len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    line.place(face, { x: pts[0], y: pts[1], spot: r => { const P = line.places.get(face); return [P.x + (r() * 2 - 1) * 1.6, P.y + (r() * 2 - 1) * 1.2]; } });
    line.road(from, face, [pts[0], pts[1], pts[0], pts[1]], { id: `r:${face}` });
    st(`${face}.spoil`, { at: face, cap: 5 }, 'spoil');
    line.step(`${face}.dig`, { at: face, gives: { [`${face}.spoil`]: 1 }, time: 2, hands: 4, job: 'dig', prio: 1.2 * prio, done: () => advance(p) });
    line.haul(`${face}>mound`, { from: `${face}.spoil`, to: 'mound', item: ITEM.spoil, job: 'dig' });
    F.projects.push(p);
    return p;
  }
  function cut(pts, upto) {
    const out = [pts[0], pts[1]];
    let s = 0;
    for (let i = 2; i < pts.length; i += 2) {
      const L = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
      if (s + L >= upto) { const k = (upto - s) / (L || 1); out.push(pts[i - 2] + (pts[i] - pts[i - 2]) * k, pts[i - 1] + (pts[i + 1] - pts[i - 1]) * k); return out; }
      out.push(pts[i], pts[i + 1]);
      s += L;
    }
    return out;
  }
  function advance(p) {
    if (p.prog < p.len) {
      p.prog = Math.min(p.len, p.prog + 1.3);
      const part = cut(p.pts, p.prog);
      grid.line(part.slice(-6), 3.0);
      const n = part.length;
      line.move(p.face, part[n - 2], part[n - 1]);
      line.reshape(`r:${p.face}`, part);
    } else if (p.room && p.roomK < 1) {
      p.roomK = Math.min(1, p.roomK + 0.07);
      grid.room(p.room, p.roomK, hash(p.room.x) * 6);
    }
    if (p.prog >= p.len && (!p.room || p.roomK >= 1)) finish(p);
    emit('dig', p);
  }
  function finish(p) {
    line.unstep(`${p.face}.dig`);
    line.unhaul(`${p.face}>mound`);
    // Spoil left at the face goes up with the next carriers: count it to the mound now.
    const sp = line.stores.get(`${p.face}.spoil`);
    line.stores.get('mound').n += sp ? sp.n : 0;
    line.stores.delete(`${p.face}.spoil`);
    line.unroad(`r:${p.face}`);
    line.places.delete(p.face);
    F.projects.splice(F.projects.indexOf(p), 1);
    for (const w of line.workers) if (w.at === p.face) w.at = p.end ?? p.from;
    if (p.room && CHAMBERS[p.id]) {
      const c = open(p.id);
      c.flash = 1;
      beat(c.x, c.y, 1, p.id);
      if (p.id === 'royal') F.queenAt = 'royal', moveQueen();
    } else {
      let end = p.end;
      if (!end) {
        // A marked tunnel that ends in sand ends in a small nook.
        end = `nook${F.nid++}`;
        const n = p.pts.length;
        const c = { x: p.pts[n - 2], y: p.pts[n - 1], rx: 5.5, ry: 4, kind: K.NOOK };
        line.place(end, { x: c.x, y: c.y + 1.5, spot: floorSpot(c) });
        F.nooks.push({ id: end, ...c });
        grid.room(c, 1, 2);
      }
      line.road(p.from, end, p.pts, { id: `x:${p.id}` });
      F.extra.push({ id: p.id, a: p.from, b: end, pts: p.pts });
      F.marks = F.marks.filter(m => m.id !== p.id);
      const n = p.pts.length;
      beat(p.pts[n - 2], p.pts[n - 1], 0.5, 'tunnel');
    }
  }
  function moveQueen() {
    const q = line.places.get(F.queenAt);
    if (!q) return;
    line.stores.get('q.food').at = F.queenAt;
    line.stores.get('q.egg').at = F.queenAt;
    line.steps.get('q.lay').at = F.queenAt;
  }
  function beat(x, y, k, what) { F.beats.push({ x, y, t0: F.clock, k, what }); if (F.beats.length > 6) F.beats.shift(); emit('beat', { x, y, k, what }); }
  F.clock = 0;

  // Growth: each milestone digs its chamber.
  for (const g of GROWTH) {
    line.milestone(g.id, {
      test: L => g.test(L, F),
      then: (L, loading) => {
        if (loading) return;
        const c = CHAMBERS[g.id];
        const from = line.places.get(c.from);
        dig({ id: g.id, from: c.from, pts: wobble([[from.x, from.y], ...c.via, floorOf(c)], hash(c.x + c.y) * 6), room: c });
        beat(from.x, from.y, 0.4, 'start');
      },
    });
  }

  /* ---------- the hand ---------- */
  // A marked tunnel: from the place nearest its start, along the drag, to a place near its end.
  F.mark = drag => {
    if (drag.length < 4 || F.projects.filter(p => !p.room).length >= 3) return null;
    const pick = (x, y, r) => {
      let best = null, bd = r * r;
      for (const p of line.places.values()) {
        if (p.id.startsWith('face:') || p.id === 'surface') continue;
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bd) { bd = d; best = p; }
      }
      return best;
    };
    const a = pick(drag[0], drag[1], 26);
    if (!a) return null;
    const n = drag.length;
    const b = pick(drag[n - 2], drag[n - 1], 12);
    const pts = [a.x, a.y];
    for (let i = 0; i < n; i += 2) {
      const x = clamp(drag[i], 5, W - 5), y = clamp(drag[i + 1], SURF + 7, H - 5);
      const lx = pts[pts.length - 2], ly = pts[pts.length - 1];
      if (Math.hypot(x - lx, y - ly) >= 3) pts.push(x, y);
    }
    if (b && b !== a) pts.push(b.x, b.y);
    if (pts.length < 6) return null;
    const id = `m${F.nid++}`;
    const p = dig({ id, from: a.id, pts, end: b && b !== a ? b.id : null, prio: 2.5 });
    F.marks.push({ id, pts });
    line.call(p.face, 40, 3);
    return p;
  };
  // A tap on a chamber calls workers there for a while.
  F.chamberAt = (x, y) => F.chambers.find(c => ((x - c.x) / (c.rx + 3)) ** 2 + ((y - c.y) / (c.ry + 3)) ** 2 < 1) ?? null;
  F.call = c => { line.call(c.id, 30, 3); c.called = 30; };
  // A leaf falls from the top of the slab at x.
  F.drop = x => {
    x = clamp(x, 12, W - 12);
    F.falling.push({ x, y: -4, vx: (rnd() - 0.5) * 6, vy: 6 + rnd() * 4, ang: rnd() * 6.28, va: (rnd() - 0.5) * 4, size: 0.85 + rnd() * 0.35, hue: rnd(), t: rnd() * 6 });
  };

  /* ---------- the clock ---------- */
  let dryT = 0;
  F.tick = (dt, { calm = false } = {}) => {
    F.clock += dt;
    // Leaves flutter down and land on the sand.
    for (let i = F.falling.length - 1; i >= 0; i--) {
      const f = F.falling[i];
      f.t += dt;
      f.vy = Math.min(f.vy + 22 * dt, 18);
      f.vx += (Math.sin(f.t * 3.1) * 14 - f.vx) * dt * (calm ? 0.5 : 1.5);
      f.x = clamp(f.x + f.vx * dt, 8, W - 8);
      f.y += f.vy * dt;
      f.ang += f.va * dt + Math.sin(f.t * 2.3) * dt * (calm ? 0.3 : 1.2);
      const ground = surfY(f.x, F.mound()) - 0.6;
      if (f.y >= ground) {
        F.falling.splice(i, 1);
        const leaf = line.stores.get('leaf');
        if (leaf.n < leaf.cap) {
          leaf.n++;
          F.leaves.push({ x: f.x, y: ground, ang: (f.ang % Math.PI) * 0.15, size: f.size, hue: f.hue, cut: 0, by: null });
          emit('land', f);
        } else F.leaves.push({ x: f.x, y: ground, ang: 0, size: f.size, hue: f.hue, cut: 0, by: null, spare: 1 });
      }
    }
    // Spare leaves on a full pile wither and go.
    for (let i = F.leaves.length - 1; i >= 0; i--) { const l = F.leaves[i]; if (l.spare && (l.spare -= dt * 0.25) <= 0) F.leaves.splice(i, 1); }
    line.tick(dt);
    // The cut leaf shrinks as its cutter works.
    for (const l of F.leaves) if (l.by) l.cut = l.by.state === 'work' && l.by.task?.id === 'cut' ? clamp(1 - l.by.work / 3, l.cut, 1) : l.cut;
    for (const c of F.chambers) { c.called = Math.max(0, c.called - dt * line.pace); c.flash = Math.max(0, c.flash - dt * 0.4); }
    const q = line.places.get(F.queenAt);
    if (q) { const k = 1 - Math.exp(-dt * 0.4); F.queen.x += (q.x - F.queen.x) * k; F.queen.y += (q.y - 1.6 - F.queen.y) * k; }
    dryT += dt;
    if (dryT > 2) { dryT = 0; grid.dry(4); }
  };
  // A cutter takes the oldest whole leaf in reach.
  line.on('start-work', (w, k) => {
    if (k.id !== 'cut') return;
    let best = null, bd = Infinity;
    for (const l of F.leaves) if (!l.by && !l.spare) { const d = Math.abs(l.x - w.x); if (d < bd) { bd = d; best = l; } }
    if (best) best.by = w;
  });
  line.on('made', (s, w) => {
    if (s.id !== 'cut') return;
    const i = F.leaves.findIndex(l => l.by === w);
    if (i >= 0) F.leaves.splice(i, 1);
    else { const j = F.leaves.findIndex(l => !l.spare && !l.by); if (j >= 0) F.leaves.splice(j, 1); }
  });

  /* ---------- a new colony, or the saved one ---------- */
  function fresh() {
    carveFixed();
    for (const id of Object.keys(CHAMBERS)) if (CHAMBERS[id].start) open(id, { dig: true });
    const set = (id, n) => { const s = line.stores.get(id); if (s) s.n = n; };
    set('leaf', 4); set('stack', 14); set('garden.leaf', 6); set('garden.food', 4); set('nursery.food', 5);
    set('q.food', 3); set('q.egg', 2); set('nursery.egg', 2); set('nursery.brood', 3);
    for (let i = 0; i < 4; i++) F.leaves.push({ x: GATE_X - 30 + rnd() * 60, y: surfY(GATE_X, 0) - 0.6, ang: 0, size: 0.9 + rnd() * 0.3, hue: rnd(), cut: 0, by: null });
    for (const l of F.leaves) l.y = surfY(l.x, 0) - 0.6;
    const at = ['surface', 'surface', 'surface', 'gate', 'gate', 'j1', 'store', 'store', 'garden', 'garden', 'garden', 'garden', 'garden', 'garden', 'nursery', 'nursery', 'nursery', 'queen', 'queen', 'garden', 'store', 'gate', 'surface', 'garden'];
    at.forEach((p, i) => hire(p, (i * 0.618 + 0.1) % 1));
    const q = line.places.get('queen');
    F.queen.x = q.x; F.queen.y = q.y - 1.6;
  }
  F.save = () => ({
    v: 1, seed, day: F.day, nid: F.nid, queenAt: F.queenAt,
    open: F.chambers.map(c => c.id),
    line: line.save(),
    grid: grid.save(),
    extra: F.extra, nooks: F.nooks,
    projects: F.projects.map(p => ({ id: p.id, from: p.from, pts: p.pts, room: !!p.room, end: p.end, prio: p.prio, prog: p.prog, roomK: p.roomK })),
    leaves: F.leaves.filter(l => !l.spare).length,
  });
  F.load = o => {
    if (!o || o.v !== 1 || !grid.load(o.grid)) return false;
    F.day = o.day ?? F.day; F.nid = o.nid ?? 1; F.queenAt = o.queenAt ?? 'queen';
    carveFixed();
    for (const id of o.open ?? []) if (CHAMBERS[id]) open(id);
    for (const n of o.nooks ?? []) { line.place(n.id, { x: n.x, y: n.y + 1.5, spot: floorSpot(n) }); F.nooks.push(n); }
    for (const e of o.extra ?? []) if (line.places.has(e.a) && line.places.has(e.b)) { line.road(e.a, e.b, e.pts, { id: `x:${e.id}` }); F.extra.push(e); }
    for (const p of o.projects ?? []) {
      if (!line.places.has(p.from)) continue;
      const q = dig({ id: p.id, from: p.from, pts: p.pts, room: p.room ? CHAMBERS[p.id] : null, end: p.end, prio: p.prio });
      q.prog = p.prog; q.roomK = p.roomK;
      const part = cut(q.pts, q.prog), n = part.length;
      line.move(q.face, part[n - 2], part[n - 1]);
      line.reshape(`r:${q.face}`, part);
      if (!p.room || !CHAMBERS[p.id]) F.marks.push({ id: p.id, pts: p.pts });
    }
    line.load(o.line);
    moveQueen();
    const lf = line.stores.get('leaf');
    for (let i = 0; i < lf.n; i++) { const x = GATE_X - 40 + rnd() * 80; F.leaves.push({ x, y: surfY(x, F.mound()) - 0.6, ang: 0, size: 0.9 + rnd() * 0.3, hue: rnd(), cut: 0, by: null }); }
    const q = line.places.get(F.queenAt);
    if (q) { F.queen.x = q.x; F.queen.y = q.y - 1.6; }
    if (!line.workers.length) fresh();
    return true;
  };
  F.fresh = fresh;
  F.CHAMBERS = CHAMBERS;
  return F;
}
