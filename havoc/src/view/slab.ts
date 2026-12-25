// Cut-away slab sides with soil and rock strata, plus a bottom cap.
import * as THREE from 'three/webgpu';
import { attribute, positionWorld, vec3, float, mix, smoothstep, color, mx_noise_float, mx_worley_noise_float } from 'three/tsl';
import { FINE, HALF } from '../sim/grid.ts';
import { heightAt } from '../sim/terrain.ts';
import { PALETTE } from './palette.ts';
import { toyMaterial } from './materials.ts';
import { disposeGeometry } from './internals.ts';
import type { World } from '../sim/world.ts';

export type Triple = [number, number, number];
// One side of a cut: its line on the map and the way it faces.
export interface Edge {
  at: (s: number) => [number, number];
  normal: Triple;
  // Water faces wind the other way on two sides.
  flip?: boolean;
}

// Deep enough for the drop-off: the seabed reaches about -95 m.
export const BOTTOM = -130;

// Builds one side strip from s0 to s1; the winding is chosen to face `normal`.
export function sideStrip(world: World, edge: Edge, s0 = -HALF, s1 = HALF, step = FINE.cell) {
  const steps = Math.max(1, Math.round((s1 - s0) / step));
  const pos: number[] = [], top: number[] = [], nrm: number[] = [], idx: number[] = [];
  for (let k = 0; k <= steps; k++) {
    const s = s0 + ((s1 - s0) * k) / steps;
    const [x, z] = edge.at(s);
    const y = heightAt(world.terrain, x, z);
    pos.push(x, y, z, x, BOTTOM, z);
    top.push(y, y);
    nrm.push(...edge.normal, ...edge.normal);
  }
  const [ax, ay, az] = pos;
  const [bx, , bz] = pos.slice(6, 9);
  // Triangle (top_k, bottom_k, top_k+1) faces +normal when this sign is positive.
  // e1 = down the side, e2 = along the edge; their cross product is the face normal.
  const e1y = BOTTOM - ay, e2x = bx - ax, e2z = bz - az;
  const facing = e1y * e2z * edge.normal[0] - e1y * e2x * edge.normal[2];
  for (let k = 0; k < steps; k++) {
    const a = 2 * k, c = a + 1, b = a + 2, d = a + 3;
    if (facing > 0) idx.push(a, c, b, b, c, d);
    else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1));
  g.setIndex(idx);
  return g;
}

export function strataMaterial() {
  const mat = toyMaterial({ roughness: 1, aoAttr: false });
  const topY = attribute('aTop', 'float');
  const wp = positionWorld;
  const wobble = mx_noise_float(vec3(wp.x.mul(0.03), wp.y.mul(0.06), wp.z.mul(0.03))).mul(1.6);
  const depth = topY.sub(wp.y).add(wobble);
  const grass = color(PALETTE.grass);
  const soil = color(PALETTE.soil);
  const clay = mix(color(PALETTE.soil), color(PALETTE.rock), 0.45);
  const rock = color(PALETTE.rock);
  let c = mix(grass, soil, smoothstep(0.6, 1.1, depth));
  c = mix(c, clay, smoothstep(6, 8, depth));
  c = mix(c, rock, smoothstep(22, 26, depth));
  // Underwater sides show sand over rock.
  c = mix(c, mix(color(PALETTE.sand), rock, smoothstep(1, 5, depth)), smoothstep(0.5, -0.5, topY));
  const bands = mx_noise_float(vec3(wp.x.mul(0.01), wp.y.mul(0.5), wp.z.mul(0.01))).mul(0.06);
  const pebbles = smoothstep(0.08, 0.02, mx_worley_noise_float(wp.mul(0.35))).mul(0.18);
  mat.colorNode = c.mul(float(1).add(bands).sub(pebbles));
  return mat;
}

export function createSlabView(scene: THREE.Object3D, world: World) {
  const edges: Edge[] = [
    { at: (s: number) => [s, -HALF], normal: [0, 0, -1] },
    { at: (s: number) => [s, HALF], normal: [0, 0, 1] },
    { at: (s: number) => [-HALF, s], normal: [-1, 0, 0] },
    { at: (s: number) => [HALF, s], normal: [1, 0, 0] },
  ];
  const mat = strataMaterial();
  // The cut-away is the display base, not landscape, so haze skips it.
  mat.fog = false;
  const group = new THREE.Group();
  for (const e of edges) {
    const m = new THREE.Mesh(sideStrip(world, e), mat);
    m.receiveShadow = true;
    group.add(m);
  }
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 2 * HALF), toyMaterial({ color: PALETTE.soil, roughness: 1, aoAttr: false }));
  cap.material.fog = false;
  cap.rotation.x = Math.PI / 2;
  cap.position.y = BOTTOM;
  group.add(cap);
  scene.add(group);
  return {
    group,
    // The Edge setting hides the walls when the border fades out.
    walls: group,
    sync() {},
    reset() {},
    dispose() {
      scene.remove(group);
      group.traverse(disposeGeometry);
      mat.dispose();
      cap.material.dispose();
    },
  };
}
