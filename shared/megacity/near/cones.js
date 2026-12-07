// @ts-check
// Megacity near kit: worn road cones.
// Every cone shares one set of instances: body, bands, base, shadow.
import {
  LatheGeometry, BoxGeometry, PlaneGeometry, BufferAttribute, InstancedMesh, Group,
  MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, Matrix4, Quaternion, Vector3, Vector2, Color,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** A cone's height, in metres. */
export const CONE_H = 0.75;
const BASE = 0.38, BASE_T = 0.035, R0 = 0.15, R1 = 0.026;
// The two reflective sleeves, as heights from the ground.
const BANDS = [[0.36, 0.47], [0.55, 0.63]];
// The body's radius at a height, on its straight side.
const SIDE0 = BASE_T + 0.03, SIDE1 = CONE_H - 0.03;
const radius = y => R0 + (R1 - R0) * (y - SIDE0) / (SIDE1 - SIDE0);

// The body: a flared foot, a straight side, a round top.
function bodyGeometry() {
  const pts = [[R0 + 0.025, BASE_T], [R0 + 0.006, BASE_T + 0.012], [R0, SIDE0], [R1, SIDE1], [R1 * 0.75, CONE_H - 0.01], [R1 * 0.35, CONE_H - 0.002], [0, CONE_H]];
  const g = new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), 28);
  // Road grime darkens the foot.
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const k = 0.55 + 0.45 * Math.min(1, (pos.getY(i) - BASE_T) / 0.3);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  return g;
}

// A sleeve sits just proud of the body, so it never flickers into it.
function bandGeometry() {
  const parts = BANDS.map(([a, b]) => new LatheGeometry([new Vector2(radius(a) + 0.002, a), new Vector2(radius(b) + 0.002, b)], 28));
  return mergeGeometries(parts);
}

// The base: a square rubber plate and a collar round the foot.
function baseGeometry() {
  const plate = new BoxGeometry(BASE, BASE_T, BASE);
  plate.translate(0, BASE_T / 2, 0);
  const collar = new LatheGeometry([new Vector2(R0 + 0.045, BASE_T), new Vector2(R0 + 0.035, BASE_T + 0.02), new Vector2(R0 + 0.018, BASE_T + 0.025)], 28);
  plate.deleteAttribute('uv');
  collar.deleteAttribute('uv');
  return mergeGeometries([plate.toNonIndexed(), collar.toNonIndexed()]);
}

// A soft dark patch seats each cone on the road.
function shadowTexture(keep) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const k = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  k.addColorStop(0, 'rgba(0,0,0,0.8)');
  k.addColorStop(0.5, 'rgba(0,0,0,0.45)');
  k.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = k;
  g.fillRect(0, 0, 64, 64);
  return keep(new CanvasTexture(c));
}

// A small seeded generator keeps the cones the same on each load.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Builds road cones, all in one set of instances.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ x: number, z: number, turn?: number, tipped?: boolean }[]} places World x and z; turn about y; tipped lies on its side.
 * @param {{ seed?: number }} [o] The seed for wear on each cone.
 * @returns {{ group: Group, count: number }}
 */
export function makeCones(keep, places, { seed = 1 } = {}) {
  const n = places.length, group = new Group(), r = rng(seed);
  const body = new InstancedMesh(keep(bodyGeometry()), keep(new MeshStandardMaterial({ color: new Color(0xb4521f), vertexColors: true, roughness: 0.32 })), n);
  const band = new InstancedMesh(keep(bandGeometry()), keep(new MeshStandardMaterial({ color: new Color(0xd6d4c8), roughness: 0.22, metalness: 0.15 })), n);
  const base = new InstancedMesh(keep(baseGeometry()), keep(new MeshStandardMaterial({ color: new Color(0x1a1a19), roughness: 0.7 })), n);
  const flat = keep(new PlaneGeometry(1, 1)).rotateX(-Math.PI / 2);
  const shade = new InstancedMesh(flat, keep(new MeshBasicMaterial({ map: shadowTexture(keep), transparent: true, depthWrite: false, color: 0x000000 })), n);
  // A tipped cone rests on its base edge and its tip.
  const lean = Math.PI / 2 - Math.atan(BASE / 2 / CONE_H);
  const M = new Matrix4(), S = new Matrix4(), Q = new Quaternion(), T = new Quaternion(), P = new Vector3(), ONE = new Vector3(1, 1, 1);
  const Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), C = new Vector3(), W = new Color(), SIZE = new Vector3();
  const corners = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [0, BASE_T].map(y => new Vector3(a * BASE / 2, y, b * BASE / 2)))).concat([new Vector3(0, CONE_H, 0)]);
  places.forEach((p, i) => {
    T.setFromAxisAngle(Y, p.turn || 0);
    Q.copy(T);
    if (p.tipped) Q.multiply(new Quaternion().setFromAxisAngle(Z, lean));
    let lift = 0;
    for (const c of corners) lift = Math.min(lift, C.copy(c).applyQuaternion(Q).y);
    M.compose(P.set(p.x, -lift, p.z), Q, ONE);
    body.setMatrixAt(i, M); band.setMatrixAt(i, M); base.setMatrixAt(i, M);
    // Sun and road wear fade some cones.
    body.setColorAt(i, W.setScalar(0.78 + 0.22 * r()));
    // The shadow lies under the cone's middle; a tipped cone's is long.
    C.set(p.tipped ? -CONE_H * 0.42 : 0, 0, 0).applyQuaternion(T);
    S.compose(P.set(p.x + C.x, 0.006, p.z + C.z), T, p.tipped ? SIZE.set(1.15, 1, 0.5) : SIZE.set(0.62, 1, 0.62));
    shade.setMatrixAt(i, S);
  });
  for (const m of [body, band, base, shade]) group.add(m);
  shade.renderOrder = 1;
  return { group, count: n };
}
