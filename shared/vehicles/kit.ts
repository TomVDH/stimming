// The vehicle kit: parts with a paint, a finish and lamps, as one body mesh and one glass mesh a model.
// WebGL2, three.js 0.170 to 0.187: the materials patch MeshStandardMaterial.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Path, RGBADepthPacking, Shape, ShapeGeometry, Vector3 } from 'three';
import type { Material, Matrix4, Object3D, Texture } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Keep } from './car.js';
import type { Boxes } from './trace.js';
import { ROLL_Y } from './springs.js';
import type { Sway } from './springs.js';
import type { SurfacesGL } from '../surfaces-gl.js';
import { COAT, marine } from './marine.js';
import type { Marine } from './marine.js';

/** A paint. lit is its own light from the lamps inside. lamp: 1 always on, 2 white at the front, 3 red at the rear.
 * skin is a surface of marine.ts, for a body that has them. */
export interface Finish { color: Color; rough: number; metal: number; lit: number; lamp: number; skin?: number }
export const finish = (hex: number, rough: number, metal = 0, lit = 0, lamp = 0): Finish => ({ color: new Color(hex), rough, metal, lit, lamp });

// Patches lie on a face, under the body or inside it, so they cast no shadow of their own.
let body: BufferGeometry[] = [], patches: BufferGeometry[] = [], panes: BufferGeometry[] = [];
const fill = (g: BufferGeometry, name: string, v: number[]) => {
  const n = g.attributes.position.count, a = new Float32Array(n * v.length);
  for (let i = 0; i < n; i++) a.set(v, i * v.length);
  g.setAttribute(name, new Float32BufferAttribute(a, v.length));
};
/** A door leaf: its way, then the x and the half width of its hinge. Way 1 or -1 slides along x; 2 or -2 swings in. */
export type Leaf = [way: number, x: number, z: number];
// A part with a half width under 0 rides on the wheels, under the springs.
const FIXED: Leaf = [0, 0, 0], ROAD: Leaf = [0, 0, -1];
let within = false, low = false, skinned = false;
/** The parts that build() adds cast no shadow. The body over them casts it. */
export function under(build: () => void) {
  within = true;
  build();
  within = false;
}
/** The parts that build() adds stay on the road when the body leans. */
export function onRoad(build: () => void) {
  low = true;
  build();
  low = false;
}
/** Adds a part. What the lamps inside light casts no shadow either. */
export function part(g: BufferGeometry, f: Finish, leaf = low ? ROAD : FIXED) {
  const p = g.index ? g.toNonIndexed() : g;
  p.deleteAttribute('uv');
  fill(p, 'color', f.color.toArray());
  fill(p, 'aFin', [f.rough, f.metal, f.lit, f.lamp]);
  fill(p, 'aLeaf', leaf);
  if (skinned) fill(p, 'aSkin', [f.skin ?? 0]);
  (within || f.lit || g.userData.patch ? patches : body).push(p);
}
/** Adds a pane of glass. */
export function pane(g: BufferGeometry, leaf = FIXED) {
  const p = g.index ? g.toNonIndexed() : g;
  p.deleteAttribute('uv');
  fill(p, 'aLeaf', leaf);
  panes.push(p);
}
/** A box from one corner to the other. */
export const box = (f: Finish, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  part(new BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), f);

/** An outline with round corners, from one corner to the other. */
export function round<T extends Path>(p: T, x0: number, x1: number, y0: number, y1: number, r: number): T {
  p.moveTo(x0 + r, y0);
  p.lineTo(x1 - r, y0).absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  p.lineTo(x1, y1 - r).absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  p.lineTo(x0 + r, y1).absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(x0, y0 + r).absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return p;
}
// A round corner has twice this many edges.
const CORNER = 2;
/** A flat outline in x and y, pushed from z to z + d. */
export const push = (s: Shape, z: number, d: number, fine = CORNER) => new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: fine }).translate(0, 0, z);
/** A pane in the plane at z. It faces +z, or -z for a negative z. */
export function flat(s: Shape, z: number) {
  const g = new ShapeGeometry(s, CORNER);
  if (z < 0) turnOver(g);
  return g.translate(0, 0, z);
}
/** Turns each face the other way. */
export function turnOver(g: BufferGeometry) {
  const i = g.index!, a = i.array;
  for (let k = 0; k < i.count; k += 3) { const t = a[k]; a[k] = a[k + 1]; a[k + 1] = t; }
  g.computeVertexNormals();
  return g;
}
/** A smooth skin over a grid of points. out points away from it at its middle. */
export function skin(rows: number, cols: number, at: (r: number, c: number) => [number, number, number], out: Vector3): BufferGeometry {
  const g = new BufferGeometry(), pos: number[] = [], index: number[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) pos.push(...at(r, c));
  const w = cols + 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) index.push(r * w + c, r * w + c + 1, (r + 1) * w + c, r * w + c + 1, (r + 1) * w + c + 1, (r + 1) * w + c);
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const n = g.attributes.normal as BufferAttribute, sum = new Vector3(), v = new Vector3();
  for (let i = 0; i < n.count; i++) sum.add(v.fromBufferAttribute(n, i));
  return sum.dot(out) < 0 ? turnOver(g) : g;
}
/** A patch with round corners on a curved face. on maps a flat point to the face. */
export function patch(x0: number, x1: number, y0: number, y1: number, r: number, on: (a: number, y: number) => [number, number, number], out: Vector3) {
  // A small patch follows the curve with fewer points.
  const small = Math.max(x1 - x0, y1 - y0) < 0.5, RINGS = small ? 1 : 4, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const line = round(new Path(), x0, x1, y0, y1, r).getSpacedPoints(small ? 24 : 48);
  const g = skin(RINGS, line.length - 1, (k, i) => on(mx + (line[i].x - mx) * k / RINGS, my + (line[i].y - my) * k / RINGS), out);
  g.userData.patch = true;
  return g;
}

// aSway holds the body's height, pitch and roll on its springs.
// aState holds the doors at +z and at -z, 0 shut to 1 open, then 1 for the car that leads.
// A sliding leaf comes out first, then it goes along the side.
const MOVE = `#include <begin_vertex>
if (abs(aLeaf.x) > 1.5) {
  vec3 hinge = vec3(aLeaf.y, 0.0, aLeaf.z * sign(position.z));
  transformed = hinge + swing(transformed - hinge);
} else if (aLeaf.x != 0.0) {
  transformed.z += sign(position.z) * 0.05 * smoothstep(0.0, 0.25, opening());
  transformed.x += aLeaf.x * 0.66 * smoothstep(0.2, 1.0, opening());
}
if (aLeaf.z >= 0.0) transformed += lean(transformed - vec3(0.0, ${ROLL_Y}, 0.0)) + vec3(0.0, aSway.x, 0.0);`;
const TURN = '#include <beginnormal_vertex>\nif (abs(aLeaf.x) > 1.5) objectNormal = swing(objectNormal);\nif (aLeaf.z >= 0.0) objectNormal += lean(objectNormal);';
const HEAD = `attribute vec3 aLeaf;
attribute vec3 aState;
attribute vec3 aSway;
// How far a vector moves with the body: pitch, then roll. The angles are small.
vec3 lean(vec3 v) { return vec3(-v.y * aSway.y, v.x * aSway.y + v.z * aSway.z, -v.y * aSway.z); }
float opening() { return position.z > 0.0 ? aState.x : aState.y; }
// Turns a leaf's vector in round its hinge.
vec3 swing(vec3 v) {
  float k = -sign(aLeaf.x), side = sign(position.z), a = 1.5 * smoothstep(0.0, 1.0, opening()), u = v.x * k, o = v.z * side;
  return vec3(k * (u * cos(a) + o * sin(a)), v.y, side * (o * cos(a) - u * sin(a)));
}
`;

/** The part of a vehicle that a material draws. pad is the dark under a car. */
export type Part = 'body' | 'glass' | 'shadow' | 'pad';
/** Adds a toy's own shader part to a material. */
export type Dress = (m: Material, part: Part) => void;
/** The look, as uniforms that all the vehicles share. */
export interface Look { mirror: { value: number }; inside: { value: number }; lamps: { value: number }; glass: { value: number }; tint: { value: number }; damp?: { value: number } }
/** What a toy gives the vehicles. room is what the paint mirrors. boxes keeps each vehicle for the traced reflections.
 * surfaces is makeSurfacesGL() of surfaces-gl.ts. A ship needs it, or it has plain paint.
 * open is what a ship mirrors: the sky and the water. */
export interface Place { keep: Keep; add: (o: Object3D) => void; room: Texture | null; dress?: Dress; boxes?: Boxes | null; surfaces?: Pick<SurfacesGL, 'glsl' | 'marine' | 'u'>; open?: Texture | null }

/** The mirror's strength, for each lit material. */
export const MIRROR = '#include <lights_fragment_maps>\nradiance *= uMirror;\niblIrradiance *= uMirror * 0.6;';
// The windscreen looks ahead, along +x, and stays clear. The other windows take the tint.
const TINT = '\nvTint = 1.0 - smoothstep(0.05, 0.3, normal.x);';
function lit(m: MeshStandardMaterial, glass: boolean, look: Look, { keep, room, open, dress }: Place, ship?: Marine) {
  m.envMap = ship ? open ?? room : room;
  // The body's paint is too rough for a sharp picture, so it takes the soft light with no ray.
  m.userData.mirror = glass ? 'sharp' : 'soft';
  // A pass of its own moves the points in the same way.
  m.userData.move = (s: { vertexShader: string }) => { s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', MOVE).replace('#include <beginnormal_vertex>', TURN); };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMirror: look.mirror, uInside: look.inside, uLamps: look.lamps, uGlass: look.glass, uTint: look.tint });
    s.vertexShader = HEAD + (glass ? 'varying float vTint;\n' : 'attribute vec4 aFin;\nvarying vec4 vFin;\n') + s.vertexShader
      .replace('#include <begin_vertex>', MOVE + (glass ? TINT : '\nvFin = aFin;\nvFin.w = aFin.w > 2.5 ? 1.0 - aState.z : aFin.w > 1.5 ? aState.z : aFin.w;'))
      .replace('#include <beginnormal_vertex>', TURN);
    s.fragmentShader = `uniform float uMirror, uInside, uLamps, uGlass, uTint;\n${glass ? 'varying float vTint;\n' : 'varying vec4 vFin;\n'}` + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', glass ? '#include <roughnessmap_fragment>\ndiffuseColor.a = mix(uGlass, 1.0, uTint * vTint);' : 'float roughnessFactor = vFin.x;')
      .replace('#include <metalnessmap_fragment>', glass ? '#include <metalnessmap_fragment>' : 'float metalnessFactor = vFin.y;')
      .replace('#include <emissivemap_fragment>', glass ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * (vFin.z * uInside + vFin.w * uLamps);')
      .replace('#include <lights_fragment_maps>', ship ? ship.mirror : MIRROR);
    ship?.patch(s, glass);
  };
  m.customProgramCacheKey = () => (ship ? 'ship ' : 'vehicle ') + (glass ? 'glass' : 'body');
  dress?.(m, glass ? 'glass' : 'body');
  return keep(m);
}

/** set adds one copy for this frame; done draws the copies that set added.
 * sway is the body on its springs, over its wheels.
 * near and far open the doors at +z and at -z, 0 shut to 1 open. leads lights the white lamps, else the red ones.
 * paint tints the whole copy. */
export interface Body { set: (m: Matrix4, state?: { near?: number; far?: number; leads?: boolean; sway?: Pick<Sway, 'y' | 'pitch' | 'roll'>; paint?: Color }) => void; done: () => void }
const STILL = { y: 0, pitch: 0, roll: 0 };
/** Makes the materials of the bodies, and gives the function that makes count copies of the parts that build() adds. */
export function makeKit(look: Look, place: Place) {
  // A roof is one skin, so its front casts too.
  const paint = lit(new MeshStandardMaterial({ vertexColors: true, shadowSide: DoubleSide }), false, look, place);
  const glazing = lit(new MeshStandardMaterial({ color: 0x0c1113, roughness: 0.08, transparent: true, depthWrite: false }), true, look, place);
  /** A ship's own two materials. The first ship makes them. */
  let ships: [MeshStandardMaterial, MeshStandardMaterial] | null = null;
  const shipped = () => {
    if (!place.surfaces) return null;
    const own = marine(place.surfaces, look.damp ?? { value: 0 });
    return ships ??= [
      lit(new MeshPhysicalMaterial({ vertexColors: true, shadowSide: DoubleSide, ...COAT }), false, look, place, own),
      lit(new MeshStandardMaterial({ color: 0x0a1012, roughness: 0.04, transparent: true, depthWrite: false }), true, look, place, own),
    ];
  };
  const depth = place.keep(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }));
  depth.onBeforeCompile = s => { s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', MOVE); };
  depth.customProgramCacheKey = () => 'vehicle shadow';
  place.dress?.(depth, 'shadow');
  return (count: number, build: () => void, parked = false, ship = false): Body => {
    const own = ship ? shipped() : null, [coat, clear] = own ?? [paint, glazing];
    body = [];
    patches = [];
    panes = [];
    skinned = !!own;
    build();
    skinned = false;
    const state = new InstancedBufferAttribute(new Float32Array(count * 3), 3), sways = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    // A part with no window has no glass mesh.
    const casts = body.reduce((sum, g) => sum + g.attributes.position.count, 0);
    const [solid, glass] = ([[[...body, ...patches], coat], [panes, clear]] as [BufferGeometry[], MeshStandardMaterial][]).filter(([list]) => list.length).map(([list, mat]) => {
      const g = place.keep(mergeGeometries(list));
      g.setAttribute('aState', state);
      g.setAttribute('aSway', sways);
      const m = new InstancedMesh(g, mat, count);
      // The copies spread over the whole line, so one sphere never fits them.
      m.frustumCulled = false;
      place.add(m);
      return m;
    });
    solid.castShadow = !parked;
    solid.receiveShadow = true;
    solid.customDepthMaterial = depth;
    solid.onBeforeShadow = () => solid.geometry.setDrawRange(0, casts);
    solid.onAfterShadow = () => solid.geometry.setDrawRange(0, Infinity);
    if (glass) glass.instanceMatrix = solid.instanceMatrix;
    // Parked copies stay in one place, so a view that misses them skips them.
    if (parked) for (const m of [solid, glass]) if (m) m.frustumCulled = true;
    if (!parked) place.boxes?.add([{ mesh: solid, casts }, ...(glass ? [{ mesh: glass }] : [])], { of: sways, at: 0 });
    let n = 0;
    return {
      set(m, { near = 0, far = 0, leads = true, sway = STILL, paint: own } = {}) { solid.setMatrixAt(n, m); if (own) solid.setColorAt(n, own); sways.setXYZ(n, sway.y, sway.pitch, sway.roll); state.setXYZ(n++, near, far, leads ? 1 : 0); },
      done() {
        solid.count = n;
        if (glass) glass.count = n;
        n = 0;
        solid.instanceMatrix.needsUpdate = state.needsUpdate = sways.needsUpdate = true;
        if (solid.instanceColor) solid.instanceColor.needsUpdate = true;
        if (parked) for (const m of [solid, glass]) m?.computeBoundingSphere();
      },
    };
  };
}
