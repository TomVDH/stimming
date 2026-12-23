// The machines of the works: each is one painted mesh, a glowing mesh and a moving mesh.
// A machine fills 11 m of depth in z and 13 m in x; its belts run along x at the front.
import {
  BufferAttribute, Color, ConeGeometry, CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry,
  type BufferGeometry, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX } from '../hall/parts.ts';
import { PERIOD } from './flow.ts';
import { clock } from './parcels.ts';

export type Move = 'rise' | 'push' | 'spin' | 'swing';
export interface Machine { body: BufferGeometry, glow: BufferGeometry | null, move: BufferGeometry | null, act: Material | null }

const INK = {
  cream: 0xd9d2bd, steel: 0x9aa2ac, dark: 0x24272c, frame: 0x47505d, yellow: 0xe0ac1c, orange: 0xd9691c, blue: 0x2c64b4, green: 0x2f8a4a,
  red: 0xc0342a, teal: 0x1f9088, card: 0xb98a55, pale: 0xcfae7c, rust: 0x7a4a34, brick: 0x8d5340, pink: 0xd86a9c, purple: 0x6b45a8,
};
const c = new Color();
function tint(g: BufferGeometry, hex: number, gain = 1) {
  const a = new Float32Array(g.getAttribute('position').count * 3);
  c.setHex(hex).multiplyScalar(gain);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.deleteAttribute('uv');
  return g.setAttribute('color', new BufferAttribute(a, 3));
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, turn: { rx?: number, ry?: number, rz?: number } = {}) => {
  const g = BOX.clone().scale(w, h, d);
  if (turn.rx) g.rotateX(turn.rx);
  if (turn.rz) g.rotateZ(turn.rz);
  if (turn.ry) g.rotateY(turn.ry);
  return tint(g.translate(x, y, z), hex);
};
const can = (r: number, h: number, x: number, y: number, z: number, hex: number, r2 = r, sides = 14) => tint(new CylinderGeometry(r2, r, h, sides).translate(x, y, z), hex);
// A pipe or a roller that lies along x or z.
const pipe = (r: number, long: number, x: number, y: number, z: number, hex: number, along: 'x' | 'z' = 'x', sides = 10) => {
  const g = new CylinderGeometry(r, r, long, sides);
  return tint((along === 'x' ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2)).translate(x, y, z), hex);
};
const hot = (g: BufferGeometry, hex: number, gain: number) => tint(g, hex, gain);
const HOT = [0xffd27a, 0xffa23a, 0xff6a18, 0xd23a0c, 0x8a1c08];

// Belts, legs and rails, in the machine's own frame.
const belt = (w: number, x0: number, x1: number, y: number, z: number, trim = INK.steel) => {
  const x = (x0 + x1) / 2, long = x1 - x0;
  const list = [box(long, 0.08, w, x, y - 0.04, z, 0x2b2d31), box(long, 0.24, w + 0.16, x, y - 0.2, z, INK.cream)];
  for (const e of [-1, 1]) list.push(box(long, 0.14, 0.04, x, y + 0.03, z + e * (w / 2 + 0.06), trim));
  for (let k = x0 + 0.5; k < x1; k += 2.6) for (const e of [-1, 1]) list.push(box(0.1, y - 0.3, 0.1, k, (y - 0.3) / 2, z + e * w / 2, INK.frame));
  return list;
};
const fence = (x0: number, x1: number, y: number, z: number) => {
  const list = [0.55, 1.1].map(h => box(x1 - x0, 0.06, 0.06, (x0 + x1) / 2, y + h, z, INK.yellow));
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) list.push(box(0.06, 1.1, 0.06, x, y + 0.55, z, INK.yellow));
  return list;
};
const carton = (s: number, x: number, y: number, z: number, hex = INK.card) => [box(s, s * 0.8, s, x, y + s * 0.4, z, hex), box(s * 0.16, 0.012, s * 1.01, x, y + s * 0.8, z, INK.pale)];

// Moves a part with the belts' clock. rate is whole cycles in one period, so it never jumps.
function actor(move: Move, reach: number, metres: number): Material {
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.3 }), rate = 2 * Math.PI * Math.round(PERIOD / metres) / PERIOD;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uRun = clock.uRun;
    const angle = move === 'spin' ? 'actAt()' : move === 'swing' ? `${reach.toFixed(3)} * sin(actAt())` : '';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uRun;
float actAt() { return uRun * ${rate.toFixed(8)} + float(gl_InstanceID) * 2.399; }
mat2 actTurn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
${angle ? `objectNormal.xz = actTurn(${angle}) * objectNormal.xz;` : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${angle ? `transformed.xz = actTurn(${angle}) * transformed.xz;` : `transformed.${move === 'rise' ? 'y' : 'x'} += ${reach.toFixed(3)} * smoothstep(-0.7, 0.7, sin(actAt()));`}`);
  };
  mat.customProgramCacheKey = () => `hub-act-${move}-${reach}-${metres}`;
  return mat;
}
const merge = (list: BufferGeometry[]) => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));
const still = (list: BufferGeometry[]): Machine => ({ body: merge(list), glow: null, move: null, act: null });

// Broken cages melt here; the ingots leave on a mould chain.
function smelter(): Machine {
  const body = [
    box(12.6, 0.5, 10.4, 0, 0.25, 0, INK.frame), box(6.4, 0.7, 6.4, -2.4, 0.85, -1.4, INK.brick),
    can(2.5, 3, -2.4, 2.7, -1.4, INK.rust, 2.75, 20), can(2.95, 0.4, -2.4, 4.2, -1.4, INK.dark, 2.95, 20),
    can(2.85, 0.24, -2.4, 2.2, -1.4, INK.steel, 2.8, 20), can(2.85, 0.24, -2.4, 3.3, -1.4, INK.steel, 2.85, 20),
    // The hood on four posts, and its duct.
    tint(new ConeGeometry(3, 1.4, 20, 1, true).translate(-2.4, 6.3, -1.4), INK.steel), can(0.7, 1.4, -2.4, 7.2, -1.4, INK.steel),
    box(5.6, 1.3, 0.12, 2.9, 1.15, 1.1, INK.orange), box(1.5, 2.3, 0.9, 5.2, 1.6, -3.9, INK.blue), box(1.1, 0.7, 0.05, 5.2, 2.1, -3.42, INK.dark),
    ...belt(1.3, -6.2, 6.3, 1.5, 3.6, INK.orange),
    // Raw scrap waits in a skip.
    box(3, 1.4, 2.6, 4.4, 1.2, -0.9, INK.green), box(2.6, 0.3, 2.2, 4.4, 1.95, -0.9, INK.steel, { rz: 0.1 }), box(1.8, 0.3, 1.6, 4.3, 2.2, -0.9, INK.frame, { rx: 0.3 }),
    pipe(0.22, 5, 3, 5.4, -4.4, INK.yellow), pipe(0.22, 5, 3, 5.9, -4.4, INK.red), ...fence(-5.8, 0.8, 4.4, 1.9),
    box(6.8, 0.12, 1.3, -2.4, 4.36, 2.1, INK.steel),
  ];
  for (const [x, z] of [[-5.4, -4.4], [0.6, -4.4], [-5.4, 1.6], [0.6, 1.6]]) body.push(box(0.26, 5.9, 0.26, x, 3, z, INK.frame));
  const glow = [
    hot(new CylinderGeometry(2.6, 2.6, 0.1, 20).translate(-2.4, 4.36, -1.4), HOT[1], 3.4),
    hot(BOX.clone().scale(0.5, 0.16, 2.9).rotateX(0.42).translate(-2.4, 2.6, 2.1), HOT[0], 3.4),
    hot(BOX.clone().scale(0.22, 1.5, 0.2).translate(-2.4, 2.2, 3.5), HOT[0], 4),
  ];
  // The ingots cool as they leave.
  for (let i = 0; i < 9; i++) glow.push(hot(BOX.clone().scale(0.62, 0.26, 0.95).translate(-2.4 + i * 0.95, 1.66, 3.6), HOT[Math.min(4, Math.floor(i / 1.9))], Math.max(0.25, 2.6 - i * 0.32)));
  const move = [box(0.5, 0.9, 0.5, 4.4, 5.2, -0.9, INK.yellow), box(1.9, 0.4, 1.9, 4.4, 4.6, -0.9, INK.dark), can(0.06, 3, 4.4, 7, -0.9, INK.dark)];
  return { body: merge(body), glow: merge(glow), move: merge(move), act: actor('rise', -1.4, 26) };
}
// Flat card goes in, a packed box comes out.
function packer(): Machine {
  const body = [
    ...belt(1.1, -6.4, 6.4, 1.3, 1.2, INK.blue), ...belt(0.8, -6.4, 6.4, 0.9, 4.6, INK.orange), ...carton(0.6, -4.6, 0.9, 4.6), ...carton(0.6, -1.9, 0.9, 4.6), ...carton(0.6, 1.4, 0.9, 4.6), ...carton(0.6, 4.3, 0.9, 4.6),
    box(5.6, 2.9, 3.6, 0.2, 2.6, 1.2, INK.cream), box(5.7, 0.3, 3.7, 0.2, 4.15, 1.2, INK.blue),
    box(3.4, 1.3, 0.06, 0, 2.9, 3.03, INK.dark), box(0.9, 1.3, 0.06, 2.4, 2.9, 3.03, INK.orange), box(1.5, 1.2, 3.7, -2.7, 1.85, 1.2, INK.dark),
    // The kraft roll on its stand.
    pipe(1.35, 2.4, -3.6, 2.2, -3, INK.card, 'z', 22), pipe(0.24, 3.1, -3.6, 2.2, -3, INK.steel, 'z'), box(0.3, 2.3, 0.3, -3.6, 1.15, -4.5, INK.frame), box(0.3, 2.3, 0.3, -3.6, 1.15, -1.5, INK.frame),
    box(2, 0.05, 2.1, -1.8, 3.2, -1.9, INK.card, { rz: 0.5 }), box(2.6, 0.2, 2.6, 0.9, 0.1, -3.2, INK.pale), box(2.3, 1.7, 2.3, 0.9, 1.05, -3.2, INK.card), box(1.7, 0.9, 1.6, 0.7, 2.35, -3.1, INK.pale, { ry: 0.2 }), box(0.06, 1.72, 2.34, 0.4, 1.05, -3.2, INK.dark), box(0.06, 1.72, 2.34, 1.4, 1.05, -3.2, INK.dark),
    box(2.6, 0.2, 2.6, 4.4, 0.1, -3.2, INK.pale), box(2.3, 2.5, 2.3, 4.4, 1.45, -3.2, INK.card), box(1.1, 1.9, 0.5, 5.6, 0.95, 3.2, INK.blue), can(0.07, 1.3, 2.6, 4.9, 2.6, INK.frame),
    ...carton(0.8, 4.1, 1.3, 1.2), ...carton(0.8, 5.5, 1.3, 1.2), box(0.8, 0.05, 1.1, -4.6, 1.33, 1.2, INK.card), box(0.8, 0.05, 1.1, -5.7, 1.33, 1.2, INK.card),
  ];
  const glow = [hot(BOX.clone().scale(3, 0.1, 0.05).translate(0, 3.45, 3.07), 0xdfeaff, 1.2), hot(new CylinderGeometry(0.16, 0.16, 0.32, 10).translate(2.6, 5.7, 2.6), 0x46d06a, 1.4)];
  const move = [box(1, 1.6, 1, 0.2, 5.2, 1.2, INK.orange), box(2.2, 0.24, 2.4, 0.2, 4.55, 1.2, INK.steel), can(0.14, 1.6, -0.7, 5, 1.2, INK.steel), can(0.14, 1.6, 1.1, 5, 1.2, INK.steel)];
  return { body: merge(body), glow: merge(glow), move: merge(move), act: actor('rise', 1.1, 9) };
}
// One belt comes in; swing gates split it over five belts.
function splitter(): Machine {
  const body = [...belt(1.4, -6.4, -2.2, 2.6, 0, INK.green), box(3.2, 0.5, 9.6, -0.8, 2.35, 0, INK.frame), box(3.2, 0.06, 9.6, -0.8, 2.62, 0, 0x2b2d31)];
  [-4, -2, 0, 2, 4].forEach((z, i) => {
    body.push(...belt(1.1, 0.8, 6.4, 2.6 - 0.001 * i, z, [INK.red, INK.orange, INK.yellow, INK.teal, INK.purple][i]));
    body.push(...carton(0.7, 2 + (i * 1.7) % 3.6, 2.6, z, [INK.red, INK.orange, INK.yellow, INK.teal, INK.purple][i]));
    body.push(box(0.2, 1.4, 1.5, 0.9, 3.9, z, INK.dark));
  });
  for (const z of [-5, 5]) for (const x of [-2.3, 0.9]) body.push(box(0.24, 5, 0.24, x, 2.5, z, INK.frame));
  body.push(box(3.6, 0.4, 10.4, -0.7, 5, 0, INK.green), box(2, 0.9, 3, -0.7, 5.6, 0, INK.cream), ...fence(-6, -2.6, 2.5, 1.6));
  const glow = [-4, -2, 0, 2, 4].map((z, i) => hot(BOX.clone().scale(0.06, 0.24, 1.1).translate(1.03, 4.2, z), [0xff5040, 0xff9a30, 0xffd840, 0x40e0d0, 0xa070ff][i], 1.1));
  const move = [box(2.6, 0.7, 0.18, 0, 3.05, 0, INK.yellow), can(0.2, 2.2, 0, 3.9, 0, INK.steel)];
  return { body: merge(body), glow: merge(glow), move: merge(move.map(g => g.translate(-0.8, 0, 0))), act: actor('push', 0.6, 7) };
}
// Waste card falls in at the top; strapped bales come out.
function baler(): Machine {
  const body = [
    box(7.4, 2.4, 3.4, -1.6, 1.5, 0, INK.red), tint(new CylinderGeometry(3, 1.5, 2.4, 4, 1, true).rotateY(Math.PI / 4).translate(-2, 4, 0), INK.yellow),
    box(3.2, 1, 1.2, -5, 1.8, 0, INK.steel), box(0.4, 3, 3.9, 2.2, 1.6, 0, INK.frame), box(0.4, 3, 3.9, -3.6, 1.6, 0, INK.frame), ...belt(1.9, 2.4, 6.4, 0.9, 0, INK.red),
    box(1.2, 2, 0.7, 0.4, 1, 3.4, INK.cream), pipe(0.12, 5, -2.4, 3, 1.9, INK.dark), pipe(0.12, 5, -2.4, 3, -1.9, INK.dark),
    box(1.6, 0.4, 1.4, -2, 5.1, 0.3, INK.card, { rz: 0.5 }), box(1.3, 0.3, 1.5, -2.6, 5, -0.5, INK.pale, { rx: 0.6 }),
  ];
  const bale = (x: number, y: number, z: number) => {
    body.push(box(1.5, 1.4, 1.6, x, y + 0.7, z, INK.card));
    for (const e of [-0.45, 0, 0.45]) body.push(box(0.05, 1.43, 1.63, x + e, y + 0.7, z, INK.dark));
  };
  for (const x of [-4.8, -3.1, -1.4, 0.3, 2, 3.7, 5.4]) for (const e of [-1, 1]) { bale(x, 0, e * 4.3); if (x < 4) bale(x + 0.8, 1.42, e * 4.3); if (x < 1 && x > -4) bale(x + 0.4, 2.84, e * 4.3); }
  bale(3.6, 0.9, 0); bale(5.4, 0.9, 0);
  const move = [box(1.6, 0.8, 0.8, -6, 1.8, 0, INK.steel), box(0.5, 1.5, 1.5, -5.3, 1.8, 0, INK.orange)];
  return { body: merge(body), glow: null, move: merge(move), act: actor('push', 1.1, 12) };
}
// Trays go round and drop each box down one of eight mouths.
function carousel(): Machine {
  const body = [
    can(4.9, 0.4, 0, 1.4, 0, INK.frame, 4.9, 28), can(5, 0.24, 0, 1.75, 0, INK.teal, 5, 28), can(1.5, 4.6, 0, 2.5, 0, INK.cream, 1.2, 18), can(1.7, 0.4, 0, 3.4, 0, INK.teal, 1.6, 18),
    tint(new CylinderGeometry(2.5, 1.1, 1.5, 16, 1, true).translate(0, 5.6, 0), INK.yellow), ...belt(1, -6.4, -4.6, 2.2, 0, INK.teal),
  ];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = Math.cos(a) * 5, z = -Math.sin(a) * 5;
    body.push(box(1.5, 1, 1.1, x, 0.6, z, [INK.pink, INK.orange, INK.yellow, INK.green][i % 4], { ry: a }), box(0.2, 1.4, 0.2, x * 0.7, 0.7, z * 0.7, INK.frame));
  }
  const move: BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = Math.cos(a) * 3.7, z = -Math.sin(a) * 3.7;
    move.push(box(2.4, 0.12, 0.2, Math.cos(a) * 2.4, 2.1, -Math.sin(a) * 2.4, INK.steel, { ry: a }), box(1.5, 0.14, 1.4, x, 2.2, z, i % 2 ? INK.dark : INK.frame, { ry: a }));
    if (i % 3) move.push(box(0.8, 0.6, 0.8, x, 2.57, z, [INK.red, INK.blue, INK.yellow, INK.card, INK.pink, INK.green][i % 6], { ry: a }));
  }
  return { body: merge(body), glow: merge([hot(new TorusGeometry(1.75, 0.07, 6, 24).rotateX(Math.PI / 2).translate(0, 3.75, 0), 0xffe0a8, 1.6)]), move: merge(move), act: actor('spin', 0, 30) };
}
// A stamping press: ingots go in, cage panels come out.
function press(): Machine {
  const body = [
    box(6, 1.2, 6, 0, 0.6, 0, INK.frame), box(6.2, 1.5, 6.2, 0, 6, 0, INK.blue), box(3.4, 0.7, 3.4, 0, 7, 0, INK.steel), box(3.6, 0.4, 3.6, 0, 1.4, 0, INK.steel),
    ...belt(1.2, -6.4, -2, 1.7, 0, INK.blue), ...belt(1.2, 2, 6.4, 1.7, 0, INK.blue), box(1.2, 2.2, 0.8, -4.4, 1.1, 3.6, INK.cream), box(0.8, 0.6, 0.04, -4.4, 1.7, 4.02, INK.dark),
    // Coils of steel strip wait on their cradles.
    pipe(1.15, 1.3, 4.4, 1.35, 3.6, INK.steel, 'x', 24), pipe(0.4, 1.34, 4.4, 1.35, 3.6, INK.dark, 'x', 16), pipe(1.15, 1.3, 1.9, 1.35, 4.2, INK.steel, 'x', 24), pipe(0.4, 1.34, 1.9, 1.35, 4.2, INK.dark, 'x', 16), box(5, 0.4, 2, 3.2, 0.2, 3.9, INK.yellow),
    box(2.4, 0.2, 2.2, 4.6, 0.1, -3.6, INK.pale), can(0.9, 3.4, -4.6, 1.7, -3.6, INK.teal), can(0.9, 3.4, -2.6, 1.7, -4.2, INK.teal), pipe(0.12, 4, -2.6, 3.6, -3.6, INK.dark),
  ];
  for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) body.push(can(0.36, 4.6, x, 3.2, z, INK.steel));
  for (let k = 0; k < 6; k++) body.push(box(2.1, 0.06, 1.9, 4.6, 0.3 + k * 0.22, -3.6, INK.steel, { ry: k * 0.05 }));
  for (const x of [3.2, 4.9]) body.push(box(1.1, 0.05, 1, x, 1.74, 0, INK.steel));
  const move = [box(4.6, 1.1, 4.6, 0, 4.4, 0, INK.yellow), box(3, 0.5, 3, 0, 3.6, 0, INK.steel), can(0.7, 2, 0, 5.6, 0, INK.steel)];
  return { body: merge(body), glow: merge([-1, 1].map(e => hot(BOX.clone().scale(0.1, 0.16, 1.8).translate(e * 3.12, 5.8, 0), 0xffb040, 1.6))), move: merge(move), act: actor('rise', -1.7, 8) };
}
// Glue, starch and dye tanks with their pipes.
function tanks(): Machine {
  const body: BufferGeometry[] = [box(12, 0.3, 9.6, 0, 0.15, 0, INK.frame)];
  [[-4, -2.4, 1.8, 4.6, INK.cream], [0, -2.4, 1.8, 5.2, INK.pink], [4, -2.4, 1.8, 4.2, INK.teal], [-4, 2.2, 1.6, 3.4, INK.yellow], [0, 2.2, 1.6, 4, INK.blue], [4, 2.2, 1.6, 3, INK.orange]].forEach(([x, z, r, h, hex]) => {
    body.push(can(r, h, x, 0.5 + h / 2, z, hex, r, 18), tint(new SphereGeometry(r, 18, 6, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 0.4, 1).translate(x, 0.5 + h, z), hex));
    body.push(can(r + 0.05, 0.14, x, 1.4, z, INK.steel, r + 0.05, 18), can(r + 0.05, 0.14, x, h - 0.2, z, INK.steel, r + 0.05, 18), can(0.16, 1, x, h + 1.3, z, INK.steel, 0.16, 8));
  });
  for (const [y, z, hex] of [[5.8, -0.4, INK.red], [5.4, 0.1, INK.steel], [1, 0.2, INK.green], [0.6, 4.4, INK.yellow]] as const) body.push(pipe(0.15, 11.6, 0, y, z, hex));
  body.push(...fence(-5.8, 5.8, 0.3, 4.7));
  return still(body);
}
// --- Small units for the narrow gaps, 2.4 m wide ---
function silo(): Machine {
  return still([
    can(1.05, 4, 0, 3, 0, INK.cream, 1.05, 18), tint(new SphereGeometry(1.05, 18, 6, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, 5, 0), INK.teal),
    tint(new ConeGeometry(1.05, 1, 18).rotateX(Math.PI).translate(0, 0.5, 0), INK.steel), can(1.09, 0.3, 0, 4.2, 0, INK.teal, 1.09, 18), can(0.12, 1, 0.5, 5.6, 0, INK.steel, 0.12, 8),
    ...[[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].map(([x, z]) => box(0.14, 2.4, 0.14, x, 1.2, z, INK.frame)),
  ]);
}
// An arm swings a box from a pallet to a belt.
function robot(): Machine {
  const body = [can(0.62, 0.7, 0, 0.35, 0, INK.frame, 0.52, 16), box(1.8, 0.12, 1.8, 0, 0.06, 0, INK.yellow)];
  const move = [
    can(0.46, 0.5, 0, 0.95, 0, INK.orange, 0.4, 16), box(0.36, 1.7, 0.4, 0.08, 1.95, 0, INK.orange, { rz: -0.1 }), pipe(0.28, 0.62, 0.18, 2.8, 0, INK.dark, 'z', 14),
    box(1.05, 0.28, 0.3, 0.68, 2.68, 0, INK.orange, { rz: -0.24 }), box(0.14, 0.8, 0.14, 1.12, 2.15, 0, INK.steel), box(0.5, 0.07, 0.5, 1.12, 1.76, 0, INK.dark), ...carton(0.48, 1.12, 1.34, 0),
  ];
  return { body: merge(body), glow: null, move: merge(move), act: actor('swing', 1.3, 14) };
}
// A wrapped pallet of flat card.
function pallet(): Machine {
  const body = [box(2, 0.16, 2, 0, 0.08, 0, INK.pale)];
  for (let k = 0; k < 6; k++) body.push(box(1.8, 0.3, 1.8, 0, 0.33 + k * 0.33, 0, k % 2 ? INK.card : INK.pale, { ry: (k % 3 - 1) * 0.03 }));
  for (const e of [-0.5, 0.5]) body.push(box(0.05, 2.02, 1.86, e, 1.16, 0, INK.dark));
  return still(body);
}
// Drums of ink, in a cage.
function drums(): Machine {
  const body = [box(2.1, 0.16, 2.1, 0, 0.08, 0, INK.blue)];
  [INK.red, INK.yellow, INK.teal, INK.purple].forEach((hex, i) => {
    const x = i & 1 ? 0.5 : -0.5, z = i & 2 ? 0.5 : -0.5;
    for (const y of [0.16, 1.2]) body.push(can(0.44, 0.96, x, y + 0.48, z, hex, 0.44, 16), can(0.46, 0.05, x, y + 0.32, z, INK.steel, 0.46, 16), can(0.46, 0.05, x, y + 0.64, z, INK.steel, 0.46, 16));
  });
  return still(body);
}
// A tower prints a label and stamps it down.
function printer(): Machine {
  const body = [
    box(1.5, 2.4, 1.2, 0, 1.2, -0.3, INK.cream), box(1.56, 0.2, 1.26, 0, 2.45, -0.3, INK.purple), box(1, 0.7, 0.05, 0, 1.75, 0.32, INK.dark), box(1.5, 0.7, 0.8, 0, 0.35, 0.7, INK.frame),
    pipe(0.5, 0.4, 0, 3, -0.3, INK.pale, 'x', 20), pipe(0.12, 0.7, 0, 3, -0.3, INK.steel), can(0.05, 0.8, 0.6, 2.9, -0.7, INK.frame), ...carton(0.6, 0, 0.7, 0.75),
  ];
  return { body: merge(body), glow: merge([hot(new CylinderGeometry(0.1, 0.1, 0.24, 10).translate(0.6, 3.42, -0.7), 0xffb040, 1.4)]), move: merge([box(0.5, 0.12, 0.4, 0, 1.36, 0.72, INK.steel), box(0.12, 0.7, 0.12, 0, 1.7, 0.72, INK.steel)]), act: actor('rise', 0.4, 6) };
}
export const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.22 });
export const heat = new MeshBasicMaterial({ vertexColors: true });
export const MACHINES = { smelter, packer, splitter, baler, carousel, press, tanks };
export const SMALL = { silo, robot, pallet, drums, printer };
export type MachineId = keyof typeof MACHINES;
