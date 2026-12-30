// One merged mesh per structure kind. A part-state texture hides detached parts and lights windows.
import * as THREE from 'three/webgpu';
import { attribute, textureLoad, texture, ivec2, int, positionLocal, vec3, select, color, float, cross, dot, sin, cos } from 'three/tsl';
import { uSimTime } from './simtime.ts';
import { swellNode } from './swell.ts';
import { knobs } from './knobs.ts';
import { depthAt } from '../sim/water.ts';
import { waveShare } from './aqua/waveshare.ts';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
import { buildPlanGeometry } from '../geom/structure.ts';
import { toyMaterial } from './materials.ts';
import { disposeGeometry } from './internals.ts';
import type { ColorMesh } from '../geom/structure.ts';
import type { V3 } from './tsl.ts';
import type { Placed, Structures } from '../sim/structures.ts';
import type { Point } from '../sim/grid.ts';
import type { World } from '../sim/world.ts';
import type { Sky } from './sky.ts';
import type { WaterView } from './water.ts';

const TEX_W = 64;

// One structure's baked mesh with its hull origin and boat number.
interface Hull extends ColorMesh {
  org: [number, number, number, number];
  boat: number;
}

function partTexture(S: Structures) {
  const rows = Math.max(1, Math.ceil(S.parts.count / TEX_W));
  const data = new Uint8Array(TEX_W * rows * 4);
  const tex = new THREE.DataTexture(data, TEX_W, rows, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return { tex, data };
}

function writeParts(S: Structures, data: Uint8Array) {
  let k = 0;
  S.plans.forEach((plan) => {
    for (const p of plan.parts) {
      data[k * 4] = S.parts.attached[k] ? 255 : 0;
      data[k * 4 + 2] = p.glow ? 255 : 0;
      data[k * 4 + 3] = p.spin ? 255 : 0;
      k++;
    }
  });
}

// The boats' wave lift on the Aqua sea: one texel per boat, R height, G and B slope.
function boatLift(boats: Point[]) {
  const data = new Float32Array(Math.max(1, boats.length) * 4);
  const tex = new THREE.DataTexture(data, Math.max(1, boats.length), 1, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return { tex, data };
}
// Half the span of the slope taps, in metres.
const TILT = 2;
// Aqua swell share at a depth; toywater.js shades the sea by the same pair.
export { waveShare };

// Writes each boat's wave height and slope from heightAt(x, z, k).
// k is the swell share at the boat's live depth, so the boat rides the drawn sea.
// It runs every frame, so it allocates nothing.
export function writeBoatLift(boats: Point[], heightAt: (x: number, z: number, k: number) => number, depthOf: (x: number, z: number) => number, data: Float32Array) {
  for (let i = 0; i < boats.length; i++) {
    const b = boats[i], k = waveShare(depthOf(b.x, b.z));
    data[i * 4] = heightAt(b.x, b.z, k);
    data[i * 4 + 1] = (heightAt(b.x + TILT, b.z, k) - heightAt(b.x - TILT, b.z, k)) / (2 * TILT);
    data[i * 4 + 2] = (heightAt(b.x, b.z + TILT, k) - heightAt(b.x, b.z - TILT, k)) / (2 * TILT);
  }
  return data;
}

// `keep(i)` picks which structures draw; the bench keeps a few.
// water is the water view; an Aqua one carries the wave source, and the boats ride it.
export function createStructureView(scene: THREE.Object3D, world: World, { sky, keep = () => true, water = null }: { sky: Sky | null; keep?: (i: number) => boolean; water?: WaterView | null }) {
  const waves = water?.waves ?? null;
  const boats: Placed[] = [];
  const S = world.structures;
  const { tex, data } = partTexture(S);
  writeParts(S, data);
  tex.needsUpdate = true;

  const byKind = new Map<string, Hull[]>();
  S.list.forEach((s, i) => {
    if (!keep(i)) return;
    const g = buildPlanGeometry(S.plans[i], S.partStart[i]);
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    // Bake the instance transform: rotate by yaw, then move into place.
    for (let v = 0; v < g.pos.length / 3; v++) {
      const x = g.pos[v * 3], z = g.pos[v * 3 + 2];
      g.pos[v * 3] = s.x + x * c + z * sn;
      g.pos[v * 3 + 1] += s.y;
      g.pos[v * 3 + 2] = s.z - x * sn + z * c;
      const nx = g.nrm[v * 3], nz = g.nrm[v * 3 + 2];
      g.nrm[v * 3] = nx * c + nz * sn;
      g.nrm[v * 3 + 2] = -nx * sn + nz * c;
    }
    // The fourth value is the swell share at this depth, as in swell.js.
    const org: Hull['org'] = [s.x, s.y, s.z, smooth(0.4, 5, depthAt(world.fluid, s.x, s.z))];
    // Each hull keeps its boat number for the Aqua lift texture.
    const boat = s.kind === 'boat' ? boats.push(s) - 1 : 0;
    const list = byKind.get(s.kind) ?? [];
    list.push({ ...g, org, boat });
    byKind.set(s.kind, list);
  });

  const part = attribute('aPart', 'float');
  const pid = int(part.add(0.5));
  const state = textureLoad(tex, ivec2(pid.mod(TEX_W), pid.div(TEX_W)));
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const lift = waves ? boatLift(boats) : null;
  // Built once, so the per-frame lift allocates nothing.
  const depthOf = (x: number, z: number) => depthAt(world.fluid, x, z);
  for (const [kind, list] of byKind) {
    const nv = list.reduce((n, g) => n + g.pos.length / 3, 0);
    const ni = list.reduce((n, g) => n + g.idx.length, 0);
    const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    const ao = new Float32Array(nv), parts = new Float32Array(nv), idx = new Uint32Array(ni);
    let v = 0, i = 0;
    for (const g of list) {
      pos.set(g.pos, v * 3); nrm.set(g.nrm, v * 3); col.set(g.col, v * 3); ao.set(g.ao, v); parts.set(g.part, v);
      for (let k = 0; k < g.idx.length; k++) idx[i + k] = g.idx[k] + v;
      v += g.pos.length / 3;
      i += g.idx.length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aAO', new THREE.BufferAttribute(ao, 1));
    geo.setAttribute('aPart', new THREE.BufferAttribute(parts, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const floats = kind === 'boat';
    if (floats) {
      // Each vertex knows its hull origin, so the whole boat bobs as one.
      const org = new Float32Array(nv * 4);
      let o = 0;
      for (const g of list) for (let k = 0; k < g.pos.length / 3; k++, o++) org.set(g.org, o * 4);
      geo.setAttribute('aOrigin', new THREE.BufferAttribute(org, 4));
      if (lift) {
        const ids = new Float32Array(nv);
        let q = 0;
        for (const g of list) for (let k = 0; k < g.pos.length / 3; k++, q++) ids[q] = g.boat;
        geo.setAttribute('aBoat', new THREE.BufferAttribute(ids, 1));
      }
    }
    geo.computeBoundingSphere();
    const mat = toyMaterial({ roughness: 0.75 });
    mat.vertexColors = true;
    // Detached parts collapse far below the slab.
    let placed: V3 = positionLocal;
    const mill = kind === 'windmill' ? S.list.findIndex((x) => x.kind === 'windmill') : -1;
    const sails = mill >= 0 ? S.plans[mill].parts.find((p) => p.spin) : undefined;
    if (sails) {
      // Sails turn about the hub axis (Rodrigues rotation) on sim time.
      const m = S.list[mill];
      const c = Math.cos(m.yaw), sn = Math.sin(m.yaw), [px, py, pz] = sails.pos;
      const hub = vec3(m.x + px * c + pz * sn, m.y + py, m.z - px * sn + pz * c);
      const k = vec3(sn, 0, c);
      const a = uSimTime.mul(0.6), p = positionLocal.sub(hub);
      const turned = hub.add(p.mul(cos(a))).add(cross(k, p).mul(sin(a))).add(k.mul(dot(k, p)).mul(float(1).sub(cos(a))));
      placed = select(state.w.greaterThan(0.5), turned, positionLocal);
    }
    if (floats && lift) {
      // On the Aqua sea the boats ride the drawn waves, read back from the GPU.
      const org = attribute('aOrigin', 'vec4');
      const L = textureLoad(texture(lift.tex), ivec2(int(attribute('aBoat', 'float').add(0.5)), int(0)));
      const off = positionLocal.sub(org.xyz);
      placed = positionLocal.add(vec3(0, L.x.add(L.y.mul(off.x)).add(L.z.mul(off.z)), 0));
    } else if (floats) {
      // Moored boats heave with the swell and tilt to its slope.
      const org = attribute('aOrigin', 'vec4');
      const sw = swellNode(org.x, org.z);
      const off = positionLocal.sub(org.xyz);
      const rise = sw.h.add(sw.gx.mul(off.x)).add(sw.gz.mul(off.z)).mul(org.w);
      placed = positionLocal.add(vec3(0, rise, 0));
    }
    mat.positionNode = select(state.x.greaterThan(0.5), placed, vec3(0, -10000, 0));
    mat.emissiveNode = color('#FFA24D').mul(state.z).mul(sky ? sky.uNight : float(0)).mul(2.2).mul(knobs.windowGlow);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `structures:${kind}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    mats.push(mat);
  }
  scene.add(group);

  return {
    group,
    drawCalls: () => group.children.length,
    // Reset reattached the parts; write their state again.
    reset() { S.dirty = true; },
    sync() {
      if (lift && waves && boats.length) {
        writeBoatLift(boats, waves.heightAt, depthOf, lift.data);
        lift.tex.needsUpdate = true;
      }
      if (!S.dirty) return;
      writeParts(S, data);
      tex.needsUpdate = true;
      S.dirty = false;
    },
    dispose() {
      scene.remove(group);
      group.traverse(disposeGeometry);
      mats.forEach((m) => m.dispose());
      tex.dispose();
      lift?.tex.dispose();
    },
  };
}

export type StructureView = ReturnType<typeof createStructureView>;
