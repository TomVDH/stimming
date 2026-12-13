import { initPage, sound, quality, onQuality, pixelRatio, stage, idle } from '../../shared/stim.js';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type ShapeBase = { cx: number; cy: number; br: number; bx: number; by: number };
type Circle = ShapeBase & { t: 0; x: number; y: number; r: number; wx: number; wy: number };
type Polygon = ShapeBase & { t: 1; n: number; v: Float64Array; nm: Float64Array; wv: Float64Array; wn: Float64Array };
type Shape = Circle | Polygon;
type Body = { x: number; y: number; a: number; vx: number; vy: number; w: number; pvx: number; pvy: number; pw: number; im: number; iI: number; sh: Shape[]; br: number; L: number; size: number; cool: number; ox: number; oy: number; da: number; hx: number; hy: number; ha: number; gm?: DOMMatrix; paint?(): void; shine?(): void };
type Contact = { A: Body; B: Body | null; key: number; nx: number; ny: number; px: number; py: number; pen: number; ax: number; ay: number; bx: number; by: number; mn: number; mt: number; mu: number; bias: number; Pn: number; Pt: number; Pp: number };
type Gem = Vec3 & { L: number; rimSoft: string; rimHard: string };
type PlanRow = [string, number, number, number, number];
type Program = { p: WebGLProgram; v: WebGLShader; f: WebGLShader };
type Drag = { id: number; x: number; y: number; t: number; last: number; est: number };

stage('libs');
// Mirrors 6 and 12 set the sector count; Triangle sets it to 0.
const MIRRORS: Record<string, number> = { 6: 6, 12: 12, tri: 0 };

/* ---------- chambers and colour sets: the tray's two groups ---------- */
// House glass as OKLCH: magenta, cyan, safety orange, cobalt.
// Acid lime is the off-key accent, so it comes up rarely.
const GEMS: Vec3[] = [[0.6, 0.24, 338], [0.74, 0.14, 205], [0.7, 0.2, 45], [0.5, 0.21, 262], [0.9, 0.22, 125]];
// Index 4 of each set is the rare accent.
const SETS: Record<string, { label: string; gems: Vec3[] }> = {
  'p:house': { label: 'House', gems: GEMS },
  'p:sunset': { label: 'Sunset', gems: [[0.62, 0.21, 25], [0.76, 0.16, 70], [0.6, 0.22, 355], [0.45, 0.17, 300], [0.92, 0.16, 100]] },
  'p:ocean': { label: 'Ocean', gems: [[0.7, 0.12, 195], [0.55, 0.16, 250], [0.4, 0.14, 270], [0.82, 0.12, 165], [0.74, 0.17, 35]] },
  'p:moss': { label: 'Moss', gems: [[0.62, 0.17, 140], [0.68, 0.14, 115], [0.42, 0.1, 160], [0.62, 0.13, 70], [0.92, 0.19, 110]] },
  'p:candy': { label: 'Candy', gems: [[0.76, 0.16, 350], [0.84, 0.11, 165], [0.9, 0.14, 100], [0.78, 0.1, 235], [0.62, 0.26, 340]] },
};
const CHAMBER_LABELS: [string, string][] = [['c:glass', 'Glass'], ['c:flowers', 'Flowers'], ['c:sequins', 'Sequins'], ['c:oil', 'Oil'], ['c:feathers', 'Feathers'], ['c:mica', 'Mica']];
const KEY_CHAMBER = 'stimming.kaleido.chamber', KEY_COLOURS = 'stimming.kaleido.colours';
const readPick = (key: string, ok: (v: string) => boolean, dflt: string) => { try { const v = localStorage.getItem(key); return v && ok(v) ? v : dflt; } catch { return dflt; } };
const savePick = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* storage is optional */ } };
let chamber = readPick(KEY_CHAMBER, v => CHAMBER_LABELS.some(c => c[0] === v), 'c:glass');
let colours = readPick(KEY_COLOURS, v => v in SETS, 'p:house');
// The tray marks one tile, so it marks the last pick.
let lastPick = chamber;
const previewCan = new Map<string, HTMLCanvasElement>();
const trayTile = (value: string, label: string, group: string) => {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  c.style.cssText = 'width:100%;height:100%;display:block';
  previewCan.set(value, c);
  return { value, label, group, preview: c };
};
const TRAY = [...CHAMBER_LABELS.map(([v, l]) => trayTile(v, l, 'Chamber')), ...Object.entries(SETS).map(([v, s]) => trayTile(v, s.label, 'Colours'))];
interface ChamberTray { toggle(): void; sync(): void; }
const chamberTray = () => { try { return ui.action('chamber')?.tray as ChamberTray | null ?? null; } catch { return null; } };
// The Turn slider runs from -1 to 1; full is 0.6 radians a second.
let turnRate = 0;
const ui = initPage({ id: 'kaleido', bar: {
  choice: { label: 'Mirrors', value: '6',
    options: [{ value: '6', label: '6' }, { value: '12', label: '12' }, { value: 'tri', label: 'Triangle' }],
    onPick: v => { setN(MIRRORS[v]); panel.focus({ preventScroll: true }); } },
  actions: [
    { verb: 'shuffle', key: 'S', onPress: () => pour() },
    { verb: 'chamber', label: 'Chamber', key: 'H', onPress: () => chamberTray()?.toggle(), tray: {
      ribbon: true, title: 'Chamber', options: TRAY, closeKey: 'H', get: () => lastPick,
      onOpen: on => { if (on) paintPreviews(); }, onPick: v => pickTray(v) } },
  ],
  slider: { label: 'Turn', min: -1, max: 1, step: 0.01, value: 0, onInput: (v: number) => { turnRate = v; wake(); } },
  quality: true,
  keys: [['drag', 'turn the barrel'], ['drag fast', 'spin the barrel'], ['space', 'shake the glass'], ['← → ↑ ↓', 'turn the barrel']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Turn the barrel'], ['drag fast', 'Spin the barrel'], ['click', 'Stop the barrel'], ['move', 'Show the mirrors'],
    ['← → ↑ ↓', 'Turn the barrel'], ['space', 'Shake the glass'], ['S', 'Shuffle the glass'], ['H', 'Pick a chamber or colours']],
} });
const panel = document.getElementById('stage')!, canvas = panel.querySelector('canvas')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const nextFrame = () => new Promise(r => requestAnimationFrame(r));

/* ---------- colour: OKLCH in, linear sRGB out ---------- */
function lin(L: number, C: number, h: number): Vec3 {
  const a = C * Math.cos(h * D2R), b = C * Math.sin(h * D2R);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
// Chroma shrinks until the colour fits sRGB.
function linear(L: number, C: number, h: number) {
  let c = lin(L, C, h);
  for (let i = 0; i < 24 && (Math.min(...c) < -1e-4 || Math.max(...c) > 1.0001); i++) c = lin(L, (C *= 0.9), h);
  return c.map(v => clamp(v));
}
const enc = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const css = (L: number, C: number, h: number) => `rgb(${linear(clamp(L, 0.04, 0.995), Math.max(0, C), h).map(v => Math.round(enc(v) * 255)).join(',')})`;
const STAGE = linear(0.19, 0.012, 275);
const LIGHT = linear(0.975, 0.022, 82).map(v => v * 1.3);

/* ---------- sound: synthesised, started by the first gesture ---------- */
const MAXV = 14, LEAD = 0.004;
let ac: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, askedAt = -1e9, voices = 0, clinkNext = 0, tickNext = 0, restT = 0;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Busy moments soften each voice; the compressor catches the rest.
const level = () => 1 / (1 + 0.07 * voices);

function audio() {
  if (!ac) {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (err) { return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 6; comp.ratio.value = 4;
    comp.attack.value = 0.002; comp.release.value = 0.12;
    out = ac.createGain();
    out.gain.value = 0.5;
    out.connect(comp);
    comp.connect(ac.destination);
    // One second of white noise feeds every burst.
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') { askedAt = performance.now(); ac.resume()?.catch(() => {}); }
}
// A context still waking queues sounds for a moment.
function live() {
  if (!sound.on || !ac || ac.state === 'closed') return null;
  return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
}
function track(src: AudioScheduledSourceNode | null, ...tails: AudioNode[]) {
  if (!src) return;
  voices++;
  src.onended = () => { voices--; tails.forEach(n => n.disconnect()); };
}
// Once the glass settles, the context sleeps until the next gesture.
function rest() {
  clearTimeout(restT);
  if (!ac || ac.state !== 'running') return;
  const context = ac;
  restT = setTimeout(() => {
    if (!raf && !drag && context.state === 'running') context.suspend()?.catch(() => {});
  }, 1500);
}
const GESTURE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter']);
function unlock(e: Event) {
  if (!sound.on || (e instanceof KeyboardEvent && !GESTURE_KEYS.has(e.key))) return;
  // A touch counts as a gesture only once the finger lifts.
  if (!ac && e instanceof PointerEvent && e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
  audio();
}
// Touchend is the gesture iOS needs.
['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));

// Each voice pans with its place in the cell.
function bus(a: AudioContext, x: number) {
  const p = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (p instanceof StereoPannerNode) p.pan.value = clamp(x, -1, 1) * 0.6;
  if (out) p.connect(out);
  return p;
}
// A noise burst through one filter; it tidies itself up.
function burst(a: AudioContext, dst: AudioNode, t: number, type: BiquadFilterType, f: number, q: number, g: number, tau: number, len: number) {
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = noise;
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  ng.gain.setValueAtTime(0, t);
  ng.gain.linearRampToValueAtTime(g, t + 0.0005);
  ng.gain.setTargetAtTime(0, t + 0.0005, tau);
  src.connect(fl).connect(ng).connect(dst);
  src.onended = () => ng.disconnect();
  src.start(t, Math.random() * 0.8, len);
}
// Inharmonic partials ring like a small struck chip.
function partials(a: AudioContext, dst: AudioNode, t: number, f0: number, ratios: number[], gains: number[], decays: number[], g: number): [OscillatorNode | null, GainNode[]] {
  const gs: GainNode[] = [];
  let first: OscillatorNode | null = null;
  ratios.forEach((r, k) => {
    const o = a.createOscillator(), og = a.createGain();
    o.frequency.value = f0 * r * jit(0.006);
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(gains[k] * g, t + 0.0015);
    og.gain.setTargetAtTime(0, t + 0.0015, decays[k]);
    o.connect(og).connect(dst);
    o.start(t);
    o.stop(t + decays[k] * 6 + 0.01);
    gs.push(og);
    if (!first) first = o;
  });
  return [first, gs];
}
// Glass touching glass: a tiny tick and a short high ring.
// Smaller pieces ring higher; the barrel wall sounds duller.
function clink(size: number, sp: number, x: number, wall: boolean) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t0 = a.currentTime + LEAD, t = Math.max(t0, clinkNext);
  // A rush of hits thins to a patter instead of a wall.
  if (t - t0 > 0.05) return;
  clinkNext = t + 0.035 + Math.random() * 0.035;
  const g = level() * clamp(sp / 3.2, 0.07, 0.5) * jit(0.12) * (wall ? 0.6 : 1), d = bus(a, x);
  const f0 = clamp(2700 * (0.12 / size) ** 0.55, 1250, 7400) * (wall ? 0.8 : 1) * jit(0.05);
  const s = clamp(size / 0.12, 0.55, 2) * (wall ? 0.55 : 1);
  burst(a, d, t, 'highpass', 5200, 0.7, 0.16 * g, 0.0012, 0.015);
  const [o, gs] = partials(a, d, t, f0, [1, 2.32, 4.08], [0.07, 0.036, 0.02], [0.055 * s, 0.032 * s, 0.018 * s], g);
  track(o, ...gs, d);
}
// The barrel's detent: a faint dry tick.
function tick(sp: number) {
  const a = live();
  if (!a || voices >= MAXV) return;
  const t = a.currentTime + LEAD;
  if (t < tickNext) return;
  tickNext = t + 0.032;
  const g = level() * clamp(0.3 + sp / 6, 0.3, 0.8) * jit(0.15), d = bus(a, 0);
  burst(a, d, t, 'bandpass', 2300 * jit(0.08), 2.5, 0.05 * g, 0.0016, 0.012);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.value = 610 * jit(0.04);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.014 * g, t + 0.001);
  og.gain.setTargetAtTime(0, t + 0.001, 0.006);
  o.connect(og).connect(d);
  o.start(t);
  o.stop(t + 0.05);
  track(o, og, d);
}

/* ---------- physics: circles and convex polygons in a turning drum ---------- */
// Units are drum radii; y runs up; gravity pulls down the screen.
const DT = 1 / 120, GRAV = 7, MARGIN = 0.012, SLOP = 0.003, BETA = 0.22, ITER = 8, PITER = 3;
const MU = 0.26, MU_WALL = 0.45, E = 0.3, E_WALL = 0.22, BOUNCE = 0.35, WALL = 255;
const bodies: Body[] = [], contacts: Contact[] = [];
let nC = 0, simT = 0, spinW = 0, drumW = 0, asleep = false, restClock = 0, holdN = 0;
const warm = new Map();
let wPn = new Float64Array(512), wPt = new Float64Array(512);
// One manifold buffer: up to two points.
const M = { nx: 0, ny: 0, px: [0, 0], py: [0, 0], pen: [0, 0], f: [0, 0] };

const circ = (r: number, x = 0, y = 0): Circle => ({ t: 0, x, y, r, cx: 0, cy: 0, br: 0, bx: 0, by: 0, wx: 0, wy: 0 });
function poly(pts: number[]): Polygon {
  const n = pts.length / 2;
  return { t: 1, n, v: Float64Array.from(pts), nm: new Float64Array(2 * n), wv: new Float64Array(2 * n), wn: new Float64Array(2 * n), cx: 0, cy: 0, br: 0, bx: 0, by: 0 };
}
// Mass, centre and inertia come from the shapes at unit density.
function makeBody(shapes: Shape[], L: number): Body {
  let m = 0, mx = 0, my = 0, I = 0;
  for (const s of shapes) {
    if (s.t === 0) {
      const a = Math.PI * s.r * s.r;
      m += a; mx += a * s.x; my += a * s.y;
      I += a * (s.r * s.r / 2 + s.x * s.x + s.y * s.y);
    } else {
      const v = s.v;
      for (let i = 0; i < s.n; i++) {
        const j = (i + 1) % s.n, x1 = v[2 * i], y1 = v[2 * i + 1], x2 = v[2 * j], y2 = v[2 * j + 1], cr = x1 * y2 - x2 * y1;
        m += cr / 2; mx += ((x1 + x2) * cr) / 6; my += ((y1 + y2) * cr) / 6;
        I += (cr * (x1 * x1 + x1 * x2 + x2 * x2 + y1 * y1 + y1 * y2 + y2 * y2)) / 12;
      }
    }
  }
  mx /= m; my /= m;
  I -= m * (mx * mx + my * my);
  let br = 0;
  for (const s of shapes) {
    if (s.t === 0) {
      s.x -= mx; s.y -= my;
      s.cx = s.x; s.cy = s.y; s.br = s.r;
    } else {
      const v = s.v;
      let ax = 0, ay = 0;
      for (let i = 0; i < s.n; i++) { v[2 * i] -= mx; v[2 * i + 1] -= my; ax += v[2 * i]; ay += v[2 * i + 1]; }
      s.cx = ax / s.n; s.cy = ay / s.n;
      for (let i = 0; i < s.n; i++) {
        const j = (i + 1) % s.n, ex = v[2 * j] - v[2 * i], ey = v[2 * j + 1] - v[2 * i + 1], l = Math.hypot(ex, ey) || 1;
        s.nm[2 * i] = ey / l; s.nm[2 * i + 1] = -ex / l;
        s.br = Math.max(s.br, Math.hypot(v[2 * i] - s.cx, v[2 * i + 1] - s.cy));
      }
    }
    br = Math.max(br, Math.hypot(s.cx, s.cy) + s.br);
  }
  const round = shapes.length === 1 && shapes[0].t === 0;
  return {
    x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, pvx: 0, pvy: 0, pw: 0, im: 1 / m, iI: 1 / I, sh: shapes, br, L,
    size: Math.sqrt(m / Math.PI), cool: 0, ox: mx, oy: my, da: Math.exp(-(round ? 3 : 0.9) * DT), hx: 0, hy: 0, ha: 0,
  };
}
function pose(b: Body) {
  const co = Math.cos(b.a), si = Math.sin(b.a);
  for (const s of b.sh) {
    s.bx = b.x + co * s.cx - si * s.cy;
    s.by = b.y + si * s.cx + co * s.cy;
    if (s.t === 0) { s.wx = s.bx; s.wy = s.by; continue; }
    const v = s.v, nm = s.nm, wv = s.wv, wn = s.wn;
    for (let i = 0; i < 2 * s.n; i += 2) {
      wv[i] = b.x + co * v[i] - si * v[i + 1];
      wv[i + 1] = b.y + si * v[i] + co * v[i + 1];
      wn[i] = co * nm[i] - si * nm[i + 1];
      wn[i + 1] = si * nm[i] + co * nm[i + 1];
    }
  }
}

/* narrow phase: normals point from the first shape to the second */
function circleCircle(a: Circle, b: Circle) {
  const dx = b.wx - a.wx, dy = b.wy - a.wy, d2 = dx * dx + dy * dy, rr = a.r + b.r;
  if (d2 > (rr + MARGIN) ** 2) return 0;
  const d = Math.sqrt(d2) || 1e-9, nx = dx / d, ny = dy / d, pen = rr - d, k = a.r - pen * 0.5;
  M.nx = nx; M.ny = ny;
  M.px[0] = a.wx + nx * k; M.py[0] = a.wy + ny * k; M.pen[0] = pen; M.f[0] = 0;
  return 1;
}
function polyCircle(p: Polygon, c: Circle) {
  const n = p.n, v = p.wv, nm = p.wn;
  let sep = -Infinity, e = 0;
  for (let i = 0; i < n; i++) {
    const s = nm[2 * i] * (c.wx - v[2 * i]) + nm[2 * i + 1] * (c.wy - v[2 * i + 1]);
    if (s > c.r + MARGIN) return 0;
    if (s > sep) { sep = s; e = i; }
  }
  const j = (e + 1) % n, x1 = v[2 * e], y1 = v[2 * e + 1], x2 = v[2 * j], y2 = v[2 * j + 1];
  let nx = nm[2 * e], ny = nm[2 * e + 1], pen = c.r - sep, f = e;
  if (sep > 1e-6) {
    // Past an edge's end, the nearest vertex sets the normal.
    const u1 = (c.wx - x1) * (x2 - x1) + (c.wy - y1) * (y2 - y1);
    const u2 = (c.wx - x2) * (x1 - x2) + (c.wy - y2) * (y1 - y2);
    let qx = NaN, qy = 0;
    if (u1 <= 0) { qx = x1; qy = y1; f = 16 + e; }
    else if (u2 <= 0) { qx = x2; qy = y2; f = 16 + j; }
    if (qx === qx) {
      const dx = c.wx - qx, dy = c.wy - qy, d = Math.hypot(dx, dy) || 1e-9;
      if (d > c.r + MARGIN) return 0;
      nx = dx / d; ny = dy / d; pen = c.r - d;
    }
  }
  const k = c.r - pen * 0.5;
  M.nx = nx; M.ny = ny;
  M.px[0] = c.wx - nx * k; M.py[0] = c.wy - ny * k; M.pen[0] = pen; M.f[0] = f;
  return 1;
}
let SEP = 0;
function maxSep(a: Polygon, b: Polygon) {
  let best = -Infinity, be = 0;
  for (let i = 0; i < a.n; i++) {
    const nx = a.wn[2 * i], ny = a.wn[2 * i + 1], vx = a.wv[2 * i], vy = a.wv[2 * i + 1];
    let mn = Infinity;
    for (let j = 0; j < b.n; j++) {
      const s = nx * (b.wv[2 * j] - vx) + ny * (b.wv[2 * j + 1] - vy);
      if (s < mn) mn = s;
    }
    if (mn > best) { best = mn; be = i; }
  }
  SEP = best;
  return be;
}
// Separating axes pick a reference face; its sides clip the incident edge.
function polyPoly(a: Polygon, b: Polygon) {
  const ea = maxSep(a, b), sa = SEP;
  if (sa > MARGIN) return 0;
  const eb = maxSep(b, a), sb = SEP;
  if (sb > MARGIN) return 0;
  let ref = a, inc = b, e = ea, flip = 0;
  if (sb > sa + 0.0005) { ref = b; inc = a; e = eb; flip = 1; }
  const nx = ref.wn[2 * e], ny = ref.wn[2 * e + 1];
  let ie = 0, mn = Infinity;
  for (let i = 0; i < inc.n; i++) {
    const d = nx * inc.wn[2 * i] + ny * inc.wn[2 * i + 1];
    if (d < mn) { mn = d; ie = i; }
  }
  const ie2 = (ie + 1) % inc.n, e2 = (e + 1) % ref.n;
  let x1 = inc.wv[2 * ie], y1 = inc.wv[2 * ie + 1], x2 = inc.wv[2 * ie2], y2 = inc.wv[2 * ie2 + 1];
  const rx1 = ref.wv[2 * e], ry1 = ref.wv[2 * e + 1], rx2 = ref.wv[2 * e2], ry2 = ref.wv[2 * e2 + 1];
  let tx = rx2 - rx1, ty = ry2 - ry1;
  const tl = Math.hypot(tx, ty) || 1;
  tx /= tl; ty /= tl;
  const lo = tx * rx1 + ty * ry1, hi = tx * rx2 + ty * ry2;
  let d1 = tx * x1 + ty * y1 - lo, d2 = tx * x2 + ty * y2 - lo;
  if (d1 < 0 && d2 < 0) return 0;
  if (d1 < 0) { const k = d1 / (d1 - d2); x1 += (x2 - x1) * k; y1 += (y2 - y1) * k; }
  else if (d2 < 0) { const k = d2 / (d2 - d1); x2 += (x1 - x2) * k; y2 += (y1 - y2) * k; }
  d1 = hi - (tx * x1 + ty * y1);
  d2 = hi - (tx * x2 + ty * y2);
  if (d1 < 0 && d2 < 0) return 0;
  if (d1 < 0) { const k = d1 / (d1 - d2); x1 += (x2 - x1) * k; y1 += (y2 - y1) * k; }
  else if (d2 < 0) { const k = d2 / (d2 - d1); x2 += (x1 - x2) * k; y2 += (y1 - y2) * k; }
  const sg = flip ? -1 : 1;
  M.nx = nx * sg; M.ny = ny * sg;
  let cnt = 0;
  for (let k = 0; k < 2; k++) {
    const x = k ? x2 : x1, y = k ? y2 : y1, s = nx * (x - rx1) + ny * (y - ry1);
    if (s > MARGIN) continue;
    M.px[cnt] = x - nx * s * 0.5; M.py[cnt] = y - ny * s * 0.5; M.pen[cnt] = -s;
    M.f[cnt] = ((flip * 16 + e) * 16 + ie) * 2 + k;
    cnt++;
  }
  return cnt;
}
function push(A: Body, B: Body | null, pk: number, f: number, nx: number, ny: number, px: number, py: number, pen: number) {
  const c = contacts[nC] || (contacts[nC] = { A, B, key: 0, nx: 0, ny: 0, px: 0, py: 0, pen: 0, ax: 0, ay: 0, bx: 0, by: 0, mn: 0, mt: 0, mu: 0, bias: 0, Pn: 0, Pt: 0, Pp: 0 });
  nC++;
  c.A = A; c.B = B; c.key = pk * 1024 + f;
  c.nx = nx; c.ny = ny; c.px = px; c.py = py; c.pen = pen;
}
function pair(A: Body, B: Body, ia: number, ib: number) {
  for (let i = 0; i < A.sh.length; i++) {
    const s = A.sh[i];
    for (let j = 0; j < B.sh.length; j++) {
      const u = B.sh[j], dx = u.bx - s.bx, dy = u.by - s.by, rr = s.br + u.br + MARGIN;
      if (dx * dx + dy * dy > rr * rr) continue;
      let cnt, sg = 1;
      if (s.t === 0) {
        if (u.t === 0) cnt = circleCircle(s, u);
        else { cnt = polyCircle(u, s); sg = -1; }
      } else cnt = u.t === 0 ? polyCircle(s, u) : polyPoly(s, u);
      // Keys allow 255 bodies and 16 shapes per body.
      const pk = ((ia * 256 + ib) * 16 + i) * 16 + j;
      for (let k = 0; k < cnt; k++) push(A, B, pk, M.f[k], M.nx * sg, M.ny * sg, M.px[k], M.py[k], M.pen[k]);
    }
  }
}
// The drum wall is the inside of the unit circle.
function wallHits(A: Body, ia: number) {
  for (let i = 0; i < A.sh.length; i++) {
    const s = A.sh[i];
    if (Math.hypot(s.bx, s.by) + s.br < 1 - MARGIN) continue;
    const pk = ((ia * 256 + WALL) * 16 + i) * 16;
    if (s.t === 0) {
      const d = Math.hypot(s.wx, s.wy) || 1e-9, pen = d + s.r - 1;
      if (pen > -MARGIN) { const nx = s.wx / d, ny = s.wy / d, m = 1 + pen * 0.5; push(A, null, pk, 0, nx, ny, nx * m, ny * m, pen); }
      continue;
    }
    for (let k = 0; k < s.n; k++) {
      const x = s.wv[2 * k], y = s.wv[2 * k + 1], d = Math.hypot(x, y) || 1e-9, pen = d - 1;
      if (pen > -MARGIN) { const nx = x / d, ny = y / d, m = 1 + pen * 0.5; push(A, null, pk, k, nx, ny, nx * m, ny * m, pen); }
    }
  }
}
function impulse(c: Contact, px: number, py: number) {
  const A = c.A, B = c.B;
  A.vx -= px * A.im; A.vy -= py * A.im; A.w -= A.iI * (c.ax * py - c.ay * px);
  if (B) { B.vx += px * B.im; B.vy += py * B.im; B.w += B.iI * (c.bx * py - c.by * px); }
}
// Relative velocity at the contact, B minus A.
let RX = 0, RY = 0;
function rel(c: Contact) {
  const A = c.A, B = c.B;
  let vx, vy;
  if (B) { vx = B.vx - B.w * c.by; vy = B.vy + B.w * c.bx; }
  else { vx = -drumW * c.py; vy = drumW * c.px; }
  RX = vx - (A.vx - A.w * c.ay);
  RY = vy - (A.vy + A.w * c.ax);
}
function step() {
  const n = bodies.length;
  simT += DT;
  // The drum slips past a brisk turn, so glass tumbles, never pins.
  drumW = clamp(spinW, -2.2, 2.2);
  for (const b of bodies) pose(b);
  nC = 0;
  for (let i = 0; i < n; i++) {
    const A = bodies[i];
    if (Math.hypot(A.x, A.y) + A.br > 1 - MARGIN) wallHits(A, i);
    for (let j = i + 1; j < n; j++) {
      const B = bodies[j];
      if (B.L !== A.L) continue;
      const dx = B.x - A.x, dy = B.y - A.y, rr = A.br + B.br + MARGIN;
      if (dx * dx + dy * dy < rr * rr) pair(A, B, i, j);
    }
  }
  // Gravity, a little air drag, and rolling drag on beads.
  const dl = Math.exp(-0.25 * DT);
  for (const b of bodies) { b.vy -= GRAV * DT; b.vx *= dl; b.vy *= dl; b.w *= b.da; }
  let hit = null, best = 0.4;
  for (let i = 0; i < nC; i++) {
    const c = contacts[i], A = c.A, B = c.B, nx = c.nx, ny = c.ny;
    c.ax = c.px - A.x; c.ay = c.py - A.y;
    c.bx = B ? c.px - B.x : 0; c.by = B ? c.py - B.y : 0;
    const bim = B ? B.im : 0, biI = B ? B.iI : 0;
    const rnA = c.ax * ny - c.ay * nx, rnB = c.bx * ny - c.by * nx;
    const rtA = c.ax * nx + c.ay * ny, rtB = c.bx * nx + c.by * ny;
    c.mn = 1 / (A.im + bim + A.iI * rnA * rnA + biI * rnB * rnB);
    c.mt = 1 / (A.im + bim + A.iI * rtA * rtA + biI * rtB * rtB);
    c.mu = B ? MU : MU_WALL;
    rel(c);
    const vn = RX * nx + RY * ny;
    // A gap allows that much approach.
    // Only a fresh, fast hit bounces; resting contacts never do.
    const w = warm.get(c.key), fresh = w === undefined;
    c.bias = c.pen < 0 ? c.pen / DT : fresh && vn < -BOUNCE ? -(B ? E : E_WALL) * vn : 0;
    if (fresh) c.Pn = c.Pt = 0;
    else { c.Pn = wPn[w]; c.Pt = wPt[w]; }
    c.Pp = 0;
    if (c.Pn || c.Pt) impulse(c, nx * c.Pn - ny * c.Pt, ny * c.Pn + nx * c.Pt);
    if (fresh && c.pen > -0.004 && -vn > best && A.cool < simT && (!B || B.cool < simT)) { best = -vn; hit = c; }
  }
  for (let it = 0; it < ITER; it++) {
    for (let i = 0; i < nC; i++) {
      const c = contacts[i], nx = c.nx, ny = c.ny;
      rel(c);
      let dP = c.mn * (c.bias - (RX * nx + RY * ny));
      const P0 = c.Pn;
      c.Pn = Math.max(P0 + dP, 0);
      dP = c.Pn - P0;
      impulse(c, nx * dP, ny * dP);
      rel(c);
      let dT = -c.mt * (RY * nx - RX * ny);
      const lim = c.mu * c.Pn, T0 = c.Pt;
      c.Pt = clamp(T0 + dT, -lim, lim);
      dT = c.Pt - T0;
      impulse(c, -ny * dT, nx * dT);
    }
  }
  // Pseudo velocities push overlaps apart without adding energy.
  for (let it = 0; it < PITER; it++) {
    for (let i = 0; i < nC; i++) {
      const c = contacts[i];
      if (c.pen <= SLOP) continue;
      const A = c.A, B = c.B, nx = c.nx, ny = c.ny;
      let vx = -(A.pvx - A.pw * c.ay), vy = -(A.pvy + A.pw * c.ax);
      if (B) { vx += B.pvx - B.pw * c.by; vy += B.pvy + B.pw * c.bx; }
      let dP = c.mn * ((BETA * (c.pen - SLOP)) / DT - (vx * nx + vy * ny));
      const P0 = c.Pp;
      c.Pp = Math.max(P0 + dP, 0);
      dP = c.Pp - P0;
      const px = nx * dP, py = ny * dP;
      A.pvx -= px * A.im; A.pvy -= py * A.im; A.pw -= A.iI * (c.ax * py - c.ay * px);
      if (B) { B.pvx += px * B.im; B.pvy += py * B.im; B.pw += B.iI * (c.bx * py - c.by * px); }
    }
  }
  let v2 = 0, w2 = 0;
  for (const b of bodies) {
    b.x += (b.vx + b.pvx) * DT;
    b.y += (b.vy + b.pvy) * DT;
    b.a += (b.w + b.pw) * DT;
    b.pvx = b.pvy = b.pw = 0;
    // A piece that escapes the drum returns inside it.
    const d = Math.hypot(b.x, b.y);
    if (!(d < 1)) {
      if (d === d) { b.x *= 0.9 / d; b.y *= 0.9 / d; }
      else { b.x = 0; b.y = -0.5; b.a = 0; }
      b.vx = b.vy = b.w = 0;
    }
    v2 = Math.max(v2, b.vx * b.vx + b.vy * b.vy);
    w2 = Math.max(w2, b.w * b.w);
  }
  if (wPn.length < nC) { wPn = new Float64Array(nC * 2); wPt = new Float64Array(nC * 2); }
  warm.clear();
  for (let i = 0; i < nC; i++) { const c = contacts[i]; warm.set(c.key, i); wPn[i] = c.Pn; wPt[i] = c.Pt; }
  const still = Math.abs(spinW) < 1e-3;
  // Near rest, extra damping lets the pile settle quickly.
  if (still && v2 < 0.012 && w2 < 0.12) for (const b of bodies) { b.vx *= 0.96; b.vy *= 0.96; b.w *= 0.94; }
  restClock = still && v2 < 0.0009 && w2 < 0.03 ? restClock + DT : 0;
  // Pieces that barely move for half a second count as still.
  if (++holdN >= 60) {
    holdN = 0;
    let drift = 0;
    for (const b of bodies) {
      drift = Math.max(drift, Math.hypot(b.x - b.hx, b.y - b.hy) / 0.004, Math.abs(b.a - b.ha) / 0.04);
      b.hx = b.x; b.hy = b.y; b.ha = b.a;
    }
    if (still && drift < 1) restClock = 1;
  }
  if (restClock > 0.45) {
    asleep = true;
    for (const b of bodies) b.vx = b.vy = b.w = 0;
  }
  if (hit) {
    const A = hit.A, B = hit.B;
    A.cool = simT + 0.08;
    if (B) B.cool = simT + 0.08;
    clink((B ? Math.min(A.size, B.size) : A.size) / PIECE, best, hit.px, !B);
  }
}

/* ---------- the glass: ninety pieces in two depths ---------- */
// Opaque ink pieces are stencils: light shows only through their cuts.
const INK = css(0.15, 0.012, 275);
// Back pieces are broad and paler; front pieces are small and deep.
// Each layer fills about half the drum, so wedges stay full.
// PIECE shrinks every piece, so each wedge holds more glass.
// Counts grow by one over PIECE squared, so the fill stays the same.
const PIECE = 0.64;
const PLAN_SOURCE: PlanRow[] = [
  ['shard', 0, 22, 0.11, 0.16], ['nut', 0, 3, 0.09, 0.12], ['moon', 0, 6, 0.12, 0.16], ['bead', 0, 8, 0.085, 0.11],
  ['bead', 1, 14, 0.07, 0.1], ['shard', 1, 12, 0.09, 0.13], ['rod', 1, 6, 0.13, 0.19], ['moon', 1, 4, 0.11, 0.14], ['seed', 1, 14, 0.035, 0.045],
  ['plate', 1, 3, 0.1, 0.13],
];
const scalePlan = (src: PlanRow[]): PlanRow[] => src.map(([kind, L, n, lo, hi]) => [kind, L, Math.round(n / (PIECE * PIECE)), lo * PIECE, hi * PIECE]);
const PLAN = scalePlan(PLAN_SOURCE);
// Each chamber keeps near 235 bodies, under the 255 the contact keys allow.
const CHAMBERS: Record<string, PlanRow[]> = {
  'c:glass': PLAN,
  'c:flowers': scalePlan([
    ['flower', 0, 13, 0.12, 0.17], ['petal', 0, 18, 0.09, 0.14], ['leaf', 0, 8, 0.08, 0.11],
    ['flower', 1, 22, 0.07, 0.1], ['petal', 1, 20, 0.06, 0.1], ['leaf', 1, 14, 0.05, 0.075],
  ]),
  'c:sequins': scalePlan([
    ['sequin', 0, 14, 0.1, 0.15], ['cup', 0, 8, 0.1, 0.14], ['star', 0, 6, 0.11, 0.15],
    ['sequin', 1, 40, 0.03, 0.09], ['cup', 1, 14, 0.045, 0.07], ['star', 1, 10, 0.05, 0.08],
  ]),
  'c:oil': scalePlan([
    ['bubble', 0, 10, 0.12, 0.2], ['droplet', 0, 16, 0.07, 0.12],
    ['droplet', 1, 34, 0.05, 0.12], ['droplet', 1, 36, 0.022, 0.045],
  ]),
  'c:feathers': scalePlan([
    ['feather', 0, 30, 0.17, 0.25], ['down', 0, 10, 0.08, 0.12],
    ['feather', 1, 22, 0.12, 0.18], ['down', 1, 28, 0.04, 0.08],
  ]),
  'c:mica': scalePlan([
    ['flake', 0, 28, 0.12, 0.2], ['flake', 1, 40, 0.07, 0.13], ['flake', 1, 16, 0.04, 0.07],
  ]),
};
const INK_KINDS = new Set(['nut', 'plate']);
const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let cell: HTMLCanvasElement, cx: CanvasRenderingContext2D;
const tone = (g: Vec3, dL: number, kC = 1) => css(g[0] + dL, g[1] * kC, g[2]);
const WHITE = (a: number) => `rgba(255,255,255,${a})`;
let GRAIN: CanvasPattern | null = null;
// A soft cloudy tile gives each piece the mottle of real glass.
function grainTile() {
  const N = 96, t = document.createElement('canvas'), P = 6, Q = 24;
  t.width = t.height = N;
  const g = t.getContext('2d') as CanvasRenderingContext2D, img = g.createImageData(N, N);
  const h1 = Float32Array.from({ length: P * P }, Math.random), h2 = Float32Array.from({ length: Q * Q }, Math.random);
  const vn = (h: Float32Array, n: number, x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => h[(j % n) * n + (i % n)];
    return lerp(lerp(at(ix, iy), at(ix + 1, iy), sx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const v = 0.65 * vn(h1, P, (x / N) * P, (y / N) * P) + 0.35 * vn(h2, Q, (x / N) * Q, (y / N) * Q), i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255 * (0.84 + 0.16 * v);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return cx.createPattern(t, 'repeat');
}
// Each piece shows its own patch of the tile.
function mottle(b: Body, path: Path2D, rule: CanvasFillRule = 'nonzero') {
  b.gm = new DOMMatrix().translate(rand(-1, 1), rand(-1, 1)).rotate(rand(0, 360)).scale((0.32 * PIECE) / 96);
  return () => { if (!GRAIN || !b.gm) return; GRAIN.setTransform(b.gm); cx.fillStyle = GRAIN; cx.fill(path, rule); };
}

function hull(p: Vec2[]) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Vec2[] = [], hi: Vec2[] = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  lo.pop(); hi.pop();
  return lo.concat(hi);
}
const pathOf = (pts: Vec2[]) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
// A non-convex quad splits into two triangles.
function convex(pts: Vec2[]) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], c = pts[(i + 2) % n];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-9) return [[pts[0], pts[1], pts[2]], [pts[0], pts[2], pts[3]]];
  }
  return [pts];
}
// Inner rims darken where the glass edge bends light away.
function rims(path: Path2D, g: Gem, wide: number, thin: number) {
  cx.save();
  cx.clip(path);
  cx.lineJoin = 'round';
  cx.strokeStyle = g.rimSoft; cx.lineWidth = wide; cx.stroke(path);
  cx.strokeStyle = g.rimHard; cx.lineWidth = thin; cx.stroke(path);
  cx.restore();
}

function bead(g: Gem, r: number) {
  const b = makeBody([circ(r)], g.L), path = new Path2D();
  path.arc(0, 0, r, 0, TAU);
  // A backlit sphere is a lens: bright core, deep body, dark rim.
  const gr = cx.createRadialGradient(0, 0, 0, 0, 0, r);
  [[0, 0.3, 0.3], [0.32, 0.13, 0.8], [0.68, 0, 1], [0.87, -0.12, 1], [0.96, -0.22, 0.95], [1, -0.12, 0.85]].forEach(([o, dL, kC]) => gr.addColorStop(o, tone(g, dL, kC)));
  const hi = cx.createRadialGradient(-0.14 * r, 0.18 * r, 0, -0.14 * r, 0.18 * r, 0.38 * r);
  hi.addColorStop(0, WHITE(0.5)); hi.addColorStop(1, WHITE(0));
  const grain = mottle(b, path);
  b.paint = () => { cx.fillStyle = gr; cx.fill(path); grain(); };
  b.shine = () => { cx.fillStyle = hi; cx.fill(path); };
  return b;
}
function seed(g: Gem, r: number) {
  const b = makeBody([circ(r)], g.L), path = new Path2D();
  path.arc(0, 0, r, 0, TAU);
  path.arc(0.06 * r, 0, 0.36 * r, 0, TAU);
  const gr = cx.createRadialGradient(0.06 * r, 0, 0.36 * r, 0, 0, r);
  [[0, -0.3, 1], [0.15, 0.1, 0.7], [0.55, 0, 1], [0.85, -0.22, 1], [1, -0.32, 0.9]].forEach(([o, dL, kC]) => gr.addColorStop(o, tone(g, dL, kC)));
  b.paint = () => { cx.fillStyle = gr; cx.fill(path, 'evenodd'); };
  b.shine = () => {
    cx.beginPath(); cx.arc(0, 0, 0.7 * r, 2, 3.5);
    cx.strokeStyle = WHITE(0.4); cx.lineWidth = 0.14 * r; cx.lineCap = 'round'; cx.stroke();
  };
  return b;
}
function shard(g: Gem, r: number) {
  const m = 5 + Math.floor(Math.random() * 3), ex = rand(0.68, 1), raw: Vec2[] = [];
  for (let i = 0; i < m; i++) {
    const a = ((i + rand(-0.3, 0.3)) / m) * TAU, k = r * rand(0.74, 1);
    raw.push([k * Math.cos(a), k * Math.sin(a) * ex]);
  }
  const pts = hull(raw), b = makeBody([poly(pts.flat())], g.L), path = pathOf(pts);
  // Facets fan out from a point near the middle.
  const hub: Vec2 = [rand(-0.14, 0.14) * r, rand(-0.14, 0.14) * r * ex], grain = mottle(b, path);
  const facets: [Path2D, string][] = pts.map((p, i) => [pathOf([hub, p, pts[(i + 1) % pts.length]]), tone(g, rand(-0.05, 0.1), rand(0.8, 1.1))]);
  const glints = shuffle(pts.map((_, i) => i)).slice(0, 2).map(i => {
    const p = pts[i], q = pts[(i + 1) % pts.length], k = 0.07;
    return [lerp(p[0], hub[0], k), lerp(p[1], hub[1], k), lerp(q[0], hub[0], k), lerp(q[1], hub[1], k)];
  });
  b.paint = () => {
    for (const [f, c] of facets) { cx.fillStyle = c; cx.fill(f); }
    grain();
    rims(path, g, 0.3 * r, 0.07 * r);
  };
  b.shine = () => {
    cx.strokeStyle = WHITE(0.42); cx.lineWidth = 0.008 * PIECE; cx.lineCap = 'round';
    cx.beginPath();
    for (const [x1, y1, x2, y2] of glints) { cx.moveTo(lerp(x1, x2, 0.12), lerp(y1, y2, 0.12)); cx.lineTo(lerp(x1, x2, 0.88), lerp(y1, y2, 0.88)); }
    cx.stroke();
  };
  return b;
}
function rod(g: Gem, hl: number) {
  const hw = rand(0.026, 0.032) * PIECE, a = hl - hw, pts: Vec2[] = [];
  for (let k = 0; k <= 4; k++) { const t = -Math.PI / 2 + (k * Math.PI) / 4; pts.push([a + hw * Math.cos(t), hw * Math.sin(t)]); }
  for (let k = 0; k <= 4; k++) { const t = Math.PI / 2 + (k * Math.PI) / 4; pts.push([-a + hw * Math.cos(t), hw * Math.sin(t)]); }
  const b = makeBody([poly(pts.flat())], g.L), path = new Path2D();
  path.arc(a, 0, hw, -Math.PI / 2, Math.PI / 2);
  path.arc(-a, 0, hw, Math.PI / 2, Math.PI * 1.5);
  path.closePath();
  // A cylinder focuses a bright line down its middle.
  const gr = cx.createLinearGradient(0, -hw, 0, hw);
  [[0, -0.3, 1], [0.2, -0.05, 1], [0.42, 0.18, 0.6], [0.5, 0.3, 0.35], [0.58, 0.18, 0.6], [0.8, -0.05, 1], [1, -0.3, 1]].forEach(([o, dL, kC]) => gr.addColorStop(o, tone(g, dL, kC)));
  const grain = mottle(b, path);
  b.paint = () => { cx.fillStyle = gr; cx.fill(path); grain(); };
  b.shine = () => {
    cx.beginPath(); cx.moveTo(-a, 0.18 * hw); cx.lineTo(a, 0.18 * hw);
    cx.strokeStyle = WHITE(0.4); cx.lineWidth = 0.28 * hw; cx.lineCap = 'round'; cx.stroke();
  };
  return b;
}
// A crescent is concave, so its body joins five convex parts.
function moon(g: Gem, r: number) {
  const r2 = 0.84 * r, d = 0.36 * r;
  const xt = (r * r - r2 * r2 + d * d) / (2 * d), yt = Math.sqrt(r * r - xt * xt);
  const pa = Math.atan2(yt, xt), pb = Math.atan2(yt, xt - d), K = 5, O: Vec2[] = [], I: Vec2[] = [];
  for (let i = 0; i <= K; i++) {
    const u = i / K, ao = pa + (TAU - 2 * pa) * u, ai = pb + (TAU - 2 * pb) * u;
    O.push([r * Math.cos(ao), r * Math.sin(ao)]);
    I.push([d + r2 * Math.cos(ai), r2 * Math.sin(ai)]);
  }
  const parts: Polygon[] = [];
  for (let i = 0; i < K; i++) {
    let q = [O[i], O[i + 1], I[i + 1], I[i]];
    if (i === 0) q = [O[0], O[1], I[1]];
    else if (i === K - 1) q = [O[i], O[i + 1], I[i]];
    for (const c of convex(q)) parts.push(poly(c.flat()));
  }
  const b = makeBody(parts, g.L), path = new Path2D();
  path.arc(0, 0, r, pa, TAU - pa);
  path.arc(d, 0, r2, TAU - pb, pb, true);
  path.closePath();
  const gr = cx.createRadialGradient(d, 0, r2, d, 0, r + d);
  [[0, -0.26, 1], [0.1, -0.04, 1], [0.38, 0.14, 0.7], [0.72, 0, 1], [0.92, -0.16, 1], [1, -0.28, 1]].forEach(([o, dL, kC]) => gr.addColorStop(o, tone(g, dL, kC)));
  const grain = mottle(b, path);
  b.paint = () => { cx.fillStyle = gr; cx.fill(path); grain(); rims(path, g, 0.22 * r, 0.055 * r); };
  b.shine = () => {
    cx.beginPath(); cx.arc(0, 0, r - 0.035 * PIECE, Math.PI * 0.62, Math.PI * 1.05);
    cx.strokeStyle = WHITE(0.34); cx.lineWidth = 0.009 * PIECE; cx.lineCap = 'round'; cx.stroke();
  };
  return b;
}
// With top set, the glass starts in the upper half and pours down.
// A hex nut: a solid silhouette with a round bore.
function nut(L: number, r: number) {
  const pts: Vec2[] = Array.from({ length: 6 }, (_, i) => [r * Math.cos((i * TAU) / 6), r * Math.sin((i * TAU) / 6)]);
  const b = makeBody([poly(pts.flat())], L), path = pathOf(pts);
  path.arc(0, 0, 0.46 * r, 0, TAU);
  b.paint = () => { cx.fillStyle = INK; cx.fill(path, 'evenodd'); };
  b.shine = () => {};
  return b;
}
// A chamfered plate cut with one slot and two holes.
function plate(L: number, hl: number) {
  const hw = 0.42 * hl, c = 0.3 * hw;
  const pts: Vec2[] = [[hl - c, -hw], [hl, -hw + c], [hl, hw - c], [hl - c, hw], [-hl + c, hw], [-hl, hw - c], [-hl, -hw + c], [-hl + c, -hw]];
  const b = makeBody([poly(pts.flat())], L), path = pathOf(pts), sr = 0.2 * hw, sl = 0.38 * hl;
  path.moveTo(-sl, -sr); path.lineTo(sl, -sr); path.arc(sl, 0, sr, -Math.PI / 2, Math.PI / 2);
  path.lineTo(-sl, sr); path.arc(-sl, 0, sr, Math.PI / 2, Math.PI * 1.5); path.closePath();
  for (const x of [-0.78 * hl, 0.78 * hl]) { path.moveTo(x + 0.18 * hw, 0); path.arc(x, 0, 0.18 * hw, 0, TAU); }
  b.paint = () => { cx.fillStyle = INK; cx.fill(path, 'evenodd'); };
  b.shine = () => {};
  return b;
}
/* ---------- baked pieces: drawn once into a sprite ---------- */
// The cell redraws every frame, so fine detail is cheap as a sprite.
const SPX = 520;
type Sprite = { c: HTMLCanvasElement; w: number; h: number };
type Ctx = CanvasRenderingContext2D;
const tone2 = (g: Vec3, dL: number, kC: number, a: number) => css(g[0] + dL, g[1] * kC, g[2]).replace('rgb(', 'rgba(').replace(')', `,${a})`);
// A line thinner than one sprite pixel would vanish.
const hair = (w: number) => Math.max(w, 1.3 / SPX);
const stops = (gr: CanvasGradient, list: number[][], f: (dL: number, kC: number) => string) => list.forEach(([o, dL, kC]) => gr.addColorStop(o, f(dL, kC)));
function bake(hx: number, hy: number, draw: (c: Ctx) => void): Sprite {
  const pw = Math.max(2, Math.ceil(2 * hx * SPX)), ph = Math.max(2, Math.ceil(2 * hy * SPX)), c = document.createElement('canvas');
  c.width = pw; c.height = ph;
  const k = c.getContext('2d') as Ctx;
  k.setTransform(SPX, 0, 0, SPX, pw / 2, ph / 2);
  k.lineJoin = 'round'; k.lineCap = 'round';
  draw(k);
  return { c, w: pw / SPX, h: ph / SPX };
}
function baked(b: Body, hx: number, hy: number, paint: (c: Ctx) => void, shine: (c: Ctx) => void) {
  const p = bake(hx, hy, paint), s = bake(hx, hy, shine);
  b.paint = () => cx.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h);
  b.shine = () => cx.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h);
  return b;
}
// Grain multiplies inside the clip, so it suits opaque pieces only.
function grainIn(c: Ctx, path: Path2D, rule: CanvasFillRule = 'nonzero') {
  if (!GRAIN) return;
  GRAIN.setTransform(new DOMMatrix().translate(rand(-1, 1), rand(-1, 1)).rotate(rand(0, 360)).scale((0.32 * PIECE) / 96));
  c.save();
  c.clip(path, rule);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = GRAIN;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
const circlePath = (r: number, x = 0, y = 0) => { const p = new Path2D(); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); return p; };
const smooth = (n: number, f: (t: number) => Vec2): Vec2[] => Array.from({ length: n }, (_, i) => f((i / n) * TAU));

/* ---------- flowers: pressed petals ---------- */
const petalPath = (len: number, wid: number) => {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(len * 0.25, -wid * 1.1, len * 0.85, -wid * 0.9, len, 0);
  p.bezierCurveTo(len * 0.85, wid * 0.9, len * 0.25, wid * 1.1, 0, 0);
  p.closePath();
  return p;
};
function flower(g: Gem, r: number) {
  const np = Math.random() < 0.5 ? 5 : 6, len = 0.97 * r, wid = (np === 5 ? 0.4 : 0.34) * r, rot0 = rand(0, TAU), da = TAU / np;
  const b = makeBody([circ(r)], g.L), pp = petalPath(len, wid), all = new Path2D(), glints = shuffle(Array.from({ length: np }, (_, i) => i)).slice(0, 2);
  for (let i = 0; i < np; i++) all.addPath(pp, new DOMMatrix().rotate(((rot0 + i * da) * 180) / Math.PI));
  return baked(b, 1.04 * r, 1.04 * r, c => {
    for (let i = 0; i < np; i++) {
      c.save();
      c.rotate(rot0 + i * da);
      // A petal is thick and deep near the heart and thin at the tip.
      const gr = c.createLinearGradient(0, 0, len, 0);
      stops(gr, [[0, -0.2, 1.1], [0.3, -0.04, 1], [0.75, 0.08, 0.75], [1, 0.16, 0.55]], (dL, kC) => tone2(g, dL, kC, 0.92));
      c.fillStyle = gr; c.fill(pp);
      c.strokeStyle = tone2(g, -0.2, 1, 0.55); c.lineWidth = hair(0.014 * r);
      c.beginPath();
      c.moveTo(0.12 * len, 0); c.lineTo(0.9 * len, 0);
      for (const s of [-1, 1]) {
        c.moveTo(0.28 * len, 0); c.quadraticCurveTo(0.48 * len, s * 0.3 * wid, 0.78 * len, s * 0.55 * wid);
        c.moveTo(0.18 * len, 0); c.quadraticCurveTo(0.3 * len, s * 0.5 * wid, 0.46 * len, s * 0.85 * wid);
      }
      c.stroke();
      c.strokeStyle = tone2(g, -0.3, 1, 0.7); c.lineWidth = hair(0.045 * r); c.stroke(pp);
      c.restore();
    }
    const hole = 0.24 * r, hg = c.createRadialGradient(0, 0, 0, 0, 0, hole);
    stops(hg, [[0, -0.38, 1], [0.7, -0.2, 1], [1, -0.1, 1]], (dL, kC) => tone2(g, dL, kC, dL < -0.15 ? 0.95 : 0));
    c.fillStyle = hg; c.beginPath(); c.arc(0, 0, hole, 0, TAU); c.fill();
    c.fillStyle = tone2(g, -0.36, 1, 0.85);
    for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(0.3 * r * Math.cos(i * 0.9 + rot0), 0.3 * r * Math.sin(i * 0.9 + rot0), 0.026 * r, 0, TAU); c.fill(); }
    grainIn(c, all);
  }, c => {
    c.strokeStyle = WHITE(0.42); c.lineWidth = hair(0.05 * r);
    for (const i of glints) {
      c.save(); c.rotate(rot0 + i * da);
      c.beginPath(); c.moveTo(0.4 * len, -0.55 * wid); c.quadraticCurveTo(0.65 * len, -0.72 * wid, 0.88 * len, -0.28 * wid); c.stroke();
      c.restore();
    }
    c.fillStyle = WHITE(0.5); c.beginPath(); c.arc(-0.06 * r, 0.06 * r, 0.05 * r, 0, TAU); c.fill();
  });
}
// A loose petal is thin and rounded; a leaf is pointed.
function petal(g: Gem, r: number) {
  const w = 0.5 * r, at = (t: number): Vec2 => [r * Math.cos(t), w * Math.sin(t) * (1 + 0.18 * Math.cos(t))];
  const b = makeBody([poly(smooth(8, at).flat())], g.L), path = pathOf(smooth(28, at));
  return baked(b, 1.1 * r, 1.2 * w, c => {
    const gr = c.createLinearGradient(-r, 0, r, 0);
    stops(gr, [[0, -0.2, 1.1], [0.4, -0.02, 1], [1, 0.14, 0.6]], (dL, kC) => tone2(g, dL, kC, 0.92));
    c.fillStyle = gr; c.fill(path);
    c.strokeStyle = tone2(g, -0.2, 1, 0.55); c.lineWidth = hair(0.03 * r);
    c.beginPath(); c.moveTo(-0.8 * r, 0); c.lineTo(0.7 * r, 0);
    for (const s of [-1, 1]) for (const x of [-0.4, 0, 0.35]) { c.moveTo(x * r, 0); c.lineTo((x + 0.32) * r, s * 0.34 * w * (1.2 - Math.abs(x))); }
    c.stroke();
    c.strokeStyle = tone2(g, -0.3, 1, 0.7); c.lineWidth = hair(0.05 * r); c.stroke(path);
    grainIn(c, path);
  }, c => {
    c.beginPath(); c.moveTo(-0.3 * r, 0.62 * w); c.quadraticCurveTo(0.2 * r, 0.9 * w, 0.62 * r, 0.5 * w);
    c.strokeStyle = WHITE(0.4); c.lineWidth = hair(0.06 * r); c.stroke();
  });
}
function leaf(g0: Gem, r: number) {
  const g = mkGem([0.52 + rand(-0.05, 0.05), 0.1, 142 + rand(-14, 14)], g0.L);
  const pts: Vec2[] = [[-r, 0], [-0.45 * r, -0.36 * r], [0.2 * r, -0.4 * r], [r, 0], [0.2 * r, 0.4 * r], [-0.45 * r, 0.36 * r]];
  const b = makeBody([poly(pts.flat())], g.L), path = new Path2D();
  path.moveTo(-r, 0);
  path.bezierCurveTo(-0.5 * r, -0.55 * r, 0.35 * r, -0.5 * r, r, 0);
  path.bezierCurveTo(0.35 * r, 0.5 * r, -0.5 * r, 0.55 * r, -r, 0);
  return baked(b, 1.05 * r, 0.5 * r, c => {
    const gr = c.createLinearGradient(0, -0.4 * r, 0, 0.4 * r);
    stops(gr, [[0, -0.12, 1], [0.5, 0.06, 0.8], [1, -0.14, 1]], (dL, kC) => tone2(g, dL, kC, 0.93));
    c.fillStyle = gr; c.fill(path);
    c.strokeStyle = tone2(g, -0.22, 1, 0.6); c.lineWidth = hair(0.035 * r);
    c.beginPath(); c.moveTo(-0.95 * r, 0); c.lineTo(0.85 * r, 0);
    for (const s of [-1, 1]) for (const x of [-0.5, -0.1, 0.3]) { c.moveTo(x * r, 0); c.lineTo((x + 0.3) * r, s * 0.3 * r); }
    c.stroke();
    c.strokeStyle = tone2(g, -0.3, 1, 0.7); c.lineWidth = hair(0.05 * r); c.stroke(path);
    grainIn(c, path);
  }, c => {
    c.beginPath(); c.moveTo(-0.5 * r, -0.2 * r); c.quadraticCurveTo(0, -0.38 * r, 0.5 * r, -0.2 * r);
    c.strokeStyle = WHITE(0.35); c.lineWidth = hair(0.05 * r); c.stroke();
  });
}

/* ---------- sequins: metal discs, cups and stars ---------- */
// A thin film turns its hue with the angle, so the disc cycles through a hue span.
function film(c: Ctx, g: Gem, span: number) {
  const gr = c.createConicGradient(rand(0, TAU), 0, 0), ph = rand(0, TAU);
  for (let i = 0; i <= 8; i++) {
    const o = i / 8, a = o * TAU;
    gr.addColorStop(o, css(g[0] + 0.1 * Math.cos(2 * a + ph), g[1] * 0.9, g[2] + span * Math.sin(a + ph)));
  }
  return gr;
}
function sequin(g: Gem, r: number) {
  const b = makeBody([circ(r)], g.L), path = circlePath(r), hole = 0.2 * r, span = rand(45, 85) * (Math.random() < 0.5 ? 1 : -1);
  path.addPath(circlePath(hole));
  return baked(b, 1.03 * r, 1.03 * r, c => {
    c.fillStyle = film(c, g, span); c.fill(path, 'evenodd');
    // The dish rim darkens where the edge turns away.
    const gr = c.createRadialGradient(0, 0, hole, 0, 0, r);
    stops(gr, [[0, 0, 1], [0.62, 0, 1], [0.9, -0.28, 1], [1, -0.4, 1]], (dL, kC) => tone2(g, dL, kC, dL < -0.1 ? (dL < -0.35 ? 0.8 : 0.45) : 0));
    c.fillStyle = gr; c.fill(path, 'evenodd');
    c.strokeStyle = WHITE(0.28); c.lineWidth = hair(0.05 * r); c.beginPath(); c.arc(0, 0, 1.4 * hole, 0, TAU); c.stroke();
    c.strokeStyle = tone2(g, -0.4, 1, 0.8); c.lineWidth = hair(0.035 * r); c.beginPath(); c.arc(0, 0, hole, 0, TAU); c.stroke();
    grainIn(c, path, 'evenodd');
  }, c => {
    c.beginPath(); c.arc(0, 0, 0.72 * r, 1.9, 3.0);
    c.strokeStyle = WHITE(0.55); c.lineWidth = hair(0.11 * r); c.stroke();
    c.fillStyle = WHITE(0.6); c.beginPath(); c.arc(-0.5 * r, 0.5 * r, 0.05 * r, 0, TAU); c.fill();
  });
}
// A cup sequin is concave: its far wall catches the light.
function cup(g: Gem, r: number) {
  const b = makeBody([circ(r)], g.L), path = circlePath(r), hole = 0.1 * r, span = rand(25, 55);
  path.addPath(circlePath(hole));
  return baked(b, 1.03 * r, 1.03 * r, c => {
    const gr = c.createRadialGradient(0.28 * r, -0.28 * r, 0, 0.1 * r, -0.1 * r, 1.15 * r);
    stops(gr, [[0, 0.28, 0.5], [0.45, 0.05, 0.9], [0.8, -0.15, 1], [1, -0.34, 1]], (dL, kC) => tone(g, dL, kC));
    c.fillStyle = gr; c.fill(path, 'evenodd');
    c.save(); c.globalAlpha = 0.28; c.fillStyle = film(c, g, span); c.fill(path, 'evenodd'); c.restore();
    c.strokeStyle = tone2(g, -0.3, 1, 0.5); c.lineWidth = hair(0.04 * r); c.beginPath(); c.arc(0, 0, 0.62 * r, 0, TAU); c.stroke();
    c.strokeStyle = tone2(g, -0.42, 1, 0.8); c.lineWidth = hair(0.05 * r); c.beginPath(); c.arc(0, 0, 0.97 * r, 0, TAU); c.stroke();
    grainIn(c, path, 'evenodd');
  }, c => {
    c.lineWidth = hair(0.09 * r);
    c.strokeStyle = WHITE(0.32); c.beginPath(); c.arc(0, 0, 0.84 * r, 1.7, 2.9); c.stroke();
    c.strokeStyle = WHITE(0.5); c.beginPath(); c.arc(0, 0, 0.5 * r, -1.2, -0.3); c.stroke();
  });
}
// A star body is a pentagon core with five triangular tips.
function star(g: Gem, r: number) {
  const ri = 0.45 * r, span = rand(40, 80), out: Vec2[] = [], inn: Vec2[] = [];
  const a0 = rand(0, TAU);
  for (let k = 0; k < 5; k++) {
    const ao = a0 + (k * TAU) / 5, ai = ao - TAU / 10;
    out.push([r * Math.cos(ao), r * Math.sin(ao)]);
    inn.push([ri * Math.cos(ai), ri * Math.sin(ai)]);
  }
  const parts = [poly(inn.flat())];
  for (let k = 0; k < 5; k++) parts.push(poly([...inn[k], ...out[k], ...inn[(k + 1) % 5]]));
  const ring: Vec2[] = [];
  for (let k = 0; k < 5; k++) ring.push(inn[k], out[k]);
  const b = makeBody(parts, g.L), path = pathOf(ring);
  return baked(b, 1.04 * r, 1.04 * r, c => {
    for (let i = 0; i < 10; i++) {
      c.fillStyle = css(g[0] + (i % 2 ? 0.12 : -0.1), g[1] * 0.9, g[2] + span * (i / 10 - 0.5));
      c.fill(pathOf([[0, 0], ring[i], ring[(i + 1) % 10]]));
    }
    c.strokeStyle = tone2(g, -0.4, 1, 0.8); c.lineWidth = hair(0.05 * r); c.stroke(path);
    grainIn(c, path);
  }, c => {
    c.strokeStyle = WHITE(0.5); c.lineWidth = hair(0.04 * r);
    c.beginPath();
    for (const k of [0, 3]) { c.moveTo(0.12 * out[k][0], 0.12 * out[k][1]); c.lineTo(0.8 * out[k][0], 0.8 * out[k][1]); }
    c.stroke();
    const t = out[1];
    c.beginPath(); c.moveTo(0.7 * t[0] - 0.14 * r, 0.7 * t[1]); c.lineTo(0.7 * t[0] + 0.14 * r, 0.7 * t[1]); c.moveTo(0.7 * t[0], 0.7 * t[1] - 0.14 * r); c.lineTo(0.7 * t[0], 0.7 * t[1] + 0.14 * r); c.stroke();
  });
}

/* ---------- oil: droplets and bubbles in water ---------- */
function droplet(g: Gem, r: number) {
  const b = makeBody([circ(r)], g.L), path = circlePath(r), twin = Math.random() < 0.4, ox = rand(-0.3, 0.3) * r, oy = rand(-0.3, 0.3) * r;
  return baked(b, 1.04 * r, 1.04 * r, c => {
    // A drop is a lens: pale core, deep body, dark rim.
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, r);
    stops(gr, [[0, 0.28, 0.45], [0.45, 0.06, 0.85], [0.8, -0.1, 1], [0.93, -0.26, 1], [1, -0.3, 1]], (dL, kC) => tone(g, dL, kC));
    c.fillStyle = gr; c.fill(path);
    const lg = c.createRadialGradient(0.12 * r, 0.1 * r, 0, 0.12 * r, 0.1 * r, 0.55 * r);
    lg.addColorStop(0, css(g[0] + 0.2, g[1] * 0.5, g[2] + 16)); lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = 0.55; c.fillStyle = lg; c.fill(path); c.globalAlpha = 1;
    if (twin) {
      const tp = circlePath(0.3 * r, ox, oy);
      c.fillStyle = tone2(g, -0.1, 1, 0.35); c.fill(tp);
      c.strokeStyle = tone2(g, -0.3, 1, 0.6); c.lineWidth = hair(0.04 * r); c.stroke(tp);
    }
    // The fringe is a faint ring of spectrum on the rim.
    const rb = c.createConicGradient(rand(0, TAU), 0, 0);
    [0, 60, 120, 180, 240, 300, 360].forEach((h, i) => rb.addColorStop(i / 6, css(0.82, 0.14, h)));
    c.globalAlpha = 0.5; c.strokeStyle = rb; c.lineWidth = 0.07 * r; c.beginPath(); c.arc(0, 0, 0.95 * r, 0, TAU); c.stroke(); c.globalAlpha = 1;
    grainIn(c, path);
  }, c => {
    c.lineWidth = hair(0.1 * r);
    c.strokeStyle = WHITE(0.65); c.beginPath(); c.arc(0, 0, 0.84 * r, Math.PI * 0.55, Math.PI * 0.95); c.stroke();
    c.strokeStyle = WHITE(0.25); c.beginPath(); c.arc(0, 0, 0.84 * r, -Math.PI * 0.45, -Math.PI * 0.05); c.stroke();
    c.fillStyle = WHITE(0.6); c.beginPath(); c.arc(-0.36 * r, 0.38 * r, 0.07 * r, 0, TAU); c.fill();
  });
}
// A bubble in clear water is nearly all rim and glint.
function bubble(g: Gem, r: number) {
  const b = makeBody([circ(r)], g.L), h = g[2];
  return baked(b, 1.04 * r, 1.04 * r, c => {
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, r);
    [[0, 0.99, 0], [0.7, 0.96, 0.025], [0.9, 0.9, 0.05], [0.97, 0.74, 0.07], [1, 0.82, 0.05]].forEach(([o, L, C]) => gr.addColorStop(o, css(L, C, h)));
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    const rb = c.createConicGradient(rand(0, TAU), 0, 0);
    [0, 60, 120, 180, 240, 300, 360].forEach((hh, i) => rb.addColorStop(i / 6, css(0.85, 0.1, hh)));
    c.globalAlpha = 0.3; c.strokeStyle = rb; c.lineWidth = 0.05 * r; c.beginPath(); c.arc(0, 0, 0.93 * r, 0, TAU); c.stroke(); c.globalAlpha = 1;
  }, c => {
    c.lineWidth = hair(0.08 * r);
    c.strokeStyle = WHITE(0.6); c.beginPath(); c.arc(0, 0, 0.86 * r, Math.PI * 0.55, Math.PI * 0.95); c.stroke();
    c.strokeStyle = WHITE(0.22); c.beginPath(); c.arc(0, 0, 0.86 * r, -Math.PI * 0.45, -Math.PI * 0.1); c.stroke();
    c.fillStyle = WHITE(0.5); c.beginPath(); c.ellipse(-0.4 * r, 0.4 * r, 0.22 * r, 0.11 * r, -Math.PI / 4, 0, TAU); c.fill();
  });
}

/* ---------- feathers: curved plumes and down ---------- */
function feather(g: Gem, hl: number) {
  const ww = rand(0.17, 0.24) * hl, bend = rand(-0.16, 0.16) * hl, N = 28;
  const cl = (t: number) => bend * (1 - t * t);
  const wd = (t: number) => ww * Math.max(0, Math.sin((Math.PI * (t + 1)) / 2)) ** 0.55 * (1 - 0.15 * t);
  const edge = (t: number, s: number): Vec2 => [hl * t, cl(t) + s * wd(t)];
  // Three convex parts follow the plume's slight curve.
  const parts: Polygon[] = [];
  for (let s = 0; s < 3; s++) {
    const pts: Vec2[] = [];
    for (let i = 0; i <= 4; i++) { const t = -1 + (2 * (s + i / 4)) / 3; pts.push(edge(t, 1), edge(t, -1)); }
    parts.push(poly(hull(pts).flat()));
  }
  const b = makeBody(parts, g.L), vane = new Path2D();
  vane.moveTo(...edge(-1, 1));
  for (let i = 1; i <= N; i++) vane.lineTo(...edge(-1 + (2 * i) / N, 1));
  for (let i = N; i >= 0; i--) vane.lineTo(...edge(-1 + (2 * i) / N, -1));
  vane.closePath();
  const hy = Math.abs(bend) + ww + 0.01;
  return baked(b, hl * 1.06, hy, c => {
    // Barbs stay dense near the quill and soften toward the tip.
    const gr = c.createLinearGradient(-hl, 0, hl, 0);
    stops(gr, [[0, -0.12, 1], [0.5, 0.02, 0.9], [0.85, 0.14, 0.6], [1, 0.22, 0.4]], (dL, kC) => tone2(g, dL, kC, dL > 0.2 ? 0.35 : dL > 0.1 ? 0.7 : 0.93));
    c.fillStyle = gr; c.fill(vane);
    c.strokeStyle = tone2(g, -0.22, 1, 0.42); c.lineWidth = hair(0.0035);
    c.beginPath();
    for (let i = 1; i < 34; i++) {
      const t = -0.88 + (1.8 * i) / 34, t2 = t + 0.1 + rand(-0.02, 0.02);
      for (const s of [-1, 1]) { c.moveTo(hl * t, cl(t)); c.lineTo(hl * t2, cl(t2) + s * wd(t2) * rand(0.86, 1)); }
    }
    c.stroke();
    c.strokeStyle = tone2(g, -0.3, 1, 0.4); c.lineWidth = hair(0.006); c.stroke(vane);
    c.strokeStyle = tone2(g, -0.32, 1, 0.95); c.lineWidth = hair(0.011);
    c.beginPath(); c.moveTo(hl * -1.04, cl(-1));
    for (let i = 0; i <= N; i++) { const t = -1 + (1.85 * i) / N; c.lineTo(hl * t, cl(t)); }
    c.stroke();
  }, c => {
    c.strokeStyle = WHITE(0.4); c.lineWidth = hair(0.004);
    c.beginPath();
    for (let i = 0; i <= N; i++) { const t = -0.9 + (1.7 * i) / N; (i ? c.lineTo : c.moveTo).call(c, hl * t, cl(t) + 0.012); }
    c.stroke();
    c.strokeStyle = WHITE(0.22);
    c.beginPath();
    for (let i = 2; i < 30; i += 3) { const t = -0.8 + (1.4 * i) / 30; c.moveTo(hl * t, cl(t)); c.lineTo(hl * (t + 0.09), cl(t + 0.09) + 0.9 * wd(t + 0.09)); }
    c.stroke();
  });
}
function down(g: Gem, r: number) {
  const b = makeBody([circ(r)], g.L), strands = Array.from({ length: 16 }, (_, i) => ({ a: (i * TAU) / 16 + rand(-0.15, 0.15), l: rand(0.7, 1), k: rand(-0.5, 0.5) }));
  const reach = (s: { a: number; l: number; k: number }, f: number): Vec2 => [r * s.l * f * Math.cos(s.a + s.k * f), r * s.l * f * Math.sin(s.a + s.k * f)];
  return baked(b, 1.04 * r, 1.04 * r, c => {
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, r);
    stops(gr, [[0, 0.1, 0.7], [0.6, 0.05, 0.8], [1, 0, 1]], (dL, kC) => tone2(g, dL, kC, dL > 0.07 ? 0.55 : dL > 0.02 ? 0.25 : 0));
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = tone2(g, -0.15, 1, 0.5); c.lineWidth = hair(0.02 * r);
    c.beginPath();
    for (const s of strands) { const m = reach(s, 0.55), e = reach(s, 1); c.moveTo(0, 0); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); }
    c.stroke();
  }, c => {
    c.strokeStyle = WHITE(0.35); c.lineWidth = hair(0.015 * r);
    c.beginPath();
    strands.forEach((s, i) => { if (i % 2) return; const m = reach(s, 0.5), e = reach(s, 0.9); c.moveTo(0, 0); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); });
    c.stroke();
  });
}

/* ---------- mica: nearly clear flakes with sheen bands ---------- */
function flake(g: Gem, r: number) {
  const m = 6 + Math.floor(Math.random() * 3), ex = rand(0.45, 0.9), phi = rand(0, TAU), raw: Vec2[] = [];
  for (let i = 0; i < m; i++) {
    const a = ((i + rand(-0.3, 0.3)) / m) * TAU, k = r * rand(0.7, 1), x = k * Math.cos(a), y = k * Math.sin(a) * ex;
    raw.push([x * Math.cos(phi) - y * Math.sin(phi), x * Math.sin(phi) + y * Math.cos(phi)]);
  }
  const pts = hull(raw), b = makeBody([poly(pts.flat())], g.L), path = pathOf(pts);
  // Two metal bands and one faint interference band cross each flake.
  const ang = rand(0, TAU), p1 = rand(0.15, 0.4), p2 = rand(0.55, 0.85), p3 = (p1 + p2) / 2, ih = g[2] + rand(-50, 50);
  const bands = (c: Ctx, strong: boolean) => {
    const gr = c.createLinearGradient(-r * Math.cos(ang), -r * Math.sin(ang), r * Math.cos(ang), r * Math.sin(ang));
    const add = (p: number, w: number, col: string) => { gr.addColorStop(clamp(p - w), 'rgba(0,0,0,0)'); gr.addColorStop(p, col); gr.addColorStop(clamp(p + w), 'rgba(0,0,0,0)'); };
    add(p1, 0.07, strong ? 'rgba(244,226,176,0.75)' : 'rgba(150,120,60,0.6)');
    add(p2, 0.09, strong ? 'rgba(230,236,246,0.7)' : 'rgba(120,128,150,0.5)');
    add(p3, 0.04, css(strong ? 0.86 : 0.72, 0.1, ih).replace('rgb(', 'rgba(').replace(')', ',0.35)'));
    return gr;
  };
  return baked(b, 1.05 * r, 1.05 * r, c => {
    // Real mica is a smoky tint; stacked flakes darken where they overlap.
    c.fillStyle = tone2(g, 0.02, 0.75, 0.62); c.fill(path);
    c.fillStyle = bands(c, false); c.fill(path);
    c.strokeStyle = tone2(g, -0.22, 0.6, 0.25); c.lineWidth = hair(0.012 * r);
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[Math.floor(m / 2)][0] * 0.6, pts[Math.floor(m / 2)][1] * 0.6); c.stroke();
    c.strokeStyle = tone2(g, -0.3, 0.8, 0.9); c.lineWidth = hair(0.05 * r); c.stroke(path);
  }, c => {
    c.fillStyle = bands(c, true); c.fill(path);
    c.strokeStyle = WHITE(0.35); c.lineWidth = hair(0.02 * r);
    c.beginPath(); c.moveTo(pts[0][0] * 0.9, pts[0][1] * 0.9); c.lineTo(pts[1 % pts.length][0] * 0.9, pts[1 % pts.length][1] * 0.9); c.stroke();
  });
}

const MAKERS: Record<string, (g: Gem, r: number) => Body> = {
  bead, seed, rod, moon, shard, flower, petal, leaf, sequin, cup, star, droplet, bubble, feather, down, flake,
};
// Back pieces are paler and softer; front pieces are deep.
function mkGem(base: Vec3, L: number): Gem {
  const back = L === 0;
  const g: Gem = Object.assign([base[0] + rand(-0.03, 0.03) + (back ? 0.08 : 0), base[1] * rand(0.92, 1.05) * (back ? 0.8 : 1), base[2] + rand(-6, 6)] satisfies Vec3, {
    L,
    rimSoft: '',
    rimHard: '',
  });
  g.rimSoft = tone(g, -0.05);
  g.rimHard = tone(g, -0.24, 0.95);
  return g;
}
function build(top = false) {
  bodies.length = 0;
  const plan = CHAMBERS[chamber] ?? PLAN, gems = (SETS[colours] ?? SETS['p:house']).gems;
  // One glass piece in nine is the accent; the rest share the four main colours.
  const bags = [0, 1].map(L => {
    const n = plan.reduce((t, [kind, l, k]) => t + (l === L && !INK_KINDS.has(kind) ? k : 0), 0), lime = Math.round(n / 9);
    return shuffle(Array.from({ length: n }, (_, i) => (i < lime ? 4 : i % 4)));
  });
  for (const [kind, L, n, lo, hi] of plan) {
    for (let i = 0; i < n; i++) {
      // Contact keys allow 255 bodies.
      if (bodies.length >= 250) break;
      if (INK_KINDS.has(kind)) { bodies.push((kind === 'nut' ? nut : plate)(L, rand(lo, hi))); continue; }
      const colour = bags[L].pop();
      if (colour === undefined) continue;
      const g = mkGem(gems[colour], L), r = rand(lo, hi);
      bodies.push((MAKERS[kind] ?? shard)(g, r));
    }
  }
  // Pieces start scattered; gravity gathers them into a heap.
  for (const L of [0, 1]) {
    const list = bodies.filter(b => b.L === L).sort((p, q) => q.br - p.br), placed: Body[] = [];
    for (const b of list) {
      for (let t = 0; t < 400; t++) {
        const rr = (1 - b.br * 0.8) * Math.sqrt(Math.random()), a = Math.random() * TAU;
        b.x = rr * Math.cos(a); b.y = rr * Math.sin(a);
        // Poured glass prefers the upper half while there is room.
        if (top && t < 200) b.y = Math.abs(b.y);
        if (placed.every(o => Math.hypot(o.x - b.x, o.y - b.y) > 0.72 * (o.br + b.br))) break;
      }
      b.a = Math.random() * TAU;
      // Poured glass tumbles as it falls.
      if (top) { b.vx = rand(-0.8, 0.8); b.vy = rand(-0.4, 1.2); b.w = rand(-6, 6); }
      placed.push(b);
    }
  }
}

/* ---------- the object cell: drawn in 2D, uploaded as a texture ---------- */
function drawCell() {
  const S = cell.width, k = S / 2;
  cx.globalCompositeOperation = 'source-over';
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = '#fff';
  cx.fillRect(0, 0, S, S);
  // Overlapping glass multiplies, like stained glass.
  const passes: GlobalCompositeOperation[] = ['multiply', 'screen'];
  for (const pass of passes) {
    cx.globalCompositeOperation = pass;
    for (const b of bodies) {
      const co = Math.cos(b.a), si = Math.sin(b.a);
      cx.setTransform(k * co, -k * si, -k * si, -k * co, k + k * b.x, k - k * b.y);
      cx.translate(-b.ox, -b.oy);
      if (pass === 'multiply') b.paint?.();
      else b.shine?.();
    }
  }
}

/* ---------- WebGL: two mirrors, a lens and a dark stage ---------- */
const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uCell;
uniform vec3 uView, uStage, uLight;
uniform vec2 uN;
uniform vec2 uApex, uHov, uPtr;
uniform float uTheta, uRho, uMix, uLod;
out vec4 o;
const float TAU = 6.28318531;
// The Triangle mode's triangle: inradius and height in view units.
const float TRI_RI = 0.17, TRI_H = 3.0 * TRI_RI;
// Its glass patch sits on the heap, inside the drum wall.
const float TRI_CELL = 0.4, TRI_AT = 3.3;
const vec2 TRI_E[3] = vec2[3](vec2(0.0, -1.0), vec2(0.8660254, 0.5), vec2(-0.8660254, 0.5));
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 cell(vec2 s, float lod) {
  return pow(textureLod(uCell, vec2(0.5 + 0.5 * s.x, 0.5 - 0.5 * s.y), lod).rgb, vec3(2.2));
}
// Lit glass at cell point s; v splits red from blue.
vec3 shade(vec2 s, vec2 v) {
  vec3 c = vec3(cell(s + v, uLod).r, cell(s, uLod).g, cell(s - v, uLod).b);
  // The frosted diffuser turns with the barrel.
  vec2 d = rot(-uTheta) * s;
  float frost = 0.91 + 0.07 * vnoise(d * 5.0) + 0.03 * vnoise(d * 23.0 + 7.0);
  vec3 light = uLight * frost * (1.1 - 0.2 * dot(s, s));
  // Glass edges brighten on one side and shade the other.
  vec2 o = vec2(0.6, 0.8) * 5.0 / float(textureSize(uCell, 0).x);
  float bev = dot(cell(s + o, uLod) - cell(s - o, uLod), vec3(0.3, 0.55, 0.15));
  vec3 col = c * light * (1.0 + 0.45 * clamp(bev, -0.6, 0.6));
  // Bright openings bleed light over the dark rims.
  vec3 g = cell(s, uLod + 4.0);
  return col + light * max(g - 0.45, 0.0) * 0.5;
}
// Two mirrors fold every view angle into one wedge of the cell.
vec3 wedge(vec2 q, float r, float n) {
  float w = TAU / n, b = mod(atan(q.y, q.x) - uTheta, TAU);
  float k = floor(b / w), f = mod(b, 2.0 * w);
  f = f > w ? 2.0 * w - f : f;
  float a = f + uTheta;
  vec2 v = vec2(cos(a), sin(a)) * r * uRho;
  // Red bends least and blue most, more toward the rim.
  // Each mirror bounce loses a little light.
  return shade(uApex + v, v * 0.012 * r * r) * pow(0.97, min(k, n - k));
}
// Three mirrors fold the whole plane into one equilateral triangle.
vec3 tri(vec2 q) {
  vec2 p = rot(-uTheta) * q;
  float hops = 0.0;
  for (int i = 0; i < 64; i++) {
    bool inside = true;
    for (int e = 0; e < 3; e++) {
      float d = dot(p, TRI_E[e]) - TRI_RI;
      if (d > 0.0) { p -= 2.0 * d * TRI_E[e]; hops += 1.0; inside = false; }
    }
    if (inside) break;
  }
  vec2 v = rot(uTheta) * p * (TRI_CELL / (2.0 * TRI_RI));
  // Far images pass more mirrors, so they dim a little.
  return shade(uApex * TRI_AT + v, v * 0.02) * max(pow(0.985, hops), 0.6);
}
// One mode's image: n is the sector count, or 0 for Triangle.
vec3 look(vec2 q, float r, float n) {
  bool t = n < 0.5;
  if (!t && r >= 1.03) return vec3(0.0);
  // Toward the rim the glass splits light: red reaches out, blue pulls in.
  float ab = t ? 0.003 : 0.035 * smoothstep(0.55, 1.0, r);
  vec2 qr = q * (1.0 - ab), qb = q * (1.0 + ab);
  vec3 k = t ? vec3(tri(qr).r, tri(q).g, tri(qb).b)
    : vec3(wedge(qr, length(qr), n).r, wedge(q, r, n).g, wedge(qb, length(qb), n).b);
  float l = dot(k, vec3(0.2126, 0.7152, 0.0722));
  k = max(mix(vec3(l), k, 1.15), 0.0);
  k = 1.0 - exp(-k * 1.25);
  // Triangle fills the stage edge to edge.
  if (t) return k;
  // Each channel tapers to black on its own radius, so the fade fringes.
  vec3 rc = r * vec3(0.975, 1.0, 1.025);
  vec3 fade = 1.0 - smoothstep(vec3(0.6), vec3(1.0), rc);
  return k * fade * fade;
}
vec3 srgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  vec2 q = (gl_FragCoord.xy - uView.xy) / uView.z;
  float r = length(q);
  vec3 col = look(q, r, uN.y);
  if (uMix < 1.0) col = mix(look(q, r, uN.x), col, uMix);
  if (uHov.y > 0.0 && uN.y < 0.5) {
    // The triangle under the pointer lifts; seams show around the pointer.
    vec2 p = rot(-uTheta) * q, pp = rot(-uTheta) * uPtr;
    float seam = 9.0, same = 1.0;
    for (int e = 0; e < 3; e++) {
      float u = (dot(p, TRI_E[e]) - TRI_RI) / TRI_H;
      seam = min(seam, abs(fract(u + 0.5) - 0.5) * TRI_H);
      if (floor(u) != floor((dot(pp, TRI_E[e]) - TRI_RI) / TRI_H)) same = 0.0;
    }
    // Seam distance is in device pixels.
    float line = clamp(1.25 - seam * uView.z, 0.0, 1.0);
    float reach = 1.0 - smoothstep(0.25, 0.8, length(q - uPtr));
    col *= 1.0 + 0.1 * uHov.y * same;
    col = mix(col, vec3(0.92, 0.9, 0.84), line * reach * 0.42 * uHov.y);
  } else if (r < 1.03) {
    // The wedge under the pointer lifts; its two mirror seams show.
    if (uHov.y > 0.0) {
      float w = TAU / uN.y;
      float kp = floor(mod(uHov.x - uTheta, TAU) / w);
      float kq = floor(mod(atan(q.y, q.x) - uTheta, TAU) / w);
      float a0 = uTheta + kp * w, a1 = a0 + w;
      vec2 d0 = vec2(cos(a0), sin(a0)), d1 = vec2(cos(a1), sin(a1));
      // Each seam is a ray from the centre.
      // Seam distance is in device pixels.
      float s0 = dot(q, d0) > 0.0 ? abs(d0.x * q.y - d0.y * q.x) : 9.0;
      float s1 = dot(q, d1) > 0.0 ? abs(d1.x * q.y - d1.y * q.x) : 9.0;
      float seam = clamp(1.25 - min(s0, s1) * uView.z, 0.0, 1.0);
      float reach = smoothstep(0.04, 0.14, r) * (1.0 - smoothstep(0.8, 0.98, r));
      col *= 1.0 + 0.1 * uHov.y * (1.0 - step(0.5, abs(kq - kp)));
      col = mix(col, vec3(0.92, 0.9, 0.84), seam * reach * 0.42 * uHov.y);
    }
  }
  o = vec4(srgb(col) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

type Uniforms = Record<string, WebGLUniformLocation | null>;
let gl: WebGL2RenderingContext, prog: Program, U: Uniforms = {}, vao: WebGLVertexArrayObject | null = null, tex: WebGLTexture | null = null, texSize = 0;
function compile() {
  const sh = (type: GLenum, src: string) => {
    const s = gl.createShader(type) as WebGLShader;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram() as WebGLProgram, v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return { p, v, f };
}
async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
  if (!gl) throw new Error('WebGL 2 unavailable');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  prog = compile();
  // Polling lets the driver link off the main thread.
  if (par) while (!gl.isContextLost() && !gl.getProgramParameter(prog.p, par.COMPLETION_STATUS_KHR)) await nextFrame();
  if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(prog.f) || gl.getShaderInfoLog(prog.v) || gl.getProgramInfoLog(prog.p) || 'link failed');
  for (const n of ['uCell', 'uView', 'uStage', 'uLight', 'uN', 'uApex', 'uHov', 'uPtr', 'uTheta', 'uRho', 'uMix', 'uLod']) U[n] = gl.getUniformLocation(prog.p, n);
  gl.useProgram(prog.p);
  gl.uniform1i(U.uCell, 0);
  gl.uniform3fv(U.uStage, STAGE);
  gl.uniform3fv(U.uLight, LIGHT);
  vao = gl.createVertexArray();
  texSize = 0;
  tex = null;
}
function makeTex(S: number) {
  if (tex) gl.deleteTexture(tex);
  tex = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(S)) + 1, gl.RGBA8, S, S);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  texSize = S;
}
function upload() {
  if (texSize !== cell.width) makeTex(cell.width);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cell);
  gl.generateMipmap(gl.TEXTURE_2D);
}

/* ---------- layout ---------- */
// The mirrors look toward the heap and never past the wall.
const RHO = 0.8, REACH = 0.16, APEX: Vec2 = [0, -REACH], AIM: Vec2 = [0, -REACH];
function aimApex() {
  let sx = 0, sy = 0, sm = 0;
  for (const b of bodies) { const m = 1 / b.im; sx += b.x * m; sy += b.y * m; sm += m; }
  const d = Math.hypot(sx, sy) || 1;
  AIM[0] = (sx / d) * REACH;
  AIM[1] = (sy / d) * REACH;
}
let W = 0, H = 0, RV = 1, pr = 1, cellDirty = true, rect: DOMRect | null = null;
// UP lifts the view centre above the stage centre, in CSS pixels.
let UP = 0;
function fit() {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return;
  W = w; H = h; rect = null;
  // The disc keeps clear of the bar at the foot of the stage.
  const foot = Math.min(ui.cover().bottom, h / 2), moved = foot !== 2 * UP;
  UP = foot / 2;
  RV = 0.475 * Math.min(w, h - foot);
  const p = pixelRatio(w, h, { maxDpr: 2, budget: 1.4e6, low: lowDpr });
  const cw = Math.round(w * p), ch = Math.round(h * p);
  pr = cw / w;
  // The cell holds about one texel per screen pixel.
  // On High, a slow-frame step keeps the Standard cell.
  const need = (2 * RV * pr) / RHO, S = lowDpr && quality() !== 'high' ? 512 : need > 900 ? 1024 : need > 620 ? 768 : 512;
  if (cell.width !== S) { cell.width = cell.height = S; cellDirty = true; }
  const grew = canvas.width !== cw || canvas.height !== ch;
  if (grew) { canvas.width = cw; canvas.height = ch; }
  if (ready && (grew || cellDirty || moved)) render();
}

/* ---------- drawing ---------- */
let theta = 0, nOld = 6, nNew = 6, mixT = 1;
// The wedge under the pointer lifts and shows its seams.
// a: pointer angle; x, y: pointer in view units; s: shown strength; t: target; k: zone.
const hov: { a: number; x: number; y: number; s: number; t: number; k: number | string } = { a: 0, x: 0, y: 0, s: 0, t: 0, k: -1 };
const wedge = (a: number) => Math.floor(((((a - theta) % TAU) + TAU) % TAU) / (TAU / nNew));
// The Triangle mirrors match the shader: three edge normals, inradius and height.
const TRI_RI = 0.17, TRI_E = [[0, -1], [0.8660254, 0.5], [-0.8660254, 0.5]];
function triangle(x: number, y: number) {
  const co = Math.cos(theta), si = Math.sin(theta), px = co * x + si * y, py = co * y - si * x;
  return TRI_E.map(([ex, ey]) => Math.floor((px * ex + py * ey - TRI_RI) / (3 * TRI_RI))).join();
}
const zone = () => (nNew ? wedge(hov.a) : triangle(hov.x, hov.y));
// Hover shows it gently; a held barrel shows it in full.
function hover(x: number, y: number, held: boolean) {
  const r = Math.hypot(x, y) / RV;
  if (r > 0.06 || held || !nNew) { hov.a = Math.atan2(y, x); hov.x = x / RV; hov.y = y / RV; }
  const t = held ? 1 : !nNew || (r > 0.06 && r < 0.97) ? 0.62 : 0;
  if (t !== hov.t || (t && zone() !== hov.k)) { hov.t = t; wake(); }
}
function unhover() {
  if (!hov.t) return;
  hov.t = 0;
  wake();
}
function render() {
  if (cellDirty) { drawCell(); upload(); cellDirty = false; }
  const cw = canvas.width, ch = canvas.height;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, cw, ch);
  gl.useProgram(prog.p);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform3f(U.uView, cw / 2, ch / 2 + UP * pr, RV * pr);
  gl.uniform2f(U.uN, nOld, nNew);
  gl.uniform1f(U.uTheta, theta);
  gl.uniform1f(U.uRho, RHO);
  gl.uniform2fv(U.uApex, APEX);
  gl.uniform2f(U.uHov, hov.a, hov.s);
  gl.uniform2f(U.uPtr, hov.x, hov.y);
  hov.k = zone();
  const m = mixT * mixT * (3 - 2 * mixT);
  gl.uniform1f(U.uMix, m);
  gl.uniform1f(U.uLod, Math.max(0, Math.log2((cell.width * 0.5 * RHO) / (RV * pr))));
  gl.bindVertexArray(vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, onScreen = true, ready = false, lowDpr = false, slow = 0, frames = 0, acc = 0;
let spin = 0, turnQ = 0, tickAcc = 0, drag: Drag | null = null;
const held = new Map();
const DETENT = TAU / 40;
function wake() {
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
// Turn on its own at the slider's rate; reduced motion halves it.
const autoRate = () => turnRate * 0.6 * (reduce ? 0.5 : 1);
let autoW = 0;
function frame(now: number) {
  raf = 0;
  if (!ready) return;
  // A barrel turning alone needs only 30 frames a second.
  const calm = turnRate !== 0 && !drag && held.size === 0 && spin === 0 && turnQ === 0 && hov.s === hov.t && mixT >= 1;
  if (calm && now - last < 30) { raf = requestAnimationFrame(frame); return; }
  const raw = Math.max(0, (now - last) / 1000), dt = Math.min(raw, 1 / 20);
  last = now;
  // Sustained slow frames step the pixel ratio and the cell down one level.
  if (!lowDpr && !calm && ++frames > 30) {
    slow = raw > 0.026 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 30) { lowDpr = true; fit(); }
  }
  // The barrel turns by hand, by key, or under its own inertia.
  let turn = turnQ;
  turnQ = 0;
  if (!drag) {
    let dir = 0;
    for (const v of held.values()) dir += v;
    if (dir) spin += (clamp(dir, -1, 1) * (reduce ? 1.3 : 2.3) - spin) * (1 - Math.exp(-dt / 0.2));
    else {
      // Air drag and a little bearing friction slow the barrel.
      spin *= Math.exp(-dt / (reduce ? 0.4 : 1.1));
      spin -= Math.sign(spin) * Math.min(Math.abs(spin), 0.3 * dt);
      if (Math.abs(spin) < 0.02) spin = 0;
    }
    turn += spin * dt;
  }
  // The auto turn eases in and out, and adds to the hand.
  autoW += (autoRate() - autoW) * (1 - Math.exp(-dt / 0.5));
  if (turnRate === 0 && Math.abs(autoW) < 2e-3) autoW = 0;
  const auto = autoW * dt;
  turn += auto;
  theta = (theta + turn) % (TAU * 64);
  const wNow = dt > 0 ? turn / dt : 0;
  spinW = drag ? lerp(spinW, wNow, 0.5) : wNow;
  if (Math.abs(spinW) < 1e-3) spinW = 0;
  if (spinW) { asleep = false; restClock = 0; }
  tickAcc += turn - auto;
  while (Math.abs(tickAcc) >= DETENT) { tickAcc -= Math.sign(tickAcc) * DETENT; tick(Math.abs(spinW)); }
  if (!asleep) {
    acc += dt;
    let n = 0;
    while (acc >= DT && n < 4) { step(); acc -= DT; n++; }
    if (n === 4) acc = 0;
    cellDirty = true;
  }
  if (mixT < 1) mixT = Math.min(1, mixT + dt / 0.5);
  hov.s += (hov.t - hov.s) * (reduce ? 1 : 1 - Math.exp(-dt / 0.12));
  if (Math.abs(hov.t - hov.s) < 2e-3) hov.s = hov.t;
  // The apex drifts slowly after the heap's centre.
  if (!asleep) aimApex();
  const ka = 1 - Math.exp(-dt / 0.6), gap = Math.hypot(AIM[0] - APEX[0], AIM[1] - APEX[1]);
  APEX[0] += (AIM[0] - APEX[0]) * ka;
  APEX[1] += (AIM[1] - APEX[1]) * ka;
  render();
  if (frames === 2) canvas.classList.add('on');
  const busy = !asleep || spin !== 0 || spinW !== 0 || autoW !== 0 || turnRate !== 0 || turnQ !== 0 || held.size > 0 || mixT < 1 || gap > 2e-4 || hov.s !== hov.t;
  if (busy && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  else rest();
}

/* ---------- input ---------- */
addEventListener('scroll', () => { rect = null; }, { passive: true });
// Pointer position from the view centre, in CSS pixels, y up.
function local(e: PointerEvent): Vec2 {
  const r = rect || (rect = panel.getBoundingClientRect());
  return [e.clientX - r.left - W / 2, r.top + H / 2 - UP - e.clientY];
}
// Near the centre, a sideways drag turns the barrel's top edge.
function turnBy(x: number, y: number, dx: number, dy: number) {
  const r2 = x * x + y * y, rmin = 0.35 * RV, k = Math.min(1, Math.sqrt(r2) / rmin);
  return (x * dy - y * dx) / Math.max(r2, rmin * rmin) - ((1 - k) * dx) / rmin;
}
panel.addEventListener('pointerdown', e => {
  if (!ready || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  const [x, y] = local(e);
  // A hand on the barrel stops its spin.
  spin = 0;
  drag = { id: e.pointerId, x, y, t: e.timeStamp, last: e.timeStamp, est: 0 };
  panel.classList.add('held');
  hover(x, y, true);
  wake();
});
// A hovering mouse or pen shows the wedge it turns.
panel.addEventListener('pointermove', e => {
  if (!ready || (e.pointerType === 'touch' && !drag)) return;
  if (drag && e.pointerId !== drag.id) return;
  const [x, y] = local(e);
  hover(x, y, !!drag);
});
panel.addEventListener('pointerleave', () => { if (!drag) unhover(); });
panel.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const list = e.getCoalescedEvents?.() || [];
  for (const c of list.length ? list : [e]) {
    const [x, y] = local(c), d = turnBy(drag.x, drag.y, x - drag.x, y - drag.y);
    turnQ += d;
    drag.est = lerp(drag.est, d / Math.max(0.004, (c.timeStamp - drag.t) / 1000), 0.35);
    drag.x = x; drag.y = y; drag.t = c.timeStamp;
    if (d) drag.last = c.timeStamp;
  }
  wake();
});
// A quick release keeps the barrel spinning.
const lift = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.id) return;
  const fresh = e.timeStamp - drag.last < 90 && Math.abs(drag.est) > 0.3;
  spin = fresh ? clamp(drag.est, -7, 7) : 0;
  drag = null;
  panel.classList.remove('held');
  // A lifted finger leaves no hover behind.
  if (e.pointerType === 'touch' || e.type !== 'pointerup') unhover();
  else { const [x, y] = local(e); hover(x, y, false); }
  wake();
};
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => panel.addEventListener(t, lift as EventListener));
panel.addEventListener('contextmenu', e => e.preventDefault());

// A gentle shake jostles every piece upward.
function shake() {
  if (!ready) return;
  const k = reduce ? 0.6 : 1;
  for (const b of bodies) {
    b.vx += rand(-1, 1) * 0.7 * k;
    b.vy += rand(0.5, 1.4) * k;
    b.w += rand(-1, 1) * 4 * k;
  }
  asleep = false;
  restClock = 0;
  wake();
}
// Shuffle swaps in fresh glass and pours it in from the top.
function pour() {
  if (!ready) return;
  build(true);
  warm.clear();
  for (const b of bodies) { b.hx = b.x; b.hy = b.y; b.ha = b.a; }
  asleep = false;
  restClock = 0;
  holdN = 0;
  cellDirty = true;
  wake();
}
/* ---------- tray previews: a round porthole of the chamber's pieces ---------- */
type Sample = [string, number, number];
const PORT_SLOTS: Vec2[] = [[0, 0], [0.52, 0.17], [-0.47, 0.3], [0.12, -0.55], [-0.4, -0.42], [0.5, -0.4], [0.05, 0.6], [-0.62, -0.05]];
// The accent colour shows once in eight.
const PORT_COLOURS = [0, 1, 2, 3, 1, 4, 2, 3];
function portrait(can: HTMLCanvasElement, kinds: Sample[], gems: Vec3[]) {
  const S = can.width, k = S / 2, pc = can.getContext('2d') as Ctx, keep = cx;
  const z = 0.34 / (kinds.reduce((t, q) => t + q[2], 0) / kinds.length), list: Body[] = [];
  pc.globalCompositeOperation = 'source-over';
  pc.setTransform(1, 0, 0, 1, 0, 0);
  pc.clearRect(0, 0, S, S);
  pc.save();
  pc.beginPath(); pc.arc(k, k, k - 2, 0, TAU); pc.clip();
  const lt = pc.createRadialGradient(k, k, 0, k, k, k);
  lt.addColorStop(0, '#fbf6ea'); lt.addColorStop(1, '#d8cfbd');
  pc.fillStyle = lt; pc.fillRect(0, 0, S, S);
  // The makers draw through the global context, so it points at the preview.
  cx = pc;
  try {
    PORT_SLOTS.forEach(([sx, sy], i) => {
      const [kind, L, size] = kinds[i % kinds.length], b = (MAKERS[kind] ?? shard)(mkGem(gems[PORT_COLOURS[i]], L), size * rand(0.85, 1.15));
      b.x = sx / z; b.y = sy / z; b.a = rand(0, TAU);
      list.push(b);
    });
    for (const pass of ['multiply', 'screen'] as const) {
      pc.globalCompositeOperation = pass;
      for (const b of list) {
        const co = Math.cos(b.a), si = Math.sin(b.a);
        pc.setTransform(k * z * co, -k * z * si, -k * z * si, -k * z * co, k + k * z * b.x, k - k * z * b.y);
        pc.translate(-b.ox, -b.oy);
        (pass === 'multiply' ? b.paint : b.shine)?.();
      }
    }
  } finally { cx = keep; }
  pc.setTransform(1, 0, 0, 1, 0, 0);
  pc.restore();
  pc.globalCompositeOperation = 'source-over';
  pc.lineWidth = 3; pc.strokeStyle = 'rgba(22,20,30,0.92)';
  pc.beginPath(); pc.arc(k, k, k - 2, 0, TAU); pc.stroke();
}
// Colour tiles show beads; chamber tiles show the first kinds of their plan.
function paintPreviews() {
  if (!cx) return;
  const gems = (SETS[colours] ?? SETS['p:house']).gems;
  for (const [v] of CHAMBER_LABELS) {
    const seen = new Set<string>(), kinds: Sample[] = [];
    for (const [kind, L, , lo, hi] of CHAMBERS[v]) {
      if (INK_KINDS.has(kind) || seen.has(kind) || kinds.length >= 5) continue;
      seen.add(kind);
      kinds.push([kind, L, (lo + hi) / 2]);
    }
    portrait(previewCan.get(v) as HTMLCanvasElement, kinds, gems);
  }
  const beads: Sample[] = [['bead', 1, 0.06], ['bead', 0, 0.075], ['bead', 1, 0.05], ['bead', 0, 0.065]];
  for (const [v, s] of Object.entries(SETS)) portrait(previewCan.get(v) as HTMLCanvasElement, beads, s.gems);
}
// A pick pours a fresh fill; a colour pick also repaints the chamber tiles.
function pickTray(v: string) {
  lastPick = v;
  if (v.startsWith('c:') && v in CHAMBERS) { chamber = v; savePick(KEY_CHAMBER, v); }
  else if (v in SETS) { colours = v; savePick(KEY_COLOURS, v); }
  paintPreviews();
  pour();
  panel.focus({ preventScroll: true });
}
const ARROWS: Record<string, number> = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 };
let shookAt = -1e9;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (ARROWS[k]) {
    e.preventDefault();
    if (!ready) return;
    if (!held.has(k) && !drag) spin += ARROWS[k] * 0.5;
    held.set(k, ARROWS[k]);
    wake();
  } else if (k === ' ') {
    // Buttons and links keep Space for themselves.
    if (target?.closest('button, a')) return;
    e.preventDefault();
    if (e.repeat && e.timeStamp - shookAt < 280) return;
    shookAt = e.timeStamp;
    shake();
  }
});
addEventListener('keyup', e => { held.delete(e.key); });
addEventListener('blur', () => held.clear());

// The mirrors cross-fade from the old count to the new one.
function setN(n: number) {
  if (n === nNew) return;
  nOld = mixT < 0.5 ? nOld : nNew;
  nNew = n;
  mixT = reduce ? 1 : 0;
  if (ready) { if (raf) return; render(); wake(); }
}
// A new quality choice clears the slow-frame step.
onQuality(() => { lowDpr = false; slow = 0; frames = 0; if (cell) fit(); });
sound.onChange(on => {
  if (on) audio();
  else if (ac) ac.suspend()?.catch(() => {});
});

/* ---------- start: shaders link while the glass settles ---------- */
function failed() {
  ready = false;
  canvas.hidden = true;
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls();
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; cancelAnimationFrame(raf); raf = 0; });
canvas.addEventListener('webglcontextrestored', async () => {
  try {
    await initGL();
    cellDirty = true;
    ready = true;
    render();
    wake();
  } catch (err) { console.error(err); failed(); }
});
async function boot() {
  stage('build');
  cell = document.createElement('canvas');
  cell.width = cell.height = 512;
  cx = cell.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
  GRAIN = grainTile();
  await idle();
  build();
  fit();
  const gate = initGL();
  gate.catch(() => {});
  await idle();
  // Five seconds of settling run in idle slices of 12 ms.
  for (let k = 0, t0 = performance.now(); k < 600 && !asleep; k++) {
    step();
    if (performance.now() - t0 > 12) { await idle(); t0 = performance.now(); }
  }
  try { await gate; } catch (err) { console.error(err); failed(); return; }
  // The first view looks down into the heap.
  const intro = reduce ? 0 : 0.9;
  theta = -Math.PI / 2 - Math.PI / nNew - intro * 1.6;
  aimApex();
  APEX[0] = AIM[0];
  APEX[1] = AIM[1];
  ready = true;
  cellDirty = true;
  fit();
  render();
  stage('first-frame');
  requestAnimationFrame(() => canvas.classList.add('on'));
  new ResizeObserver(fit).observe(panel);
  // Bar v3 mounts after the first fit, and a bar can wrap.
  ui.onCover(fit);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(panel);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  spin = intro;
  wake();
}
if (document.readyState === 'complete') boot();
else addEventListener('load', boot, { once: true });

import { intro as playIntro } from '../../shared/intro.js';
import { pageReady } from '../../shared/stim.js';
// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });
