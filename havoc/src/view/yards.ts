// Back gardens: draped ground with a style pattern, decor, picket fences and garden hedges.
import * as THREE from 'three/webgpu';
import { sharedInstances } from './instancing.ts';
import { stripWatch, stripMask, drapeWatch } from './strip.ts';
import { drapedMarks } from './groundtex.ts';
import { attribute, color, mix, step, fract, floor, hash, vec3, float, select, smoothstep, mx_noise_float, positionWorld, fwidth } from 'three/tsl';
import { heightAt, normalAt } from '../sim/terrain.ts';
import { YARD_STYLES, bilerp } from '../sim/yards.ts';
import { HALF } from '../sim/grid.ts';
import { decorGeometry, DECOR_KINDS, fenceBay } from '../geom/decor.ts';
import { chamferBox } from '../geom/prims.ts';
import { createRng } from '../sim/rng.ts';
import { toyMaterial } from './materials.ts';
import { PALETTE } from './palette.ts';
import { disposeGeometry } from './internals.ts';
import type { Watched } from './strip.ts';
import type { GroundView } from './groundtex.ts';
import type { Mesh } from '../geom/prims.ts';
import type { Yard } from '../sim/yards.ts';
import type { Terrain } from '../sim/terrain.ts';
import type { NightLight } from './nightlight.ts';
import type { World } from '../sim/world.ts';
import type { Line } from '../sim/layout.ts';

const LIFT = 0.08;

// One prop to place; a missing field takes its neutral value.
interface Item {
  x: number;
  y: number;
  z: number;
  yaw: number;
  s?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  tint?: number;
}

interface Painted extends Mesh {
  col?: ArrayLike<number> | null;
}

function coloured(g: Painted) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(g.pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(g.nrm), 3));
  if (g.col) geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(g.col), 3));
  geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.idx), 1));
  return geo;
}

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[], name: string) {
  const mesh = sharedInstances(geo, mat, items.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  items.forEach((it, i) => {
    e.set(0, it.yaw, 0);
    m.compose(p.set(it.x, it.y, it.z), q.setFromEuler(e), s.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.setScalar(it.tint ?? 1));
  });
  mesh.count = items.length;
  mesh.castShadow = true;
  // Small casters drop out of the shadow pass on low tiers.
  mesh.userData.caster = 'small';
  mesh.receiveShadow = true;
  mesh.name = `yards:${name}`;
  return mesh;
}

// One merged ground mesh: a 1 m grid per yard, draped on the terrain.
function groundGeometry(yards: Yard[], terrain: Terrain) {
  const pos: number[] = [], nrm: number[] = [], uvs: number[] = [], style: number[] = [], half: number[] = [], idx: number[] = [], n = [0, 1, 0];
  for (const y of yards) {
    const nx = Math.max(2, Math.ceil(y.width)), nz = Math.max(2, Math.ceil(y.depth)), base = pos.length / 3;
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        // u runs along the frontage, v back from the road.
        const u = i / nx, v = j / nz, p = bilerp(y.poly, u, v);
        pos.push(p.x, heightAt(terrain, p.x, p.z) + LIFT, p.z);
        normalAt(terrain, p.x, p.z, n);
        nrm.push(n[0], n[1], n[2]);
        uvs.push((u - 0.5) * y.width, (v - 0.5) * y.depth);
        style.push(YARD_STYLES.indexOf(y.style));
        half.push(y.width / 2, y.depth / 2);
      }
    }
    // Plots on either side of a road wind opposite ways; flip so all face up.
    const P = (k: number) => pos.slice((base + k) * 3, (base + k) * 3 + 3);
    const [A, D, B] = [P(0), P(nx + 1), P(1)];
    const up = (D[2] - A[2]) * (B[0] - A[0]) - (D[0] - A[0]) * (B[2] - A[2]) > 0;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = base + j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1;
        if (up) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aLocal', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aStyle', new THREE.Float32BufferAttribute(style, 1));
  geo.setAttribute('aHalf', new THREE.Float32BufferAttribute(half, 2));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setIndex(idx);
  return geo;
}

function groundMaterial(night: NightLight | null, atlas: GroundView | null) {
  const mat = toyMaterial({ roughness: 0.95, aoAttr: false });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  mat.polygonOffsetUnits = -2;
  const L = attribute('aLocal', 'vec2'), st = attribute('aStyle', 'float').round(), H = attribute('aHalf', 'vec2');
  const n = mx_noise_float(vec3(positionWorld.x.mul(0.9), 0, positionWorld.z.mul(0.9)));
  // Stripes fade out before they alias at a distance.
  const sharp = smoothstep(0.9, 0.3, fwidth(L.y));
  const lawn = mix(color('#7FBF55'), color('#93CC66'), step(0.5, fract(L.y.div(1.6))).mul(sharp).add(sharp.oneMinus().mul(0.5)));
  const rowOn = smoothstep(0.25, 0.4, fract(L.y.div(0.9))).mul(smoothstep(0.75, 0.6, fract(L.y.div(0.9)))).mul(sharp);
  const veg = mix(color(PALETTE.soil).mul(n.mul(0.15).add(1)), color('#5E9E46').mul(n.mul(0.3).add(0.9)), rowOn);
  // Flower beds: a seeded colour per 0.8 m cell, round blooms on green.
  const cell = floor(L.mul(1.25));
  const hc = hash(cell.x.add(cell.y.mul(57.3)).add(0.5));
  const bloom = smoothstep(0.42, 0.28, fract(L.mul(1.25)).sub(0.5).length()).mul(step(0.35, hc)).mul(sharp);
  const petal = select(hc.lessThan(0.5), color('#E86FA0'), select(hc.lessThan(0.65), color('#F2C94C'), select(hc.lessThan(0.8), color('#8E6CC9'), color('#F6F2EA'))));
  const flowers = mix(color('#5C9A48'), petal, bloom);
  const gravel = color('#BDB2A0').mul(n.mul(0.2).add(1));
  const wild = mix(color('#6E9C4A'), color('#88B25A'), n.mul(0.5).add(0.5));
  let c = select(st.equal(0), lawn, select(st.equal(1), veg, select(st.equal(2), flowers, select(st.equal(3), gravel, wild))));
  // A darker bed edge frames each yard.
  const e = H.sub(L.abs()), edge = e.x.min(e.y);
  c = c.mul(mix(float(0.82), float(1), smoothstep(0.1, 0.45, edge)));
  c = drapedMarks(c, atlas);
  mat.colorNode = c;
  if (night) mat.emissiveNode = night.light(c, positionWorld.xz.add(HALF).div(2 * HALF));
  return mat;
}

export function createYardView(scene: THREE.Object3D, world: World, { night = null, ground: atlas = null }: { night?: NightLight | null; ground?: GroundView | null } = {}) {
  const { layout, terrain } = world;
  const r = createRng(`yards/${world.seed}`);
  const y = (x: number, z: number) => heightAt(terrain, x, z);
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const mat = () => { const m = toyMaterial({ roughness: 0.85, aoAttr: false }); m.vertexColors = true; mats.push(m); return m; };

  const ground = new THREE.Mesh(groundGeometry(layout.yards, terrain), groundMaterial(night, atlas));
  stripMask(ground.material, atlas);
  const watched: Watched[] = [];
  const add = (mesh: THREE.InstancedMesh, items: Item[]) => { watched.push({ mesh, items }); group.add(mesh); };
  ground.receiveShadow = true;
  mats.push(ground.material);
  group.add(ground);

  for (const kind of DECOR_KINDS) {
    const items = layout.yards.flatMap((yd) => yd.items.filter((d) => d.kind === kind)).map((d) => ({ x: d.x, y: y(d.x, d.z) + 0.02, z: d.z, yaw: d.yaw, s: kind === 'gnome' ? 1.5 * d.s : d.s, tint: 0.9 + 0.2 * d.tone }));
    if (items.length) add(instanced(coloured(decorGeometry(kind)), mat(), items, kind), items);
  }

  // Fences and garden hedges run in bays along each boundary segment.
  const bays = (segs: Line[], step: number) => segs.flatMap((s) => {
    const dx = s.bx - s.ax, dz = s.bz - s.az, len = Math.sqrt(dx * dx + dz * dz), n = Math.max(1, Math.round(len / step));
    return Array.from({ length: n }, (_, k) => {
      const x = s.ax + dx * (k + 0.5) / n, z = s.az + dz * (k + 0.5) / n;
      return { x, y: y(x, z), z, yaw: Math.atan2(dx, dz), len: len / n };
    });
  });
  const fence = bays(layout.fences, 1.2).map((b) => ({ ...b, sz: b.len / 1.2, tint: r.range(0.92, 1.02) }));
  if (fence.length) add(instanced(coloured(fenceBay()), mat(), fence, 'fences'), fence);
  const hedgeGeo = coloured({ ...chamferBox(1, 1, 1, 0.3), col: null });
  hedgeGeo.translate(0, 0.5, 0);
  const hedgeMat = toyMaterial({ color: PALETTE.leafDark, roughness: 0.9, aoAttr: false });
  mats.push(hedgeMat);
  const hedges = bays(layout.yardHedges, 3).map((b) => ({ ...b, sx: 0.85, sy: r.range(1.0, 1.25), sz: b.len + 0.9, tint: r.range(0.9, 1.08) }));
  if (hedges.length) add(instanced(hedgeGeo, hedgeMat, hedges, 'hedges'), hedges);
  const strip = stripWatch(world, watched), drape = drapeWatch(world, ground.geometry);

  scene.add(group);
  return {
    group,
    drawCalls: () => group.children.length,
    sync() { strip(); drape(); },
    reset() { strip.reset(); },
    dispose() {
      scene.remove(group);
      group.traverse(disposeGeometry);
      mats.forEach((m) => m.dispose());
    },
  };
}
