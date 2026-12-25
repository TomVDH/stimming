// A diorama's big parts as a distance field on the graphics card, and the GLSL that walks through it.
import { Data3DTexture, FloatType, LinearFilter, NearestFilter, RedFormat, RedIntegerFormat, UnsignedByteType } from 'three';
import { makeField, thicken } from './field.js';
import type { Block } from './field.js';
import { f, v3 } from './lit.js';
import type { Lit } from './lit.js';

/** The field's room: its low corner, its size and its cells, in metres. */
export interface FieldBox { lo: [number, number, number]; size: [number, number, number]; cell: number }
const FIELD = (lo: number[], hi: number[], cell: number) => /* glsl */`
uniform highp sampler3D uField;
const vec3 F_LO = ${v3(lo)}, F_HI = ${v3(hi)};
float field(vec3 p) {
  vec3 c = clamp(p, F_LO + ${f(cell / 2)}, F_HI - ${f(cell / 2)});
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
export function makeSolids(blocks: readonly Block[], { lo, size, cell }: FieldBox, uniforms: Lit['uniforms']) {
  const F = makeField(blocks.map(b => thicken(b, cell * 1.4)), lo, size, cell);
  const dist = new Data3DTexture(F.dist, ...F.n), tones = new Data3DTexture(F.tone, ...F.n);
  Object.assign(dist, { format: RedFormat, type: FloatType, internalFormat: 'R16F', minFilter: LinearFilter, magFilter: LinearFilter });
  Object.assign(tones, { format: RedIntegerFormat, type: UnsignedByteType, internalFormat: 'R8UI', minFilter: NearestFilter, magFilter: NearestFilter });
  for (const t of [dist, tones]) { t.unpackAlignment = 1; t.needsUpdate = true; }
  uniforms.uField.value = dist;
  const field = FIELD(F.lo, F.hi, cell);
  return { cell, dist, tones, lo: F.lo, hi: F.hi, field, sun: field + SUN(Math.max(...blocks.map(b => b.hi[1])) + 0.5) };
}
export type Solids = ReturnType<typeof makeSolids>;
