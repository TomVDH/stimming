// Billows for WebGL2: round smoke lobes that ride a gas (three.js 0.170). billows-tsl.ts is the main version.
// The gas is fluid3d.ts, and the lobes are volnoise.ts. The host marches and lights the smoke itself.
//
// Use:
//   const bi = createBillows(THREE, renderer, fluid, { cells, tiles, per });
//   bi.set({ lobe, depth, fine, micro, life, fade });
//   bi.step(dt);                       // after each fluid.step(dt)
// The host's shader pastes `${fluid.head}${BILLOWS_GLSL}` and spreads bi.uniforms.
import type * as Three from 'three';
import type { createFluid3D } from './fluid3d.js';
import { BILLOWS, VOL_MEAN, billowTurn, type BillowValues } from './billows-fx.js';
import { volTex } from './volnoise.js';

const MEAN = VOL_MEAN.toFixed(4);

/** The lobes in GLSL. It needs the gas head. */
export const BILLOWS_GLSL = /* glsl */`
precision highp sampler3D;
uniform sampler2D uBiOffA, uBiOffB;
uniform sampler3D uBiVol;
// Lobe size in cells, depth, fine detail; then the weights of the two noise sets.
uniform vec3 uBi;
uniform vec2 uBiW;
// A third size of lobe, and how much thin smoke fades.
uniform float uBiMicro, uBiFade;
// How far the gas has carried each noise set at a cell.
void biDrift(vec3 c, out vec3 oa, out vec3 ob) { oa = S(uBiOffA, c).xyz; ob = S(uBiOffB, c).xyz; }
// Round lobes that ride the gas, 0 in a crease and 1 on a crown.
// Two noise sets take turns: one swells while the other sinks. The squares of their weights add up to 1.
// oa and ob are the gas's drift at the point; close neighbours share them.
float biLobes(vec3 c, vec3 oa, vec3 ob, bool fine) {
  vec3 a = (c + oa) / uBi.x, b = (c + ob) / uBi.x + 0.37;
  // The sum round the mean keeps its spread at every weight, so the smoke never fills in or thins out with the turn.
  float n = ${MEAN} + dot(uBiW, vec2(texture(uBiVol, a).b, texture(uBiVol, b).b) - ${MEAN});
  if (fine) n += uBi.z * dot(uBiW, vec2(texture(uBiVol, a * 3.7).g, texture(uBiVol, b * 3.7).g) - ${MEAN});
  if (fine && uBiMicro > 0.0) n += uBiMicro * dot(uBiW, vec2(texture(uBiVol, a * 9.1).g, texture(uBiVol, b * 9.1).g) - ${MEAN});
  return n;
}
// The depth inside the billowed smoke: over 0 is smoke. soft 1 is mist, with shallow lobes.
// Thin smoke that fades has shallow creases, so it does not break into balls.
float biBulge(float body, float soft, float n) { return body / (body + 0.22) - uBi.y * (1.0 - n) * (1.0 - 0.7 * uBiFade * smoothstep(0.28, 0.02, body)) * (1.0 - 0.9 * soft); }
// The smoke's density from that depth.
float biDensity(float f, float body) { return smoothstep(0.0, 0.14, f) * (0.6 + body) * 1.6 * mix(1.0, smoothstep(0.0, 0.4, body), uBiFade); }
`;

// Each cell keeps the way back to its rest place, in cells. A fresh set starts at 0.
const CARRY = /* glsl */`
uniform sampler2D tVel, tOff;
uniform float uDt, uKeep;
out vec4 o;
void main() {
  ivec3 c = cellOf(gl_FragCoord.xy);
  vec3 pc = vec3(c) + 0.5, d = F(tVel, c).xyz * uDt / CELL;
  o = vec4(S(tOff, pc - d).xyz * uKeep - d, 0.0);
}`;

export type BillowOptions = {
  /** The gas grid's cells, and its slices per atlas row. */
  cells: readonly [number, number, number]; tiles: number;
  /** Cells in one unit of the knobs' lengths. Default 1. */
  per?: number;
  /** The size of the noise volume. Default 64. */
  noise?: number;
};

export function createBillows(THREE: typeof Three, renderer: Three.WebGLRenderer, fluid: ReturnType<typeof createFluid3D>, { cells: [NX, NY, NZ], tiles, per = 1, noise = 64 }: BillowOptions) {
  type Pair = [Three.WebGLRenderTarget, Three.WebGLRenderTarget];
  const all: Three.WebGLRenderTarget[] = [];
  const grid = () => {
    const t = new THREE.WebGLRenderTarget(NX * tiles, NZ * Math.ceil(NY / tiles), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    t.texture.generateMipmaps = false;
    all.push(t);
    return t;
  };
  /** Two grids of drift: one to read and one to write. */
  const pair = (): Pair => [grid(), grid()];
  const off: [Pair, Pair] = [pair(), pair()];
  const carryU = { tVel: { value: null as Three.Texture | null }, tOff: { value: null as Three.Texture | null }, uDt: { value: 0 }, uKeep: { value: 1 } };
  const mCarry = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fluid.vertex, fragmentShader: fluid.head + CARRY, uniforms: carryU, depthTest: false, depthWrite: false });
  const uniforms = {
    uBiVol: { value: volTex(THREE, renderer, noise) },
    uBiOffA: { value: off[0][0].texture as Three.Texture }, uBiOffB: { value: off[1][0].texture as Three.Texture },
    uBi: { value: new THREE.Vector3() }, uBiW: { value: new THREE.Vector2(1, 0) }, uBiMicro: { value: 0 }, uBiFade: { value: 0 },
  };
  const v: BillowValues = { ...BILLOWS };
  const turn = billowTurn();

  function set(next: Readonly<Partial<Record<string, number>>> = {}) {
    for (const k of Object.keys(v) as (keyof BillowValues)[]) { const x = next[k]; if (typeof x === 'number') v[k] = x; }
    uniforms.uBi.value.set(v.lobe * per, v.depth, v.fine);
    uniforms.uBiMicro.value = v.micro;
    uniforms.uBiFade.value = v.fade;
  }
  set();

  /** Moves one grid of drift with the gas; keep 1 holds all of it. */
  function carry(p: Pair, dt: number, keep: number) {
    carryU.tVel.value = fluid.vel;
    carryU.uDt.value = dt;
    carryU.uKeep.value = keep;
    carryU.tOff.value = p[0].texture;
    fluid.pass(mCarry, p[1]);
    p.reverse();
  }
  /** Moves the noise with the gas. A set starts afresh while it is hidden. */
  function step(dt: number) {
    const [a, b] = turn.next(dt, v.life) as [{ weight: number; keep: number }, { weight: number; keep: number }];
    carry(off[0], dt, a.keep); carry(off[1], dt, b.keep);
    uniforms.uBiOffA.value = off[0][0].texture;
    uniforms.uBiOffB.value = off[1][0].texture;
    uniforms.uBiW.value.set(a.weight, b.weight);
  }
  /** Puts every lobe back at its rest place. */
  function clear() {
    turn.clear();
    const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    for (const t of all) { renderer.setRenderTarget(t); renderer.clear(); }
    renderer.setRenderTarget(null);
    renderer.setClearColor(c, a);
  }
  function dispose() { for (const t of all) t.dispose(); mCarry.dispose(); }
  return { uniforms, set, step, clear, dispose, pair, carry };
}
export type Billows = ReturnType<typeof createBillows>;
