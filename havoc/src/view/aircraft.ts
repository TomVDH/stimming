// Aircraft view: a low-poly jet on its pass, with a contrail behind it.
// The jet starts and ends off the map, so it never pops in or out on screen.
import * as THREE from 'three/webgpu';
import { color } from 'three/tsl';
import { jetAt } from '../sim/military.ts';
import { TICK } from '../sim/clock.ts';
import { NO_AO_LAYER } from './pipeline.ts';
import type { World } from '../sim/world.ts';
import type { Vec } from '../sim/military.ts';

// Jets drawn at once.
const MAX = 4;
// Contrail puffs per jet, spaced in metres, and their growth with age.
const TRAIL = 70, TRAIL_GAP = 12;
// Beyond this camera distance the jet grows, so it stays readable from afar.
const READ_DIST = 700;

// A low-poly jet about 16 m long, nose along +Z.
function jetGeometry() {
  const parts = [
    new THREE.CylinderGeometry(0.9, 1.1, 12, 6).rotateX(Math.PI / 2),
    new THREE.ConeGeometry(0.9, 4, 6).rotateX(Math.PI / 2).translate(0, 0, 8),
    new THREE.BoxGeometry(13, 0.35, 3.2).translate(0, -0.2, -0.5),
    new THREE.BoxGeometry(5, 0.3, 1.6).translate(0, 0.2, -5.4),
    new THREE.BoxGeometry(0.3, 3, 2).translate(0, 1.6, -5.2),
  ];
  const pos = [];
  for (const g of parts) {
    const n = g.toNonIndexed();
    const p = n.getAttribute('position').array;
    for (let i = 0; i < p.length; i++) pos.push(p[i]);
    n.dispose();
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createAircraftView(scene: THREE.Object3D, world: World, { camera, now = () => world.time }: { camera: THREE.Camera; now?: () => number }) {
  const group = new THREE.Group();
  const jetMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.45, metalness: 0.5, flatShading: true });
  jetMat.colorNode = color('#7E848B');
  const jets = new THREE.InstancedMesh(jetGeometry(), jetMat, MAX);
  const puffMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  puffMat.colorNode = color('#F4F1EA');
  puffMat.opacity = 0.42;
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), puffMat, MAX * TRAIL * 2);
  for (const m of [jets, puffs]) { m.frustumCulled = false; m.layers.set(NO_AO_LAYER); m.count = 0; group.add(m); }
  scene.add(group);

  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), still = new THREE.Quaternion(), scl = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const fwd = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), side = new THREE.Vector3();
  const p: Vec = { x: 0, y: 0, z: 0 };

  return {
    group,
    sync() {
      const tick = now() / TICK;
      let nj = 0, np = 0;
      for (const jet of world.aircraft ?? []) {
        if (jet.done || tick < jet.t0 || nj >= MAX) continue;
        jetAt(jet, tick, p);
        dir.set(jet.to.x - jet.from.x, 0, jet.to.z - jet.from.z).normalize();
        side.set(dir.z, 0, -dir.x);
        const k = Math.max(1, pos.set(p.x, p.y, p.z).distanceTo(camera.position) / READ_DIST);
        q.setFromUnitVectors(fwd, dir);
        jets.setMatrixAt(nj++, m4.compose(pos.set(p.x, p.y, p.z), q, scl.setScalar(k)));
        // Two contrails from the wing tips, thickening as they age.
        const flown = (tick - jet.t0) * TICK * Math.hypot(jet.to.x - jet.from.x, jet.to.z - jet.from.z) / ((jet.t1 - jet.t0) * TICK);
        for (let i = 1; i <= TRAIL; i++) {
          const back = i * TRAIL_GAP;
          if (back > flown) break;
          const age = back / TRAIL_GAP, s = k * (1.4 + age * 0.06) * (1 - i / (TRAIL + 4));
          for (const w of [-1, 1]) {
            const x = p.x - dir.x * back + side.x * w * 6 * k, z = p.z - dir.z * back + side.z * w * 6 * k;
            puffs.setMatrixAt(np++, m4.compose(pos.set(x, p.y - 0.5, z), still, scl.setScalar(s)));
          }
        }
      }
      jets.count = nj; puffs.count = np;
      jets.instanceMatrix.needsUpdate = true; puffs.instanceMatrix.needsUpdate = true;
      group.visible = nj > 0;
    },
    reset() { jets.count = puffs.count = 0; },
    dispose() {
      scene.remove(group);
      for (const m of [jets, puffs]) { m.geometry.dispose(); m.material.dispose(); }
    },
  };
}
