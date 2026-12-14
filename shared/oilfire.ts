// Shared fire and smoke for WebGL: an oil fire's flame volume and its black smoke plume.
// GLSL strings for three.js 0.170 or raw WebGL2; fire.js is the WebGPU fire.
// Every input is an argument; the module reads no toy state. It works in metres.
// The shader samples the shared volume noise (shared/volnoise.ts) through a sampler3D argument.
// The GLSL moved here word for word from Flare stack's src/fx; Flare stack is the reference.
// Paste OIL_BODY, then OIL_FIRE, for the flame; paste PLUME for the smoke (stimming-oilf).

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

// The smoke plume: it climbs, bends down the wind, and levels out under a cap.
// A calm lets it climb steeply; a gale drags it low along the sea.
/**
 * smokePlume(ro, rd, src, wind, t, h0, cap, on, maxLen, key, haze, glow, alb, fogFar, jit, vol, dz)
 * gives the plume's light in rgb and its transmittance in a.
 * src is the fire's foot; h0 the height where smoke leaves the flames; cap the height where it levels out.
 * on holds the seconds when the fire starts and stops burning; maxLen caps the plume's length in metres.
 * key, haze and glow are the light from the sky key, the haze and the fire below; alb is the smoke's albedo.
 * dz is the depth where the ray first meets smoke, or -1.
 */
export const PLUME = /* glsl */`
// The plume's frame: x runs down the wind from the source, y is height, z runs across.
// up is 1 on the plume's top and 0 under it.
float plumeAt(vec3 q, float t, float U, float h0, float cap, vec2 on, sampler3D vol, out float up) {
  up = 0.5;
  if (q.x < 0.0) return 0.0;
  // The smoke here left the fire x / U seconds ago; it is only there if the fire burnt then.
  float tau = t - q.x / (0.9 * U);
  float e = smoothstep(on.x, on.x + 12.0, tau) * (1.0 - smoothstep(on.y - 60.0, on.y, tau));
  if (e <= 0.0) return 0.0;
  // Buoyant rise, after Briggs: the stronger the wind, the lower the plume.
  float raw = h0 + 46.0 * pow(q.x + 20.0, 0.667) / max(U, 2.0);
  // A soft minimum levels the plume out under the cap.
  float h = -60.0 * log(exp(-raw / 60.0) + exp(-cap / 60.0));
  float lev = smoothstep(cap - 250.0, cap + 100.0, raw);
  // The plume widens as it goes; under the cap it flattens and spreads.
  float r = 35.0 + 0.16 * q.x;
  // Big puffs swell and pinch along the plume as the fire surges.
  float puff = texture(vol, vec3((q.x - t * U * 0.9) / 1400.0, 0.37, t * 0.002)).r;
  r *= 0.7 + 0.75 * puff;
  float ry = r * mix(1.0, 0.4, lev), rz = r * mix(1.0, 1.7, lev);
  vec2 c = vec2((q.y - h) / ry, q.z / rz);
  float rr = length(c);
  if (rr > 1.5) return 0.0;
  // The billows ride the wind; a slow warp rolls them over.
  vec3 w = vec3(q.x - t * U * 0.9, q.y, q.z) / 220.0;
  w += (texture(vol, w * 0.5 + vec3(t * 0.004)).rgb - 0.5) * 0.5;
  // Worley cells give round billows; fine cells bite their edges.
  float n = 0.5 * texture(vol, w).b + 0.3 * texture(vol, w * 2.3).g + 0.2 * texture(vol, w * 5.1).g;
  float d = smoothstep(0.95, 0.65, rr + (0.5 - n) * 1.7);
  up = clamp(c.x * 0.5 + 0.5, 0.0, 1.0);
  // The smoke is thick near the fire and thins as it spreads.
  return d * e * clamp(1.6 * pow(35.0 / r, 0.6), 0.25, 1.6);
}
vec4 smokePlume(vec3 ro, vec3 rd, vec3 src, vec2 wind, float t, float h0, float cap, vec2 on, float maxLen,
                vec3 key, vec3 haze, vec3 glow, float alb, float fogFar, float jit, sampler3D vol, out float dz) {
  dz = -1.0;
  float U = max(length(wind), 1.0);
  vec2 wd = wind / U, wa = vec2(-wd.y, wd.x);
  float len = clamp((t - on.x) * U * 0.9, 0.0, maxLen);
  if (len <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  // The ray in the plume's frame.
  vec3 o = ro - src;
  vec3 P = vec3(dot(o.xz, wd), o.y, dot(o.xz, wa));
  vec3 D = vec3(dot(rd.xz, wd), rd.y, dot(rd.xz, wa));
  // One box bounds the plume; a ray that misses it does no work.
  // The widest puff, spread under the cap, at the edge of the noise.
  float rm = (35.0 + 0.16 * len) * 1.45 * 1.7 * 1.5;
  vec3 lo = vec3(0.0, 0.0, -rm), hi = vec3(len, cap + rm * 0.6 + 60.0, rm);
  vec3 inv = 1.0 / D;
  vec3 ta = (lo - P) * inv, tb = (hi - P) * inv;
  vec3 tn = min(ta, tb), tf = max(ta, tb);
  float t0 = max(max(tn.x, tn.y), max(tn.z, 0.0)), t1 = min(min(tf.x, tf.y), tf.z);
  if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);
  const int N = 32;
  float dt = (t1 - t0) / float(N);
  float s = t0 + dt * jit;
  vec3 L = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < N; i++) {
    vec3 q = P + D * s;
    float up;
    // The plume's far end fades out before the box ends.
    float d = plumeAt(q, t, U, h0, cap, on, vol, up) * smoothstep(maxLen, maxLen * 0.7, q.x);
    if (d > 0.001) {
      if (dz < 0.0) dz = s;
      // Black smoke is dense: a hundred metres of it hides the sky.
      float a = 1.0 - exp(-d * 0.02 * dt);
      // Its top takes the sky's light; the fire warms its underside near the source.
      vec3 lit = alb * (key * (0.35 + 0.65 * up) + haze * 0.6) + glow * exp(-q.x / 250.0) * (1.0 - up);
      lit = mix(lit, haze, min(1.0, s / fogFar) * 0.35);
      L += T * a * lit;
      T *= 1.0 - a;
      if (T < 0.02) break;
    }
    s += dt;
  }
  return vec4(L, T);
}`;
