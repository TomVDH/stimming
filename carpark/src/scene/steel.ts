// The surfaces and the part builder: paint, bare steel, boxes and welds.
// Each welded part list is one mesh. Its points are world metres.
import * as THREE from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeSurfaces } from '../../../shared/surfaces.js';
import { G, type N, T } from '../gpu.ts';
import { renderer } from '../setup.ts';
import { shines } from './env.ts';
import { scene } from './world.ts';

/** The steel's look; the Dev sheet (?dev) edits it. */
export const STEEL = { chips: 0.45, shine: 0.2, light: 1 };
const PAINT = new THREE.Color(0x5f6b68);

const S = makeSurfaces(G, T, renderer);
const uChips = T.uniform(STEEL.chips);
/** A surface at a point: p in metres, n the part's own normal, color the material's colour. A normal in the answer bends the light. */
export type Surface = (at: { p: N; n: N; color: N }) => { color: N; roughness: N; normal?: N };
// uv holds each part's own shift, so no two parts show the same rust. Each instance adds one.
const at = {
  p: T.varying(T.positionGeometry.add(T.uv().xyx).add(T.vec3(0.618, 0, 0.367).mul(T.float(T.instanceIndex)))),
  n: T.normalWorldGeometry, color: T.materialColor,
};
/** Puts a shared surface on a standard material. */
export function skin(m: MeshStandardNodeMaterial, surface: Surface) {
  const s = surface(at);
  m.colorNode = s.color;
  m.roughnessNode = s.roughness;
  m.normalNode = s.normal ? s.normal.transformDirection(T.cameraViewMatrix) : null;
  return m;
}
/** Gloss paint that chips to rust. */
export const enamel = (chips: N): Surface => a => S.paintedMetal({ ...a, chips });
export const coat = enamel(uChips);
/** Satin steel in the material's colour. */
export const steel: Surface = a => { const s = S.satinSteel(a); return { color: s.color.mul(a.color), roughness: s.roughness }; };
/** Concrete: a coat over raw grey, which is a share of the coat's colour. */
export const concrete = (raw: number, relief: number, wear: N): Surface => a => S.paintedConcrete({ ...a, raw: a.color.mul(raw), relief, wear });
/** Takes the gloss off a surface. */
export const matt = (surface: Surface): Surface => a => { const s = surface(a); return { ...s, roughness: T.mix(s.roughness, 1, 0.75) }; };

const dressed: MeshStandardNodeMaterial[] = [];
/** Puts a steel surface on a material that mirrors the room. */
export function dress(m: MeshStandardNodeMaterial, surface: Surface) {
  shines(m, STEEL.shine);
  dressed.push(m);
  return skin(m, surface);
}
export const painted = dress(new MeshStandardNodeMaterial({ color: PAINT }), coat);
/** Bare steel, with its marks along x. */
export const bare = dress(new MeshStandardNodeMaterial({ metalness: 1 }), a => { const s = S.satinSteel({ p: a.p.yxz, n: a.n.yxz }); return { color: s.color, roughness: s.roughness }; });

export function setSteel(k: keyof typeof STEEL, v: number) {
  STEEL[k] = v;
  uChips.value = STEEL.chips;
  painted.color.copy(PAINT).multiplyScalar(STEEL.light);
  for (const m of dressed) m.envMapIntensity = STEEL.shine;
}

/** Adds a box to a part list, in world metres. */
export const box = (list: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, tilt = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (tilt) g.rotateZ(tilt);
  const n = list.length, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, n * 0.618 % 2.4, n * 0.367 % 2.4);
  list.push(g.translate(x, y, z));
};

/** Takes faces off the last box: their numbers count +x, -x, +y, -y, +z, -z. */
export function open(list: THREE.BufferGeometry[], ...faces: number[]) {
  const g = list[list.length - 1], i = Array.from(g.index!.array);
  g.setIndex(i.filter((_, k) => !faces.includes(Math.floor(k / 6))));
}

/** A plan becomes a block between two heights. The plan's y is -z. */
export function rise(points: THREE.Vector2[], low: number, high: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: high - low, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low, 0);
  // The surface shader reads uv as a shift, and these blocks have none.
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.uv.count * 2), 2));
  return g;
}

/** Welds a part list into one mesh, and adds it to the scene or to a group. */
export function weld(list: THREE.BufferGeometry[], m: THREE.Material, into: THREE.Object3D = scene) {
  // A merge needs an index in every part or in none.
  const mixed = list.some(g => g.index) && list.some(g => !g.index);
  const o = new THREE.Mesh(mergeGeometries(mixed ? list.map(g => (g.index ? g.toNonIndexed() : g)) : list), m);
  for (const g of list) g.dispose();
  into.add(o);
  return o;
}
