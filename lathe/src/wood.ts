// Wood drawn in code: growth rings round an offset pith, pores and ray flecks.
// The grain lives in piece space, so it turns with the piece.
import { Color, Matrix4, MeshStandardMaterial, Vector2 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';

// Beech: pale pink tan early wood, a little darker late wood, small dark flecks.
export const BEECH = {
  early: new Color('#dcb48c'), late: new Color('#bf9068'), fleck: new Color('#9a6a46'),
  rings: 22, wobble: 0.035,
};

export const woodU = {
  uPieceInv: { value: new Matrix4() },
  uPith: { value: new Vector2(-0.9, 0.7) },
  uSeed: { value: 0 },
  uRings: { value: BEECH.rings },
  uWobble: { value: BEECH.wobble },
  uEarly: { value: BEECH.early.clone() },
  uLate: { value: BEECH.late.clone() },
  uFleck: { value: BEECH.fleck.clone() },
  // The angle the piece turns in one frame; the grain smears over it.
  uBlur: { value: 0 },
  // The uncut surface is duller than fresh wood.
  uSkin: { value: 0.72 },
};

// Dev tuning: the shutter scales the smear.
export const GRAIN = { shutter: 1 };

const NOISE = /* glsl */ `
float wHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wHash(i), wHash(i + vec3(1, 0, 0)), f.x),
                 mix(wHash(i + vec3(0, 1, 0)), wHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(wHash(i + vec3(0, 0, 1)), wHash(i + vec3(1, 0, 1)), f.x),
                 mix(wHash(i + vec3(0, 1, 1)), wHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Piece space: x runs along the grain, the pith runs parallel to x.
vec3 wood(vec3 p) {
  vec3 s = p + uSeed;
  vec2 q = p.yz - uPith;
  float d = length(q) + uWobble * (wNoise(s * vec3(0.7, 2.5, 2.5)) - 0.5) * 2.0;
  float ring = fract(d * uRings);
  // Late wood: a band that darkens toward the ring line, then a sharp edge.
  float late = smoothstep(0.5, 0.95, ring) * (1.0 - smoothstep(0.95, 1.0, ring));
  // Pores: long thin streaks along the grain.
  float pore = wNoise(s * vec3(6.0, 160.0, 160.0));
  // Rays: short dark flecks, the mark of beech.
  float fleck = smoothstep(0.8, 0.92, wNoise(s * vec3(55.0, 120.0, 120.0)));
  vec3 c = mix(uEarly, uLate, late * 0.85);
  c *= 0.9 + 0.14 * pore;
  return mix(c, uFleck, fleck * 0.55);
}
// The grain smeared over the turn of one frame.
vec3 woodTurned(vec3 p) {
  if (uBlur < 0.002) return wood(p);
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 6; k++) {
    float a = (float(k) / 5.0 - 0.5) * uBlur;
    float c = cos(a), s = sin(a);
    sum += wood(vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z));
  }
  return sum / 6.0;
}
`;

// end: the material for a sawn end face, which shows end grain.
export function woodMaterial(end: boolean) {
  const m = new MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, woodU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform mat4 uPieceInv;
varying vec3 vPP;
${end ? '' : 'attribute float aCut;'}
varying float vCut;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vPP = (uPieceInv * modelMatrix * vec4(transformed, 1.0)).xyz;
vCut = ${end ? '0.0' : 'aCut'};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec2 uPith;
uniform float uSeed, uRings, uWobble, uBlur, uSkin;
uniform vec3 uEarly, uLate, uFleck;
varying vec3 vPP;
varying float vCut;
${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
// Fresh wood is bright; the old skin and the sawn ends are dull.
diffuseColor.rgb = woodTurned(vPP) * mix(uSkin, 1.0, vCut) * ${end ? '0.78' : '1.0'};`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = ${end ? '0.95' : 'mix(0.88, 0.5, vCut)'};`);
  };
  return m;
}

// A fresh blank comes from another part of the tree.
export function newGrain(rand: () => number = Math.random) {
  const a = rand() * Math.PI * 2, d = 0.7 + rand() * 1.2;
  woodU.uPith.value.set(Math.cos(a) * d, Math.sin(a) * d);
  woodU.uSeed.value = rand() * 100;
  woodU.uRings.value = BEECH.rings * (0.8 + rand() * 0.4);
}
