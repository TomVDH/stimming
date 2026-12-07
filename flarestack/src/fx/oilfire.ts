// The oil fire at a wreck: flame tongues that climb and lean down the wind.
// This is a free module: every input is an argument; it reads no toy state.
// It works in metres and samples the shared volume noise (shared/volnoise.ts).
// The plan lifts it to shared/oilfire.ts after Tom's yes.

/** Oil fire colour by heat, 0 to about 1.1: deep red, orange, then yellow; never white. */
export const OIL_BODY = /* glsl */`
vec3 oilbody(float T) {
  vec3 c = mix(vec3(0.45, 0.04, 0.005), vec3(1.0, 0.28, 0.035), smoothstep(0.1, 0.5, T));
  return mix(c, vec3(1.25, 0.6, 0.14), smoothstep(0.5, 1.1, T));
}`;

/**
 * The flame volume and a short march through it. Put OIL_BODY before it.
 * oilFire(ro, rd, at, h, r, t, wind, gain, jit, vol, dz) gives the flame's light in rgb and its transmittance in a.
 * at is the flame's foot; h its height and r its foot radius, in metres; t is seconds; wind is in m/s.
 * dz is the depth where the ray first meets flame, or -1.
 */
export const OIL_FIRE = /* glsl */`
// The flame at q, in metres from its foot. rgb is light per metre; a is the body that hides what lies behind.
vec4 oilFireAt(vec3 q, float h, float r, float t, vec2 wind, sampler3D vol) {
  if (q.y < 0.0 || q.y > h * 1.3) return vec4(0.0);
  // The flame climbs at about 20 m/s, so the wind bends it over as it climbs.
  q.xz -= wind * q.y / 20.0;
  float y = q.y / h;
  // Big tongues climb fast; small licks climb faster.
  float n = texture(vol, vec3(q.x / 110.0, q.y / 140.0 - t * 0.18, q.z / 110.0)).r;
  float m = texture(vol, vec3(q.x / 38.0 + 0.3, q.y / 45.0 - t * 0.55, q.z / 38.0)).g;
  float k = 0.65 * n + 0.35 * m;
  // The column narrows to tips; the noise tears its edge and its top.
  float rad = length(q.xz) / (r * (1.0 - 0.55 * y));
  float f = smoothstep(1.0, 0.55, rad + (0.5 - k) * 0.9) * smoothstep(1.0, 0.55, y + (0.5 - k) * 0.7);
  if (f <= 0.0) return vec4(0.0);
  // The foot and the core burn hot; the tips burn cool.
  float T = (1.15 - 0.8 * y) * (0.55 + 0.7 * k) * (1.0 - 0.4 * min(rad, 1.0));
  return vec4(oilbody(T) * f / r, f * 1.2 / r);
}
vec4 oilFire(vec3 ro, vec3 rd, vec3 at, float h, float r, float t, vec2 wind, float gain, float jit, sampler3D vol, out float dz) {
  dz = -1.0;
  if (gain <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  // One sphere bounds the flame and its lean; a ray that misses it does no work.
  vec2 lean = wind * h / 20.0;
  vec3 c = at + vec3(lean.x * 0.5, h * 0.6, lean.y * 0.5);
  float R = length(vec2(h * 0.7, r)) + length(lean) * 0.5;
  vec3 oc = c - ro;
  float tb = dot(oc, rd), h2 = R * R - dot(oc, oc) + tb * tb;
  if (h2 <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  float hw = sqrt(h2);
  const int N = 20;
  float dt = 2.0 * hw / float(N);
  float s = max(tb - hw, 0.0) + dt * jit;
  vec3 L = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < N; i++) {
    vec4 e = oilFireAt(ro + rd * s - at, h, r, t, wind, vol);
    if (e.a > 0.0) {
      if (dz < 0.0) dz = s;
      L += T * e.rgb * gain * dt;
      T *= exp(-e.a * dt);
    }
    s += dt;
  }
  return vec4(L, T);
}`;
