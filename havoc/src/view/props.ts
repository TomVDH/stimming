// Instanced props that do not fracture in W0: hedges, stone walls, street lamps, hay bales, crates.
import * as THREE from 'three/webgpu';
import { sharedInstances } from './instancing.ts';
import { stripWatch } from './strip.ts';
import { color } from 'three/tsl';
import { chamferBox, cylinder } from '../geom/prims.ts';
import { heightAt } from '../sim/terrain.ts';
import { createRng } from '../sim/rng.ts';
import { PALETTE } from './palette.ts';
import { toyMaterial } from './materials.ts';
import { knobs } from './knobs.ts';
import { disposeGeometry } from './internals.ts';
import type { Watched } from './strip.ts';
import type { Mesh } from '../geom/prims.ts';
import type { Line } from '../sim/layout.ts';
import type { World } from '../sim/world.ts';
import type { Sky } from './sky.ts';

// One prop to place; a missing field takes its neutral value.
interface Item {
  x: number;
  y: number;
  z: number;
  yaw?: number;
  rx?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  color: keyof typeof PALETTE;
  tint?: number;
}

function toGeometry(g: Mesh, lift = 0) {
  const geo = new THREE.BufferGeometry();
  const pos = Float32Array.from(g.pos);
  // Lift moves the pivot to the base, so scale grows upward.
  for (let i = 1; i < pos.length; i += 3) pos[i] += lift;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(g.nrm), 3));
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.idx), 1));
  return geo;
}

// One instanced mesh from a list of {x, y, z, yaw, sx, sy, sz, tint}.
function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[], name: string) {
  const mesh = sharedInstances(geo, mat, items.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const c = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rx ?? 0, it.yaw ?? 0, it.rz ?? 0);
    m.compose(p.set(it.x, it.y, it.z), q.setFromEuler(e), s.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(PALETTE[it.color]).multiplyScalar(it.tint ?? 1));
  });
  mesh.count = items.length;
  mesh.castShadow = true;
  // Small casters drop out of the shadow pass on low tiers.
  mesh.userData.caster = 'small';
  mesh.receiveShadow = true;
  mesh.name = `props:${name}`;
  return mesh;
}

// Splits a segment into chunks of about `step` metres.
function chunks(seg: Line, step: number) {
  const dx = seg.bx - seg.ax, dz = seg.bz - seg.az, len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / step));
  return Array.from({ length: n }, (_, k) => ({
    x: seg.ax + dx * (k + 0.5) / n, z: seg.az + dz * (k + 0.5) / n, yaw: Math.atan2(dx, dz), len: len / n,
  }));
}

export function createPropsView(scene: THREE.Object3D, world: World, { sky }: { sky: Sky | null }) {
  const { layout, terrain } = world;
  const r = createRng(`props/${world.seed}`);
  const y = (x: number, z: number) => heightAt(terrain, x, z);
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const mat = () => { const m = toyMaterial({ roughness: 0.9, aoAttr: false }); mats.push(m); return m; };
  const watched: Watched[] = [];
  const add = (mesh: THREE.InstancedMesh, items: Item[]) => { watched.push({ mesh, items }); group.add(mesh); };

  const hedges: Item[] = layout.hedges.flatMap((s) => chunks(s, 5)).map((c) => ({
    x: c.x, y: y(c.x, c.z), z: c.z, yaw: c.yaw, sx: 1.5, sy: r.range(1.4, 2.0), sz: c.len + 0.6, color: 'leafDark', tint: r.range(0.85, 1.1),
  }));
  add(instanced(toGeometry(chamferBox(1, 1, 1, 0.32), 0.5), mat(), hedges, 'hedges'), hedges);

  const walls: Item[] = layout.walls.flatMap((s) => chunks(s, 4)).map((c) => ({
    x: c.x, y: y(c.x, c.z), z: c.z, yaw: c.yaw, sx: 0.7, sy: 1.0, sz: c.len + 0.2, color: 'stone', tint: r.range(0.85, 1.05),
  }));
  add(instanced(toGeometry(chamferBox(1, 1, 1, 0.12), 0.5), mat(), walls, 'walls'), walls);

  const lampItems: Item[] = layout.lamps.map((l) => ({ x: l.x, y: y(l.x, l.z), z: l.z, color: 'timber' }));
  add(instanced(toGeometry(cylinder(0.08, 3.6, 8), 1.8), mat(), lampItems, 'lampPosts'), lampItems);
  const headMat = mat();
  // Lamp heads glow cool white after dusk.
  headMat.emissiveNode = color('#E2ECFF').mul(sky ? sky.uNight : 0).mul(3).mul(knobs.lampGlow);
  add(instanced(toGeometry(chamferBox(0.5, 0.5, 0.5, 0.1), 3.6), headMat, lampItems.map((l) => ({ ...l, color: 'wallCream' })), 'lampHeads'), lampItems);

  const bales: Item[] = [];
  for (const b of layout.buildings.filter((x) => x.kind === 'barn')) {
    for (let k = 0; k < 6; k++) {
      const x = b.x + Math.cos(b.yaw) * (b.w / 2 + 4) + r.range(-3, 3), z = b.z - Math.sin(b.yaw) * (b.w / 2 + 4) + r.range(-6, 6);
      bales.push({ x, y: y(x, z) + 0.8, z, yaw: r.range(0, Math.PI), rz: Math.PI / 2, color: 'wheat', tint: r.range(0.9, 1.05) });
    }
  }
  add(instanced(toGeometry(cylinder(0.8, 1.3, 14)), mat(), bales, 'bales'), bales);

  const crates: Item[] = layout.market.stalls.flatMap((s) => [0, 1].map((k) => {
    const x = s.x + Math.sin(s.yaw + 1.6 + k) * 2.4, z = s.z + Math.cos(s.yaw + 1.6 + k) * 2.4;
    return { x, y: y(x, z), z, yaw: r.range(0, Math.PI), sx: 0.7, sy: 0.6, sz: 0.7, color: 'timber' };
  }));
  add(instanced(toGeometry(chamferBox(1, 1, 1, 0.08), 0.5), mat(), crates, 'crates'), crates);
  const strip = stripWatch(world, watched);

  scene.add(group);
  return {
    group,
    drawCalls: () => group.children.length,
    sync() { strip(); },
    reset() { strip.reset(); },
    dispose() {
      scene.remove(group);
      group.traverse(disposeGeometry);
      mats.forEach((m) => m.dispose());
    },
  };
}
