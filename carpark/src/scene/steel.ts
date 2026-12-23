// The steel frame: H columns, I beams, bracing, joint plates and rails.
// Each material is one merged mesh. Its points are world metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeSurfacesGL } from '../../../shared/surfaces-gl.js';
import { renderer } from '../setup.ts';
import { B, F, R } from '../park.ts';
import { BAY, floorY, LINES, rowZ, tall, X0, zf } from './dims.ts';
import { room } from './env.ts';
import { scene } from './world.ts';

/** The frame's look; the Dev sheet (?dev) edits it. */
export const STEEL = { chips: 0.45, shine: 0.2, light: 1 };
const PAINT = new THREE.Color(0x5f6b68);

const S = makeSurfacesGL(THREE, renderer);
const uChips = { value: STEEL.chips };
const dressed: THREE.MeshStandardMaterial[] = [];
// Puts a shared surface on a standard material.
// bend lets the relief tilt the light.
// uv holds each part's own shift, so no two parts show the same rust.
export function skin(m: THREE.MeshStandardMaterial, surf: string, bend: boolean, own: Record<string, { value: number }>) {
  const names = Object.keys(own).map(n => `uniform float ${n};`).join('\n');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, S.u, own);
    s.vertexShader = 'varying vec3 vT, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = position + uv.xyx; vN = normal;\n#ifdef USE_INSTANCING\nvT.xz += float(gl_InstanceID) * vec2(0.618, 0.367);\nvN = mat3(instanceMatrix) * vN;\n#endif\nvN = mat3(modelMatrix) * vN;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vT, vN;\n${names}\n${S.glsl}\nSurf sfTint(Surf s, vec3 c) { s.color *= c; return s; }\nSurf sfMatt(Surf s) { s.rough = mix(s.rough, 1.0, 0.75); return s; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nSurf sf = ${surf};\ndiffuseColor.rgb = sf.color;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = sf.rough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${bend ? 'normal = normalize((viewMatrix * vec4(sf.normal, 0.0)).xyz);' : ''}`);
  };
  m.customProgramCacheKey = () => surf;
  return m;
}
/** Puts a steel surface on a material that mirrors the room. */
export function dress(m: THREE.MeshStandardMaterial, surf: string, bend: boolean) {
  m.envMap = room;
  m.envMapIntensity = STEEL.shine;
  dressed.push(m);
  return skin(m, surf, bend, { uChips });
}
export const painted = dress(new THREE.MeshStandardMaterial({ color: PAINT }), 'sfMetal(vT, normalize(vN), diffuse, uChips)', true);
const bare = dress(new THREE.MeshStandardMaterial({ metalness: 1 }), 'sfSteel(vT.yxz, normalize(vN).yxz)', false);

export function setSteel(k: keyof typeof STEEL, v: number) {
  STEEL[k] = v;
  uChips.value = STEEL.chips;
  painted.color.copy(PAINT).multiplyScalar(STEEL.light);
  for (const m of dressed) m.envMapIntensity = STEEL.shine;
}

const paint: THREE.BufferGeometry[] = [], rails: THREE.BufferGeometry[] = [];
/** Adds a box to a part list, in world metres. */
export const box = (list: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, tilt = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (tilt) g.rotateZ(tilt);
  const n = list.length, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, n * 0.618 % 2.4, n * 0.367 % 2.4);
  list.push(g.translate(x, y, z));
};

// Column and beam sizes, in metres.
export const COL = { w: 0.3, d: 0.2, t: 0.045 }, BEAM = { h: 0.26, d: 0.16, t: 0.04 };
// The beam top is the floor line.
const beamY = (y: number) => floorY(y) - BEAM.h / 2;

for (let i = 0; i <= B; i++) {
  const x = X0 + i * BAY.L;
  for (const [k, z] of LINES.entries()) {
    // The open side of the H faces out.
    // The inner columns are thinner, so a pallet can cross between two.
    const outer = k % R === 0, w = outer ? COL.w : COL.w - 0.03, t = outer ? COL.t : COL.t - 0.015;
    for (const s of [-1, 1]) box(paint, t, tall, COL.d, x + s * (w - t) / 2, tall / 2, z);
    box(paint, w - 2 * t, tall, 0.03, x, tall / 2, z);
    box(paint, COL.w + 0.2, 0.05, COL.d + 0.16, x, 0.025, z);
    // Stiffeners close the H at each beam flange.
    for (let y = 1; y <= F; y++) for (const s of [-1, 1]) box(paint, COL.w - 2 * COL.t, BEAM.t, COL.d - 0.02, x, beamY(y) + s * (BEAM.h - BEAM.t) / 2, z);
  }
  // Cross beams tie each column line to the next at each floor.
  for (let y = 1; y <= F; y++) for (let k = 0; k < R; k++) {
    const len = LINES[k] - LINES[k + 1] - COL.d, z = (LINES[k] + LINES[k + 1]) / 2;
    for (const s of [-1, 1]) box(paint, 0.14, BEAM.t, len, x, beamY(y) + s * (BEAM.h - BEAM.t) / 2, z);
    box(paint, 0.03, BEAM.h - 2 * BEAM.t, len, x, beamY(y), z);
  }
}
for (let b = 0; b < B; b++) {
  const x = X0 + (b + 0.5) * BAY.L, len = BAY.L - COL.w;
  for (let y = 1; y <= F; y++) for (const z of LINES) {
    for (const s of [-1, 1]) box(paint, len, BEAM.t, BEAM.d, x, beamY(y) + s * (BEAM.h - BEAM.t) / 2, z);
    box(paint, len, BEAM.h - 2 * BEAM.t, 0.03, x, beamY(y), z);
    // An end plate and a haunch at each column.
    for (const s of [-1, 1]) {
      box(paint, 0.04, BEAM.h + 0.14, BEAM.d + 0.02, x + s * (len / 2 - 0.02), beamY(y) - 0.07, z);
      box(paint, 0.26, 0.1, 0.03, x + s * (len / 2 - 0.17), beamY(y) - BEAM.h / 2 - 0.05, z);
    }
  }
}
// The outer rails lie between the pallets and the columns, on brackets off the beams.
// The inner rails and the cross rails lie flush, so a pallet can cross over them.
const RAIL = 1.265;
for (let y = 0; y < F; y++) for (let r = 0; r < R; r++) for (const s of [-1, 1]) {
  const z = rowZ(r) + s * RAIL, outer = r === (s > 0 ? 0 : R - 1);
  box(rails, -2 * X0, 0.07, 0.05, 0, floorY(y) + (outer ? 0.035 : -0.03), z);
  if (y && outer) for (let i = 0; i < B * 4; i++) box(paint, 0.08, 0.05, 0.14, X0 + (i + 0.5) * BAY.L / 4, floorY(y) - 0.026, z + s * 0.05);
}
for (let y = 0; y < F; y++) for (let b = 0; b < B; b++) for (const s of [-1, 1]) {
  box(rails, 0.05, 0.07, 2 * (zf - 0.16), X0 + (b + 0.5) * BAY.L + s * 2.3, floorY(y) - 0.036, 0);
}

/** Takes faces off the last box: their numbers count +x, -x, +y, -y, +z, -z. */
export function open(list: THREE.BufferGeometry[], ...faces: number[]) {
  const g = list[list.length - 1], i = Array.from(g.index!.array);
  g.setIndex(i.filter((_, k) => !faces.includes(Math.floor(k / 6))));
}

/** Welds a part list into one mesh. */
export function weld(list: THREE.BufferGeometry[], m: THREE.Material) {
  const o = new THREE.Mesh(mergeGeometries(list), m);
  for (const g of list) g.dispose();
  scene.add(o);
  return o;
}
weld(paint, painted);
weld(rails, bare);
