// Small parts for the set: materials, boxes, windows, signs and light panels.
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NoBlending, RectAreaLight, Uint8BufferAttribute, type Material, type Object3D, type SpotLight } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ok } from '../color.ts';
import { iceEdge } from './ice.ts';

export const matte = (L: number, C: number, h: number, roughness = 0.9) =>
  new MeshStandardMaterial({ color: ok(L, C, h), roughness, metalness: 0 });

/** A surface that gives its own light. k lifts it over white. */
export const glow = (L: number, C: number, h: number, k = 1) => {
  const color: Color = ok(L, C, h).multiplyScalar(k);
  return new MeshBasicMaterial({ color });
};

export const M = {
  grey: matte(0.5, 0.012, 250),
  stone: matte(0.5, 0.015, 80), iron: matte(0.17, 0.01, 260, 0.6), snow: matte(0.93, 0.008, 250), frame: matte(0.62, 0.012, 90),
  paint: matte(0.34, 0.11, 27, 0.7), green: matte(0.36, 0.05, 160, 0.7), trim: matte(0.55, 0.012, 90, 0.5), wall: matte(0.9, 0.015, 100),
  floor: matte(0.66, 0.02, 85, 0.5), wood: matte(0.42, 0.05, 60), black: matte(0.14, 0.01, 260, 0.5), white: matte(0.85, 0.008, 90),
  coat: matte(0.27, 0.03, 260), tyre: matte(0.15, 0.005, 260),
  steel: matte(0.5, 0.006, 250, 0.55), bark: matte(0.27, 0.014, 60), hydrant: matte(0.46, 0.17, 28, 0.5), flag: matte(0.72, 0.18, 50, 0.6),
  // A dark pane still shows a little sky.
  dark: glow(0.3, 0.02, 265, 0.25), warm: glow(0.72, 0.1, 75, 0.55), dim: glow(0.5, 0.07, 60, 0.3), tv: glow(0.6, 0.07, 240, 0.35),
  fridge: glow(0.93, 0.03, 225, 1.5), tube: glow(0.97, 0.02, 160, 2.6), lamp: glow(0.86, 0.11, 70, 3),
};
export const PACKS = [matte(0.6, 0.19, 28), matte(0.8, 0.15, 90), matte(0.55, 0.12, 150), matte(0.5, 0.14, 255), matte(0.86, 0.03, 90), matte(0.68, 0.17, 50)];

/** Puts a mesh in a group at a place. */
export function put(g: Object3D, geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.receiveShadow = !(mat instanceof MeshBasicMaterial);
  m.castShadow = m.receiveShadow && !mat.transparent;
  g.add(m);
  return m;
}

/** Merges the still meshes of a group by material: one draw call each. */
export function bake(root: Group): Group {
  root.updateMatrixWorld(true);
  const sets = new Map<Material, BufferGeometry[]>(), old: Mesh[] = [];
  root.traverse(o => {
    const m = o as Mesh;
    if (!m.isMesh || m.userData.keep) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    const mat = m.material as Material, list = sets.get(mat) ?? [];
    list.push(g.applyMatrix4(m.matrixWorld));
    sets.set(mat, list);
    old.push(m);
  });
  for (const m of old) { m.removeFromParent(); m.geometry.dispose(); }
  for (const [mat, list] of sets) put(root, mergeGeometries(list), mat);
  return root;
}

export type Span = [number, number];
/** A box from its spans in x, y and z. */
export const box = (to: Object3D, mat: Material, [x0, x1]: Span, [y0, y1]: Span, [z0, z1]: Span): Mesh =>
  put(to, new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

/** The same sheet, turned to face the other way. The fog's depth pass draws front faces only. */
export function flipped(from: BufferGeometry): BufferGeometry {
  const g = from.index ? from.toNonIndexed() : from.clone(), n = g.attributes.normal;
  for (const a of Object.values(g.attributes)) {
    const w = a.itemSize;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < w; k++) {
      const b = (i + 1) * w + k, c = (i + 2) * w + k, v = a.array[b];
      a.array[b] = a.array[c]; a.array[c] = v;
    }
  }
  for (let i = 0; i < n.array.length; i++) n.array[i] *= -1;
  return g;
}

/** Keeps a mesh out of the merge: its state changes on its own. */
export const live = (m: Mesh): Mesh => { m.userData.keep = true; return m; };

/** A window: the frame, the pane, snow on the sill. */
export function win(g: Group, x: number, y: number, w: number, h: number, pane: Material = M.dark) {
  box(g, M.frame, [x - w / 2 - 0.08, x + w / 2 + 0.08], [y - 0.08, y + h + 0.08], [-0.05, 0.04]);
  box(g, pane, [x - w / 2, x + w / 2], [y, y + h], [0.02, 0.05]);
  box(g, M.frame, [x - w / 2, x + w / 2], [y + h / 2 - 0.03, y + h / 2 + 0.03], [0.04, 0.08]);
  box(g, M.stone, [x - w / 2 - 0.14, x + w / 2 + 0.14], [y - 0.2, y - 0.08], [0, 0.14]);
  box(g, M.snow, [x - w / 2 - 0.12, x + w / 2 + 0.12], [y - 0.08, y - 0.02], [0.04, 0.13]);
}
// One ice material lets bake merge every edge on both streets.
const ice = new MeshPhysicalMaterial({
  color: ok(0.82, 0.019, 225), roughness: 0.14, ior: 1.31, clearcoat: 0.48,
  clearcoatRoughness: 0.09, transparent: true, vertexColors: true, depthWrite: false,
});

/** Gives the car paint and the lamps the ice's shader. White corners change no colour, and an opaque part needs no blending. */
export function icePaint(scene: Object3D): void {
  scene.traverse(o => {
    const m = o as Mesh, mat = m.material as MeshPhysicalMaterial;
    if (!m.isMesh || !mat.isMeshPhysicalMaterial || 'isNodeMaterial' in mat || mat === ice) return;
    const n = m.geometry.attributes.position.count;
    if (!m.geometry.attributes.color) m.geometry.setAttribute('color', new Uint8BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true));
    mat.vertexColors = true;
    mat.blending = NoBlending;
    mat.needsUpdate = true;
  });
}

export function icicles(g: Group, x0: number, x1: number, y: number, z: number) {
  const { positions, indices, colors } = iceEdge(x0, x1, y, z);
  if (!indices.length) return;
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  put(g, geo, ice);
}

/** A broad soft light that shines the way its parent's +z runs, tipped down. */
export function panel(g: Group, color: Color, k: number, w: number, h: number, x: number, y: number, z: number, down = 0.3) {
  const l = new RectAreaLight(color, k, w, h);
  l.position.set(x, y, z);
  // The light shines along its own -z.
  l.rotation.set(0, Math.PI, 0);
  l.rotateX(-down);
  g.add(l);
  return l;
}

/** Gives a spot light its shadow. */
export function shade(l: SpotLight, radius = 4) {
  l.castShadow = true;
  l.shadow.mapSize.set(1024, 1024);
  l.shadow.camera.near = 0.3;
  l.shadow.bias = -0.0005;
  l.shadow.normalBias = 0.03;
  l.shadow.radius = radius;
}
