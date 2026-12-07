// The big pieces: floor, loop sorter, spirals, bridges and racks.
import { BufferGeometry, Float32BufferAttribute, Mesh, PlaneGeometry, type Scene } from 'three';
import { rnd } from '../scene/tex.ts';
import { BOX, copies, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { KRAFT } from './lanes.ts';
import { BRIDGE, SPIRAL, SPIRALS, TRACK, TRACK_STRAIGHT } from './flow.ts';

export const HALL = { x: 80, near: 50, far: -366, roof: 40 };

// A flat ribbon along a path, with a low wall on each side.
function ribbon(n: number, at: (t: number) => { x: number, y: number, z: number, nx: number, nz: number }, half: number, wall: number): BufferGeometry {
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  // Deck, then outer wall, then inner wall: two points a step each.
  const strips = [[[-half, 0], [half, 0]], [[half, 0], [half, wall]], [[-half, wall], [-half, 0]]];
  for (const [a, b] of strips) {
    const start = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const p = at(i / n);
      for (const [off, up] of [a, b]) { pos.push(p.x + p.nx * off, p.y + up, p.z + p.nz * off); uv.push(off, i); }
    }
    for (let i = 0; i < n; i++) {
      const k = start + i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The point at share t of the loop sorter, with its side normal.
function trackAt(t: number) {
  const { r, near, far } = TRACK, arc = Math.PI * r;
  let d = t * 2 * (TRACK_STRAIGHT + arc);
  if (d < TRACK_STRAIGHT) return { x: r, y: 0, z: near - d, nx: 1, nz: 0 };
  d -= TRACK_STRAIGHT;
  if (d < arc) { const a = d / r; return { x: r * Math.cos(a), y: 0, z: far - r * Math.sin(a), nx: Math.cos(a), nz: -Math.sin(a) }; }
  d -= arc;
  if (d < TRACK_STRAIGHT) return { x: -r, y: 0, z: far + d, nx: -1, nz: 0 };
  const a = (d - TRACK_STRAIGHT) / r;
  return { x: -r * Math.cos(a), y: 0, z: near + r * Math.sin(a), nx: -Math.cos(a), nz: Math.sin(a) };
}

export function buildStructure(scene: Scene) {
  const long = HALL.near - HALL.far;
  const floor = new Mesh(new PlaneGeometry(HALL.x * 2, long), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, HALL.far + long / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  // Yellow lines edge the middle aisle and the side aisles.
  copies(scene, BOX, mats.paintLine, [-54, -25.5, -10.2, 10.2, 25.5, 54].map(x => ({ x, y: 0.015, z: HALL.far + long / 2, sx: 0.22, sy: 0.02, sz: long })));

  // The loop sorter, hung from the roof.
  const loop = new Mesh(ribbon(700, trackAt, 0.55, 0.22), mats.deck);
  loop.position.y = TRACK.y;
  loop.castShadow = loop.receiveShadow = true;
  const skirt = new Mesh(ribbon(700, t => ({ ...trackAt(t), y: -0.36 }), 0.64, 0.3), mats.orange);
  skirt.position.y = TRACK.y;
  scene.add(loop, skirt);
  const hangers: Copy[] = [];
  const high = HALL.roof - TRACK.y;
  for (let z = TRACK.near - 8; z > TRACK.far; z -= 30) for (const x of [-TRACK.r, TRACK.r]) {
    for (const e of [-0.72, 0.72]) hangers.push({ x: x + e, y: TRACK.y + high / 2, z, sx: 0.07, sy: high, sz: 0.07 });
  }
  copies(scene, BOX, mats.steel, hangers);

  // The spiral chutes, one shape copied along both sides.
  const spiral = ribbon(220, t => {
    const a = t * SPIRAL.turns * 2 * Math.PI;
    return { x: SPIRAL.r * Math.cos(a), y: SPIRAL.top - t * (SPIRAL.top - SPIRAL.low), z: SPIRAL.r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) };
  }, 0.5, 0.34);
  copies(scene, spiral, mats.steel, SPIRALS.map(s => ({ x: s.x, y: -0.06, z: s.z })), { cast: true });
  copies(scene, BOX, mats.frame, SPIRALS.map(s => ({ x: s.x, y: 11.5, z: s.z, sx: 0.6, sy: 23, sz: 0.6 })), { cast: true });

  // The bridges across the hall.
  const decks: Copy[] = [], sides: Copy[] = [];
  for (const z of BRIDGE.z) {
    decks.push({ x: 0, y: BRIDGE.y - 0.1, z, sx: BRIDGE.half * 2, sy: 0.16, sz: 0.9 });
    for (const e of [-1, 1]) sides.push({ x: 0, y: BRIDGE.y - 0.05, z: z + e * 0.54, sx: BRIDGE.half * 2, sy: 0.3, sz: 0.12 });
  }
  copies(scene, BOX, mats.dark, decks, { cast: true });
  copies(scene, BOX, mats.paintLine, sides, { cast: true });

  // The far end: high racks of stock.
  const shelves: Copy[] = [], uprights: Copy[] = [], bales: Copy[] = [];
  for (const z of [-346, -360]) {
    for (let x = -78; x <= 78; x += 4) uprights.push({ x, y: 18, z, sx: 0.4, sy: 36, sz: 0.4 });
    for (let level = 0; level < 13; level++) {
      const y = level * 2.8 + 0.2;
      shelves.push({ x: 0, y, z, sx: 156, sy: 0.22, sz: 2.4 });
      for (let x = -77; x < 78; x += 1.9) if (rnd() < 0.8) bales.push({ x, y: y + 0.85, z, sx: 1.5, sy: 1.1 + rnd() * 0.5, sz: 1.6, color: KRAFT[Math.floor(rnd() * 3)] });
    }
  }
  copies(scene, BOX, mats.frame, uprights);
  copies(scene, BOX, mats.orange, shelves);
  copies(scene, BOX, mats.card, bales);
}
