// Road ribbons in one merged mesh; spans over water become bridge decks.
import * as THREE from 'three/webgpu';
import { positionWorld, vec3, mix, color, mx_noise_float, attribute } from 'three/tsl';
import { heightAt } from '../sim/terrain.ts';
import { distToSegment } from '../sim/layout.ts';
import { PALETTE } from './palette.ts';
import { HALF } from '../sim/grid.ts';
import { toyMaterial } from './materials.ts';
import { stripMask, drapeWatch } from './strip.ts';
import { drapedMarks } from './groundtex.ts';
import type { Point } from '../sim/grid.ts';
import type { GroundView } from './groundtex.ts';
import type { NightLight } from './nightlight.ts';
import type { World } from '../sim/world.ts';

const LIFT = 0.15;
const DECK = 1.2;

function densify(pts: Point[], step: number) {
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = 0; k < n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function createRoadView(scene: THREE.Object3D, world: World, { night = null, ground = null }: { night?: NightLight | null; ground?: GroundView | null } = {}) {
  const { terrain, layout } = world;
  const decks = layout.bridges.map((s) => ({ ...s, y: Math.max(heightAt(terrain, s.a.x, s.a.z), heightAt(terrain, s.b.x, s.b.z), 0.5) + DECK }));
  const pos: number[] = [], deck: number[] = [], idx: number[] = [];
  for (const r of layout.roads) {
    const pts = densify(r.pts, 3);
    const base = pos.length / 3;
    pts.forEach((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
      const tx = q.x - o.x, tz = q.z - o.z, len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len, nz = tx / len, half = r.w / 2;
      const span = decks.find((s) => s.road === r.id && distToSegment(s.a.x, s.a.z, s.b.x, s.b.z, p.x, p.z) < 3);
      for (const side of [1, -1]) {
        const x = p.x + nx * half * side, z = p.z + nz * half * side;
        pos.push(x, span ? span.y : heightAt(terrain, x, z) + LIFT, z);
        deck.push(span ? 1 : 0);
      }
      if (i > 0) {
        const a = base + 2 * (i - 1);
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aDeck', new THREE.Float32BufferAttribute(deck, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = toyMaterial({ roughness: 0.9, aoAttr: false });
  mat.side = THREE.DoubleSide;
  const grit = mx_noise_float(vec3(positionWorld.x.mul(0.4), 0, positionWorld.z.mul(0.4))).mul(0.06);
  const albedo = drapedMarks(mix(color(PALETTE.road), color(PALETTE.timber), attribute('aDeck', 'float')).mul(grit.add(1)), ground);
  mat.colorNode = albedo;
  // Lamps stand on the verge, so their pools fall on the road too.
  if (night) mat.emissiveNode = night.light(albedo, positionWorld.xz.add(HALF).div(2 * HALF));
  stripMask(mat, ground);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  // Roads lie flat on the ground, so their shadows show nothing.
  mesh.castShadow = false;
  scene.add(mesh);
  // Bridge decks span the water, so they keep their height.
  const drape = drapeWatch(world, geo, (i) => deck[i] === 1);
  return {
    mesh,
    sync() { drape(); },
    // The next sync follows the restored ground; nothing to clear.
    reset() {},
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
