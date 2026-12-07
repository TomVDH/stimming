// The phone mesh: a slab on end in a steel jig. It bows, the glass
// cracks in a web, the display dies, it folds in half and the battery smokes.
import { AdditiveBlending, BoxGeometry, CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Shape, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { PHONE } from '../phone.ts';
import { makeBits } from './bits.ts';
import { roundBox } from './crumple.ts';
import { scene } from './world.ts';

const { w: W, h: H, t: T, jig: J, buckle, crack: CRACK, kink: KINK } = PHONE;
// The phone stands forward of the bed middle; the fold swings back.
const Z0 = 0.3;
// The bending length above the jig.
const LB = H - J;

export const phoneGroup = new Group();
phoneGroup.visible = false;
scene.add(phoneGroup);

/* ---------- the body ---------- */
// Pull the slab corners round in plan, like a phone.
function cornerRound(g: BufferGeometry, w: number, h: number, r: number, y0: number) {
  const a = g.attributes.position.array as Float32Array, hx = w / 2 - r;
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], y = a[i + 1] - y0;
    const cx = Math.max(-hx, Math.min(hx, x)), cy = Math.max(-h / 2 + r, Math.min(h / 2 - r, y));
    const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy);
    if (l > r) { a[i] = cx + dx / l * r; a[i + 1] = cy + dy / l * r + y0; }
  }
  g.computeVertexNormals();
  return g;
}
const frameGeo = (() => {
  const body = cornerRound(roundBox(W, H, T, 0.036, 10, 72, 3).translate(0, H / 2, 0), W, H, 0.09, H / 2);
  // Two side keys on the right edge.
  const key = (y: number, l: number) => { const g = new BoxGeometry(0.02, l, 0.03, 1, 4, 1); g.deleteAttribute('uv'); return g.translate(W / 2 + 0.006, y, 0); };
  return mergeGeometries([body, key(1.1, 0.16), key(0.88, 0.1)])!.translate(0, 0, Z0);
})();
const SW = W - 0.072, SH = H - 0.07, SY = H / 2;
const screenGeo = cornerRound(new PlaneGeometry(SW, SH, 8, 72).translate(0, SY, 0), SW, SH, 0.06, SY).translate(0, 0, Z0 + T / 2 + 0.0015);

const frameMat = new MeshStandardMaterial({ color: 0x3a3d42, metalness: 1, roughness: 0.32, envMap: room, envMapIntensity: 0.9 });
const frame = new Mesh(frameGeo, frameMat);
frame.castShadow = frame.receiveShadow = true;
phoneGroup.add(frame);

/* ---------- the glass and the display ---------- */
const CW = 256, CH = 512;
function canvas() { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; }
const crackC = canvas(), dispC = canvas();
const crackG = crackC.getContext('2d')!, dispG = dispC.getContext('2d')!;
const crackTex = new CanvasTexture(crackC), dispTex = new CanvasTexture(dispC);
dispTex.colorSpace = SRGBColorSpace;
// Black glass: cracks show grey and rough; the display glows under it.
const screenMat = new MeshStandardMaterial({
  color: 0xffffff, map: crackTex, roughness: 1, roughnessMap: crackTex, metalness: 0,
  emissive: 0xffffff, emissiveMap: dispTex, emissiveIntensity: 1, envMap: room, envMapIntensity: 1.2,
});
const screen = new Mesh(screenGeo, screenMat);
screen.receiveShadow = true;
phoneGroup.add(screen);

// A spider web: radial cracks and rings, each part with its distance from the hit.
interface Seg { a: number[]; b: number[]; at: number }
function web(cx: number, cy: number, reach: number): Seg[] {
  const segs: Seg[] = [], n = 13, rays: number[][][] = [];
  for (let i = 0; i < n; i++) {
    let a = (i + Math.random() * 0.6) / n * Math.PI * 2, x = cx, y = cy, r = 0;
    const ray = [[x, y, 0]];
    while (r < reach) {
      a += (Math.random() - 0.5) * 0.3;
      const st = 10 + Math.random() * 16;
      const nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st;
      r += st;
      segs.push({ a: [x, y], b: [nx, ny], at: r });
      ray.push([nx, ny, r]);
      x = nx; y = ny;
    }
    rays.push(ray);
  }
  // Fine crazing round the hit.
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 26, l = 3 + Math.random() * 7, b = a + (Math.random() - 0.5) * 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    segs.push({ a: [x, y], b: [x + Math.cos(b) * l, y + Math.sin(b) * l], at: r });
  }
  // Rings join each ray to the next at a few radii.
  for (const R of [16, 38, 66, 100, 145]) {
    if (R > reach) break;
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.25) continue;
      const near = (ray: number[][]) => ray.reduce((p, q) => Math.abs(q[2] - R) < Math.abs(p[2] - R) ? q : p);
      const p = near(rays[i]), q = near(rays[(i + 1) % n]);
      segs.push({ a: [p[0], p[1]], b: [q[0], q[1]], at: R });
    }
  }
  return segs;
}
// A crease crack straight across the glass.
function crease(cy: number): Seg[] {
  const segs: Seg[] = [];
  let x = -4, y = cy;
  while (x < CW + 4) {
    const nx = x + 14 + Math.random() * 10, ny = cy + (Math.random() - 0.5) * 10;
    segs.push({ a: [x, y], b: [nx, ny], at: 0 });
    x = nx; y = ny;
  }
  return segs;
}
// Canvas y for a height on the phone.
const cyOf = (s: number) => (1 - (s - (SY - SH / 2)) / SH) * CH;
let webs: { segs: Seg[]; t: number }[] = [];
function drawCracks() {
  crackG.fillStyle = '#000';
  crackG.fillRect(0, 0, CW, CH);
  crackG.strokeStyle = 'rgba(190,196,204,0.55)';
  crackG.lineWidth = 1;
  crackG.beginPath();
  for (const w of webs) {
    // The web spreads out from the hit over a third of a second.
    const R = 400 * Math.min(1, w.t / 0.35) ** 0.6;
    for (const s of w.segs) if (s.at <= R) { crackG.moveTo(s.a[0], s.a[1]); crackG.lineTo(s.b[0], s.b[1]); }
  }
  crackG.stroke();
  crackTex.needsUpdate = true;
}
// The display: a wallpaper and a clock. Once hit: bright lines and a black bleed.
const disp = { lines: [] as { x: number; c: string }[], bleed: 0, hit: [0, 0], on: 1 };
function drawDisplay() {
  const g = dispG;
  const bg = g.createLinearGradient(0, 0, CW * 0.4, CH);
  bg.addColorStop(0, '#1b2a6b'); bg.addColorStop(0.55, '#5a3a8c'); bg.addColorStop(1, '#d07a5a');
  g.fillStyle = bg;
  g.fillRect(0, 0, CW, CH);
  g.fillStyle = '#ffffff';
  g.font = '300 64px sans-serif';
  g.textAlign = 'center';
  g.fillText('11:32', CW / 2, 130);
  g.fillStyle = '#000';
  g.beginPath(); g.arc(CW / 2, 22, 8, 0, Math.PI * 2); g.fill();
  for (const l of disp.lines) { g.fillStyle = l.c; g.fillRect(l.x, 0, 2 + (l.x % 3), CH); }
  if (disp.bleed > 0) {
    const b = g.createRadialGradient(disp.hit[0], disp.hit[1], 0, disp.hit[0], disp.hit[1], disp.bleed);
    b.addColorStop(0, '#000'); b.addColorStop(0.8, 'rgba(0,0,0,0.92)'); b.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = b;
    g.fillRect(0, 0, CW, CH);
  }
  dispTex.needsUpdate = true;
}

/* ---------- the jig ---------- */
const steel = new MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.9, roughness: 0.4, envMap: room });
for (const sgn of [-1, 1]) {
  const m = new Mesh(new BoxGeometry(0.95, J, 0.14), steel);
  m.position.set(0, J / 2, Z0 + sgn * (T / 2 + 0.07));
  m.castShadow = m.receiveShadow = true;
  phoneGroup.add(m);
}

/* ---------- the bend ---------- */
// The centre line above the jig: height, depth and angle at N steps.
const N = 96, CY = new Float32Array(N + 1), CZ = new Float32Array(N + 1), PH = new Float32Array(N + 1);
// The bend profile: a smooth bow (k 1) that sharpens to three hinges.
const prof = (u: number, k: number) => Math.tanh(k * Math.sin(2 * Math.PI * u)) / Math.tanh(k);
function heightOf(th: number, k: number) {
  let s = 0;
  for (let i = 0; i <= N; i++) s += Math.cos(th * prof(i / N, k)) * (i === 0 || i === N ? 0.5 : 1);
  return s / N * LB;
}
const B = { swell: 0 };
function line(d: number) {
  const k = d <= KINK ? 1 : 1 + 9 * Math.min(1, (d - KINK) / 0.25) ** 0.7;
  // The bow takes the crush past the buckle; it never folds past the stack.
  const want = Math.max(2 * T, LB - Math.max(0, d - buckle));
  let lo = 0, hi = Math.PI / 2;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (heightOf(m, k) > want) lo = m; else hi = m; }
  const th = lo, fit = Math.max(0, H - d - J) / Math.max(1e-6, heightOf(th, k));
  let y = 0, z = 0;
  for (let i = 0; i <= N; i++) {
    const p = th * prof(i / N, k);
    if (i > 0) {
      const q = th * prof((i - 1) / N, k);
      y += (Math.cos(p) + Math.cos(q)) / 2 * LB / N;
      z -= (Math.sin(p) + Math.sin(q)) / 2 * LB / N;
    }
    CY[i] = y * fit; CZ[i] = z; PH[i] = p;
  }
  return th;
}
// Rest shapes, for the bend each frame.
const restF = (frameGeo.attributes.position.array as Float32Array).slice();
const restS = (screenGeo.attributes.position.array as Float32Array).slice();
function place(geo: BufferGeometry, rest: Float32Array, sq: number) {
  const a = geo.attributes.position.array as Float32Array;
  for (let i = 0; i < rest.length; i += 3) {
    const x = rest[i], s = rest[i + 1], t = rest[i + 2] - Z0;
    a[i] = x;
    if (s < J) { a[i + 1] = s * sq; a[i + 2] = rest[i + 2]; continue; }
    const u = (s - J) / LB, f = u * N, j = Math.min(N - 1, Math.floor(f)), r = f - j;
    const cy = CY[j] + (CY[j + 1] - CY[j]) * r, cz = CZ[j] + (CZ[j + 1] - CZ[j]) * r, p = PH[j] + (PH[j + 1] - PH[j]) * r;
    // The battery swells the slab at the crease.
    const te = t * (1 + B.swell * Math.exp(-(((u - 0.5) / 0.12) ** 2)));
    a[i + 1] = J * sq + cy + te * Math.sin(p);
    a[i + 2] = Z0 + cz + te * Math.cos(p);
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}
let lastD = 0;
function bendAll(d: number) {
  lastD = d;
  line(d);
  const sq = (H - Math.min(d, buckle)) / H;
  place(frameGeo, restF, sq);
  place(screenGeo, restS, sq);
}
// The crease point in the scene, at a place across the width.
const creaseAt = (x: number) => new Vector3(x, J + CY[N / 2], Z0 + CZ[N / 2]);

/* ---------- bits, smoke and glow ---------- */
function plate(pts: number[][], depth: number) {
  const g = new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false });
  g.center();
  return g;
}
const glassBits = makeBits(plate([[0, 0], [0.04, 0.008], [0.016, 0.035]], 0.006), new MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.08, metalness: 0, envMap: room, envMapIntensity: 1.6 }), 50, 0.003);
phoneGroup.add(glassBits.mesh);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const soft = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
})();
// Smoke: grey puffs that rise, grow and thin out.
interface Puff { s: Sprite; v: Vector3; age: number; life: number; g: number }
const puffs: Puff[] = Array.from({ length: 70 }, () => {
  const s = new Sprite(new SpriteMaterial({ map: soft, color: 0xc8cbce, transparent: true, depthWrite: false, opacity: 0 }));
  s.visible = false;
  phoneGroup.add(s);
  return { s, v: new Vector3(), age: -1, life: 1, g: 1 };
});
const glow = new Sprite(new SpriteMaterial({ map: soft, color: 0xff9a40, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }));
glow.visible = false;
glow.scale.set(1.1, 0.5, 1);
phoneGroup.add(glow);
const SMOKE = 5, GLOW = 0.35;

/* ---------- the crush ---------- */
let cracked = false, kinked = false, burnt = false;
// Times since each event, or -1.
const tm = { crack: -1, kink: -1, burn: -1, emit: 0 };
function crackGlass() {
  cracked = true;
  tm.crack = 0;
  const hx = CW / 2 + rnd(-50, 50), hy = cyOf(J + LB / 2) + rnd(-30, 30);
  webs.push({ segs: web(hx, hy, 420), t: 0 });
  disp.hit = [hx, hy];
  disp.lines = Array.from({ length: 5 }, () => ({ x: Math.floor(rnd(10, CW - 10)), c: ['#3dff7a', '#ff3dd8', '#ffffff', '#3dc8ff'][Math.floor(rnd(0, 4))] }));
  // Reduced motion: the web and the bleed show whole, with no flicker.
  if (reduced()) {
    webs[0].t = 1;
    disp.bleed = 260;
    tm.crack = 99;
    drawDisplay();
  }
  drawCracks();
}
function kinkFrame() {
  kinked = true;
  tm.kink = 0;
  const cy = cyOf(J + LB / 2);
  webs.push({ segs: crease(cy), t: 1 }, { segs: web(CW / 2 + rnd(-70, 70), cy + rnd(-10, 10), 300), t: reduced() ? 1 : 0 });
  drawCracks();
  const at = creaseAt(0);
  glassBits.fling(30, { from: () => at.clone().add(new Vector3(rnd(-W / 2, W / 2), 0, T / 2)), out: () => new Vector3(rnd(-0.5, 0.5), rnd(0.3, 1), rnd(0.2, 1)).normalize(), speed: [0.5, 2.2], size: [0.6, 1.4], keep: true });
}
function burn() {
  burnt = true;
  tm.burn = 0;
  tm.emit = 0;
  if (reduced()) { B.swell = 0.8; bendAll(lastD); return; }
  glow.visible = true;
}
function emit() {
  const p = puffs.find(q => q.age < 0);
  if (!p) return;
  p.age = 0;
  p.life = rnd(2.5, 4);
  p.g = rnd(0.6, 1.2);
  const x = rnd(-W / 2, W / 2);
  p.s.position.copy(creaseAt(x)).add(new Vector3(0, 0.03, -0.04));
  p.v.set(Math.sign(x) * rnd(0.5, 1), rnd(0.1, 0.3), rnd(0.2, 0.6));
  p.s.visible = true;
}

// Show crush depth d.
export function shapePhone(d: number) {
  if (!cracked && d >= CRACK - 0.002) crackGlass();
  if (!kinked && d >= KINK - 0.002) kinkFrame();
  bendAll(d);
  // The battery tears once the fold is deep.
  if (!burnt && kinked && H - d < J + LB * 0.55) burn();
}
// One frame: cracks spread, the display dies, smoke rises. Returns true while busy.
export function stepPhone(dt: number, face: number) {
  let busy = glassBits.step(dt, face);
  let redraw = false;
  for (const w of webs) if (w.t < 1) { w.t = Math.min(1, w.t + dt); redraw = true; }
  if (redraw) { drawCracks(); busy = true; }
  if (tm.crack >= 0 && tm.crack < 1.2) {
    tm.crack += dt;
    // The bleed spreads and the lines flicker.
    disp.bleed = 260 * Math.min(1, tm.crack / 1.2) ** 0.7;
    for (const l of disp.lines) if (Math.random() < 0.2) l.x = Math.max(0, Math.min(CW - 3, l.x + Math.round(rnd(-3, 3))));
    drawDisplay();
    busy = true;
  }
  if (tm.kink >= 0 && disp.on > 0) {
    tm.kink += dt;
    // The display glitches a moment longer, then goes dark.
    disp.on = Math.max(0, Math.min(1, 1 - (tm.kink - 0.6) / 0.4));
    screenMat.emissiveIntensity = disp.on;
    busy = true;
  }
  if (tm.burn >= 0 && !reduced()) {
    tm.burn += dt;
    const swell = 0.8 * Math.min(1, tm.burn / 2);
    if (swell !== B.swell) { B.swell = swell; bendAll(lastD); }
    if (tm.burn < SMOKE) {
      // Thick at first, then thinning.
      tm.emit += dt * 18 * (1 - tm.burn / SMOKE);
      while (tm.emit > 1) { tm.emit -= 1; emit(); }
      busy = true;
    }
    const gk = Math.max(0, 1 - tm.burn / GLOW);
    (glow.material as SpriteMaterial).opacity = 0.9 * gk * (0.7 + 0.3 * Math.random());
    glow.position.copy(creaseAt(0)).add(new Vector3(0, 0.02, 0));
    glow.visible = gk > 0;
  }
  for (const p of puffs) {
    if (p.age < 0) continue;
    p.age += dt;
    const k = p.age / p.life;
    if (k >= 1) { p.age = -1; p.s.visible = false; continue; }
    p.v.multiplyScalar(Math.exp(-0.6 * dt));
    const ps = p.s.position;
    // Under the ram face the smoke squeezes out to the sides.
    if (Math.abs(ps.x) < 1.2 && Math.abs(ps.z) < 0.65 && ps.y > face - 0.06) {
      ps.y = face - 0.06;
      p.v.y = Math.min(p.v.y, 0.05);
      p.v.x += Math.sign(ps.x || 1) * 1.2 * dt;
      p.v.z += 0.8 * dt;
    } else p.v.y += 0.25 * dt;
    ps.addScaledVector(p.v, dt);
    p.s.scale.setScalar(0.25 + p.g * 1.3 * k);
    (p.s.material as SpriteMaterial).opacity = 0.6 * Math.min(1, k * 6) * (1 - k) ** 1.4;
    busy = true;
  }
  return busy;
}
// A fresh phone: straight, the glass whole, the display on.
export function newPhone() {
  cracked = kinked = burnt = false;
  tm.crack = tm.kink = tm.burn = -1;
  webs = [];
  disp.lines = []; disp.bleed = 0; disp.on = 1;
  screenMat.emissiveIntensity = 1;
  B.swell = 0;
  glassBits.clear();
  glow.visible = false;
  for (const p of puffs) { p.age = -1; p.s.visible = false; }
  drawCracks();
  drawDisplay();
  shapePhone(0);
}
newPhone();
