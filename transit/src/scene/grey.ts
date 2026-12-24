// The grey stage: part lists, one grey a part, the fade to the dark and the cuts.
import { BackSide, BoxGeometry, type BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, FrontSide, InstancedMesh, Mesh, MeshDepthMaterial, MeshStandardMaterial, Path, RGBADepthPacking, Shape, Vector2, Vector3, Vector4 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLOCK, FLOOR, SIDE, SQUARE_BACK, STATION, SUB, UNDER } from '../dims.ts';
import type { Flight, Hole } from '../dims.ts';
import { DARK, scene } from './world.ts';

export const GREY = { slab: new Color(0x9b9994), floor: new Color(0xaaa8a2), wall: new Color(0x86847f), soil: new Color(0x4b4946), steel: new Color(0x5d6063), pale: new Color(0xbcbab4), road: new Color(0x6f6f6e), bed: new Color(0x807e79),
  glass: new Color(0x30353a), train: new Color(0xc6c0b0), sub: new Color(0x9fb2b4),
  grass: new Color(0x66764a), leaf: new Color(0x53663f), bark: new Color(0x5a5047), cream: new Color(0xeae3cc), ochre: new Color(0xd6a03c), lilac: new Color(0x9c78b0),
  car1: new Color(0xc9c7c1), car2: new Color(0x5a5e63), car3: new Color(0x93806c), car4: new Color(0x7c8791) };
export type Tone = keyof typeof GREY;

// Solid parts never open. A wire is too thin to cast a clean shadow. A wall opens when it faces the camera.
// A tube is open on the side that faces the camera. The earth under the square opens with the back wall.
const KINDS = ['solid', 'wire', 'earth', 'front', 'back', 'left', 'right', 'tubeA', 'tubeB'] as const;
export type Kind = typeof KINDS[number];
const parts = Object.fromEntries(KINDS.map(k => [k, [] as BufferGeometry[]])) as Record<Kind, BufferGeometry[]>;
let kind: Kind = 'solid';
/** Sends the parts that build() adds to one kind. */
export function into(k: Kind, build: () => void) {
  kind = k;
  build();
  kind = 'solid';
}
/** Adds a part in world metres. */
export function add(g: BufferGeometry, tone: Tone) {
  const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, c = GREY[tone], rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(rgb, i * 3);
  p.deleteAttribute('uv');
  p.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  parts[kind].push(p);
}
/** A box from one corner to the other; the ends come in any order. */
export function box(tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  add(new BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), tone);
}
/** A slab with holes: one box for each cell that no hole covers. */
export function slab(tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, holes: Hole[]) {
  const [lo, hi] = z0 < z1 ? [z0, z1] : [z1, z0];
  const own = holes.filter(h => h.c < hi && h.d > lo && h.a < x1 && h.b > x0);
  const cuts = [...new Set([lo, hi, ...own.flatMap(h => [Math.max(lo, h.c), Math.min(hi, h.d)])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], mid = (a + b) / 2;
    // Walks along x and leaves out each hole in this row.
    let x = x0;
    for (const h of own.filter(q => q.c < mid && q.d > mid).sort((p, q) => p.a - q.a)) {
      if (h.a > x) box(tone, x, h.a, y0, y1, a, b);
      x = Math.max(x, h.b);
    }
    if (x < x1) box(tone, x, x1, y0, y1, a, b);
  }
}
/** A flat slab with a free outline in x and z. Each hole lies inside it. */
export function plate(tone: Tone, line: [number, number][], y0: number, y1: number, holes: Hole[] = []) {
  // The shape lies in x and -z; the turn below stands its depth up along y.
  const s = new Shape(line.map(([x, z]) => new Vector2(x, -z)));
  for (const h of holes) s.holes.push(new Path([new Vector2(h.a, -h.c), new Vector2(h.b, -h.c), new Vector2(h.b, -h.d), new Vector2(h.a, -h.d)]));
  add(new ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), tone);
}
/** A bar with an outline in height. The outline's first number is x when the bar runs along z, and z when it runs along x. */
export function prism(tone: Tone, line: [number, number][], along: 'x' | 'z', a: number, b: number) {
  const lo = Math.min(a, b), s = new Shape(line.map(([u, y]) => new Vector2(along === 'z' ? u : -u, y)));
  const g = new ExtrudeGeometry(s, { depth: Math.abs(b - a), bevelEnabled: false });
  add(along === 'z' ? g.translate(0, 0, lo) : g.rotateY(Math.PI / 2).translate(lo, 0, 0), tone);
}
/** The points of a round kerb corner at x, z. The ground runs from it to the sides a in x and b in z, each 1 or -1. */
export function bend(x: number, z: number, a: number, b: number, r = 4): [number, number][] {
  return Array.from({ length: 9 }, (_, i) => {
    const t = Math.PI / 2 * i / 8;
    return [x + a * r * (1 - Math.cos(t)), z + b * r * (1 - Math.sin(t))];
  });
}
// A sloped bar between two points, from low to high over the step line.
function bar(tone: Tone, f: Flight, low: number, high: number, z: number, w: number) {
  const s = new Shape();
  s.moveTo(f.x1, f.y1 + low);
  s.lineTo(f.x2, f.y2 + low);
  s.lineTo(f.x2, f.y2 + high);
  s.lineTo(f.x1, f.y1 + high);
  s.closePath();
  add(new ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, z - w / 2), tone);
}
// The level part of a balustrade at each end of a flight.
const LEVEL = 1.1;
/** An escalator pair in grey: the truss, then a balustrade at each side and between. */
export function escalator(f: Flight) {
  const d = Math.sign(f.x2 - f.x1);
  bar('steel', f, -0.95, 0, f.z, f.w);
  for (const k of f.w > 2 ? [-1, 0, 1] : [-1, 1]) {
    const z = f.z + k * (f.w / 2 - 0.06);
    bar('pale', f, 0, 0.95, z, 0.12);
    box('pale', f.x1 - d * LEVEL, f.x1, f.y1, f.y1 + 0.95, z - 0.06, z + 0.06);
    box('pale', f.x2, f.x2 + d * LEVEL, f.y2, f.y2 + 0.95, z - 0.06, z + 0.06);
  }
}

/** Each wall's opening: 0 is shut, 1 is down to its stub. cut.ts moves them. */
export const OPEN = { front: { value: 1 }, back: { value: 0 }, left: { value: 0 }, right: { value: 0 } };
/** How far the lines show past the block: to the left, right, back and front. */
export const uReach = { value: new Vector4(80, 60, 60, 30) };
// The background skips the tone map, so its colour goes in as the screen shows it.
export const uDark = { value: new Color().copyLinearToSRGB(DARK) };
// An open wall leaves a stub of this height.
const STUB = 0.25;
const n = (v: number) => v.toFixed(4);

/** GLSL: gone runs to 1 where a part at vP fades to the dark past the block. It needs uReach. */
export const FADE = `  vec2 way = vP.x < 0.0 ? vec2(uReach.x, ${n(-BLOCK.x0)}) : vec2(uReach.y, ${n(BLOCK.x1)});
  float gone = smoothstep(mix(way.y, way.x, 0.12), way.x, abs(vP.x));
  gone = max(gone, smoothstep(${n(-SQUARE_BACK + 1)}, uReach.z, -vP.z));
  gone = max(gone, smoothstep(mix(${n(BLOCK.front + 0.02)}, uReach.w, 0.12), uReach.w, vP.z));
`;
// A wall sinks to its stub, storey by storey: subway, concourse, street hall, viaduct edge.
const SINK = `
  vec2 storey = vP.y < ${n(UNDER.concourse + 0.1)} ? vec2(${n(FLOOR.subB - SUB.rise)}, ${n(UNDER.concourse)})
    : vP.y < ${n(UNDER.street + 0.1)} ? vec2(${n(FLOOR.concourse)}, ${n(UNDER.street)}) : vP.y < ${n(UNDER.station + 0.1)} ? vec2(${n(FLOOR.pavement)}, ${n(UNDER.station)}) : vec2(${n(FLOOR.station - STATION.rise)}, ${n(FLOOR.station + 0.4)});
  if (vP.y > mix(storey.y + 0.01, storey.x + ${n(STUB)}, uOpen)) discard;`;
// The earth sinks out of sight and leaves no stub.
const DIG = `
  if (vP.y > mix(${n(UNDER.street + 0.01)}, ${n(BLOCK.base - 1)}, uOpen)) discard;`;
// The half of a tube that faces the camera goes. The axis lies level.
const HALVE = `
  vec3 out3 = vP - vec3(0.0, uAxis.y, ${n(SUB.z)}), eye3 = cameraPosition - vP, ax = vec3(uAxis.x, 0.0, uAxis.z);
  out3 -= ax * dot(out3, ax);
  eye3 -= ax * dot(eye3, ax);
  if (dot(normalize(out3), normalize(eye3)) > 0.12) discard;`;

// moves is for vehicles: the cut at the block's edge slices them.
function paint(k: Kind, moves = false) {
  const earth = k === 'earth', wall = earth || k in OPEN, tube = k === 'tubeA' || k === 'tubeB';
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: wall || tube || moves ? DoubleSide : FrontSide, ...(moves && { shadowSide: BackSide }) });
  const side = k === 'tubeA' ? SIDE.A : SIDE.B, floor = k === 'tubeA' ? FLOOR.subA : FLOOR.subB;
  const own: Record<string, { value: unknown }> = { uDark, uReach };
  if (wall) own.uOpen = OPEN[earth ? 'back' : k as keyof typeof OPEN];
  if (tube) own.uAxis = { value: new Vector3(Math.cos(SUB.turn), floor - SUB.rise + SUB.up, side * Math.sin(SUB.turn)) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, own);
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wP = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wP = instanceMatrix * wP;
#endif
vP = (modelMatrix * wP).xyz;`);
    s.fragmentShader = `varying vec3 vP;\nuniform vec3 uDark;\nuniform vec4 uReach;\n${wall ? 'uniform float uOpen;' : ''}${tube ? 'uniform vec3 uAxis;' : ''}\n` + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${FADE}  if (gone > 0.995) discard;${earth ? DIG : wall ? SINK : ''}${tube ? HALVE : ''}`)
      // A cut shows the inside of the far faces: one flat tone reads as solid.
      .replace('#include <opaque_fragment>', `${wall || tube || moves ? 'if (!gl_FrontFacing) outgoingLight = vec3(0.3, 0.29, 0.27);\n' : ''}#include <opaque_fragment>`)
      .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);');
  };
  m.customProgramCacheKey = () => earth ? 'earth' : wall ? 'wall' : tube ? 'tube' : moves ? 'moves' : 'solid';
  return m;
}
// What the front cut hides casts no shadow into the block.
const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
depth.onBeforeCompile = s => {
  s.uniforms.uReach = uReach;
  s.vertexShader = 'varying float vZ;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vec4 wP = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wP = instanceMatrix * wP;
#endif
vZ = (modelMatrix * wP).z;`);
  s.fragmentShader = 'varying float vZ;\nuniform vec4 uReach;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vZ > uReach.w) discard;');
};
/** Makes count copies of the parts that build() adds. They move by their own matrices. */
export function fleet(count: number, build: () => void): InstancedMesh {
  const kept = parts.solid;
  parts.solid = [];
  build();
  const m = new InstancedMesh(mergeGeometries(parts.solid), paint('solid', true), count);
  parts.solid = kept;
  m.castShadow = m.receiveShadow = true;
  m.customDepthMaterial = depth;
  // The copies spread over the whole road, so one sphere never fits them.
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
/** Merges the parts into one mesh a kind. */
export function weld() {
  for (const k of KINDS) {
    const m = new Mesh(mergeGeometries(parts[k]), paint(k));
    // A wall may be open, so it casts no shadow into the block.
    m.castShadow = k === 'solid';
    m.customDepthMaterial = depth;
    m.receiveShadow = true;
    parts[k].length = 0;
    scene.add(m);
  }
}
