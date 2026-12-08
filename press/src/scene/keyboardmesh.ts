// The keyboard mesh: a beige board on its tilt feet. The feet snap,
// the caps pop off and scatter, the case cracks in two and bends.
import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TetrahedronGeometry, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { BOTTOM, isCracked, isSnapped, KEYS } from '../keyboard.ts';
import { makeBits } from './bits.ts';
import { bend, roundBox, settle } from './crumple.ts';
import type { Bend } from './crumple.ts';
import { scene } from './world.ts';

const { w: W, d: D, base: B, gap: GAP, cap: CAP, tilt: TILT, h: H, feet: FEET, travel: TRAVEL, popEnd: POP, works: WORKS, crack: CRACK, solid: SOLID } = KEYS;
// The key pitch, and the back row's reach from the front edge.
const P = 0.136, REACH = 0.72;
// The switch housing height, and the stem top over the case.
const HOUSE = 0.04, STEM = 0.07;

export const keysGroup = new Group();
keysGroup.visible = false;
scene.add(keysGroup);
// The board tips about its front edge on the feet at the back.
const board = new Group();
board.position.z = D / 2;
keysGroup.add(board);
const inner = new Group();
inner.position.z = -D / 2;
board.add(inner);
// The two halves the case cracks into: left, right.
const halves = [new Group(), new Group()];
inner.add(...halves);

const plastic = (color: number, roughness = 0.55) => new MeshStandardMaterial({ color, roughness, metalness: 0, envMap: room, envMapIntensity: 0.45 });
const shell = plastic(0xd2c7ad, 0.6);
const cream = plastic(0xe7ddc5), grey = plastic(0x8d887e), accent = plastic(0xb8573a);
const dark = plastic(0x2b2b2e, 0.7), stemMat = plastic(0xbdb8ad, 0.5);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/* ---------- the case ---------- */
// The crack runs front to back, jagged, a little right of centre.
const crackX = (z: number) => 0.18 + 0.035 * Math.sin(z * 13) + 0.018 * Math.sin(z * 31 + 1);
// A case half: the whole case with the far side pushed onto the crack.
function halfGeo(side: number) {
  const g = roundBox(W, B, D, 0.035, 96, 4, 24).translate(0, B / 2, 0);
  const a = g.attributes.position.array as Float32Array;
  for (let i = 0; i < a.length; i += 3) {
    const s = crackX(a[i + 2]);
    if (side < 0 ? a[i] > s : a[i] < s) a[i] = s;
  }
  return g;
}
const cases: Bend[] = [-1, 1].map((side, k) => {
  const m = new Mesh(halfGeo(side), shell);
  m.castShadow = m.receiveShadow = true;
  halves[k].add(m);
  return bend(m.geometry, 0.7);
});
// The circuit board shows in the crack.
const pcb = new Mesh(new BoxGeometry(W - 0.12, 0.012, D - 0.12), plastic(0x1f5233, 0.5));
inner.add(pcb);

/* ---------- the keys ---------- */
interface Cap { mesh: Mesh; x: number; z: number; w: number; mat: Material; key: string; at: number; popped: boolean; half: number }
const capGeos = new Map<number, BufferGeometry>();
// A sculpted cap: a rounded block, its top inset from the skirt.
function capGeo(w: number) {
  let g = capGeos.get(w);
  if (g) return g;
  g = roundBox(w * P - 0.014, CAP, P - 0.014, 0.018, 6, 3, 3).translate(0, CAP / 2, 0);
  const a = g.attributes.position.array as Float32Array;
  for (let i = 0; i < a.length; i += 3) {
    const t = a[i + 1] / CAP;
    a[i] -= Math.sign(a[i]) * 0.018 * t;
    a[i + 2] -= Math.sign(a[i + 2]) * 0.018 * t;
  }
  g.computeVertexNormals();
  capGeos.set(w, g);
  return g;
}
// A compact layout, back row first: widths in key units, and the colour.
const ROWS: [number, Material][][] = [
  [[1, accent], ...Array.from({ length: 12 }, (): [number, Material] => [1, cream]), [2, grey]],
  [[1.5, grey], ...Array.from({ length: 12 }, (): [number, Material] => [1, cream]), [1.5, grey]],
  [[1.75, grey], ...Array.from({ length: 11 }, (): [number, Material] => [1, cream]), [2.25, grey]],
  [[2.25, grey], ...Array.from({ length: 10 }, (): [number, Material] => [1, cream]), [2.75, grey]],
  [[1.25, grey], [1.25, grey], [1.25, grey], [6.25, cream], [1.25, grey], [1.25, grey], [1.25, grey], [1.25, grey]],
];
const caps: Cap[] = [];
ROWS.forEach((row, r) => {
  let u = -7.5;
  const z = (r - 2) * P;
  for (const [w, mat] of row) {
    const x = (u + w / 2) * P;
    u += w;
    const half = x < crackX(z) ? 0 : 1;
    const mesh = new Mesh(capGeo(w), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(x, B + GAP, z);
    halves[half].add(mesh);
    caps.push({ mesh, x, z, w, mat, key: `${w}${mat === cream ? 'c' : mat === grey ? 'g' : 'a'}`, at: 0, popped: false, half });
  }
});

// The switches: dark housings and pale cross stems, one set per half.
const houseGeo = new BoxGeometry(0.095, HOUSE, 0.095).translate(0, HOUSE / 2, 0);
const stemGeo = mergeGeometries([new BoxGeometry(0.04, STEM - HOUSE, 0.012), new BoxGeometry(0.012, STEM - HOUSE, 0.04)])!.translate(0, (STEM + HOUSE) / 2, 0);
const switches = [0, 1].map(k => {
  const on = caps.filter(c => c.half === k);
  const house = new InstancedMesh(houseGeo, dark, on.length), stem = new InstancedMesh(stemGeo, stemMat, on.length);
  house.castShadow = true;
  halves[k].add(house, stem);
  return { on, house, stem };
});
const m4 = new Matrix4(), v = new Vector3(), q0 = new Quaternion(), sc = new Vector3();
function placeSwitches(top: number, sy: number) {
  sc.set(1, sy, 1);
  for (const s of switches) {
    s.on.forEach((c, i) => {
      m4.compose(v.set(c.x, top, c.z), q0, sc);
      s.house.setMatrixAt(i, m4);
      s.stem.setMatrixAt(i, m4);
    });
    s.house.instanceMatrix.needsUpdate = s.stem.instanceMatrix.needsUpdate = true;
  }
}

// The flip-out feet under the back corners.
const FOOT_Z = -D / 2 + 0.07;
const footGeo = new BoxGeometry(0.14, 1, 0.06).translate(0, 0.5, 0);
const feet = [-0.85, 0.85].map(x => {
  const m = new Mesh(footGeo, dark);
  m.position.set(x, 0, FOOT_Z);
  keysGroup.add(m);
  return m;
});

/* ---------- the bits ---------- */
// Flying caps: one pool per cap shape and colour, centred for the spin.
// The bit lies with x turned a quarter, so the cap is turned back here.
const capBits = new Map<string, ReturnType<typeof makeBits>>();
for (const c of caps) {
  if (capBits.has(c.key)) continue;
  const n = caps.filter(o => o.key === c.key).length;
  capBits.set(c.key, makeBits(capGeo(c.w).clone().translate(0, -CAP / 2, 0).rotateX(-Math.PI / 2), c.mat, n, CAP / 2));
}
const chipGeo = new TetrahedronGeometry(0.022, 0);
const chips = [makeBits(chipGeo, cream, 90, 0.01), makeBits(chipGeo, grey, 50, 0.01)];
const caseChips = makeBits(new TetrahedronGeometry(0.035, 0), shell, 18, 0.015);
const stems = makeBits(stemGeo.clone().translate(0, -(STEM + HOUSE) / 2, 0), stemMat, 24, 0.006);
const footBits = makeBits(new BoxGeometry(0.14, 0.06, 0.03), dark, 2, 0.015);
const allBits = [...capBits.values(), ...chips, caseChips, stems, footBits];
for (const b of allBits) keysGroup.add(b.mesh);

/* ---------- the crush ---------- */
// The back cap row lift on the feet: TILT at rest.
const A0 = Math.asin(TILT / REACH);
let snapped = false, cracked = false, broke = false, tip = A0, aSnap = 0, since = 0;
function setTip(a: number) {
  tip = a;
  board.rotation.x = a;
  for (const f of feet) f.scale.y = Math.max(0.001, (D / 2 - FOOT_Z) * Math.sin(a));
}
function snap() {
  snapped = true;
  aSnap = tip;
  since = 0;
  for (const f of feet) f.visible = false;
  let n = 0;
  footBits.fling(2, { from: () => new Vector3(feet[n++ % 2].position.x, 0.03, FOOT_Z), out: () => new Vector3(rnd(-0.5, 0.5), rnd(0.2, 0.5), -1).normalize(), speed: [0.6, 1.2], size: [1, 1], keep: true });
  if (reduced()) setTip(0);
}
function pop(c: Cap, y: number) {
  c.popped = true;
  c.mesh.visible = false;
  // Caps squirt out from under the ram, mostly forward and to the sides.
  const out = () => new Vector3(c.x / 1.1 * 0.9 + rnd(-0.3, 0.3), rnd(0.12, 0.4), c.z / 0.42 * 0.5 + 0.55 + rnd(-0.25, 0.25)).normalize();
  const k = 1 / Math.sqrt(c.w);
  capBits.get(c.key)!.fling(1, { from: () => new Vector3(c.x, y, c.z), out, speed: [1.4 * k, 3.2 * k], size: [1, 1], keep: true, slide: 3.5 });
  chips[c.mat === grey ? 1 : 0].fling(2, { from: () => new Vector3(c.x + rnd(-0.04, 0.04), y, c.z), out, speed: [1, 3], size: [0.5, 1.3], slide: 5 });
}
function crackCase() {
  cracked = true;
  caseChips.fling(16, { from: () => { const z = rnd(-D / 2, D / 2); return new Vector3(crackX(z), B * 0.7, z); }, out: () => new Vector3(rnd(-1, 1), rnd(0.3, 0.8), rnd(0, 1)).normalize(), speed: [0.8, 2.2], size: [0.5, 1.4], keep: true });
}

// The case squash, its crumple, and the split halves.
function placeCase(ks: number, c: number, q: number) {
  for (const b of cases) {
    const a = b.geo.attributes.position.array as Float32Array, r = b.rest;
    for (let i = 0; i < r.length; i += 3) {
      const j = i / 3;
      a[i] = r[i] + c * b.cx[j];
      a[i + 1] = r[i + 1] * ks;
      a[i + 2] = r[i + 2] + c * b.cz[j];
    }
    settle(b, c === 0);
  }
  // The halves bend into a shallow V, the crack toward the front.
  const yaw = cracked ? 0.03 + 0.05 * q : 0, gap = cracked ? 0.05 + 0.04 * q : 0;
  halves.forEach((g, k) => {
    const px = k ? W / 2 : -W / 2, th = k ? yaw : -yaw;
    g.rotation.y = th;
    g.position.set(px - px * Math.cos(th) + (k ? gap : -gap) / 2, 0, px * Math.sin(th));
  });
}

// Show crush depth d.
export function shapeKeys(d: number) {
  if (!snapped && isSnapped(d + 0.001)) snap();
  if (!snapped) setTip(Math.asin((TILT - Math.min(d, FEET)) / REACH));
  const face = H - d;
  const pressed = snapped ? Math.min(TRAVEL, Math.max(0, d - TILT)) : 0;
  const bottom = B + GAP - pressed;
  for (const c of caps) {
    if (c.popped) continue;
    const s = snapped ? Math.min(1, Math.max(0.35, (face - bottom) / CAP)) : 1;
    if (snapped && d >= c.at) { pop(c, bottom + CAP * s / 2); continue; }
    c.mesh.position.y = bottom;
    c.mesh.scale.y = s;
  }
  if (!broke && d >= WORKS - 0.02) {
    broke = true;
    stems.fling(20, { from: () => { const c = caps[Math.floor(Math.random() * caps.length)]; return new Vector3(c.x, B + STEM, c.z); }, out: () => new Vector3(rnd(-1, 1), rnd(0.1, 0.4), rnd(0, 1)).normalize(), speed: [1, 2.6], size: [0.8, 1.2] });
  }
  if (!cracked && isCracked(d + 0.001)) crackCase();
  // The case top stays just under the ram face.
  const top = Math.max(SOLID * 0.8, Math.min(B, face - 0.012)), ks = top / B;
  placeSwitches(top, Math.min(1, Math.max(0.12, (face - top) / STEM)));
  const q = Math.min(1, Math.max(0, (d - CRACK) / (H - SOLID - CRACK)));
  placeCase(ks, cracked ? 0.008 + 0.02 * q : 0, q);
  pcb.position.y = B * 0.35 * ks;
}
// One frame: the board drops off its feet, the bits fly. Returns true while busy.
export function stepKeys(dt: number, face: number) {
  let busy = false;
  if (snapped && tip > 0) {
    since += dt;
    const t = since / 0.07;
    setTip(t >= 1 ? 0 : aSnap * (1 - t * t));
    busy = true;
  }
  for (const b of allBits) busy = b.step(dt, face) || busy;
  return busy;
}
// A fresh board: on its feet, every cap on.
export function newKeys() {
  snapped = cracked = broke = false;
  setTip(A0);
  for (const f of feet) f.visible = true;
  // The back rows pop a little first; the rest at random.
  for (const c of caps) {
    c.popped = false;
    c.mesh.visible = true;
    const row = (c.z / P + 2) / 4;
    c.at = BOTTOM + 0.003 + (POP - BOTTOM - 0.006) * (0.65 * Math.random() + 0.35 * row);
  }
  for (const b of allBits) b.clear();
  shapeKeys(0);
}
newKeys();
