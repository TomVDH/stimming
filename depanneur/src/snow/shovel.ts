// The shovel: a blade that follows the hand, pushes the snow and slows under its load.
import { CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial } from 'three/webgpu';
import { SHOVEL, SNOW } from '../measures.ts';
import { ok } from '../color.ts';
import { M, put } from '../scene/kit.ts';
import { boxAt, growBox, joinBox, push, settle, solidAt, takeBox, topAt, type Box, type Snow } from './grid.ts';

export interface Shovel {
  group: Group;
  readonly x: number;
  readonly z: number;
  /** Holds the blade over the snow, up and empty. */
  hover(x: number, z: number): void;
  /** Sets the blade down. */
  down(x: number, z: number): void;
  /** Sends the blade on: it follows every place in turn. */
  to(x: number, z: number, pace?: number): void;
  up(): void;
  hide(): void;
  /** Moves the blade and the snow. Gives the changed cells, or null at rest. */
  step(dt: number): Box | null;
  readonly busy: boolean;
}

// Places closer than this make the blade twitch.
const GAP = 0.08;
// A pile at rest moves less than this many cubic metres a frame.
const REST = 2e-6;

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

export function createShovel(snow: Snow): Shovel {
  const group = blade(), way: [number, number][] = [];
  let x = 1.6, z = 1.6, yaw = Math.PI / 4, lift = 1, load = 0, held = false, pace = Infinity, sliding: Box | null = null;
  group.visible = false;
  group.rotation.order = 'YXZ';
  const pad = 0.2, x1 = SNOW.x0 + SNOW.nx * SNOW.cell - pad, z1 = SNOW.z0 + SNOW.nz * SNOW.cell - pad;
  const keep = (a: number, b: number): [number, number] => [Math.min(x1, Math.max(SNOW.x0 + pad, a)), Math.min(z1, Math.max(SNOW.z0 + pad, b))];
  const pose = () => {
    const top = topAt(snow, x, z);
    group.position.set(x, top + 0.1 * lift, z);
    group.rotation.set(-0.12 * lift, yaw, 0);
  };
  // The blade held the pile up: without it, the face slides.
  const release = () => {
    if (held) sliding = joinBox(sliding, boxAt(x, z, 1.2));
    held = false;
  };
  return {
    group,
    get x() { return x; },
    get z() { return z; },
    get busy() { return way.length > 0 || sliding !== null; },
    hover(a, b) {
      if (held) return;
      [x, z] = keep(a, b);
      lift = 1; way.length = 0; group.visible = true;
      pose();
    },
    down(a, b) {
      [x, z] = keep(a, b);
      held = true; lift = 0; load = 0; way.length = 0; group.visible = true;
      pose();
    },
    to(a, b, most = Infinity) {
      pace = most;
      const [px, pz] = keep(a, b), last = way.at(-1) ?? [x, z];
      if (Math.hypot(px - last[0], pz - last[1]) >= GAP) way.push([px, pz]);
    },
    up() { release(); },
    hide() { release(); way.length = 0; group.visible = false; },
    step(dt) {
      let left = 0;
      for (let k = 0, ax = x, az = z; k < way.length; k++) { left += Math.hypot(way[k][0] - ax, way[k][1] - az); [ax, az] = way[k]; }
      // A full blade is slow; a hand far ahead pulls it on.
      const heavy = Math.min(1, load / 0.07), speed = Math.min(pace, Math.max(SHOVEL.fast + (SHOVEL.slow - SHOVEL.fast) * heavy, left * 3));
      let room = speed * dt;
      while (way.length && room > 1e-4) {
        const [tx, tz] = way[0], dx = tx - x, dz = tz - z, len = Math.hypot(dx, dz), go = Math.min(len, room), k = len ? go / len : 0;
        const nx = x + dx * k, nz = z + dz * k;
        // A wall stops the blade; the way on may lead round it.
        if (solidAt(snow, nx, nz)) { way.shift(); continue; }
        if (go > 1e-6) {
          load += (push(snow, x, z, nx, nz, SHOVEL.width) - load) * Math.min(1, go / 0.15);
          const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw));
          yaw += turn * Math.min(1, go / 0.18);
        }
        x = nx; z = nz; room -= go;
        if (go >= len - 1e-6) way.shift();
      }
      if (snow.box) sliding = joinBox(sliding, growBox(snow.box, 4));
      if (sliding) {
        const down = held || way.length > 0;
        const moved = settle(snow, 4, sliding, down ? { x, z, ux: Math.sin(yaw), uz: Math.cos(yaw), half: SHOVEL.width / 2 } : null);
        sliding = moved > REST || way.length ? joinBox(sliding, snow.box && growBox(snow.box, 2)) : null;
      }
      if (group.visible) {
        if (!held && !way.length) lift = Math.min(1, lift + dt * 5);
        pose();
      }
      return takeBox(snow);
    },
  };
}
