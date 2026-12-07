// The meat shader: crust, stacked layers, fat and relief, drawn in code.
import { Color, DoubleSide, FrontSide, MeshStandardMaterial } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { room } from './env.ts';

// Tuning, edited by the Dev sheet.
// layers: stacked slices per unit of height. fat, char: how much shows.
// bump: relief depth. shine: how much the room glints in the fat.
export const MEAT = { layers: 46, fat: 0.8, char: 0.6, bump: 0.003, shine: 0.15 };
export type MeatKey = keyof typeof MEAT;

export const fleshU = {
  uSeed: { value: 0 },
  uLayers: { value: MEAT.layers },
  uFat: { value: MEAT.fat },
  uChar: { value: MEAT.char },
  uBump: { value: MEAT.bump },
  // A fresh cut, a first crust, a roast crust, fat, and char.
  uPale: { value: new Color('#bf9580') },
  uGold: { value: new Color('#b77a3e') },
  uRoast: { value: new Color('#6f3a1c') },
  uFatC: { value: new Color('#dcc3a0') },
  uCharC: { value: new Color('#2e160a') },
};

const NOISE = /* glsl */ `
float mHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float mNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mHash(i), mHash(i + vec3(1, 0, 0)), f.x),
                 mix(mHash(i + vec3(0, 1, 0)), mHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(mHash(i + vec3(0, 0, 1)), mHash(i + vec3(1, 0, 1)), f.x),
                 mix(mHash(i + vec3(0, 1, 1)), mHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float mFbm(vec3 p) { return mNoise(p) * 0.5 + mNoise(p * 2.03) * 0.3 + mNoise(p * 4.1) * 0.2; }

// The meat at a point: colour, relief height and roughness.
struct Mt { vec3 c; float h; float r; };
// Spit space: y runs up the spit. b is the crust brown.
Mt meat(vec3 p, float b, float edge) {
  vec3 q = p + uSeed;
  Mt m;
  // The layers: stacked slices, wavy and lumpy, each its own shade.
  float wave = (mFbm(q * vec3(3.0, 1.0, 3.0)) - 0.5) * 0.1 + (mNoise(q * vec3(14.0, 6.0, 14.0)) - 0.5) * 0.03;
  float ly = (p.y + wave) * uLayers;
  float id = floor(ly), f = fract(ly);
  float shade = mHash(vec3(id, uSeed, 3.1));
  vec3 inner = uPale * mix(0.8, 1.08, shade);
  // Some slices are pinker.
  inner *= mix(vec3(1.0), vec3(1.06, 0.9, 0.86), step(0.72, mHash(vec3(id, 7.0, uSeed))));
  // Fibres run round the spit inside each slice.
  float fib = mNoise(q * vec3(60.0, 240.0, 60.0));
  inner *= 0.9 + 0.14 * fib;
  // Fat sits between the slices: a thin cream line, broken in places.
  float seam = 1.0 - smoothstep(0.0, 0.06, min(f, 1.0 - f));
  float run = smoothstep(0.5, 0.75, mNoise(q * vec3(8.0, 2.0, 8.0) + id));
  float fat = seam * run * uFat * 0.8;
  // Small flecks of fat lie inside the slices.
  fat = max(fat, smoothstep(0.8, 0.92, mNoise(q * 40.0)) * 0.6 * uFat);
  inner = mix(inner, uFatC, fat);
  // The crust: golden at first, roast with more heat, crisp and uneven.
  // Its grain runs round the spit, as the slices do.
  float crisp = mFbm(q * vec3(30.0, 45.0, 30.0));
  // Lumps: chunks of meat stand out of the crust.
  float lump = mFbm(q * vec3(12.0, 9.0, 12.0) + 23.0);
  // Roast patches and golden patches: the heat does not reach all alike.
  float spot = smoothstep(0.3, 0.75, mFbm(q * vec3(6.0, 4.0, 6.0) + 11.0));
  vec3 crust = mix(uGold, uRoast, smoothstep(0.35, 1.0, b) * mix(0.45, 1.0, spot));
  crust *= mix(0.9, 1.08, shade) * (0.8 + 0.25 * crisp + 0.15 * lump);
  // The slices fuse in the heat; a crevice shows only in places.
  float gap = seam * smoothstep(0.45, 0.75, mNoise(q * vec3(10.0, 3.0, 10.0) + id * 1.7));
  crust *= 1.0 - 0.15 * gap;
  // Small crisp bits burn dark, most on the slice edges.
  float bits = mNoise(q * 55.0) * 0.6 + crisp * 0.4 + gap * 0.25;
  float burn = smoothstep(0.66, 0.82, bits) * smoothstep(0.6, 1.0, b) * uChar;
  crust = mix(crust, uCharC, burn);
  // A crust edge beside a fresh cut is a dark crisp rim.
  crust *= 1.0 - 0.45 * edge;
  // The crust starts with a ragged edge, not along the grid.
  float on = smoothstep(0.12, 0.42, b + (mNoise(q * 70.0) - 0.5) * 0.3);
  m.c = mix(inner, crust, on);
  // Crisp crust is bumpy; a cut shows grooves at the fat seams.
  m.h = mix(fib * 0.1 - seam * run * 0.3, crisp * 0.6 + lump * 1.4 - gap * 0.2 + burn * 0.3, on);
  // Fat and fresh cuts are moist; some crust spots glisten with fat.
  float drip = smoothstep(0.5, 0.8, mNoise(q * vec3(25.0, 12.0, 25.0) + 5.0));
  m.r = mix(mix(0.46, 0.3, fat), mix(0.6, 0.2, drip), on);
  return m;
}`;

const mats: MeshStandardMaterial[] = [];

// The cone, or a slice with crust on its front only.
// A slice reads its place on the cone from aSpit.
export function fleshMaterial(slice = false) {
  const m = new MeshStandardMaterial({ roughness: 0.5, metalness: 0, envMap: room, envMapIntensity: MEAT.shine, side: slice ? DoubleSide : FrontSide });
  // The two kinds need their own shader programs.
  m.customProgramCacheKey = () => slice ? 'doner-slice' : 'doner-cone';
  mats.push(m);
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, fleshU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aBrown;
${slice ? 'attribute vec3 aSpit;' : ''}
varying vec3 vSpit;
varying float vBrown;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSpit = ${slice ? 'aSpit' : 'transformed'};
vBrown = aBrown;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uSeed, uLayers, uFat, uChar, uBump;
uniform vec3 uPale, uGold, uRoast, uFatC, uCharC;
varying vec3 vSpit;
varying float vBrown;
${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${slice ? `// The back of a slice is the fresh cut.
Mt mt = meat(vSpit, gl_FrontFacing ? vBrown : 0.0, 0.0);` : `// A steep change in brown marks the edge of a cut.
float edge = smoothstep(25.0, 70.0, fwidth(vBrown) / max(length(fwidth(vSpit)), 1e-5)) * step(0.3, vBrown);
Mt mt = meat(vSpit, vBrown, edge);`}
diffuseColor.rgb = mt.c;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
${slice ? '// A slice lies under the key light; keep it matt.' : ''}
roughnessFactor = ${slice ? 'max(mt.r, 0.62)' : 'mt.r'};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
// Relief from the meat height, by screen derivatives: no normal map.
{
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  float hx = dFdx(mt.h), hy = dFdy(mt.h);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2) * uBump;
  normal = normalize(abs(det) * normal - g);
}`);
  };
  return m;
}

// Sets the uniforms and the glint from MEAT.
export function setMeat() {
  fleshU.uLayers.value = MEAT.layers;
  fleshU.uFat.value = MEAT.fat;
  fleshU.uChar.value = MEAT.char;
  fleshU.uBump.value = MEAT.bump;
  for (const m of mats) m.envMapIntensity = MEAT.shine;
}
