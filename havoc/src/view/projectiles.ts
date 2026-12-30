// Projectiles view: incoming shells and the guided bomb, small dark shapes on their arcs.
// A shell shows for its last few seconds, high in the sky, with a faint smoke trail.
// Smoke shells leave a white screen: smoke bursts repeat at the spot for its life.
import * as THREE from 'three/webgpu';
import { color } from 'three/tsl';
import { shellAt, bombAt, isShell } from '../sim/military.ts';
import { TICK } from '../sim/clock.ts';
import { NO_AO_LAYER } from './pipeline.ts';
import type { World } from '../sim/world.ts';
import type { ParticleView } from './particles.ts';
import type { Vec } from '../sim/military.ts';

// Seconds of flight shown before impact; the shell grows in over the first grow seconds.
const SHOW = 3, GROW = 0.5;
// Trail: puffs spaced in seconds of flight behind the shell.
const PUFFS = 12, PUFF_GAP = 0.015;
// Pools: the most shells and bombs drawn at once.
const MAX = 48;
// Beyond this camera distance a projectile grows, so it stays readable from afar.
const READ_DIST = 450;
// Smoke screens re-burst this often, in seconds.
const SCREEN_EVERY = 0.5;

// One smoke screen: its place, when it ends and when it next bursts.
interface Screen {
  x: number;
  z: number;
  r: number;
  end: number;
  next: number;
}

export function createProjectileView(scene: THREE.Object3D, world: World, { camera, particles = null, now = () => world.time }: { camera: THREE.Camera; particles?: ParticleView | null; now?: () => number }) {
  const group = new THREE.Group();
  // A short dark capsule along +Y; the view turns it along the flight.
  const bodyGeo = new THREE.CapsuleGeometry(0.55, 2.6, 3, 8);
  const bodyMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.4 });
  bodyMat.colorNode = color('#23211F');
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX);
  // The trail: pale soft puffs that thin out behind the shell.
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const puffMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  puffMat.colorNode = color('#D9D3C9');
  puffMat.opacity = 0.32;
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, MAX * PUFFS);
  // The bomb's fin glint: a tiny bright bead that flickers.
  const glintMat = new THREE.MeshBasicNodeMaterial();
  glintMat.colorNode = color('#FFF6DE').mul(3);
  const glints = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), glintMat, MAX);
  for (const m of [bodies, puffs, glints]) { m.frustumCulled = false; m.layers.set(NO_AO_LAYER); m.count = 0; group.add(m); }
  scene.add(group);

  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), cam = new THREE.Vector3();
  const a: Vec = { x: 0, y: 0, z: 0 }, b: Vec = { x: 0, y: 0, z: 0 };
  let seen = new WeakSet(), screens: Screen[] = [];

  // Grows a projectile with its camera distance, so it never shrinks below a few pixels.
  const reach = (x: number, y: number, z: number) => Math.max(1, cam.set(x, y, z).distanceTo(camera.position) / READ_DIST);

  function place(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s: number, along: THREE.Vector3 | null = null) {
    pos.set(x, y, z);
    if (along) q.setFromUnitVectors(up, along); else q.identity();
    scl.setScalar(s);
    mesh.setMatrixAt(i, m4.compose(pos, q, scl));
  }

  return {
    group,
    sync() {
      const t = now(), tick = t / TICK;
      let nb = 0, np = 0, ng = 0;
      for (const s of world.strikes ?? []) {
        if (s.done || tick < s.t0 || nb >= MAX) continue;
        const since = t - s.t0 * TICK, left = (s.t1 - s.t0) * TICK - since;
        if (isShell(s)) {
          if (left > SHOW) continue;
          // The shell grows in high in the sky, then keeps its size to the ground.
          const grow = Math.min(1, (SHOW - left) / GROW);
          shellAt(s, since, a); shellAt(s, since - 0.05, b);
          dir.set(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
          const k = reach(a.x, a.y, a.z);
          place(bodies, nb++, a.x, a.y, a.z, grow * k, dir);
          for (let p = 1; p <= PUFFS && np < MAX * PUFFS; p++) {
            const back = since - p * PUFF_GAP * (1 + p * 0.15);
            // No trail behind the moment the shell came into view.
            if (back < since - (SHOW - left)) break;
            shellAt(s, back, b);
            place(puffs, np++, b.x, b.y, b.z, grow * k * (0.7 + p * 0.12) * (1 - p / (PUFFS + 2)));
          }
        } else if (s.kind === 'lgb') {
          bombAt(s, since, a); bombAt(s, since - 0.05, b);
          dir.set(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
          const k = reach(a.x, a.y, a.z);
          place(bodies, nb++, a.x, a.y, a.z, 1.3 * k, dir);
          // The glint flickers as the fins catch the light.
          const flick = 0.6 + 0.4 * Math.sin(t * 23 + s.id);
          place(glints, ng++, a.x - dir.x * 1.6 * k, a.y - dir.y * 1.6 * k, a.z - dir.z * 1.6 * k, k * flick);
        }
      }
      bodies.count = nb; puffs.count = np; glints.count = ng;
      for (const m of [bodies, puffs, glints]) m.instanceMatrix.needsUpdate = true;
      group.visible = nb > 0 || screens.length > 0;

      // Smoke screens: each smoke.screen event re-bursts smoke for its life.
      for (const e of world.events) {
        if (e.type !== 'smoke.screen' || seen.has(e)) continue;
        seen.add(e);
        screens.push({ x: e.x, z: e.z, r: e.a, end: e.tick * TICK + (e.life ?? 0), next: e.tick * TICK });
      }
      screens = screens.filter((sc) => t < sc.end);
      for (const sc of screens) {
        if (t < sc.next) continue;
        sc.next = t + SCREEN_EVERY;
        particles?.burst('smoke', { x: sc.x, y: 2, z: sc.z, n: 40, radius: sc.r, power: 0.25 });
      }
    },
    reset() {
      seen = new WeakSet();
      screens = [];
      bodies.count = puffs.count = glints.count = 0;
    },
    dispose() {
      scene.remove(group);
      for (const m of [bodies, puffs, glints]) { m.geometry.dispose(); m.material.dispose(); }
    },
  };
}
