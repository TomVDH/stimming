// The shovel: a blade that follows the hand, loads up, slows down, and throws when the hand lets go.
import { CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three/webgpu';
import { CASTS } from '../light.ts';
import { SHOVEL, SNOW } from '../measures.ts';
import { ok } from '../color.ts';
import { M, put } from '../scene/kit.ts';
import { BLADE, boxAt, clearRun, growBox, joinBox, push, settle, takeBox, topAt, type Box, type Load, type Snow } from './grid.ts';
import { createHeap, createPieces } from './load.ts';
import type { SnowLook } from './look.ts';
import { ahead, createToss, heapOf, shake } from './toss.ts';

export interface Shovel {
  /** The shovel with its heap, and the snow in the air. */
  parts: Object3D[];
  readonly x: number;
  readonly z: number;
  /** Holds the blade over the snow, up and empty. */
  hover(x: number, z: number): void;
  /** Sets the blade down. */
  down(x: number, z: number): void;
  /** Sends the blade on: it follows every place in turn. */
  to(x: number, z: number, pace?: number): void;
  /** Lets go. The hand's pace along x and z, in metres a second, throws the snow. */
  up(vx?: number, vz?: number): void;
  /** Leave the last throw on screen until it finishes. */
  leave(): void;
  hide(): void;
  /** Moves the blade and the snow. Gives the changed cells, or null at rest. */
  step(dt: number): Box | null;
  readonly busy: boolean;
}

// A pile at rest moves less than this many cubic metres a frame.
const REST = 2e-6;
/** Throws go at most this fast, in metres a second. k scales every throw. */
export const THROW = { most: 5, k: 1 };
// The swing: its seconds, and the part of it after which the snow leaves.
const SWING = 0.3, LEAVES = 0.12;
/** How hard the hand pulls the blade, per second: empty, full, and after it lets go. */
const PULL = { empty: 22, full: 14, free: 40 };
interface Swing { t: number; vx: number; vz: number; k: number; gone: boolean; over: number }

function blade(): Group {
  const g = new Group(), { width: w, high: h } = SHOVEL;
  const plastic = new MeshStandardMaterial({ color: ok(0.82, 0.17, 90), roughness: 0.6, side: DoubleSide });
  // A scoop: an arc of a tube, hollow side to the front.
  const scoop = new Mesh(new CylinderGeometry(h * 0.8, h * 0.8, w, 14, 1, true, Math.PI * 0.95, Math.PI * 0.55), plastic);
  scoop.rotation.z = Math.PI / 2;
  scoop.position.set(0, h * 0.8, h * 0.55);
  scoop.castShadow = scoop.receiveShadow = true;
  g.add(scoop);
  const pole = put(g, new CylinderGeometry(0.018, 0.018, 1.35, 8), M.wood, 0, 0.72, -0.62);
  pole.rotation.x = -0.9;
  const grip = put(g, new CylinderGeometry(0.02, 0.02, 0.2, 8), M.black, 0, 1.14, -1.15);
  grip.rotation.z = Math.PI / 2;
  return g;
}

export function createShovel(snow: Snow, look: SnowLook): Shovel {
  const group = blade(), heap = createHeap(look), toss = createToss(snow), pieces = createPieces(toss), way: [number, number][] = [], load: Load = { held: 0, off: 0, level: -1 };
  let x = 1.6, z = 1.6, yaw = Math.PI / 4, lift = 1, held = false, pace = Infinity, sliding: Box | null = null;
  let hand: [number, number] = [0, 0], swing: Swing | null = null, gone = 0, shown = 0, first = 2;
  let stow = false;
  group.add(heap.mesh);
  group.visible = false;
  group.rotation.order = 'YXZ';
  const parts = [group, pieces.mesh];
  for (const o of parts) o.traverse(m => m.layers.enable(CASTS));
  const pad = 0.2, x1 = SNOW.x0 + SNOW.nx * SNOW.cell - pad, z1 = SNOW.z0 + SNOW.nz * SNOW.cell - pad;
  const keep = (a: number, b: number): [number, number] => [Math.min(x1, Math.max(SNOW.x0 + pad, a)), Math.min(z1, Math.max(SNOW.z0 + pad, b))];
  const pose = () => {
    const a = swing ? Math.sin(Math.PI * swing.t) : 0, k = swing?.k ?? 0;
    // A throw swings up and on; a still hand tips the blade and draws it back.
    const on = a * (k * 0.5 - 0.14), top = topAt(snow, x, z), over = swing ? Math.max(0, swing.over - top) * Math.min(1, a * 2.2) : 0;
    group.position.set(x + Math.sin(yaw) * on, top + over + 0.1 * lift + 0.5 * k * a, z + Math.cos(yaw) * on);
    group.rotation.set(-0.12 * lift + a * (0.22 - 1.3 * k), yaw, 0);
  };
  /** Draws every part once behind the upper wall: the first stroke then builds no shader. */
  const warm = () => {
    if (!first) return;
    if (held || way.length || swing || toss.seen) { first = 0; return; }
    first--;
    if (first) { heap.set(0.03, 0); group.position.set(-5, 5, -5); }
    group.visible = heap.mesh.visible = pieces.mesh.visible = first > 0;
  };
  /** The snow leaves the blade. */
  const fling = () => {
    if (!load.held) return;
    toss.fling(load.held + load.off, heapOf(load.held), { x: group.position.x, y: group.position.y, z: group.position.z, yaw }, swing?.vx ?? Math.sin(yaw) * 0.5, swing?.vz ?? Math.cos(yaw) * 0.5);
    load.held = load.off = shown = 0;
  };
  const release = () => {
    // The blade held the snow beside it up: without it, that slides.
    if (held) sliding = joinBox(sliding, boxAt(x, z, 1.2));
    held = false;
  };
  /** Turns the hand's pace into a throw, along the hand's way. */
  const start = () => {
    const quick = Math.hypot(...hand), far = THROW.k * THROW.most * (1 - Math.exp(-quick / 7));
    // A slow hand has no clear way: the snow goes where the blade points.
    const own = Math.max(0, 1 - quick / 2), dx = Math.sin(yaw) * own + (quick ? hand[0] / quick : 0) * (1 - own), dz = Math.cos(yaw) * own + (quick ? hand[1] / quick : 0) * (1 - own), n = Math.hypot(dx, dz) || 1, v = Math.max(0.5, far);
    swing = { t: 0, vx: dx / n * v, vz: dz / n * v, k: Math.min(1, far / THROW.most), gone: false, over: 0 };
  };
  return {
    parts,
    get x() { return x; },
    get z() { return z; },
    get busy() {
      return way.length > 0 || sliding !== null || swing !== null || toss.live ||
        shown !== load.held || (!held && (load.held > 0 || (group.visible && lift < 1)));
    },
    hover(a, b) {
      if (held || way.length || load.held || swing) return;
      stow = false;
      [x, z] = keep(a, b);
      if (!group.visible) lift = 1;
      group.visible = true;
      pose();
    },
    down(a, b) {
      fling();
      stow = false;
      swing = null;
      [x, z] = keep(a, b);
      held = true; lift = 0; way.length = 0; load.level = -1; group.visible = true;
      pose();
    },
    to(a, b, most = Infinity) {
      // A view change hides the blade in the middle of a stroke.
      if (!held) return;
      pace = most;
      const [px, pz] = keep(a, b), last = way.at(-1) ?? [x, z];
      if (Math.hypot(px - last[0], pz - last[1]) >= SHOVEL.gap) way.push([px, pz]);
    },
    up(vx, vz) {
      if (!held) return;
      // The arrow keys give no pace: a short throw ahead.
      hand = vx === undefined || vz === undefined ? [Math.sin(yaw) * 3, Math.cos(yaw) * 3] : [vx, vz];
      release();
      stow = true;
    },
    leave() { if (!held && !stow) group.visible = false; },
    hide() { release(); way.length = 0; group.visible = false; fling(); swing = null; },
    step(dt) {
      if (!first && !this.busy && !toss.seen && !snow.box) return null;
      let left = 0, went = 0;
      for (let k = 0, ax = x, az = z; k < way.length; k++) { left += Math.hypot(way[k][0] - ax, way[k][1] - az); [ax, az] = way[k]; }
      // A full blade is slow; a hand far ahead pulls it on.
      const heavy = Math.min(1, load.held / BLADE.holds), speed = Math.min(pace, Math.max(SHOVEL.fast + (SHOVEL.slow - SHOVEL.fast) * heavy, left * (held ? PULL.empty + (PULL.full - PULL.empty) * heavy : PULL.free)));
      let room = speed * dt;
      while (way.length && room > 1e-4) {
        const [tx, tz] = way[0], dx = tx - x, dz = tz - z, len = Math.hypot(dx, dz), go = Math.min(len, room), k = len ? go / len : 0;
        const part = clearRun(snow, x, z, dx * k, dz * k);
        const nx = x + dx * k * part, nz = z + dz * k * part, travel = go * part;
        if (travel > 1e-6) {
          push(snow, x, z, nx, nz, SHOVEL.width, load);
          const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw));
          yaw += turn * Math.min(1, travel / 0.18);
        }
        x = nx; z = nz; room -= travel; went += travel;
        if (part < 1 || go >= len - 1e-6) way.shift();
      }
      gone += went;
      // A long pointer jump must not launch the spill across town.
      shake(snow, toss, load, x, z, Math.min(SHOVEL.fast, went / dt), yaw);
      // The swing starts at once: the blade ends its way in it.
      if (!held && load.held > 0 && !swing) start();
      if (swing) {
        swing.t = Math.min(1, swing.t + dt / SWING);
        // The blade lifts its load out over the snow ahead.
        if (!swing.gone) { const n = Math.hypot(swing.vx, swing.vz) || 1; swing.over = ahead(snow, x, z, swing.vx / n, swing.vz / n); }
        pose();
        if (!swing.gone && swing.t >= LEAVES && !way.length) { swing.gone = true; lift = 0.2; fling(); }
        if (swing.t >= 1 && swing.gone) swing = null;
      }
      toss.step(dt);
      if (snow.box) sliding = joinBox(sliding, growBox(snow.box, 4));
      if (sliding) {
        const down = held || way.length > 0;
        const moved = settle(snow, 4, sliding, down ? { x, z, ux: Math.sin(yaw), uz: Math.cos(yaw), half: SHOVEL.width / 2 } : null);
        // Snow slides next only where it moved now, or beside it.
        sliding = (moved > REST || way.length) && snow.box ? growBox(snow.box, 2) : null;
      }
      if (group.visible) {
        if (!held && !way.length && (!swing || swing.gone)) lift = Math.min(1, lift + dt * 6);
        if (stow && !swing && lift === 1) group.visible = false;
        else pose();
      }
      shown += (load.held - shown) * Math.min(1, dt * 16);
      if (Math.abs(load.held - shown) < 1e-5) shown = load.held;
      heap.set(shown, gone);
      pieces.set();
      warm();
      return takeBox(snow);
    },
  };
}
