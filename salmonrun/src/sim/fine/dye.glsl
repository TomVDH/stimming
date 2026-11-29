// Fine pass 8: the MacCormack correction, then new dye and foam.
// The correction undoes most of the blur a plain backward look adds.
// r: streak dye, 0 to 1. g: cream foam, 0 to 0.75.
uniform sampler2D uVel;
uniform sampler2D uDye;
uniform sampler2D uHat;
uniform float uTime;
// Foam lasts about this many seconds; tannin foam lingers.
uniform float uFoamLife;

float dh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float dn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dh(i), dh(i + vec2(1.0, 0.0)), f.x), mix(dh(i + vec2(0.0, 1.0)), dh(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 fs = fineSize(), x = gl_FragCoord.xy, q = coarseAt(x);
  vec2 v = texelFetch(uVel, ivec2(x), 0).xy;
  vec4 hat = texelFetch(uHat, ivec2(x), 0);
  // Look forward from the carried value to see how much it blurred.
  vec4 back = texture(uHat, (x + uDt * v / uDxF) / fs);
  vec4 now = texelFetch(uDye, ivec2(x), 0);
  vec4 d = hat + 0.5 * (now - back);
  // Keep the result inside the four texels the backward look read.
  vec2 b = x - uDt * v / uDxF - 0.5;
  ivec2 i = ivec2(floor(b));
  ivec2 top = ivec2(fs) - 1;
  vec4 s0 = texelFetch(uDye, clamp(i, ivec2(0), top), 0), s1 = texelFetch(uDye, clamp(i + ivec2(1, 0), ivec2(0), top), 0);
  vec4 s2 = texelFetch(uDye, clamp(i + ivec2(0, 1), ivec2(0), top), 0), s3 = texelFetch(uDye, clamp(i + ivec2(1, 1), ivec2(0), top), 0);
  d = clamp(d, min(min(s0, s1), min(s2, s3)), max(max(s0, s1), max(s2, s3)));

  float h = coarseDepth(q);
  // New streak dye from time-varying noise; nothing repeats.
  float src = dn(q * 0.55 + vec2(uTime * 0.11, uTime * 0.07)) * 0.6 + dn(q * 1.7 - uTime * 0.23) * 0.4;
  float shore = 1.0 - smoothstep(0.04, 0.18, h);
  float inflow = 1.0 - smoothstep(1.0, 4.0, q.y);
  d.r = mix(d.r, src, clamp(uDt * (0.03 + 2.5 * shore + 4.0 * inflow), 0.0, 1.0));

  // Foam: the solve's foam cover feeds it in clumps, never past the local supply.
  // The flow carries it off in trails that fade slowly.
  float cover = min(cBilinear(q, 3), 1.0);
  float clump = smoothstep(0.45, 0.75, dn(x * 0.09 + vec2(uTime * 0.6, -uTime * 0.4)));
  d.g = max(d.g * exp(-uDt / uFoamLife), cover * clump * 0.75);

  if (h < EPS) d = vec4(0.5, 0.0, 0.0, 1.0);
  o = vec4(d.rg, 0.0, 1.0);
}
