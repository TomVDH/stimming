// Dew web shaders: the dawn backdrop, the silk, the drops, the final grade.
// World units: the short side spans 2; y points up.

// Shared noise and the camera's depth of field.
const COMMON = /* glsl */`
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
// The web plane leans away to the right, so that side goes soft.
uniform vec2 uTilt;
uniform float uFocus, uCoc;
float coc(vec2 p) { return abs(dot(p, uTilt) - uFocus) * uCoc; }
`;

// The backdrop: haze, far grass and lit beads out of focus. Drawn once per size.
export const BG_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec2 uScale;
uniform vec2 uSun;
// Branches: centre line a to b in xy and zw; widths at each end.
uniform vec4 uBr[9];
uniform vec2 uBw[9];
uniform float uSunK, uDay;
${COMMON}
// One branch: a tapered capsule with a knobbly edge, soft by its blur.
// Returns cover, and the side across the branch in y.
vec2 branch(vec2 p, vec4 s, vec2 w) {
  vec2 a = s.xy, e = s.zw - s.xy;
  float t = clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0);
  vec2 q = a + e * t, n = normalize(vec2(-e.y, e.x));
  float r = mix(w.x, w.y, t) * (1.0 + 0.18 * (vnoise(vec2(t * length(e) * 26.0, 0.0)) - 0.5));
  float soft = 0.003 + coc(q) * 0.6;
  float d = length(p - q);
  return vec2(1.0 - smoothstep(r - soft, r + soft, d), dot(p - q, n) / max(r, 1e-4));
}
void main() {
  vec2 p = (vUv * 2.0 - 1.0) / uScale;
  float uAsp = uScale.y / uScale.x;
  float d = length(p - uSun);
  // The sky low behind the grass: warm near the sun, cool below.
  // First light is grey and cold; the day lifts and warms it.
  vec3 low = mix(vec3(0.003, 0.007, 0.006), vec3(0.008, 0.016, 0.009), uDay);
  vec3 high = mix(vec3(0.035, 0.045, 0.045), vec3(0.075, 0.08, 0.055), uDay);
  float g = smoothstep(-1.2, 1.3, p.y + 0.25 * (fbm(p * 0.8) - 0.5) - 0.35 * p.x / max(uAsp, 1.0));
  vec3 col = mix(low, high, g);
  // Far grass in deep blur: tall soft shapes, darker low down.
  float grass = fbm(vec2(p.x * 3.2, p.y * 0.5) + 3.0);
  col *= mix(1.0, 0.3, smoothstep(0.4, 0.68, grass) * smoothstep(0.9, -0.6, p.y));
  float bush = fbm(p * 1.1 + 9.0);
  col = mix(col, vec3(0.05, 0.075, 0.055), smoothstep(0.5, 0.78, bush) * 0.8 * smoothstep(0.6, -1.0, p.y));
  // The low sun through haze: a wide warm bloom and a tight core.
  vec3 warm = mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.86, 0.66), uDay);
  col += warm * uSunK * (0.3 * exp(-d * 1.8) + 1.1 * exp(-d * 8.0));
  // Dew on far grass: discs of light, larger and warmer near the sun.
  for (int k = 0; k < 2; k++) {
    float sc = k == 0 ? 3.0 : 5.5;
    vec2 q = p * sc + float(k) * 7.3, c = floor(q), f = fract(q) - 0.5;
    float h = h21(c + float(k) * 13.0);
    if (h > 0.8) {
      vec2 o2 = (vec2(h21(c + 1.7), h21(c + 3.1)) - 0.5) * 0.5;
      float rad = (0.1 + 0.12 * h21(c + 5.3)) * (k == 0 ? 1.0 : 0.7);
      float r = length(f - o2) / rad;
      float disc = smoothstep(1.0, 0.9, r) * (0.75 + 0.4 * smoothstep(0.6, 0.98, r));
      float lit = exp(-d * 1.1) * 1.4 * uSunK + 0.08;
      col += disc * lit * mix(vec3(0.6, 0.75, 0.7), warm, exp(-d * 0.9)) * (0.12 + 0.3 * h);
    }
  }
  // The branches that hold the web, near the focus plane.
  float cover = 0.0, side = 0.0;
  for (int k = 0; k < 9; k++) {
    vec2 b = branch(p, uBr[k], uBw[k]);
    if (b.x > cover) { cover = b.x; side = b.y; }
  }
  // Dark bark; the edge toward the sun catches warm light.
  vec3 bark = vec3(0.045, 0.036, 0.028) * (1.0 + 0.5 * fbm(p * 40.0));
  bark += warm * uSunK * 0.09 * smoothstep(0.3, 1.0, side) * exp(-d * 0.8);
  col = mix(col, bark, cover * 0.95);
  o = vec4(col, 1.0);
}`;

// The backdrop, copied into the scene at full size.
export const COPY_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uBg;
void main() { o = vec4(texture(uBg, vUv).rgb, 1.0); }`;

// One silk piece as a quad; pieces chain end to end.
export const SILK_VS = /* glsl */`#version 300 es
layout(location = 0) in vec4 aSeg;
layout(location = 1) in vec2 aWA;
uniform vec2 uScale;
uniform float uPx;
${COMMON}
out float vAcross, vCore, vBlur, vAlpha;
out vec2 vMid;
void main() {
  int id = gl_VertexID;
  vec2 c = vec2(id == 1 || id == 2 || id == 4 ? 1.0 : 0.0, id == 2 || id == 4 || id == 5 ? 1.0 : -1.0);
  vec2 a = aSeg.xy, b = aSeg.zw, d = b - a;
  vec2 n = normalize(vec2(-d.y, d.x) + 1e-9);
  vec2 m = mix(a, b, c.x);
  float blur = coc(m) * uPx, core = max(aWA.x * uPx, 1.0) * 0.5;
  float half_ = core + blur + 1.0;
  vec2 p = m + n * c.y * half_ / uPx;
  vAcross = c.y * half_;
  vCore = core;
  vBlur = blur;
  // Silk thinner than a pixel draws at a pixel with less light.
  vAlpha = aWA.y * min(1.0, aWA.x * uPx);
  vMid = m;
  gl_Position = vec4(p * uScale, 0.0, 1.0);
}`;

export const SILK_FS = /* glsl */`#version 300 es
precision highp float;
in float vAcross, vCore, vBlur, vAlpha;
in vec2 vMid;
out vec4 o;
uniform vec2 uSun;
uniform float uSunK;
void main() {
  float d = abs(vAcross);
  float cov = 1.0 - smoothstep(vCore - 0.5, vCore + 0.5 + vBlur, d);
  // Blur spreads the same light wider and dimmer.
  float a = cov * vAlpha * (vCore + 0.5) / (vCore + 0.5 + vBlur);
  // Backlit silk glows near the sun.
  float lit = 0.3 + 1.4 * uSunK * exp(-length(vMid - uSun) * 1.3);
  vec3 col = vec3(0.86, 0.84, 0.78) * lit;
  o = vec4(col * a, a);
}`;

// One drop as a quad, padded for its blur.
export const DROP_VS = /* glsl */`#version 300 es
layout(location = 0) in vec4 aD;
uniform vec2 uScale;
uniform float uPx;
${COMMON}
out vec2 vQ, vUvC;
out float vRpx, vBpx, vSeed;
out vec2 vP;
void main() {
  int id = gl_VertexID;
  vec2 c = vec2(id == 1 || id == 2 || id == 4 ? 1.0 : -1.0, id == 2 || id == 4 || id == 5 ? 1.0 : -1.0);
  float r = aD.z, blur = coc(aD.xy);
  float R = r + blur + 1.5 / uPx;
  // A hanging drop runs longer below.
  vec2 off = c * R * vec2(1.0, c.y < 0.0 ? 1.2 : 1.0);
  vQ = off / r;
  vRpx = r * uPx;
  vBpx = blur * uPx;
  vSeed = aD.w;
  vP = aD.xy;
  vec2 clip = aD.xy * uScale;
  vUvC = clip * 0.5 + 0.5;
  gl_Position = vec4((aD.xy + off) * uScale, 0.0, 1.0);
}`;

// A drop is a ball lens: it shows the scene behind it, upside down.
export const DROP_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vQ, vUvC;
in float vRpx, vBpx, vSeed;
in vec2 vP;
out vec4 o;
uniform sampler2D uBg;
uniform vec2 uSun;
uniform float uAsp, uLens, uSunK, uDay;
uniform vec2 uScale;
void main() {
  // The hanging shape: a little longer below the middle.
  vec2 q = vec2(vQ.x, vQ.y > 0.0 ? vQ.y : vQ.y * 0.84);
  float r = length(q);
  // The sun's direction across the drop face.
  vec2 sd = normalize(uSun - vP);
  vec3 col = vec3(0.0);
  float aSharp = 0.0;
  if (r < 1.0) {
    vec3 n = vec3(q, sqrt(1.0 - r * r));
    // The lens: a wide, inverted view, wider still near the rim.
    vec2 look = vUvC - q * vec2(uLens / uAsp, uLens) * uScale.y * (1.0 + 0.7 * r * r);
    vec3 seen = textureLod(uBg, look, 2.5).rgb * 0.95;
    // Near the rim the drop reflects its dark surroundings inside.
    float ring = smoothstep(0.62, 1.0, r);
    col = mix(seen, seen * 0.12 + vec3(0.02, 0.025, 0.02), ring * ring);
    // The sky in the drop's skin, strongest at grazing angles.
    float F = 0.02 + 0.98 * pow(1.0 - n.z, 5.0);
    col += vec3(0.3, 0.32, 0.3) * F * smoothstep(-0.6, 0.6, q.y) * 0.35;
    // The glint: the sun's reflection on the near side.
    // A small drop spreads its glint, so it still lands on a pixel.
    float spread = clamp(3.5 / max(vRpx, 0.5), 1.0, 4.0);
    vec2 hp = sd * 0.42 + vec2(0.0, 0.08);
    float g = dot(q - hp, q - hp) / (spread * spread);
    col += vec3(1.0, 0.9, 0.75) * uSunK * (10.0 * exp(-g * 170.0) + 0.12 * exp(-g * 40.0));
    // The sky's catch-light, high on every drop.
    vec2 sp = vec2(-0.2, 0.45);
    float gs = dot(q - sp, q - sp) / (spread * spread);
    col += vec3(0.86, 0.9, 0.95) * (1.6 + 0.8 * uDay) * exp(-gs * 30.0);
    // The caustic: sunlight focused through the drop, on the far side.
    vec2 cp = -sd * 0.6;
    float h = dot(q - cp, q - cp);
    col += vec3(1.0, 0.7, 0.4) * uSunK * 2.2 * exp(-h * 55.0) * (0.6 + 0.4 * vSeed);
    aSharp = 1.0;
  }
  float aa = 1.0 / max(vRpx, 1.0);
  float edge = smoothstep(1.0 + aa, 1.0 - aa, r);
  // Out of focus, the drop opens into a disc with a bright rim.
  float k = smoothstep(0.0, 0.55, vBpx / (vRpx + vBpx + 1e-3));
  float D = (vRpx + vBpx) / max(vRpx, 1e-3);
  float rd = r / D;
  float soft = 1.5 / max(vRpx + vBpx, 1.0);
  float disc = smoothstep(1.0 + soft, 1.0 - soft, rd) * (0.8 + 0.5 * smoothstep(0.55, 0.98, rd));
  vec3 seenAvg = textureLod(uBg, vUvC, 4.0).rgb;
  float glow = exp(-length(vP - uSun) * 1.1);
  vec3 discCol = seenAvg * 0.5 + vec3(1.0, 0.85, 0.65) * (0.1 + 1.6 * glow) * uSunK / (D * D) * 2.0;
  float a = mix(edge * aSharp, disc * min(0.9, 1.5 / (D * D)), k);
  col = mix(col, discCol, k);
  o = vec4(col * a, a);
}`;

// The grade: tone curve, a cool shadow and a warm high, vignette, grain.
export const FINAL_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uHdr, uBloom;
uniform float uBloomK, uAsp;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 c = texture(uHdr, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  // A soft shoulder keeps the glints from clipping hard.
  c = c / (1.0 + c * 0.55) * 1.3;
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c * vec3(0.94, 1.0, 1.02), c * vec3(1.04, 1.0, 0.94), smoothstep(0.1, 0.7, l));
  vec2 v = (vUv - 0.5) * vec2(uAsp, 1.0);
  c *= 1.0 - 0.28 * dot(v, v);
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  c += (h21(gl_FragCoord.xy) - 0.5) / 255.0 * 2.0;
  o = vec4(c, 1.0);
}`;
