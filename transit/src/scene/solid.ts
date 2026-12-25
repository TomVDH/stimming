// The block's big parts as a distance field on the graphics card, and the GLSL that walks through it.
import { Data3DTexture, FloatType, LinearFilter, NearestFilter, RedFormat, RedIntegerFormat, UnsignedByteType } from 'three';
import { BLOCK } from '../dims.ts';
import { makeField, thicken } from '../../../shared/diorama/field.js';
import { BLOCKS } from './grey.ts';
import { f, uniforms, v3 } from './lit.ts';

export const LO: [number, number, number] = [-70, BLOCK.base - 0.2, -138], CELL = 0.6;
const SIZE: [number, number, number] = [144, 22.8 - LO[1], BLOCK.front + 138];
const FIELD = (lo: number[], hi: number[]) => /* glsl */`
uniform highp sampler3D uField;
const vec3 F_LO = ${v3(lo)}, F_HI = ${v3(hi)};
float field(vec3 p) {
  vec3 c = clamp(p, F_LO + ${f(CELL / 2)}, F_HI - ${f(CELL / 2)});
  // Past the ends in x the lines run on as they are.
  float d = texture(uField, (c - F_LO) / (F_HI - F_LO)).r, o = length(p.yz - c.yz);
  return o > 0.0 ? max(d, 0.0) + o : d;
}
`;
const SUN = (top: number) => /* glsl */`
// How much of the sun reaches p. The edge of a shadow widens with the way from its caster.
float fieldSun(vec3 p, vec3 n, vec3 l, float wide) {
  p += n * 0.32;
  float t = 0.12, open = 1.0;
  for (int i = 0; i < 44; i++) {
    vec3 q = p + l * t;
    if (q.y > ${f(top)} || q.z > F_HI.z) break;
    float h = field(q);
    if (h <= 0.0) return 0.0;
    open = min(open, h / (wide * t + 0.02));
    t += clamp(h, 0.15 + 0.006 * t, 14.0);
  }
  return smoothstep(0.0, 1.0, open);
}
`;
/** Makes the field's two pictures. field is the GLSL of field(), and sun that of fieldSun() after it. */
export function solids() {
  const F = makeField(BLOCKS.map(b => thicken(b, CELL * 1.4)), LO, SIZE, CELL);
  const dist = new Data3DTexture(F.dist, ...F.n), tones = new Data3DTexture(F.tone, ...F.n);
  Object.assign(dist, { format: RedFormat, type: FloatType, internalFormat: 'R16F', minFilter: LinearFilter, magFilter: LinearFilter });
  Object.assign(tones, { format: RedIntegerFormat, type: UnsignedByteType, internalFormat: 'R8UI', minFilter: NearestFilter, magFilter: NearestFilter });
  for (const t of [dist, tones]) { t.unpackAlignment = 1; t.needsUpdate = true; }
  uniforms.uField.value = dist;
  const field = FIELD(F.lo, F.hi);
  return { dist, tones, lo: F.lo, hi: F.hi, field, sun: field + SUN(Math.max(...BLOCKS.map(b => b.hi[1])) + 0.5) };
}
export type Solids = ReturnType<typeof solids>;
