// The rubber ball mesh: it squashes between the plates, then bursts
// into a crumpled skin, and torn scraps fly.
import { BoxGeometry, Mesh, MeshPhysicalMaterial, SphereGeometry, Vector2, Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { BALL, isBurst, skin, squash } from '../ball.ts';
import { makeBits } from './bits.ts';
import { rubberMaps } from './finish.ts';
import { scene } from './world.ts';

const rubber = new MeshPhysicalMaterial({
  ...rubberMaps(2 * Math.PI * BALL.r, Math.PI * BALL.r, 121), roughness: 1, metalness: 0, bumpScale: 1.4,
  sheen: 0.35, sheenColor: 0xff8f80, sheenRoughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.4,
  envMap: room, envMapIntensity: 0.5, normalScale: new Vector2(1, 1),
});
const geo = new SphereGeometry(BALL.r, 72, 48);
export const ballMesh = new Mesh(geo, rubber);
ballMesh.castShadow = ballMesh.receiveShadow = true;
ballMesh.visible = false;
scene.add(ballMesh);

// Each vertex: its unit direction, kept from the round ball.
const pos = geo.attributes.position, a = pos.array as Float32Array;
const dirs = Float32Array.from(a).map(v => v / BALL.r);
// The loose skin slumps to this height before the ram reaches it.
const SLUMP = 0.12;

// Crumple: a few waves round the skin with random phases, fixed per ball.
let ph: number[] = [];
let tearAt = 0;
// burst: the skin has torn. blend: 0 is the squashed ball, 1 the flat skin.
let burst = false, blend = 0, gapAtBurst = 1, shownD = 0;
const sq = [0, 0], sk = [0, 0];

// Bend the ball to crush depth d.
export function shapeBall(d: number) {
  shownD = d;
  if (!burst && isBurst(d)) tear(d);
  const H = 2 * BALL.r, g = Math.max(0, H - d);
  const gs = Math.min(g, SLUMP);
  for (let j = 0; j < pos.count; j++) {
    const x = dirs[j * 3], y = dirs[j * 3 + 1], z = dirs[j * 3 + 2];
    let px = 0, py = 0, pz = 0;
    if (blend < 1) {
      squash(y, burst ? gapAtBurst : g, sq);
      px = x * BALL.r * sq[1]; py = sq[0]; pz = z * BALL.r * sq[1];
    }
    if (blend > 0) {
      const t = Math.acos(Math.max(-1, Math.min(1, y))), phi = Math.atan2(z, x);
      skin(t, gs, sk);
      // Wrinkles: the skin rucks up in waves; the tear opens a flap.
      const wr = 0.03 * Math.sin(5 * phi + ph[0]) * Math.sin(3 * t + ph[1]) + 0.02 * Math.sin(11 * phi + ph[2] + 4 * t);
      const da = Math.atan2(Math.sin(phi - tearAt), Math.cos(phi - tearAt));
      const flap = Math.exp(-((da / 0.3) ** 2)) * 0.12 * (sk[1] / (BALL.r * 1.35));
      const r = sk[1] * (1 + 0.08 * Math.sin(7 * phi + ph[3])) + flap;
      const lift = Math.min(gs, 0.6 * Math.abs(wr) + 0.02) * (t < Math.PI / 2 ? 1 : 0.3);
      const sx = Math.cos(phi) * r, sy = sk[0] + lift, sz = Math.sin(phi) * r;
      px = px + (sx - px) * blend; py = py + (sy - py) * blend; pz = pz + (sz - pz) * blend;
    }
    a[j * 3] = px; a[j * 3 + 1] = py; a[j * 3 + 2] = pz;
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

// Torn scraps of rubber.
const scraps = makeBits(new BoxGeometry(0.07, 0.006, 0.05), rubber, 24);
scene.add(scraps.mesh);
const tmp = new Vector3();
function tear(d: number) {
  burst = true;
  gapAtBurst = 2 * BALL.r - d;
  if (reduced()) blend = 1;
  const y = gapAtBurst / 2;
  scraps.fling(8 + Math.floor(Math.random() * 6), {
    from: () => { const p = tearAt + (Math.random() - 0.5) * 1.2; return new Vector3(Math.cos(p) * BALL.r * 1.3, y, Math.sin(p) * BALL.r * 1.3); },
    out: () => tmp.set(Math.cos(tearAt) + (Math.random() - 0.5), 0.4 + Math.random() * 0.8, Math.sin(tearAt) + (Math.random() - 0.5)).normalize().clone(),
    speed: [3, 7], size: [0.6, 1.4],
  });
}

// One frame: the skin falls flat, scraps fly. Returns true while busy.
export function stepBall(dt: number, face: number) {
  let busy = false;
  if (burst && blend < 1) {
    // The burst takes about a tenth of a second.
    blend = Math.min(1, blend + dt * 9);
    shapeBall(shownD);
    busy = true;
  }
  return scraps.step(dt, face) || busy;
}

// A fresh ball: round, whole, a new tear spot and new wrinkles.
export function newBall() {
  burst = false; blend = 0;
  ph = Array.from({ length: 4 }, () => Math.random() * Math.PI * 2);
  // The tear faces the viewer more often than not.
  tearAt = Math.PI / 2 + (Math.random() - 0.5) * 2;
  scraps.clear();
  shapeBall(0);
}
newBall();
