// Creatures: one instanced mesh per body part, posed on the CPU from the sim state.
// Four draw calls cover the whole herd, and shadows need no extra shader.
import * as THREE from 'three/webgpu';
import { sharedInstances } from './instancing.ts';
import { cowGeometry, COW_RIG } from '../geom/life.ts';
import { COW, COW_FLAG } from '../sim/agents/cows.ts';
import { alpha, TICK } from '../sim/clock.ts';
import { PALETTE } from './palette.ts';
import { toyMaterial } from './materials.ts';
import type { ColorMesh } from '../geom/structure.ts';
import type { World } from '../sim/world.ts';
import type { Cows } from '../sim/agents/cows.ts';

// Cows draw larger than life, so the herd reads from the home camera.
const SCALE = 1.35;
// Share of brown cows; the rest are black and white.
const BROWN = 0.25;
// Height of the body's centre, standing and on its side, in metres.
const MID = 1.09, SIDE = 0.48;
// Seconds a pose takes to ease about two thirds of the way.
const EASE = 0.22;

function toGeometry(g: ColorMesh) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(g.nrm, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(g.col, 3));
  geo.setIndex(new THREE.BufferAttribute(g.idx, 1));
  return geo;
}

// The pose a state asks for: head down, lying, on its side, each 0 to 1.
export function cowPose(state: number, seed: number) {
  return {
    graze: state === COW.GRAZE ? 1 : 0,
    // Two resting cows in five lie down.
    lie: state === COW.REST && seed < 0.4 ? 1 : 0,
    side: state === COW.FLAT ? 1 : 0,
  };
}

export function createLifeView(scene: THREE.Object3D, world: World) {
  const n = world.cows.count, parts = cowGeometry();
  const group = new THREE.Group();
  group.name = 'life';
  const mats: THREE.Material[] = [];
  const make = (name: keyof ReturnType<typeof cowGeometry>, count: number) => {
    const mat = toyMaterial({ roughness: 0.85, aoAttr: false });
    mat.vertexColors = true;
    mats.push(mat);
    const mesh = sharedInstances(toGeometry(parts[name]), mat, count);
    mesh.name = `life:cow-${name}`;
    mesh.castShadow = true;
    mesh.userData.caster = 'small';
    mesh.receiveShadow = true;
    // Cows roam, so bounds from the first frame would go stale.
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const body = make('body', n), head = make('head', n), leg = make('leg', 4 * n), tail = make('tail', n);
  const meshes = [body, head, leg, tail];

  const pose = { graze: new Float32Array(n), lie: new Float32Array(n), side: new Float32Array(n) };
  const flags = new Int16Array(n);
  // Pure cow brown reads red in the evening light, so the coat is paler.
  const c = new THREE.Color(), brown = new THREE.Color(PALETTE.cowBrown).lerp(new THREE.Color(PALETTE.wallCream), 0.3);
  const root = new THREE.Matrix4(), local = new THREE.Matrix4(), out = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  let last: number | null = null;

  function paint(i: number, cows: Cows) {
    flags[i] = cows.flags[i];
    c.setScalar(1);
    if (cows.seed[i] > 1 - BROWN) c.copy(brown);
    if (cows.flags[i] & COW_FLAG.SOOT) c.multiplyScalar(0.22);
    for (const m of [body, head, tail]) m.setColorAt(i, c);
    for (let k = 0; k < 4; k++) leg.setColorAt(4 * i + k, c);
  }

  // Places one part on the cow: pivot, then pitch and roll.
  function put(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx: number, rz = 0) {
    local.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), ONE);
    mesh.setMatrixAt(i, out.multiplyMatrices(root, local));
  }

  function draw(snap: boolean) {
    const cows = world.cows, a = alpha(world.clock), now = world.time + a * TICK;
    if (now === last && !snap) return;
    const k = snap || last === null || now < last ? 1 : 1 - Math.exp(-(now - last) / EASE);
    last = now;
    let recolour = false;
    for (let i = 0; i < n; i++) {
      const state = cows.state[i], seed = cows.seed[i], want = cowPose(state, seed);
      for (const key of ['graze', 'lie'] as const) pose[key][i] += (want[key] - pose[key][i]) * k;
      // A landing is sudden; getting up is not.
      pose.side[i] = want.side ? 1 : pose.side[i] + (0 - pose.side[i]) * k;
      const graze = pose.graze[i], lie = pose.lie[i], side = pose.side[i];
      const x = cows.prevX[i] + (cows.px[i] - cows.prevX[i]) * a;
      const y = cows.prevY[i] + (cows.py[i] - cows.prevY[i]) * a;
      const z = cows.prevZ[i] + (cows.pz[i] - cows.prevZ[i]) * a;
      const air = state === COW.THROWN, phase = cows.phase[i];
      const speed = Math.hypot(cows.vx[i], cows.vz[i]), run = air ? 0 : Math.min(1, speed / 7);
      const gallop = run > 0.4 ? Math.abs(Math.sin(phase)) * 0.22 : 0;

      // Root: position and heading, a landing squash, then the tumble about the body's centre.
      root.compose(p.set(x, y, z), q.setFromEuler(e.set(0, cows.yaw[i], 0)), s.set(SCALE, SCALE * (1 - 0.35 * side), SCALE));
      const mid = MID + (SIDE - MID) * side - 0.56 * lie + gallop;
      const pitch = air ? phase : run * 0.12 * Math.sin(phase);
      const roll = air ? phase * 0.37 : side * Math.PI / 2;
      local.compose(p.set(0, mid, 0), q.setFromEuler(e.set(pitch, 0, roll)), ONE);
      root.multiply(local);
      root.multiply(local.makeTranslation(0, -MID, 0));

      body.setMatrixAt(i, root);
      const munch = graze * 0.06 * Math.sin(now * 5 + seed * 40);
      const look = (1 - graze) * 0.08 * Math.sin(now * 0.7 + seed * 20);
      const [nx, ny, nz] = COW_RIG.neck;
      put(head, i, nx, ny - 0.34 * graze, nz + 0.08 * graze, 1.0 * graze + munch + look + run * 0.2 * Math.sin(phase + 1));
      const swish = 0.35 * Math.sin(now * 2.3 + seed * 30) * (1 - run);
      put(tail, i, ...COW_RIG.tail, 0.15 + run * 0.9 + (air ? 0.9 : 0), swish);
      const reach = air ? 0 : Math.min(0.8, 0.28 * Math.min(1, speed) + 0.6 * run);
      COW_RIG.legs.forEach(([lx, ly, lz], j) => {
        // A walk moves diagonal pairs; a gallop pairs the front and the back legs.
        const step = run > 0.4 ? (j < 2 ? 0 : 2.4) + (j % 2) * 0.4 : (j === 0 || j === 3 ? 0 : Math.PI);
        const flail = air ? 0.8 * Math.sin(now * 14 + j * 1.7) : 0;
        put(leg, 4 * i + j, lx, ly + 0.1 * lie, lz, reach * Math.sin(phase + step) + flail + (j < 2 ? -1.45 : 1.45) * lie);
      });
      if (snap || flags[i] !== cows.flags[i]) { paint(i, cows); recolour = true; }
    }
    for (const m of meshes) {
      m.instanceMatrix.needsUpdate = true;
      if (recolour && m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  draw(true);
  scene.add(group);
  return {
    group,
    drawCalls: () => meshes.length,
    sync() { draw(false); },
    reset() { draw(true); },
    dispose() {
      scene.remove(group);
      for (const m of meshes) m.geometry.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

export type LifeView = ReturnType<typeof createLifeView>;
