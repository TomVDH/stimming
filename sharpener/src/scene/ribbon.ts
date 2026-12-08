// The shaving: a frilled ribbon that screws out of the slot, and the pieces it drops.
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { RULE } from '../curl.ts';
import { lacquer } from './pencil.ts';
import { rig, scene, SLOT, toWorld } from './world.ts';

// The ring spacing, the longest curl drawn, and the coil.
const GAP = 0.07;
const MAXCM = 60;
const MAX = Math.ceil(MAXCM / GAP) + 1;
const COIL = 0.68;
const WIDTH = 0.95;
// Spine travel for each centimetre of ribbon, and the lead-in from the slot.
const ADVANCE = 0.21;
const LEAD = 2;
// Across the ribbon: graphite, wood, then the painted rim.
const ACROSS = [0, 0.05, 0.05, 0.79, 0.79, 1];
const KIND = [0, 0, 1, 1, 2, 2];
const COLS = ACROSS.length;

const slot = toWorld(SLOT);
const along = new Vector3(1, 0, 0).applyEuler(rig.rotation);
// The coil's centre line: off the slot, over the book's edge, down to the desk.
const spine = new CatmullRomCurve3([
  slot,
  slot.clone().add(new Vector3(-0.9, 0.7, 0.7)),
  new Vector3(-2.7, 2.7, 1.9),
  new Vector3(-3.9, 1.1, 2.7),
  new Vector3(-5.3, 0.75, 2.8),
  new Vector3(-7, 0.75, 2.2),
]);
const SPINE = spine.getLength();

const mat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.75 });
const UP = new Vector3(0, 1, 0);
const p = new Vector3(), tan = new Vector3(), n = new Vector3(), b = new Vector3();
const radial = new Vector3(), wide = new Vector3(), mid = new Vector3(), v = new Vector3();
const lead = new Color(0x4a4746), wood = new Color(0xe4b985), tint = new Color();

function strip(rings: number) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(rings * COLS * 3), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(rings * COLS * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < rings - 1; i++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = i * COLS + c;
      index.push(a, a + COLS, a + 1, a + 1, a + COLS, a + COLS + 1);
    }
  }
  geo.setIndex(index);
  return geo;
}

// Lays `cm` of ribbon into the strip.
// m counts from the oldest end, so the grain travels with the wood.
// shake trembles it near a break.
function shape(geo: BufferGeometry, cm: number, shake: number, clock: number) {
  const pos = geo.getAttribute('position') as BufferAttribute;
  const col = geo.getAttribute('color') as BufferAttribute;
  const rings = pos.count / COLS;
  // A pencil has six sides, so each turn leaves six scallops.
  const lobe = RULE.perTurn / 6;
  // Rings past the end repeat the last one, so they draw nothing.
  const used = Math.min(rings, Math.ceil(cm / GAP) + 1);
  for (let i = 0; i < used; i++) {
    const m = Math.min(i * GAP, cm);
    const s = cm - m;
    const u = Math.min(1, s * ADVANCE / SPINE);
    spine.getPointAt(u, p);
    spine.getTangentAt(u, tan);
    n.crossVectors(UP, tan).normalize();
    b.crossVectors(tan, n);
    const k = Math.min(1, s / LEAD);
    const e = k * k * (3 - 2 * k);
    const phi = m / COIL;
    radial.copy(n).multiplyScalar(Math.cos(phi)).addScaledVector(b, Math.sin(phi));
    mid.copy(p).addScaledVector(radial, COIL * e);
    if (shake > 0) {
      const a = shake * 0.09 * Math.min(1, s);
      mid.x += a * Math.sin(clock * 71 + s * 4);
      mid.y += a * Math.sin(clock * 83 + s * 5);
    }
    // At the slot the ribbon lies along the blade.
    wide.copy(radial).multiplyScalar(0.68).addScaledVector(tan, 0.74);
    wide.lerp(along, 1 - e).normalize();
    const scallop = Math.abs(Math.sin(Math.PI * m / lobe));
    const ripple = 0.06 * Math.sin(2 * Math.PI * m / lobe) * e;
    const grain = 1 + 0.09 * Math.sin(m * 23) + 0.06 * Math.sin(m * 61);
    for (let c = 0; c < COLS; c++) {
      const t = ACROSS[c];
      const notch = KIND[c] === 2 ? (t === 1 ? 0.16 : 0.06) * (1 - scallop) : 0;
      v.copy(mid).addScaledVector(wide, (t - 0.5) * WIDTH - notch).addScaledVector(radial, ripple * t);
      const j = i * COLS + c;
      pos.setXYZ(j, v.x, Math.max(0.03, v.y), v.z);
      if (KIND[c] === 1) tint.copy(wood).multiplyScalar(grain); else tint.copy(KIND[c] ? lacquer.color : lead);
      col.setXYZ(j, tint.r, tint.g, tint.b);
    }
  }
  const xyz = pos.array as Float32Array, rgb = col.array as Float32Array;
  const end = (used - 1) * COLS * 3;
  for (let i = used; i < rings; i++) {
    xyz.copyWithin(i * COLS * 3, end, end + COLS * 3);
    rgb.copyWithin(i * COLS * 3, end, end + COLS * 3);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  geo.computeVertexNormals();
}

const live = new Mesh(strip(MAX), mat);
live.castShadow = true;
live.frustumCulled = false;
live.visible = false;
scene.add(live);

export function showCurl(cm: number, shake: number, clock: number) {
  live.visible = cm > 0.03;
  if (live.visible) shape(live.geometry, Math.min(cm, MAXCM), shake, clock);
}

interface Piece {
  mesh: Mesh<BufferGeometry>;
  from: Float32Array;
  // The fall of each ring, to slump the coil onto the desk.
  drop: Float32Array;
  centre: Vector3; move: Vector3; yaw: number; t: number;
}
// Where fallen pieces settle, around the book.
const SPOTS = [[-4.3, -1.6], [-2.6, 4.5], [2.4, 4.2], [-4.5, 1.8], [-3, -4], [0.2, 5.4]];
const SETTLE = 1.1;
const pieces: Piece[] = [];
let dropped = 0;

export function drop(cm: number) {
  const len = Math.min(cm, MAXCM);
  const rings = Math.ceil(len / GAP) + 1;
  const geo = strip(rings);
  shape(geo, len, 0, 0);
  const from = Float32Array.from(geo.getAttribute('position').array);
  const fall = new Float32Array(rings);
  const centre = new Vector3();
  for (let i = 0; i < rings; i++) {
    let y = 0;
    for (let c = 0; c < COLS; c++) {
      const j = (i * COLS + c) * 3;
      centre.x += from[j]; centre.z += from[j + 2]; y += from[j + 1];
    }
    fall[i] = Math.max(0, y / COLS - 0.55);
  }
  centre.divideScalar(rings * COLS);
  centre.y = 0;
  const spot = SPOTS[dropped++ % SPOTS.length];
  const move = new Vector3(spot[0] + Math.random() - 0.5 - centre.x, 0, spot[1] + Math.random() - 0.5 - centre.z);
  const mesh = new Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  pieces.push({ mesh, from, drop: fall, centre, move, yaw: (Math.random() - 0.5) * 2, t: 0 });
  if (pieces.length > SPOTS.length) remove(pieces.shift());
}

function remove(piece: Piece | undefined) {
  if (!piece) return;
  scene.remove(piece.mesh);
  piece.mesh.geometry.dispose();
}
export function clearPieces() {
  pieces.splice(0).forEach(remove);
  dropped = 0;
}

// Moves the falling pieces; true while any still moves.
export function stepPieces(dt: number): boolean {
  let moving = false;
  for (const q of pieces) {
    if (q.t >= SETTLE) continue;
    moving = true;
    q.t = Math.min(SETTLE, q.t + dt);
    const pos = q.mesh.geometry.getAttribute('position') as BufferAttribute;
    const k = q.t / SETTLE;
    const e = 1 - (1 - k) ** 3;
    const cos = Math.cos(q.yaw * e), sin = Math.sin(q.yaw * e);
    for (let j = 0; j < pos.count; j++) {
      const x = q.from[j * 3] - q.centre.x, z = q.from[j * 3 + 2] - q.centre.z;
      const y = q.from[j * 3 + 1] - Math.min(q.drop[Math.floor(j / COLS)], 14 * q.t * q.t);
      pos.setXYZ(j, q.centre.x + x * cos + z * sin + q.move.x * e, Math.max(0.03, y), q.centre.z - x * sin + z * cos + q.move.z * e);
    }
    pos.needsUpdate = true;
    q.mesh.geometry.computeVertexNormals();
  }
  return moving;
}
