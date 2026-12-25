// The block's parts: part lists, one tone a part, the fade to the dark and the cuts.
import { BoxGeometry, type BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, FrontSide, Mesh, MeshDepthMaterial, MeshStandardMaterial, Path, RGBADepthPacking, Shape, Vector2, Vector3, Vector4, type WebGLProgramParametersWithUniforms } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLOCK, FLOOR, SIDE, SQUARE_BACK, STATION, SUB, UNDER } from '../dims.ts';
import type { Flight, Hole } from '../dims.ts';
import type { Block } from '../field.ts';
import { dressSkin } from './skin.ts';
import { DARK, scene } from './world.ts';

export const GREY = { slab: new Color(0x9b9994), floor: new Color(0xaaa8a2), wall: new Color(0x86847f), soil: new Color(0x4b4946), steel: new Color(0x5d6063), pale: new Color(0xbcbab4), road: new Color(0x5f6061), bed: new Color(0x807e79),
  glass: new Color(0x30353a),
  grass: new Color(0x66764a), leaf: new Color(0x53663f), bark: new Color(0x5a5047), cream: new Color(0xeae3cc), ochre: new Color(0xd6a03c), lilac: new Color(0x9c78b0),
  sign: new Color(0x5a5e63), paint: new Color(0xc4c2bb), rail: new Color(0x6a625b), cycle: new Color(0x8a4034), curb: new Color(0xbab9b4), ribs: new Color(0xd2d0c9), yellow: new Color(0xe3a81a), zinc: new Color(0xa3a7aa), black: new Color(0x1e2022), white: new Color(0xe2e0da), red: new Color(0xd23a2e), green: new Color(0x4f9a4a), pink: new Color(0xc95a8c), teal: new Color(0x2f8f94), blue: new Color(0x2f6cc4) };
export type Tone = keyof typeof GREY;

// Solid parts never open. A wire is too thin to cast a clean shadow. A wall opens when it faces the camera.
// A tube is open on the side that faces the camera. The earth under the square opens with the back wall.
// Big boxes are in the distance field, so the field casts their shadows and the shadow map leaves them out.
const KINDS = ['solid', 'big', 'wire', 'earth', 'front', 'back', 'left', 'right', 'tubeA', 'tubeB', 'pane'] as const;
export type Kind = typeof KINDS[number];
const parts = Object.fromEntries(KINDS.map(k => [k, [] as BufferGeometry[]])) as Record<Kind, BufferGeometry[]>;
let kind: Kind = 'solid';
/** The big boxes, for the distance field. */
export const BLOCKS: Block[] = [];
const TONES = Object.keys(GREY);
/** Sends the parts that build() adds to one kind. */
export function into(k: Kind, build: () => void) {
  kind = k;
  build();
  kind = 'solid';
}
/** Adds a part in world metres. shades makes each of its points lighter or darker. */
export function add(g: BufferGeometry, tone: Tone, shades?: number[]) {
  const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, c = GREY[tone], rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c.toArray(rgb, i * 3); if (shades) for (let k = 0; k < 3; k++) rgb[i * 3 + k] *= shades[i]; }
  p.deleteAttribute('uv');
  p.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  p.setAttribute('aTone', new Float32BufferAttribute(new Float32Array(n).fill(TONES.indexOf(tone)), 1));
  parts[kind].push(p);
}
/** A box from one corner to the other; the ends come in any order. */
export function box(tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  const size = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)], [least, mid] = [...size].sort((a, b) => a - b), big = kind === 'solid' && least >= 0.25 && mid >= 0.6;
  if (big) {
    BLOCKS.push({ lo: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], hi: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tone: TONES.indexOf(tone) });
    // The field ends at the front of the block. A part beyond it stays in the shadow map.
    if (Math.max(z0, z1) < BLOCK.front + 0.1) kind = 'big';
  }
  add(new BoxGeometry(...size).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), tone);
  if (big) kind = 'solid';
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
/** An escalator pair: the truss, then a balustrade at each side and between. */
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
export const uReach = { value: new Vector4(80, 78, 60, 30) };
// A line keeps its full light over this part of its way out.
const LIT = 0.5;
// The background skips the tone map, so its colour goes in as the screen shows it.
export const uDark = { value: new Color().copyLinearToSRGB(DARK) };
/** The light on a cut face. It goes down with the day. */
export const uCut = { value: 1 };
// An open wall leaves a stub of this height.
const STUB = 0.25;
const n = (v: number) => v.toFixed(4);

/** GLSL: gone runs to 1 where a part at vP fades to the dark past the block. It needs uReach. */
export const FADE = `  vec2 way = vP.x < 0.0 ? vec2(uReach.x, ${n(-BLOCK.x0)}) : vec2(uReach.y, ${n(BLOCK.x1)});
  // From afar, the tubes on the camera's side stay short, or they float in the dark.
  if (vP.y < ${n(UNDER.street)}) {
    vec2 eye = cameraPosition.xz - vec2(0.0, ${n(SUB.z)});
    way.x = mix(way.x, min(way.x, way.y + 1.5), smoothstep(0.45, 0.85, sign(vP.x) * eye.x / length(eye)) * smoothstep(60.0, 120.0, length(eye)));
  }
  float gone = smoothstep(mix(way.y, way.x, ${LIT}), way.x, abs(vP.x));
  gone = max(gone, smoothstep(mix(${n(-SQUARE_BACK + 1)}, uReach.z, ${LIT}), uReach.z, -vP.z));
  gone = max(gone, smoothstep(mix(${n(BLOCK.front + 0.02)}, uReach.w, ${LIT}), uReach.w, vP.z));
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

function paint(k: Kind) {
  const earth = k === 'earth', wall = earth || k in OPEN, tube = k === 'tubeA' || k === 'tubeB';
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: wall || tube ? DoubleSide : FrontSide });
  const side = k === 'tubeA' ? SIDE.A : SIDE.B, floor = k === 'tubeA' ? FLOOR.subA : FLOOR.subB;
  // The shelters' panes let the view through.
  if (k === 'pane') Object.assign(m, { transparent: true, opacity: 0.35, depthWrite: false });
  const own: Record<string, { value: unknown }> = { uDark, uReach, uCut };
  if (wall) own.uOpen = OPEN[earth ? 'back' : k as keyof typeof OPEN];
  if (tube) own.uAxis = { value: new Vector3(Math.cos(SUB.turn), floor - SUB.rise + SUB.up, side * Math.sin(SUB.turn)) };
  // What hides or fades a point. The pass that traces the shadows' edges uses it too.
  const cut = m.userData.cut = (s: Pick<WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vP;\nuniform vec3 uDark;\nuniform vec4 uReach;\nuniform float uCut;\n${wall ? 'uniform float uOpen;' : ''}${tube ? 'uniform vec3 uAxis;' : ''}\n` + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${FADE}  if (gone > 0.995) discard;${earth ? DIG : wall ? SINK : ''}${tube ? HALVE : ''}`);
  };
  m.onBeforeCompile = s => {
    cut(s);
    s.fragmentShader = s.fragmentShader
      // A cut shows the inside of the far faces: one flat tone reads as solid.
      .replace('#include <opaque_fragment>', `${wall || tube ? 'if (!gl_FrontFacing) outgoingLight = uCut * vec3(0.3, 0.29, 0.27);\n' : ''}#include <opaque_fragment>`)
      .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);');
  };
  dressSkin(m, TONES);
  m.customProgramCacheKey = () => earth ? 'earth' : wall ? 'wall' : tube ? 'tube' : 'solid';
  return m;
}
// What the front cut hides casts no shadow into the block.
const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
depth.onBeforeCompile = s => {
  s.uniforms.uReach = uReach;
  s.vertexShader = 'varying float vZ;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvZ = (modelMatrix * vec4(transformed, 1.0)).z;');
  s.fragmentShader = 'varying float vZ;\nuniform vec4 uReach;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vZ > uReach.w) discard;');
};
// The material of the solid parts.
let firm: MeshStandardMaterial | null = null;
/** Makes the parts that build() adds one mesh of its own, so that it can move. The host sets its matrix. */
export function piece(build: () => void): Mesh {
  const rest = parts.solid;
  parts.solid = [];
  build();
  const m = new Mesh(mergeGeometries(parts.solid), firm ??= paint('solid'));
  parts.solid = rest;
  m.receiveShadow = true;
  m.matrixAutoUpdate = m.frustumCulled = false;
  scene.add(m);
  return m;
}
let big: Mesh | null = null, mapped = false;
/** The solid parts as meshes, for the rays: the thin ones, then the big boxes. */
export const SOLID: { solid?: Mesh; big?: Mesh } = {};
/** Puts the big boxes in the shadow map, for when the field casts no shadow. */
export function mapBig(on: boolean) {
  mapped = on;
  if (big) big.castShadow = on;
}
/** Merges the parts into one mesh a kind. */
export function weld() {
  for (const k of KINDS) {
    // Without the subway no tube is there.
    if (!parts[k].length) continue;
    const m = new Mesh(mergeGeometries(parts[k]), k === 'solid' && firm || paint(k));
    // A wall may be open, so it casts no shadow into the block.
    m.castShadow = k === 'solid';
    if (k === 'big') { big = m; mapBig(mapped); }
    if (k === 'big' || k === 'solid') SOLID[k] = m;
    m.customDepthMaterial = depth;
    m.receiveShadow = true;
    parts[k].length = 0;
    scene.add(m);
  }
}
