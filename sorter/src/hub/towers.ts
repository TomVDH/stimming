// The upper tiers' steel: belts, lifts, spiral towers, racks, walkways, hangers and bridges.
import { DoubleSide, Mesh, MeshStandardMaterial, type Scene } from 'three';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { ribbon } from '../hall/structure.ts';
import { doorZ, doorsOf, LOOPS } from './flow.ts';
import { GIRDER } from './mega.ts';
import { cream, grate, rubber } from './induct.ts';
import { tierRoute, type Route } from './goods.ts';
import { boards } from './signs.ts';
import { LINES, SHIFT, SPIRAL, TIER, TIER_X, TOWER_X, tierY } from './tiers.ts';

// A spiral shows both its faces.
const slide = new MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.42, metalness: 0.45, side: DoubleSide });
const guard = new MeshStandardMaterial({ color: 0xe0b021, roughness: 0.5, metalness: 0.1, side: DoubleSide });
const DEEP = 0.33;
// The racks stand 12 m apart, but not at a tower.
const RACK = 12;
const HANG = GIRDER.y - 2.7;

// The bed of a spiral, or its outer guard, round its own middle.
// side turns it; up is the rise over all its turns.
function coil(turns: number, up: number, side: 1 | -1, from: -1 | 1, rail: boolean) {
  const off = rail ? 0.53 : 0;
  return ribbon(Math.round(turns * 30), t => {
    const a = t * turns * 2 * Math.PI, c = side * Math.cos(a), s = from * Math.sin(a);
    return { x: (SPIRAL.r + off) * c, y: up * t - 0.03, z: (SPIRAL.r + off) * s, nx: c, nz: s };
  }, rail ? 0.02 : 0.5, rail ? 0.16 : 0.1);
}

export function buildTowers(scene: Scene) {
  const both = { cast: true };
  const belts: Copy[] = [], bodies: Copy[] = [], guards: Copy[] = [], posts: Copy[] = [], beams: Copy[] = [], poles: Copy[] = [], arms: Copy[] = [];
  const walks: Copy[] = [], rails: Copy[] = [], plates: Copy[] = [], hatches: Copy[] = [];
  const signs: Copy[] = [], routes: Route[] = [];

  // A belt along the hall, then a belt across it.
  const along = (x: number, y: number, z0: number, z1: number) => {
    const at = { x, z: (z0 + z1) / 2 }, sz = Math.abs(z1 - z0);
    belts.push({ ...at, y: y - 0.04, sx: 0.84, sy: 0.06, sz });
    bodies.push({ ...at, y: y - 0.2, sx: 1, sy: 0.26, sz });
    for (const e of [-1, 1]) guards.push({ ...at, x: x + e * 0.49, y: y + 0.03, sx: 0.03, sy: 0.12, sz });
  };
  const over = (z: number, y: number, x0: number, x1: number) => {
    const at = { x: (x0 + x1) / 2, z }, sx = Math.abs(x1 - x0);
    belts.push({ ...at, y: y - 0.04, sx, sy: 0.06, sz: 0.84 });
    bodies.push({ ...at, y: y - 0.2, sx, sy: 0.26, sz: 1 });
    for (const e of [-1, 1]) guards.push({ ...at, z: z + e * 0.49, y: y + 0.05, sx, sy: 0.14, sz: 0.03 });
  };
  const walk = (x: number, y: number, z0: number, z1: number) => {
    const at = { x, z: (z0 + z1) / 2 }, sz = Math.abs(z1 - z0), e = Math.sign(x) * 0.46;
    walks.push({ ...at, y: y - 0.3, sx: 1, sy: 0.06, sz });
    for (const h of [0.35, 0.85]) rails.push({ ...at, x: x + e, y: y + h, sx: 0.045, sy: 0.045, sz });
    for (let z = z0; z > z1; z -= 3) rails.push({ x: x + e, y: y + 0.28, z, sx: 0.045, sy: 1.12, sz: 0.045 });
  };

  LINES.forEach((n, l) => {
    const X = n.side * TIER_X, mid = n.side * TOWER_X, out = n.side * (TIER_X + 1.1);
    const last = n.towers[n.towers.length - 1], first = n.towers[0], levels = [n.top, ...Array.from({ length: n.tiers }, (_, i) => tierY(n, i))];

    // The collector, its legs and the lift.
    const z0 = doorZ(doorsOf(LOOPS.length + l)[0]) - 2.5, cx = n.x + SPIRAL.r;
    along(n.x, n.y, z0, n.z);
    for (let z = z0 + 1; z < n.z; z += 4) for (const e of [-1, 1]) posts.push({ x: n.x + e * 0.42, y: (n.y - DEEP) / 2, z, sx: 0.08, sy: n.y - DEEP, sz: 0.08 });
    for (const rail of [false, true]) {
      const lift = new Mesh(coil(n.turns, n.top - n.y, -1, 1, rail), rail ? guard : slide);
      lift.position.set(cx, n.y, n.z);
      lift.castShadow = lift.receiveShadow = true;
      scene.add(lift);
    }
    poles.push({ x: cx, y: (n.top + 0.6) / 2, z: n.z, sx: 0.5, sy: n.top + 0.6, sz: 0.5 });
    for (let i = 0; i < 2 * n.turns; i++) {
      const y = n.y + (n.top - n.y) * i / (2 * n.turns);
      arms.push({ x: cx - (i % 2 ? -1 : 1) * SPIRAL.r / 2, y: y - 0.12, z: n.z, sx: SPIRAL.r, sy: 0.1, sz: 0.12 });
    }
    // The way across to the first line on the left.
    const turn = n.z + SPIRAL.r, near = n.bridges[0] ?? turn;
    over(turn, n.top, cx, -TIER_X + 0.5);
    for (const z of [turn - 0.8, turn + 0.8]) posts.push({ x: -TIER_X + 0.9, y: (n.top - DEEP) / 2, z, sx: 0.2, sy: n.top - DEEP, sz: 0.2 });

    // The bridges, hung from the roof.
    if (n.bridges.length) along(-TIER_X, n.top, turn - 0.5, n.bridges[n.bridges.length - 1] - 0.5);
    for (const z of n.bridges) {
      over(z, n.top, -TIER_X + 0.5, TIER_X + 0.5);
      for (const e of [-0.62, 0.62]) {
        beams.push({ x: 0, y: n.top - 0.55, z: z + e, sx: 2 * TIER_X, sy: 0.3, sz: 0.12 });
        rails.push({ x: 0, y: n.top + 0.62, z: z + e, sx: 2 * TIER_X, sy: 0.05, sz: 0.05 });
        for (let x = -48; x <= 48; x += 3) rails.push({ x, y: n.top + 0.1, z: z + e, sx: 0.045, sy: 1.04, sz: 0.045 });
        for (let x = -42; x <= 42; x += 12) posts.push({ x, y: (n.top + HANG) / 2, z: z + e, sx: 0.06, sy: HANG - n.top, sz: 0.06 });
      }
    }

    // The mixed line ends at the last tower; each tier starts at the first one.
    const start = n.side < 0 ? near - 0.5 : near + 0.5;
    along(X, n.top, start, last - 0.6);
    for (let i = 1; i < levels.length; i++) along(X, levels[i], first + 1.2, TIER.end);
    levels.forEach((y, i) => walk(out, y, i ? first + 1 : near, i ? TIER.end : last));

    // The towers: one pole, two arms a turn, and a plate at each way in or out.
    const reach = n.tiers * TIER.drop, turns = n.tiers * TIER.turns;
    for (const rail of [false, true]) {
      const list = n.towers.map(z => ({ x: mid, y: n.top, z }));
      copies(scene, coil(turns, -reach, n.side as 1 | -1, -1, rail), rail ? guard : slide, list, both);
    }
    for (const z of n.towers) {
      const foot = n.side < 0 ? 0 : n.top - reach - 0.5, head = n.side < 0 ? n.top + 0.8 : HANG;
      poles.push({ x: mid, y: (foot + head) / 2, z, sx: 0.5, sy: head - foot, sz: 0.5 });
      for (let i = 0; i <= 2 * turns; i++) {
        arms.push({ x: mid + n.side * (i % 2 ? -1 : 1) * SPIRAL.r / 2, y: n.top - reach * i / (2 * turns) - 0.14, z, sx: SPIRAL.r, sy: 0.1, sz: 0.12 });
      }
      levels.forEach((y, i) => plates.push({ x: X - n.side * (SHIFT.off / 2 + 0.15), y: y - 0.05, z: z + (i ? -0.9 : 0.9), sx: 1.1, sy: 0.05, sz: 2 }));
    }

    // Racks on the left stand on the floor; hangers on the right leave the yard clear.
    const low = levels[levels.length - 1];
    for (let z = first + RACK; z > TIER.end; z -= RACK) {
      if (n.towers.some(t => Math.abs(t - z) < 5)) continue;
      const a = n.side * (TIER_X + 1.75), b = n.side * (TIER_X - 7), wide = Math.abs(a - b);
      for (const x of [a, b]) {
        if (n.side < 0) posts.push({ x, y: (n.top + 1) / 2, z, sx: 0.22, sy: n.top + 1, sz: 0.22 });
        else posts.push({ x, y: (low - 0.6 + HANG) / 2, z, sx: 0.12, sy: HANG - low + 0.6, sz: 0.12 });
      }
      for (const y of levels) beams.push({ x: (a + b) / 2, y: y - 0.46, z, sx: wide, sy: 0.22, sz: 0.16 });
      if (z > first) continue;
      // One board a tier, over its belt.
      for (let i = 0; i < n.tiers; i++) {
        signs.push({ x: X, y: tierY(n, i) + 1.9, z: z + 0.12, sx: 2, sy: 0.84, sz: 0.06 });
        routes.push(tierRoute(l, i));
        for (const e of [-0.7, 0.7]) beams.push({ x: X + e, y: tierY(n, i) + 2.65, z: z + 0.12, sx: 0.05, sy: 0.75, sz: 0.05 });
      }
    }
    // Each tier goes out through a hatch at the far end.
    for (let i = 1; i < levels.length; i++) hatches.push({ x: X, y: levels[i] + 0.4, z: TIER.end - 2, sx: 2.2, sy: 2, sz: 4.4 });
  });

  copies(scene, BOX, rubber, belts);
  copies(scene, BOX, cream, bodies, both);
  copies(scene, BOX, mats.steel, guards);
  copies(scene, BOX, mats.frame, posts, both);
  copies(scene, BOX, mats.frame, beams, both);
  copies(scene, BOX, mats.frame, poles, both);
  copies(scene, BOX, mats.dark, arms);
  copies(scene, BOX, grate, walks, both);
  copies(scene, BOX, mats.paintLine, rails);
  copies(scene, BOX, mats.steel, plates);
  copies(scene, BOX, mats.dark, hatches);
  boards(scene, 3, signs, routes);
}
