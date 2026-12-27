// Raw WebGL2 twin of stormbase-tsl.ts. The host gives sbNoise(vec3):
// one tiled volume, smooth noise in x and round cells (eight per tile) in y.
// Subtract the fold drop from the distance. Use the same distance for light.
export const STORM_BASE = /* glsl */`
uniform vec3 uStormBase; // fold depth (km), width, edge light
uniform float uStormRim;
float sbWall(vec2 q, float turn) {
  if (dot(q, q) > 2.56) return 0.0;
  float r = length(q), a = turn - r * 2.6;
  float skew = dot(q, vec2(cos(a), sin(a)));
  float edge = r + skew * 0.16 + skew * skew * 0.09;
  return 1.0 - smoothstep(0.48, 1.26, edge);
}
float sbFold(vec2 xz, vec2 offset, float t) {
  vec2 p = xz / uStormBase.y;
  float seed = t * 0.0015;
  vec2 w = sbNoise(vec3(p / 12.0, seed + 0.31)) - vec2(0.5, 0.45);
  vec2 q = p + w * vec2(1.2, 0.75);
  vec2 roll = sbNoise(vec3(q / vec2(32.0, 12.0), seed + 0.76));
  vec2 lip = sbNoise(vec3(q / vec2(5.0, 2.6), seed + 0.12));
  // The shelf wraps around the updraft. Uneven spacing breaks the rings.
  float r = length(offset * vec2(0.74, 1.0)) / uStormBase.y;
  float arc = cos(r * 3.6 + 4.0 * roll.x + 1.2 * w.y + lip.x * 0.85 - t * 0.053);
  float crest = smoothstep(-0.8, 1.0, arc);
  return uStormBase.x * clamp((crest - 0.5) * 0.92 + (roll.y - 0.45) * 0.9 + (lip.y - 0.45) * 0.48, -0.8, 1.0);
}
vec3 sbLight(vec3 key, vec3 sky, float slope, float sunY, float nearBase) {
  float face = smoothstep(-0.45, 0.75, slope), low = 1.0 - smoothstep(0.05, 0.65, abs(sunY));
  vec3 rim = key * vec3(1.0, 0.88, 0.72) * (0.042 * low * face);
  return (rim + sky * vec3(0.67, 0.88, 1.0) * 0.22) * (face * nearBase * uStormBase.z);
}
// q points from the axis to this sample. xr counts radii.
float sbUpdraftRim(vec2 q, float xr, vec3 ray, vec3 sun, float od, float phase) {
  vec2 radial = q * inversesqrt(max(dot(q, q), 1e-10));
  vec2 view = ray.xz * inversesqrt(max(dot(ray.xz, ray.xz), 1e-10));
  float graze = max(0.0, 1.0 - abs(dot(radial, view)));
  float side = smoothstep(-0.1, 0.55, dot(radial, sun.xz));
  float rim = side * graze * (0.72 + 0.28 * graze) * smoothstep(0.4, 0.9, xr)
            * (1.0 - 0.68 * smoothstep(1.0, 1.46, xr));
  return uStormRim * rim * exp(-0.42 * od) * (0.65 + min(phase, 2.0));
}
`;

export const stormBaseUniform = (v: Record<string, number>) => [v.folds, v.span, v.grazing];

/** The host hangs a funnel from this height and gives its drop to the shader. */
export const wallDrop = (v: Record<string, number>, base: number, strength: number) =>
  Math.min(Math.max(0, base - 0.12), v.wall * strength);

/** sbWall on the CPU. x and z are offsets in wall radii, turn is in radians. */
export function wallProfile(x: number, z: number, turn: number) {
  const r = Math.hypot(x, z), a = turn - r * 2.6;
  const skew = x * Math.cos(a) + z * Math.sin(a);
  const t = Math.min(1, Math.max(0, (r + skew * 0.16 + skew * skew * 0.09 - 0.48) / 0.78));
  return 1 - t * t * (3 - 2 * t);
}
