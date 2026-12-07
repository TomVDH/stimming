import { initPage, whenVisible, fitCanvas, onQuality, oklchLinear, reduced, audioKit } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { FLASHGUARD } from '../../shared/flashguard.js';

const stage = document.getElementById('stage') as HTMLElement;
const clamp: (x: number, a?: number, b?: number) => number = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

interface Burn {
  eta: number; seg0: number; n: number; done: boolean; end: string; t0: number; held: number;
  cx: number[]; cy: number[]; par: number[]; tips: number[]; segOf: number[]; px: number[]; py: number[];
  kx: number[]; ky: number[]; kphi: number[]; kpar: number[];
  rx: number; ry: number; hot: number; hit?: number; tEnd?: number; user?: boolean; rate?: number; acc?: number;
}
interface Char { seg0: number; n: number }
interface Program { p: WebGLProgram; v: WebGLShader; f: WebGLShader; u: Record<string, WebGLUniformLocation | null> }
type Programs = Record<'char' | 'heat' | 'spark' | 'decay' | 'ember' | 'down' | 'up' | 'final' | 'fly', Program>;
interface Target { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number; mips: boolean; skip?: number }
interface Pair { r: Target; w: Target; swap(): void }
interface Fly { x: number; y: number; vx: number; vy: number; t: number; life: number; k: number }
interface AudioState { ac: AudioContext; gain: GainNode; pan: StereoPannerNode; hissG: GainNode; cracks: number; cooled: boolean }

let voltage = 0.6, board = 'wood';
// The board eases from wood (0) to acrylic (1).
let boardMix = 0;
// The handlers bind once the GL exists.
const act: { board(v: string): void; clear(): void; still(): void } = { board() {}, clear() {}, still() {} };
// Settings: branching sets the DBM exponent, ember life the cooling times.
let branching = 0.4, emberLife = 0.35, glow = 1;
const tauGlow = () => 1.5 + 4.5 * emberLife, tauSmoulder = () => 8 + 28 * emberLife;
const ui = initPage({ id: 'lichtenberg', bar: {
  choice: { label: 'Board', value: 'wood', options: [
    { value: 'wood', label: 'Panel' }, { value: 'acrylic', label: 'Acrylic' },
  ], onPick: v => act.board(v) },
  slider: { label: 'Voltage', min: 0.2, max: 1, step: 0.01, value: voltage, onInput: v => { voltage = v; } },
  actions: [{ verb: 'clear', key: 'C', onPress: () => act.clear() }],
  settings: [
    { type: 'slider', id: 'branching', label: 'Branching', min: 0, max: 1, step: 0.01, value: 0.4, persist: true, onInput: v => { branching = v; } },
    { type: 'slider', id: 'embers', label: 'Ember life', min: 0, max: 1, step: 0.01, value: 0.35, persist: true, onInput: v => { emberLife = v; } },
    { type: 'slider', id: 'glow', label: 'Glow', min: 0, max: 1.5, step: 0.01, value: 1, persist: true, onInput: v => { glow = v; act.still(); } },
  ],
  quality: true,
  keys: [['hold', 'burn'], ['release', 'freeze'], ['click', 'zap'], ['space', 'burn']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['hold', 'Burn a spark tree'], ['release', 'Freeze the burn'], ['click', 'Zap the board'], ['space', 'Burn a spark tree'],
    ['C', 'Clear the board']],
} });

branching = ui.setting('branching')?.value ?? branching;
emberLife = ui.setting('embers')?.value ?? emberLife;
glow = ui.setting('glow')?.value ?? glow;

let markReady!: () => void;
const glReady: Promise<void> = new Promise(r => { markReady = r; });
const loaded: Promise<void> = new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r as () => void, { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, glReady]) });

/* ---------- random ---------- */
// Seeded random keeps the first frame the same on every load.
function mulberry(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rnd = mulberry(7193);

/* ---------- board grid ---------- */
// One cell is 2.5 CSS px; the grid takes the stage's aspect at boot and on Clear.
const CELL = 2.5;
let GW = 0, GH = 0;
let old: Uint8Array = null!;      // 1 where an earlier burn charred the cell
let oldId: Int16Array = null!;    // index into burns for old char, or -1
const burns: Char[] = [];    // finished burns: first segment and count
let dOld: Float32Array = null!;     // cell distance to the nearest old char
let owner: Int32Array = null!;    // index of the live burn's cell, or -1
let candAt: Int32Array = null!;   // index of the candidate on this cell, or -1
function grid() {
  const r = stage.getBoundingClientRect();
  GW = Math.max(40, Math.round(r.width / CELL));
  GH = Math.max(40, Math.round(r.height / CELL));
  const n = GW * GH;
  old = new Uint8Array(n);
  oldId = new Int16Array(n).fill(-1);
  burns.length = 0;
  dOld = new Float32Array(n).fill(1e4);
  owner = new Int32Array(n).fill(-1);
  candAt = new Int32Array(n).fill(-1);
}
// A two-pass chamfer transform gives the distance to old char.
function distance() {
  const D = dOld, A = 1, B = Math.SQRT2;
  for (let i = 0; i < D.length; i++) D[i] = old[i] ? 0 : 1e4;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    let d = D[i];
    if (x > 0) d = Math.min(d, D[i - 1] + A);
    if (y > 0) {
      d = Math.min(d, D[i - GW] + A);
      if (x > 0) d = Math.min(d, D[i - GW - 1] + B);
      if (x < GW - 1) d = Math.min(d, D[i - GW + 1] + B);
    }
    D[i] = d;
  }
  for (let y = GH - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--) {
    const i = y * GW + x;
    let d = D[i];
    if (x < GW - 1) d = Math.min(d, D[i + 1] + A);
    if (y < GH - 1) {
      d = Math.min(d, D[i + GW] + A);
      if (x < GW - 1) d = Math.min(d, D[i + GW + 1] + B);
      if (x > 0) d = Math.min(d, D[i + GW - 1] + B);
    }
    D[i] = d;
  }
}

/* ---------- segments ---------- */
// One instance per segment: a.xy, b.xy, width, birth, flags, spare, parent id, child id.
const STRIDE = 10, MAXSEG = 262144;
const seg = new Float32Array(MAXSEG * STRIDE);
let nSeg = 0;
const BRANCH = 1, PATH = 2;
// Width follows the tips a segment feeds, as current does.
const widthOf: (tips: number) => number = tips => Math.min(2.8, 0.26 + 0.27 * Math.log2(tips));

/* ---------- DBM: dielectric breakdown, charge superposition ---------- */
// Kim, Sewall and Lin (2007): each cell adds 1 - R1 / r to every candidate.
const R1 = 0.5;
// The ladder's last rung lowers the cell cap and steps per frame.
const maxCells = () => (rung >= 3 ? 5000 : 10000), maxSteps = () => (rung >= 3 ? 30 : 60);
let rung = 0;
let burn: Burn = null!;
function newBurn(bx: number, by: number, eta: number) {
  const gx = clamp(Math.floor(bx), 0, GW - 1), gy = clamp(Math.floor(by), 0, GH - 1);
  burn = {
    eta, seg0: nSeg, n: 0, done: false, end: '', t0: simT, held: 0,
    cx: [], cy: [], par: [], tips: [], segOf: [], px: [], py: [],
    kx: [], ky: [], kphi: [], kpar: [],
    rx: gx, ry: gy, hot: 0,
  };
  addCell(gx, gy, -1, bx, by);
  return burn;
}
function addCell(gx: number, gy: number, parent: number, fx?: number, fy?: number) {
  const B = burn, k = B.n++;
  const i = gy * GW + gx;
  owner[i] = k;
  B.cx.push(gx); B.cy.push(gy); B.par.push(parent); B.tips.push(1);
  // Each cell sits off its grid centre, so lines never look ruled.
  let px = fx ?? gx + 0.5 + (rnd() - 0.5) * 0.76, py = fy ?? gy + 0.5 + (rnd() - 0.5) * 0.76;
  // Each step bends toward its parent's heading, so paths curve.
  const gp = parent >= 0 ? B.par[parent] : -1;
  if (fx == null && gp >= 0) {
    px += (2 * B.px[parent] - B.px[gp] - px) * 0.35;
    py += (2 * B.py[parent] - B.py[gp] - py) * 0.35;
  }
  B.px.push(px); B.py.push(py);
  // A parent with a child already makes this a new branch.
  let flags = 0;
  if (parent >= 0 && B.tips[parent] > 1) flags |= BRANCH;
  const s = nSeg < MAXSEG ? nSeg++ : -1;
  B.segOf.push(s);
  if (s >= 0) {
    const o = s * STRIDE, ax = parent >= 0 ? B.px[parent] : px, ay = parent >= 0 ? B.py[parent] : py;
    seg[o] = ax; seg[o + 1] = ay; seg[o + 2] = px; seg[o + 3] = py;
    seg[o + 4] = widthOf(1); seg[o + 5] = simT; seg[o + 6] = flags; seg[o + 7] = 0;
    seg[o + 8] = parent >= 0 ? B.segOf[parent] : s; seg[o + 9] = s;
  }
  // Every ancestor now feeds one more tip.
  for (let p = parent; p >= 0; p = B.par[p]) {
    const t = ++B.tips[p], sp = B.segOf[p];
    if (sp >= 0) seg[sp * STRIDE + 4] = widthOf(t);
  }
  // The new charge raises every candidate's potential.
  for (let c = 0; c < B.kx.length; c++) {
    const dx = B.kx[c] - gx, dy = B.ky[c] - gy;
    B.kphi[c] += 1 - R1 / Math.sqrt(dx * dx + dy * dy);
  }
  const ci = candAt[i];
  if (ci >= 0) dropCand(ci);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const nx = gx + dx, ny = gy + dy;
    if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
    const j = ny * GW + nx;
    if (owner[j] >= 0 || candAt[j] >= 0) continue;
    let phi = 0;
    for (let q = 0; q < B.n; q++) {
      const ex = B.cx[q] - nx, ey = B.cy[q] - ny;
      phi += 1 - R1 / Math.sqrt(ex * ex + ey * ey);
    }
    candAt[j] = B.kx.length;
    B.kx.push(nx); B.ky.push(ny); B.kphi.push(phi); B.kpar.push(k);
  }
}
// Swap-remove keeps the candidate lists dense.
function dropCand(c: number) {
  const B = burn, last = B.kx.length - 1;
  candAt[B.ky[c] * GW + B.kx[c]] = -1;
  if (c !== last) {
    B.kx[c] = B.kx[last]; B.ky[c] = B.ky[last]; B.kphi[c] = B.kphi[last]; B.kpar[c] = B.kpar[last];
    candAt[B.ky[c] * GW + B.kx[c]] = c;
  }
  B.kx.pop(); B.ky.pop(); B.kphi.pop(); B.kpar.pop();
}
const wts = new Float64Array(1 << 16);
// One growth step: pick a candidate by normalized potential to the power eta.
function step() {
  const B = burn, n = B.kx.length;
  if (!n) return finish('stuck');
  let lo = Infinity, hi = -Infinity;
  for (let c = 0; c < n; c++) { const p = B.kphi[c]; if (p < lo) lo = p; if (p > hi) hi = p; }
  const span = hi - lo || 1;
  let sum = 0;
  for (let c = 0; c < n; c++) {
    // Old char conducts, so the tree reaches for it.
    const d = dOld[B.ky[c] * GW + B.kx[c]];
    const w = Math.pow((B.kphi[c] - lo) / span, B.eta) * (1 + 2 * Math.exp(-d / 6));
    wts[c] = w;
    sum += w;
  }
  let r = rnd() * sum, c = 0;
  for (; c < n - 1; c++) { r -= wts[c]; if (r <= 0) break; }
  const gx = B.kx[c], gy = B.ky[c], par = B.kpar[c];
  addCell(gx, gy, par);
  // The board edge and old char close the circuit.
  const far = Math.hypot(gx - B.rx, gy - B.ry) > 8;
  if (gx === 0 || gy === 0 || gx === GW - 1 || gy === GH - 1) return finish('edge');
  if (far && dOld[gy * GW + gx] <= 1.5) { B.hit = touched(gx, gy); return finish('arc'); }
  if (B.n >= maxCells() || nSeg >= MAXSEG) finish('full');
}
// The nearest old burn within two cells of the contact.
function touched(gx: number, gy: number) {
  for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = gx + dx, y = gy + dy;
    if (x >= 0 && y >= 0 && x < GW && y < GH && oldId[y * GW + x] >= 0) return oldId[y * GW + x];
  }
  return -1;
}
// The burn stops: its cells join the old char.
function finish(why: string) {
  const B = burn;
  if (!B || B.done) return;
  B.done = true;
  B.end = why;
  B.tEnd = simT;
  if (why === 'edge' || why === 'arc') {
    // The path from the contact back to the root carries the arc.
    for (let p = B.n - 1; p >= 0; p = B.par[p]) {
      const s = B.segOf[p];
      if (s >= 0) seg[s * STRIDE + 6] = seg[s * STRIDE + 6] | PATH;
    }
    arcT = simT;
    arcOld = B.hit! >= 0 ? burns[B.hit!] : null;
  }
  const id = burns.length;
  burns.push({ seg0: B.seg0, n: Math.min(B.n, nSeg - B.seg0) });
  for (let k = 0; k < B.n; k++) { const i = B.cy[k] * GW + B.cx[k]; old[i] = 1; oldId[i] = id; }
  for (let c = 0; c < B.kx.length; c++) candAt[B.ky[c] * GW + B.kx[c]] = -1;
  for (let k = 0; k < B.n; k++) owner[B.cy[k] * GW + B.cx[k]] = -1;
  B.kx.length = B.ky.length = B.kphi.length = B.kpar.length = 0;
  distance();
  hotUntil = Math.max(hotUntil, simT + tauSmoulder() * 2.5);
  // A user burn takes its last cells into the char at once.
  if (B.user) { upload(B.seg0, B.n); stamp(B.seg0, B.n, 1); lastHot = simT; }
  if (B.user && (why === 'arc' || why === 'edge')) {
    snap(B.px[B.n - 1]);
    // The arc-over throws a burst of sparks from the contact.
    for (let i = 0; i < 28; i++) spit(B.px[B.n - 1], B.py[B.n - 1], 1, 0, 70, Math.PI * 2);
  }
  // The arc runs through the old tree, so it heats up again.
  if (B.user && arcOld) stamp(arcOld.seg0, arcOld.n, 0.6);
}

/* ---------- shaders ---------- */
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
const TRI = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
// Each segment draws as a capsule quad in board cells.
const STROKE_VS = `#version 300 es
layout(location = 0) in vec4 aSeg;
layout(location = 1) in vec4 aInfo;
layout(location = 2) in vec2 aIds;
uniform vec4 uMap;     // ndc = p * uMap.xy + uMap.zw
uniform float uPad;    // halo reach, cells
uniform float uPx;     // cells per target pixel
uniform float uJit;    // live jitter, cells
uniform float uFrame;
out vec2 vP;
flat out vec4 vSeg;
flat out vec4 vInfo;
flat out float vId;
vec2 h2(float n, float f) {
  vec3 q = fract(vec3(n * 0.1031, n * 0.1030 + f * 0.0973, f * 0.1099 + 0.37));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy) - 0.5;
}
void main() {
  vec2 a = aSeg.xy, b = aSeg.zw;
  // The live spark crawls: end points shake each frame, shared by neighbours.
  if (uJit > 0.0) { a += h2(aIds.x, uFrame) * uJit; b += h2(aIds.y, uFrame) * uJit; }
  vec2 d = b - a;
  float L = length(d);
  vec2 t = L > 1e-4 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  float R = aInfo.x * 0.5 + uPad + uPx * 1.5;
  int v = gl_VertexID;
  int k = v == 0 ? 0 : v == 1 || v == 4 ? 1 : v == 2 || v == 3 ? 2 : 3;
  float s = (k & 1) == 0 ? -1.0 : 1.0, q = k < 2 ? -1.0 : 1.0;
  vec2 p = (s < 0.0 ? a - t * R : b + t * R) + n * R * q;
  vP = p;
  vSeg = vec4(a, b);
  vInfo = aInfo;
  vId = aIds.y;
  gl_Position = vec4(p * uMap.xy + uMap.zw, 0.0, 1.0);
}`;
const SEGD = `
in vec2 vP;
flat in vec4 vSeg;
flat in vec4 vInfo;
flat in float vId;
out vec4 o;
float segD() {
  vec2 pa = vP - vSeg.xy, ba = vSeg.zw - vSeg.xy;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}`;
// Char: R is the black core, G the scorch halo; both deepen with age.
const CHAR_FS = HEAD + SEGD + `
uniform float uNow, uPx;
void main() {
  float d = segD(), w = vInfo.x * 0.5;
  float depth = clamp((uNow - vInfo.y) * 1.4 + 0.35, 0.0, 1.0);
  float core = clamp((w * 0.8 - d) / uPx + 0.5, 0.0, 1.0) * depth;
  float halo = exp(-pow(d / (w + 1.0), 2.0)) * depth * 0.85;
  o = vec4(core, halo, 0.0, 1.0);
}`;
// Heat: G is the glow, B the slow smoulder; thick trunks run hotter.
const HEAT_FS = HEAD + SEGD + `
uniform float uHeat;
void main() {
  float d = segD(), w = vInfo.x * 0.5;
  float t = (0.35 + 0.65 * clamp(vInfo.x / 2.0, 0.0, 1.0)) * uHeat;
  float h = exp(-pow(d / (w + 0.6), 2.0)) * t;
  o = vec4(0.0, h, h, 1.0);
}`;
// The spark: a magenta-white core and a violet halo, flashing as each step lands.
const SPARK_FS = HEAD + SEGD + `
uniform float uNow, uLive, uArc, uArcAll, uFrame, uPx, uFlick;
float hash(float n) { return fract(sin(n * 0.3183 + uFrame * 1.731) * 43758.5453); }
void main() {
  float d = segD(), w = vInfo.x * 0.5;
  float age = uNow - vInfo.y;
  float flags = vInfo.z;
  bool branch = mod(flags, 2.0) > 0.5, path = mod(floor(flags / 2.0), 2.0) > 0.5;
  float r = d / (w * 0.55 + uPx * 0.9);
  float core = exp(-r * r);
  float halo = exp(-d / (w + 0.5));
  // Trunks hum steadily; fresh tips and new forks flash hottest.
  float I = 0.12 + 0.45 * clamp(vInfo.x / 2.0, 0.0, 1.0);
  I += (branch ? 3.0 : 1.4) * exp(-age / 0.07) + 0.7 * exp(-age / 0.35);
  I *= mix(1.0, 0.45 + 1.1 * hash(vId), uFlick);
  I *= uLive;
  if (path || uArcAll > 0.5) I += uArc * (6.0 + 2.0 * clamp(vInfo.x, 0.0, 1.5));
  // The core clips near white; the halo carries the violet into the bloom.
  // A touched old tree flashes as a thin line, with no halo.
  if (uArcAll > 0.5) halo = 0.0;
  vec3 c = vec3(0.92, 0.6, 1.0) * core * min(I, 1.5) * 0.55 + vec3(0.55, 0.06, 1.0) * halo * min(I, 3.0) * 0.16;
  o = vec4(c, 1.0);
}`;
// Flying sparks: short streaks thrown off the growing tips.
const FLY_FS = HEAD + SEGD + `
uniform float uPx;
void main() {
  float d = segD(), w = vInfo.x * 0.5;
  float r = d / (w + uPx * 0.8);
  float I = vInfo.y;
  vec3 c = vec3(1.0, 0.82, 1.0) * exp(-r * r) * I * 1.6 + vec3(0.6, 0.12, 1.0) * exp(-d / (w * 3.0 + 0.5)) * I * 0.3;
  o = vec4(c, 1.0);
}`;
// Board space: the fragment's cell, from the cover-fit mapping.
const BOARD = `
uniform vec2 uRes, uGrid, uOff;
uniform float uScale;
vec2 boardAt(vec2 frag) { return (vec2(frag.x, uRes.y - frag.y) - uOff) / uScale; }
vec2 texAt(vec2 b) { return vec2(b.x / uGrid.x, 1.0 - b.y / uGrid.y); }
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
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
// Voronoi: x is the distance to the nearest point, y the distance to an edge.
vec2 voro(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 r = g + vec2(hash(i + g), hash(i + g + 19.19)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
// Glints: one round point per patch; neighbours are summed, so none clip.
float glints(vec2 b, float size, float rate, float rad, float t, float flick) {
  vec2 g0 = floor(b / size);
  float s = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = g0 + vec2(x, y);
    float hg = hash(g + 7.3);
    if (hg > rate) continue;
    vec2 gp = (g + 0.2 + 0.6 * vec2(hash(g + 1.7), hash(g + 4.1))) * size;
    vec2 dd = b - gp;
    float pulse = 0.55 + 0.45 * sin(t * (0.8 + 2.2 * hg) * flick + hg * 40.0);
    s += exp(-dot(dd, dd) / rad) * pulse;
  }
  return s;
}`;
const DECAY_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec4 uK;
void main() { o = texture(uSrc, vUv) * uK; }`;
// Embers: hot wood glows by temperature; smoulder shows as sparse glints.
const EMBER_FS = HEAD + BOARD + `
out vec4 o;
uniform sampler2D uHeatT, uCharT;
uniform float uTime, uFlick, uAcrylic, uGlint, uSweep;
// The channel cools violet, hot pink, orange, then deep red.
vec3 ember(float T) {
  vec3 c = mix(vec3(0.5, 0.03, 0.0), vec3(1.0, 0.3, 0.05), smoothstep(0.05, 0.35, T));
  c = mix(c, vec3(1.0, 0.16, 0.52), smoothstep(0.35, 0.65, T));
  return mix(c, vec3(0.78, 0.42, 1.0), smoothstep(0.65, 1.0, T));
}
void main() {
  vec2 b = boardAt(gl_FragCoord.xy), uv = texAt(b);
  // Behind the sanding sweep the board is fresh.
  if (b.x < uSweep) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec4 h = texture(uHeatT, uv);
  vec4 ch = texture(uCharT, uv);
  float T = h.g, S = h.b;
  // Embers breathe: slow noise drifts along the channel.
  float br = vnoise(b * 0.22 + vec2(uTime * 0.9, -uTime * 0.6)) * 0.6 + vnoise(b * 0.6 - uTime * 1.7) * 0.4;
  T *= mix(1.0, 0.55 + 0.9 * br, uFlick);
  // Acrylic does not burn: its fractures hold a cold violet afterglow.
  vec3 cold = vec3(0.6, 0.3, 1.0) * T * T * 1.6;
  vec3 c = vec3(0.0);
  if (uAcrylic < 0.999) {
    c = ember(T) * T * T * 2.4 * (0.35 + 0.65 * ch.r);
    float gl = glints(b, 5.0, 0.3, 1.6, uTime, uFlick);
    c += vec3(1.0, 0.42, 0.08) * gl * S * ch.r * 5.0 * uGlint;
  }
  o = vec4(mix(c, cold, uAcrylic), 1.0);
}`;
// Bloom: a soft threshold, then a 13-tap downsample.
const DOWN_FS = HEAD + FLASHGUARD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTex;
uniform float uThr;
// The guard keeps broken light out of the bloom.
vec3 tap(vec2 d) { return fgSafe(texture(uSrc, vUv + d * uTex).rgb); }
void main() {
  vec3 a = tap(vec2(-2, 2)), b = tap(vec2(0, 2)), c = tap(vec2(2, 2));
  vec3 d = tap(vec2(-2, 0)), e = tap(vec2(0, 0)), f = tap(vec2(2, 0));
  vec3 g = tap(vec2(-2, -2)), h = tap(vec2(0, -2)), i = tap(vec2(2, -2));
  vec3 j = tap(vec2(-1, 1)), k = tap(vec2(1, 1)), l = tap(vec2(-1, -1)), m = tap(vec2(1, -1));
  vec3 s = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  if (uThr > 0.0) {
    // A cap stops dense sparks from blowing the bloom out.
    s = min(s, vec3(6.0));
    float br = max(s.r, max(s.g, s.b));
    s *= max(br - uThr, 0.0) / max(br, 1e-4);
  }
  o = vec4(s, 1.0);
}`;
// Bloom: a 9-tap tent upsample, added to the level below.
const UP_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc, uAdd;
uniform vec2 uTex;
vec3 tap(vec2 d) { return texture(uSrc, vUv + d * uTex).rgb; }
void main() {
  vec3 s = tap(vec2(0)) * 4.0 + (tap(vec2(-1, 0)) + tap(vec2(1, 0)) + tap(vec2(0, -1)) + tap(vec2(0, 1))) * 2.0
    + tap(vec2(-1, -1)) + tap(vec2(1, -1)) + tap(vec2(-1, 1)) + tap(vec2(1, 1));
  o = vec4(s / 16.0 + texture(uAdd, vUv).rgb, 1.0);
}`;
// The board: a painted panel under a warm key light; the burn cuts into it.
const FINAL_FS = HEAD + BOARD + `
out vec4 o;
uniform sampler2D uCharT, uEmit, uBloom, uWide, uHeatT;
uniform vec3 uWoodA, uWoodB, uPaintA, uPaintB, uKey, uLed;
uniform vec2 uTilt;
uniform float uTime, uGlow, uAcrylic, uFlash, uSweep, uK, uSmoke, uFlick;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec4 charAt(vec2 b) { return b.x < uSweep ? vec4(0.0) : texture(uCharT, texAt(b)); }
// The burn's depth: the char core cuts deepest, the scorch a little.
float pit(vec2 b) { vec4 c = charAt(b); return c.r * 0.8 + c.g * 0.3; }
void main() {
  vec2 frag = gl_FragCoord.xy, b = boardAt(frag), uv = texAt(b);
  vec2 sp = frag / uRes;
  vec4 ch = charAt(b);
  vec3 emit = texture(uEmit, sp).rgb, bloom = texture(uBloom, sp).rgb, wide = texture(uWide, sp).rgb;
  // The key light pools at the upper left and falls off to the corners.
  vec2 kc = (vec2(sp.x, 1.0 - sp.y) - vec2(0.3, 0.22)) * vec2(uRes.x / uRes.y, 1.0);
  float key = 0.07 + 0.55 * exp(-dot(kc, kc) / 0.45);
  vec3 col = vec3(0.0), acr = vec3(0.0);
  if (uAcrylic > 0.001) {
    // A dark clear block; an LED strip lights it from the left edge.
    float x = b.x / uGrid.x;
    float edge = exp(-x * 2.6) + 0.15 * exp(-(1.0 - x) * 6.0);
    vec3 glass = vec3(0.005, 0.004, 0.012) + uLed * 0.035 * edge;
    // A faint sheen runs across the top face and follows the tilt.
    float sh = exp(-pow(sp.x * 0.5 + sp.y - 1.05 + uTilt.x * 0.2 + uTilt.y * 0.1, 2.0) / 0.012);
    glass += vec3(0.55, 0.5, 0.7) * sh * 0.025;
    // Three deeper planes of fractures sit behind the first; tilt shifts them.
    vec2 dv = vec2(-1.3, 0.9) + uTilt * 4.0;
    float deep = charAt(b + dv).g * 0.12 + charAt(b + dv * 2.1).g * 0.07 + charAt(b + dv * 3.4).g * 0.04;
    // The front plane splits a little red and blue at its edges.
    vec2 fx = vec2(0.3 / uK + 0.12, 0.0);
    vec3 front = vec3(charAt(b + fx).r, ch.r, charAt(b - fx).r) * 0.8 + ch.g * 0.09;
    // Fine sparkles ride on the fractures where facets face the light.
    float spk = glints(b, 2.2, 0.18, 0.12, uTime * 3.0, uFlick) * ch.r * 4.0;
    vec3 lit = mix(vec3(0.95, 0.92, 1.0), uLed, 0.4) * (0.04 + 2.2 * edge * edge);
    acr = glass + lit * (front + deep + spk) * (1.0 + uFlash * 3.0) + wide * 0.3;
  }
  if (uAcrylic < 0.999) {
    // Paint: brush strokes run along a shallow diagonal.
    vec2 bp = vec2(b.x * 0.96 + b.y * 0.28, b.y * 0.96 - b.x * 0.28);
    float stroke = fbm(vec2(bp.x * 0.012, bp.y * 0.32));
    float fine = vnoise(vec2(bp.x * 0.09, bp.y * 2.4));
    vec3 alb = mix(uPaintA, uPaintB, clamp(stroke * 0.7 + fine * 0.15, 0.0, 1.0));
    // Bare birch under the paint, long grain along x.
    float w = fbm(vec2(b.x * 0.008, b.y * 0.06));
    float g = 0.5 + 0.5 * sin((b.y + w * 40.0) * 0.35 + fbm(b * 0.03) * 3.0);
    vec3 bare = mix(uWoodA, uWoodB, g * 0.4 + w * 0.3);
    // The burn's wider reach comes from a blurred char level.
    float lod = log2(max(uK, 1.0)) + 2.2;
    float reach = textureLod(uCharT, uv, lod).g * 0.6 + textureLod(uCharT, uv, lod + 1.0).g * 0.4;
    if (b.x < uSweep) reach = 0.0;
    float nz = vnoise(b * 0.7);
    float blis = smoothstep(0.03, 0.2, reach + (nz - 0.5) * 0.06);
    float scorch = smoothstep(0.14, 0.62, ch.g + (nz - 0.5) * 0.12);
    float peel = smoothstep(0.64, 0.9, ch.g + (nz - 0.5) * 0.16);
    float core = ch.r;
    // Blisters: the paint bubbles and pales round the burn.
    vec2 bv = voro(b * 0.85 + 3.1);
    float bub = blis * (1.0 - scorch) * smoothstep(0.62, 0.05, bv.x);
    alb = mix(alb, alb * 1.35 + 0.015, bub * 0.55);
    // Fine crazing cracks the blistered paint.
    vec2 cz = voro(b * 1.6 + 11.0);
    float craze = blis * (1.0 - smoothstep(0.0, 0.07, cz.y)) * (1.0 - peel);
    alb *= 1.0 - craze * 0.6;
    // Scorch browns the paint; the peel shows toasted wood.
    alb = mix(alb, vec3(0.05, 0.03, 0.016), scorch * 0.9);
    alb = mix(alb, bare * vec3(0.34, 0.19, 0.09), peel * (1.0 - core));
    // Char: cracked charcoal plates in a black groove.
    vec2 cv = voro(b * 1.3 + 7.7);
    float plate = smoothstep(0.02, 0.1, cv.y);
    vec3 coal = vec3(0.012, 0.011, 0.013) + vec3(0.03, 0.028, 0.034) * plate * hash(floor(b * 1.3 + 7.7) + 2.0);
    alb = mix(alb, coal, core);
    // Relief: the groove from the char, fine bumps from the paint.
    float e = 0.45;
    vec2 gr = vec2(pit(b + vec2(e, 0.0)) - pit(b - vec2(e, 0.0)), pit(b + vec2(0.0, e)) - pit(b - vec2(0.0, e))) / (2.0 * e);
    float hd = (stroke + fine * 0.3) * 0.12 + bub * 0.6 - craze * 0.15 + core * plate * 0.35;
    float px = 1.0 / uScale;
    vec2 gd = vec2(dFdx(hd), -dFdy(hd)) / px;
    vec3 n = normalize(vec3(gr * 1.6 + gd * 0.35, 1.0));
    vec3 L = normalize(vec3(-0.55, -0.5, 0.67));
    float lam = max(dot(n, L), 0.0) / L.z;
    // Satin paint and glassy charcoal catch the key light.
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float gloss = mix(0.06, 0.22, core * plate) * (1.0 - scorch * (1.0 - core));
    float spec = pow(max(dot(n, H), 0.0), mix(40.0, 18.0, core)) * gloss;
    // An arc-over lights the whole board violet for a moment.
    col = alb * (uKey * key * lam + wide * 2.2 + bloom * 0.6 + vec3(0.7, 0.45, 1.0) * uFlash) + uKey * key * spec * 1.4 + (wide + bloom) * spec * 0.8;
    // Smoke: hot channels breathe a drifting haze.
    if (uSmoke > 0.0) {
      vec2 drift = vec2(fbm(b * 0.04 + vec2(0.0, uTime * 0.2)), fbm(b * 0.04 + vec2(5.2, uTime * 0.2 + 3.0))) - 0.5;
      float sm = 0.0;
      for (int i = 1; i <= 3; i++) {
        float k = float(i);
        sm += texture(uHeatT, texAt(b + drift * k * 10.0 + vec2(k * 1.5, -k * 3.5))).g / k;
      }
      sm *= smoothstep(0.25, 0.75, fbm(b * 0.07 + drift * 2.5 + vec2(uTime * 0.12, -uTime * 0.3)));
      float a = clamp(sm * 0.9, 0.0, 0.5) * uSmoke;
      vec3 haze = vec3(0.6, 0.57, 0.66) * (uKey * key * 0.7 + wide * 1.6 + bloom * 0.4);
      col = mix(col, haze, a);
    }
  }
  col = mix(col, acr, uAcrylic);
  // The sanding edge: a warm streak of fresh dust.
  float edge = exp(-pow((b.x - uSweep) / 2.5, 2.0));
  col += uKey * key * edge * 0.5 * (1.0 - uAcrylic) + uLed * edge * 0.25 * uAcrylic;
  col += emit + bloom * uGlow * 0.6;
  // A vignette and fine grain finish the frame.
  vec2 v = (sp - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  col *= 1.0 - 0.5 * smoothstep(0.4, 1.2, length(v));
  vec3 outc = srgb(aces(col * 1.1));
  outc += (hash(frag + fract(uTime) * 91.0) - 0.5) * 0.012;
  o = vec4(outc, 1.0);
}`;

/* ---------- WebGL ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
let gl: WebGL2RenderingContext = null!, P: Programs = null!, triVao: WebGLVertexArrayObject = null!, segVao: WebGLVertexArrayObject = null!, segBuf: WebGLBuffer = null!, flyVao: WebGLVertexArrayObject = null!, flyBuf: WebGLBuffer = null!;
let charT: Target = null!, heat: Pair = null!, emit: Target = null!, mips: Target[] = [], ups: Target[] = [];
let K = 4;  // char texels per cell
function compile(vs: string, fs: string) {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram()!, v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return { p, v, f, u: {} };
}
// Every active uniform gets its location, arrays by their first element.
function locate(prog: Program) {
  const n = gl.getProgramParameter(prog.p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(prog.p, i)!.name;
    prog.u[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog.p, name);
  }
}
const nextFrame = () => new Promise(r => requestAnimationFrame(r));
async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' })!;
  if (!gl) throw new Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('float targets unavailable');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const progs = {
    char: compile(STROKE_VS, CHAR_FS), heat: compile(STROKE_VS, HEAT_FS), spark: compile(STROKE_VS, SPARK_FS),
    decay: compile(TRI, DECAY_FS), ember: compile(TRI, EMBER_FS), down: compile(TRI, DOWN_FS),
    up: compile(TRI, UP_FS), final: compile(TRI, FINAL_FS), fly: compile(STROKE_VS, FLY_FS),
  };
  // Polling lets the driver link off the main thread.
  const all = Object.values(progs);
  // After 3 s the link check below waits for the driver instead.
  const t0 = performance.now();
  if (par) while (!gl.isContextLost() && performance.now() - t0 < 3000 && !all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await nextFrame();
  for (const q of all) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(q.f) || gl.getShaderInfoLog(q.v) || gl.getProgramInfoLog(q.p) || 'link failed');
    locate(q);
  }
  P = progs;
  triVao = gl.createVertexArray()!;
  segVao = gl.createVertexArray()!;
  segBuf = gl.createBuffer()!;
  gl.bindVertexArray(segVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seg.byteLength, gl.DYNAMIC_DRAW);
  for (let l = 0; l < 3; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); }
  flyVao = gl.createVertexArray()!;
  flyBuf = gl.createBuffer()!;
  gl.bindVertexArray(flyVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, flyBuf);
  gl.bufferData(gl.ARRAY_BUFFER, flyData.byteLength, gl.DYNAMIC_DRAW);
  for (let l = 0; l < 3; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); }
  gl.bindVertexArray(triVao);
  gl.useProgram(P.final.p);
  gl.uniform3fv(P.final.u.uWoodA, oklchLinear(0.78, 0.05, 80));
  gl.uniform3fv(P.final.u.uWoodB, oklchLinear(0.66, 0.065, 66));
  gl.uniform3fv(P.final.u.uPaintA, oklchLinear(0.56, 0.08, 198));
  gl.uniform3fv(P.final.u.uPaintB, oklchLinear(0.5, 0.07, 208));
  gl.uniform3fv(P.final.u.uKey, oklchLinear(0.88, 0.05, 70));
  gl.uniform3fv(P.final.u.uLed, oklchLinear(0.7, 0.19, 305));
}
function target(w: number, h: number, fmt: GLenum = gl.RGBA16F, mips = false) {
  const tex = gl.createTexture()!;
  const levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const t = { tex, fb, w, h, mips };
  wipe(t);
  if (mips) mip(t);
  return t;
}
const pair: (w: number, h: number) => Pair = (w, h) => ({ r: target(w, h), w: target(w, h), swap() { [this.r, this.w] = [this.w, this.r]; } });
function free(t: Target | Pair | null) {
  if (!t) return;
  if ((t as Pair).r) { free((t as Pair).r); free((t as Pair).w); return; }
  gl.deleteTexture((t as Target).tex);
  gl.deleteFramebuffer((t as Target).fb);
}
function wipe(t: Target | Pair) {
  if ((t as Pair).r) { wipe((t as Pair).r); wipe((t as Pair).w); return; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, (t as Target).fb);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
}
// The char's blurred levels give the paint's blister reach.
function mip(t: Target) {
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.generateMipmap(gl.TEXTURE_2D);
}
function bind(prog: Program, name: string, unit: number, t: Target) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.uniform1i(prog.u[name], unit);
}
function to(dst: Target | null) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
  gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
}
function tri(dst: Target | null) {
  to(dst);
  gl.bindVertexArray(triVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// Board targets: char at K texels per cell, heat at half that.
function allocBoard(dpr: number) {
  free(charT); free(heat);
  K = Math.min(CELL * Math.min(dpr, 2), 3072 / Math.max(GW, GH));
  charT = target(Math.round(GW * K), Math.round(GH * K), gl.RGBA8, true);
  heat = pair(Math.round(GW * K / 2), Math.round(GH * K / 2));
}
// Screen targets: emission at full size, five bloom levels below it.
function allocScreen() {
  const W = canvas.width, H = canvas.height;
  const skip = rung >= 2 ? 1 : 0;
  if (emit && emit.w === W && emit.h === H && emit.skip === skip) return;
  [emit, ...mips, ...ups].forEach(free);
  emit = target(W, H);
  emit.skip = skip;
  mips = []; ups = [];
  let w = W, h = H;
  // The second rung starts the bloom one level smaller.
  for (let i = 0; i < 5; i++) {
    const sh = i === 0 ? 1 + skip : 1;
    w = Math.max(1, w >> sh); h = Math.max(1, h >> sh);
    mips.push(target(w, h));
    if (i < 4) ups.push(target(w, h));
  }
}

/* ---------- layout ---------- */
// Cover fit: the board fills the stage and crops, never stretches.
const view = { s: 1, ox: 0, oy: 0, dpr: 1 };
function layout() {
  const { W, H, dpr } = fitCanvas(canvas, { maxDpr: 2, low: rung >= 1 });
  view.dpr = dpr;
  view.s = Math.max(W / GW, H / GH);
  view.ox = (W - GW * view.s) / 2;
  view.oy = (H - GH * view.s) / 2;
  allocScreen();
}
function toBoard(cx: number, cy: number) {
  const r = canvas.getBoundingClientRect();
  const px = (cx - r.left) * (canvas.width / r.width), py = (cy - r.top) * (canvas.height / r.height);
  return { x: (px - view.ox) / view.s, y: (py - view.oy) / view.s };
}

/* ---------- drawing ---------- */
// The ambient clock drives glints; it eases to a stop before sleep.
let ambT = 0;
let simT = 0, frameNo = 0, arcT = -10, hotUntil = 0, sparkLive = 0, arcOld: Char | null = null, fullAt = 0;
// Acrylic tilts toward the pointer, so its deep planes shift.
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
// Clear's sweep runs 0 to 1; -1 means no sweep.
let sweep = -1;
const sweepX = () => (sweep < 0 ? -1e4 : (1 - (1 - sweep) ** 2) * (GW + 6) - 3);
function segRange(s0: number, n: number, vao = segVao, buf = segBuf) {
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const off = s0 * STRIDE * 4;
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, off);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE * 4, off + 16);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, STRIDE * 4, off + 32);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
}
function upload(s0: number, n: number) {
  if (n <= 0) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, s0 * STRIDE * 4, seg, s0 * STRIDE, n * STRIDE);
}
// Board-space strokes map cells straight onto the board targets.
function boardMap(q: Program, px: number) {
  gl.uniform4f(q.u.uMap, 2 / GW, -2 / GH, -1, 1);
  gl.uniform1f(q.u.uPx, px);
  gl.uniform1f(q.u.uJit, 0);
}
// MAX blending makes a stamp safe to repeat every frame.
function stamp(s0: number, n: number, heatK: number, now = simT) {
  if (n <= 0) return;
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.MAX);
  let q = P.char;
  gl.useProgram(q.p);
  boardMap(q, 1 / K);
  gl.uniform1f(q.u.uPad, 2.4);
  gl.uniform1f(q.u.uNow, now);
  to(charT);
  segRange(s0, n);
  if (heatK > 0) {
    q = P.heat;
    gl.useProgram(q.p);
    boardMap(q, 2 / K);
    gl.uniform1f(q.u.uPad, 0.9);
    gl.uniform1f(q.u.uHeat, heatK);
    to(heat.r);
    segRange(s0, n);
  }
  gl.blendEquation(gl.FUNC_ADD);
  gl.disable(gl.BLEND);
  mip(charT);
}
function boardUniforms(q: Program) {
  gl.uniform2f(q.u.uRes, canvas.width, canvas.height);
  gl.uniform2f(q.u.uGrid, GW, GH);
  gl.uniform2f(q.u.uOff, view.ox, view.oy);
  gl.uniform1f(q.u.uScale, view.s);
}
function render(dt: number) {
  const rm = reduced(), acrylic = boardMix * boardMix * (3 - 2 * boardMix);
  // Heat cools: the glow and the smoulder, each at its own rate.
  if (dt > 0) {
    const q = P.decay;
    gl.useProgram(q.p);
    bind(q, 'uSrc', 0, heat.r);
    gl.uniform4f(q.u.uK, 1, Math.exp(-dt / tauGlow()), Math.exp(-dt / tauSmoulder()), 1);
    tri(heat.w);
    heat.swap();
  }
  const B = burn;
  const liveN = B ? B.n : 0;
  if (B && sparkLive > 0) {
    const n = Math.min(liveN, nSeg - B.seg0);
    upload(B.seg0, n);
    if (!B.done) {
      // Recent segments stamp each frame; the whole tree, as trunks widen.
      let s = B.seg0 + n;
      if (simT - fullAt > 0.25) { s = B.seg0; fullAt = simT; }
      else while (s > B.seg0 && seg[(s - 1) * STRIDE + 5] > simT - 0.6) s--;
      stamp(s, B.seg0 + n - s, 1);
    }
  }
  // Emission: embers from the heat, then the live spark.
  let q = P.ember;
  gl.useProgram(q.p);
  boardUniforms(q);
  bind(q, 'uHeatT', 0, heat.r);
  bind(q, 'uCharT', 1, charT);
  gl.uniform1f(q.u.uTime, ambT);
  gl.uniform1f(q.u.uFlick, rm ? 0 : 1);
  gl.uniform1f(q.u.uAcrylic, acrylic);
  gl.uniform1f(q.u.uGlint, 1);
  gl.uniform1f(q.u.uSweep, sweepX());
  tri(emit);
  const arc = Math.max(0, 1 - (simT - arcT) / 0.45);
  const oldArc = arc > 0 && arcOld;
  if ((B && (sparkLive > 0 || arc > 0)) || oldArc) {
    q = P.spark;
    gl.useProgram(q.p);
    gl.uniform4f(q.u.uMap, 2 * view.s / canvas.width, -2 * view.s / canvas.height, 2 * view.ox / canvas.width - 1, 1 - 2 * view.oy / canvas.height);
    gl.uniform1f(q.u.uPx, 1 / view.s);
    gl.uniform1f(q.u.uPad, 1.2);
    gl.uniform1f(q.u.uJit, rm ? 0 : 0.22 * sparkLive);
    gl.uniform1f(q.u.uFrame, frameNo % 997);
    gl.uniform1f(q.u.uNow, simT);
    gl.uniform1f(q.u.uLive, sparkLive);
    gl.uniform1f(q.u.uArc, (rm ? 0.5 : 1) * arc * arc);
    gl.uniform1f(q.u.uFlick, rm ? 0 : 1);
    gl.uniform1f(q.u.uArcAll, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    to(emit);
    if (B) segRange(B.seg0, Math.min(liveN, nSeg - B.seg0));
    // The touched tree flashes too, at a lower level.
    if (oldArc) {
      gl.uniform1f(q.u.uLive, 0);
      gl.uniform1f(q.u.uArcAll, 1);
      gl.uniform1f(q.u.uArc, (rm ? 0.08 : 0.16) * arc * arc);
      segRange(arcOld!.seg0, arcOld!.n);
    }
    gl.disable(gl.BLEND);
  }
  if (nFly) {
    q = P.fly;
    gl.useProgram(q.p);
    gl.uniform4f(q.u.uMap, 2 * view.s / canvas.width, -2 * view.s / canvas.height, 2 * view.ox / canvas.width - 1, 1 - 2 * view.oy / canvas.height);
    gl.uniform1f(q.u.uPx, 1 / view.s);
    gl.uniform1f(q.u.uPad, 0.8);
    gl.uniform1f(q.u.uJit, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, flyBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, flyData, 0, nFly * STRIDE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    to(emit);
    segRange(0, nFly, flyVao, flyBuf);
    gl.disable(gl.BLEND);
  }
  bloomPass();
  q = P.final;
  gl.useProgram(q.p);
  boardUniforms(q);
  bind(q, 'uCharT', 0, charT);
  bind(q, 'uEmit', 1, emit);
  bind(q, 'uBloom', 2, ups[0]);
  bind(q, 'uWide', 3, ups[2]);
  bind(q, 'uHeatT', 4, heat.r);
  gl.uniform1f(q.u.uK, K);
  gl.uniform1f(q.u.uSmoke, rm ? 0 : 1);
  gl.uniform1f(q.u.uFlick, rm ? 0 : 1);
  gl.uniform2f(q.u.uTilt, tilt.x, tilt.y);
  gl.uniform1f(q.u.uTime, simT);
  gl.uniform1f(q.u.uGlow, glow);
  gl.uniform1f(q.u.uAcrylic, acrylic);
  gl.uniform1f(q.u.uFlash, (rm ? 0.08 : 0.2) * arc * arc * arc);
  gl.uniform1f(q.u.uSweep, sweepX());
  tri(null);
  frameNo++;
}
function bloomPass() {
  const d = P.down;
  gl.useProgram(d.p);
  let src = emit;
  for (let i = 0; i < mips.length; i++) {
    bind(d, 'uSrc', 0, src);
    gl.uniform2f(d.u.uTex, 1 / src.w, 1 / src.h);
    gl.uniform1f(d.u.uThr, i === 0 ? 0.55 : 0);
    tri(mips[i]);
    src = mips[i];
  }
  const u = P.up;
  gl.useProgram(u.p);
  for (let i = ups.length - 1; i >= 0; i--) {
    const s = i === ups.length - 1 ? mips[i + 1] : ups[i + 1];
    bind(u, 'uSrc', 0, s);
    bind(u, 'uAdd', 1, mips[i]);
    gl.uniform2f(u.u.uTex, 1 / s.w, 1 / s.h);
    tri(ups[i]);
  }
}

/* ---------- flying sparks ---------- */
// Sparks fly off the growing tips as short streaks and burn out.
const MAXFLY = 384, flyData = new Float32Array(MAXFLY * STRIDE);
const flies: Fly[] = [];
let nFly = 0;
function spit(x: number, y: number, dx: number, dy: number, speed: number, spread: number) {
  if (flies.length >= MAXFLY || reduced()) return;
  const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * spread, v = speed * (0.5 + Math.random());
  flies.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.12 + Math.random() * 0.3, k: 0.6 + Math.random() * 0.6 });
}
function flyStep(dt: number) {
  nFly = 0;
  for (let i = flies.length - 1; i >= 0; i--) {
    const f = flies[i];
    f.t += dt;
    if (f.t >= f.life) { flies.splice(i, 1); continue; }
    const drag = Math.exp(-dt * 2.5);
    f.vx = f.vx * drag + (Math.random() - 0.5) * 60 * dt;
    f.vy = f.vy * drag + (Math.random() - 0.5) * 60 * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
  }
  for (const f of flies) {
    const o = nFly++ * STRIDE;
    flyData[o] = f.x - f.vx * 0.03; flyData[o + 1] = f.y - f.vy * 0.03;
    flyData[o + 2] = f.x; flyData[o + 3] = f.y;
    flyData[o + 4] = 0.28; flyData[o + 5] = (1 - f.t / f.life) ** 1.5 * f.k;
    flyData[o + 6] = 0; flyData[o + 7] = 0; flyData[o + 8] = 0; flyData[o + 9] = 0;
  }
}

/* ---------- sound ---------- */
// Raw Web Audio on the shared kit: muted by default, woken by a gesture.
const kit = audioKit({ keys: new Set([' ']), sleepMs: 2500 });
let au: AudioState | null = null, lastHot = -100;
const panOf: (x: number) => number = x => clamp((x / GW) * 2 - 1, -1, 1) * 0.8;
function voices() {
  const ac = kit.live();
  if (!ac || !kit.noise) return null;
  if (au?.ac === ac) return au;
  // Buzz: a 100 Hz saw and odd harmonics, through a wobbling bandpass.
  const bp = new BiquadFilterNode(ac, { type: 'bandpass', frequency: 900, Q: 1.4 });
  const gain = new GainNode(ac, { gain: 0 }), pan = new StereoPannerNode(ac);
  const saw = new OscillatorNode(ac, { type: 'sawtooth', frequency: 100 });
  const odd = new OscillatorNode(ac, { type: 'square', frequency: 300 });
  const lfo = new OscillatorNode(ac, { frequency: 5.3 }), lfoG = new GainNode(ac, { gain: 220 });
  lfo.connect(lfoG).connect(bp.frequency);
  saw.connect(bp);
  odd.connect(new GainNode(ac, { gain: 0.25 })).connect(bp);
  bp.connect(gain).connect(pan).connect(kit.out!);
  // Sizzle: looped noise above 3.5 kHz, for hot wood only.
  const hiss = new AudioBufferSourceNode(ac, { buffer: kit.noise, loop: true });
  const hissG = new GainNode(ac, { gain: 0 });
  hiss.connect(new BiquadFilterNode(ac, { type: 'highpass', frequency: 3500 })).connect(hissG).connect(kit.out!);
  [saw, odd, lfo, hiss].forEach(o => o.start());
  au = { ac, gain, pan, hissG, cracks: 0, cooled: true };
  return au;
}
// One crack: a few milliseconds of noise; branches crack louder and lower.
function crack(x: number, branch: boolean, level = 1) {
  const a = voices();
  if (!a || a.cracks >= 4) return;
  a.cracks++;
  const ac = a.ac, t = ac.currentTime + Math.random() * 0.012, len = 0.002 + Math.random() * 0.006;
  const src = new AudioBufferSourceNode(ac, { buffer: kit.noise });
  const f = new BiquadFilterNode(ac, { type: 'bandpass', frequency: (branch ? 1800 : 2600) + Math.random() * 3400, Q: 0.9 });
  const g = new GainNode(ac, { gain: 0 });
  g.gain.setValueAtTime((branch ? 0.5 : 0.22) * (0.6 + 0.8 * Math.random()) * level, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len + 0.01);
  src.connect(f).connect(g).connect(new StereoPannerNode(ac, { pan: panOf(x) })).connect(kit.out!);
  src.start(t, Math.random() * 0.9, len + 0.02);
}
// The snap: a broadband crack, a falling thump and a short tail.
function snap(x: number) {
  const a = voices();
  if (!a) return;
  const ac = a.ac, t = ac.currentTime + 0.005;
  const p = new StereoPannerNode(ac, { pan: panOf(x) * 0.6 });
  p.connect(kit.out!);
  const n = new AudioBufferSourceNode(ac, { buffer: kit.noise }), ng = new GainNode(ac, { gain: 0 });
  ng.gain.setValueAtTime(0.8 + 0.2 * Math.random(), t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  n.connect(ng).connect(p);
  n.start(t, Math.random() * 0.5, 0.12);
  const tail = new AudioBufferSourceNode(ac, { buffer: kit.noise }), tg = new GainNode(ac, { gain: 0 });
  tg.gain.setValueAtTime(0.25, t);
  tg.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  tail.connect(new BiquadFilterNode(ac, { type: 'lowpass', frequency: 1400 })).connect(tg).connect(p);
  tail.start(t, Math.random() * 0.2, 0.75);
  const o = new OscillatorNode(ac, { frequency: 85 + Math.random() * 20 }), og = new GainNode(ac, { gain: 0 });
  o.frequency.exponentialRampToValueAtTime(42, t + 0.3);
  og.gain.setValueAtTime(0.7, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  o.connect(og).connect(p);
  o.start(t);
  o.stop(t + 0.5);
}
// Once per frame: the buzz follows the tip; hot wood sizzles and ticks.
function soundFrame() {
  const B = burn, growing = B && !B.done;
  const a = growing ? voices() : au?.ac === kit.ac && kit.ac?.state === 'running' ? au : null;
  if (!a) return;
  a.cracks = 0;
  const t = a.ac.currentTime;
  a.gain.gain.setTargetAtTime(growing ? 0.05 + 0.1 * Math.min(1, (B.rate || 0) / 1250) : 0, t, growing ? 0.02 : 0.05);
  if (growing) a.pan.pan.setTargetAtTime(panOf(B.px[B.n - 1]), t, 0.03);
  const heat = board === 'wood' ? Math.exp(-(simT - lastHot) / (tauGlow() * 1.7)) : 0;
  a.hissG.gain.setTargetAtTime(0.035 * heat, t, 0.2);
  if (!growing && heat > 0.02 && Math.random() < heat * 0.25 && burns.length) {
    const L = burns[burns.length - 1], o = (L.seg0 + Math.floor(Math.random() * L.n)) * STRIDE;
    crack(seg[o + 2], false, 0.35 * heat);
  }
  // The context may sleep once the wood has cooled.
  if (heat < 0.02 && !growing && !a.cooled) { a.cooled = true; kit.rest(() => !lively()); }
  if (heat >= 0.02) a.cooled = false;
}
function silence() {
  if (au?.ac === kit.ac) {
    const t = au.ac.currentTime;
    au.gain.gain.setValueAtTime(0, t);
    au.hissG.gain.setValueAtTime(0, t);
  }
  kit.rest(() => true);
}

/* ---------- growth ---------- */
// Sparse is eta near 3; bushy is eta near 1.6.
const etaFor = () => 4.0 - 1.8 * branching - 0.4 + rnd() * 0.8;
let held = false, zapTo = 0;
function grow(dt: number) {
  const B = burn;
  if (!B || B.done) return;
  if (held) B.held += dt;
  // Growth speeds up as the channel heats; a zap runs fast and short.
  let rate = 200 * (1 + 1.5 * B.held) * (0.35 + 1.3 * voltage);
  if (!held) rate = 1000;
  if (reduced()) rate *= 0.5;
  B.rate = Math.min(rate, 1800);
  B.acc = (B.acc || 0) + B.rate * dt;
  let steps = 0;
  while (B.acc >= 1 && steps < maxSteps() && !B.done) {
    step();
    // Some steps crack; a new branch always does.
    const k = B.n - 1, sk = B.segOf[k];
    const branch = sk >= 0 && (seg[sk * STRIDE + 6] & BRANCH) > 0;
    if (branch || Math.random() < 0.3) crack(B.px[k], branch);
    // Forks throw sparks; plain steps do, now and then.
    const pk = B.par[k];
    if (pk >= 0 && Math.random() < (branch ? 0.3 : 0.025) * (0.5 + voltage)) {
      spit(B.px[k], B.py[k], B.px[k] - B.px[pk], B.py[k] - B.py[pk], 30 + 40 * voltage, 1.3);
    }
    B.acc -= 1;
    steps++;
    if (!held && B.n >= zapTo) finish('zap');
  }
}
let userBurned = false;
function press(bx: number, by: number) {
  userBurned = true;
  if (sweep >= 0) { sweep = -1; clearBoard(); }
  if (burn && !burn.done) finish('freeze');
  rnd = Math.random;
  newBurn(clamp(bx, 0.01, GW - 0.01), clamp(by, 0.01, GH - 0.01), etaFor()).user = true;
  held = true;
  sparkLive = 1;
  live();
}
function release(tap: boolean) {
  held = false;
  const B = burn;
  if (!B || B.done) return;
  // A tap lets the spark run a few dozen steps; a hold freezes at once.
  if (tap) zapTo = B.n + 75 + Math.floor(Math.random() * 75);
  else finish('freeze');
  live();
}

/* ---------- first frame ---------- */
// Three seeded burns: two cold, the last still smouldering.
function preburn() {
  rnd = mulberry(7193);
  // Portrait stages get their own spots; counts follow the board's area.
  const spots = GH > GW ? [[0.7, 0.15, 2200], [0.3, 0.86, 1700]] : [[0.24, 0.62, 3700], [0.74, 0.3, 2700], [0.62, 0.78, 1700]];
  const area = Math.min(1, (GW * GH) / (499 * 301));
  spots.forEach(([x, y, n], k) => {
    n = Math.round(n * (0.35 + 0.65 * area));
    newBurn(x * GW, y * GH, 3.6 + rnd() * 0.8);
    while (!burn.done && burn.n < n) step();
    if (!burn.done) finish('freeze');
    upload(burn.seg0, burn.n);
    stamp(burn.seg0, burn.n, k === spots.length - 1 ? 0.55 : 0, 1e6);
  });
  burn = null!;
  // Seeded arcs stay silent on the first frame.
  arcT = -10;
  arcOld = null;
  hotUntil = 40;
}

/* ---------- frame loop ---------- */
let raf = 0, last = 0, lastDraw = 0, visible = true, inputAt = 0;
const live = () => { inputAt = performance.now(); wake(); };
function wake() {
  if (!raf && visible && P) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
// Lively while a spark runs; drifting at 30 fps while embers glow.
const boardTo = () => (board === 'acrylic' ? 1 : 0);
const tilting = () => boardMix > 0 && Math.abs(tilt.x - tilt.tx) + Math.abs(tilt.y - tilt.ty) > 0.002;
const lively = () => (burn && !burn.done) || sparkLive > 0 || simT - arcT < 0.5 || sweep >= 0 || boardMix !== boardTo() || flies.length > 0 || tilting();
const busy = (now = performance.now()) => visible && (lively() || (simT < hotUntil && now - inputAt < 60000));
// Watchdog: slow lively frames step the ladder down, never back up.
let runT = 0, slowT = 0, ftAvg = 1 / 60;
function watch(ft: number) {
  runT += ft;
  ftAvg += (ft - ftAvg) * 0.1;
  if (runT < 4 || rung >= 3) return;
  slowT = ftAvg > 1 / 38 ? slowT + ft : 0;
  if (slowT < 2) return;
  rung++;
  slowT = 0;
  layout();
}
function frame(now: number) {
  raf = 0;
  try {
    if (lively() || now - lastDraw >= 31) {
      if (lively()) watch(Math.min(0.25, (now - last) / 1000));
      const dt = Math.min(0.05, (now - last) / 1000);
      // Ambient motion eases out over the 2 s before sleep.
      ambT += dt * clamp((60000 - (now - inputAt)) / 2000);
      last = now;
      lastDraw = now;
      simT += dt;
      grow(dt);
      flyStep(dt);
      const tk = Math.min(1, dt * 5);
      tilt.x += (tilt.tx - tilt.x) * tk;
      tilt.y += (tilt.ty - tilt.y) * tk;
      if (burn && burn.done) sparkLive = Math.max(0, sparkLive - dt / 0.2);
      if (sweep >= 0) sweep += dt / 0.7;
      // The board change takes 0.6 s.
      const bt = boardTo();
      if (boardMix !== bt) boardMix = bt > boardMix ? Math.min(bt, boardMix + dt / 0.6) : Math.max(bt, boardMix - dt / 0.6);
      if (sweep >= 1) { sweep = -1; clearBoard(); } else render(dt);
      soundFrame();
    }
  } finally {
    if (busy(now)) raf = requestAnimationFrame(frame);
    else silence();
  }
}
function still() { if (P) render(0); }

/* ---------- pointer ---------- */
// A press starts the burn at once; a release under 260 ms and 8 px is a tap.
let ptr: { id: number; x0: number; y0: number; t: number } | null = null;
function down(e: PointerEvent) {
  if (ptr || e.button > 0) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t: performance.now() };
  const b = toBoard(e.clientX, e.clientY);
  press(b.x, b.y);
}
function up(e?: PointerEvent) {
  if (!ptr || (e && e.pointerId !== ptr.id)) return;
  const tap = e?.type === 'pointerup' && performance.now() - ptr.t < 260;
  ptr = null;
  release(tap);
}

/* ---------- state ---------- */
// Clear sands the board back to fresh wood at the stage's aspect.
function clearBoard() {
  if (ptr) up();
  burn = null!;
  arcOld = null;
  nSeg = 0;
  flies.length = 0;
  sparkLive = 0;
  grid();
  allocBoard(view.dpr);
  layout();
  still();
}
// The board regrids to the stage and burns the seeds again.
function reboard() {
  burn = null!;
  arcOld = null;
  nSeg = 0;
  flies.length = 0;
  grid();
  layout();
  allocBoard(view.dpr);
  distance();
  preburn();
  still();
  live();
}
// Clear sands from left to right; reduced motion clears at once.
act.clear = () => {
  if (ptr) up();
  if (burn && !burn.done) finish('freeze');
  burn = null!;
  sparkLive = 0;
  if (reduced()) clearBoard(); else sweep = 0;
  live();
};
act.still = () => still();
act.board = v => { board = v; if (reduced()) { boardMix = boardTo(); still(); } live(); };

/* ---------- boot ---------- */
try {
  await initGL();
  grid();
  layout();
  allocBoard(view.dpr);
  distance();
  preburn();
  render(0);
  gl.finish();
  canvas.classList.add('on');
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls?.();
  markReady();
  throw err;
}
markReady();
inputAt = performance.now();
wake();

canvas.addEventListener('pointerdown', down);
canvas.addEventListener('pointermove', e => {
  if (board !== 'acrylic' || reduced()) return;
  const r = canvas.getBoundingClientRect();
  tilt.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
  tilt.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.5;
  if (tilting()) live();
});
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('lostpointercapture', up);
// Space burns from the board's centre, on keyboards only.
let spaceHeld = false;
stage.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  e.preventDefault();
  spaceHeld = true;
  press(GW * (0.35 + Math.random() * 0.3), GH * (0.35 + Math.random() * 0.3));
});
stage.addEventListener('keyup', e => {
  if (e.code !== 'Space' || !spaceHeld) return;
  spaceHeld = false;
  release(false);
});

// A stage that boots unsized gets a fresh board once it has a size.
function misfit() {
  const r = stage.getBoundingClientRect();
  return r.width > 0 && (Math.abs(r.width / CELL - GW) > GW * 0.15 || Math.abs(r.height / CELL - GH) > GH * 0.15);
}
new ResizeObserver(() => {
  if (!userBurned && misfit()) { reboard(); return; }
  if (burn && !burn.done) finish('freeze');
  layout();
  still();
}).observe(stage);
onQuality(() => { layout(); still(); });
// A hidden tab stops the loop and the sim clock with it.
whenVisible(stage, v => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); raf = 0; silence(); return; }
  if (busy()) wake(); else still();
});
