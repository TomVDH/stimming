uniform vec3 uBark, uTip, uRim, uKey, uKeyDir, uSky, uGround, uLanP, uLanC;
uniform vec3 uTvP[16], uTvC[16];
varying vec3 vW, vN, vP, vT, vO;
varying vec4 vI;
// Hash value noise; the lattice hash has no sin, so it is stable.
float hash3(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
        mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
        mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Bark height: dark creases where the noise crosses its middle, plates between.
// A second octave breaks the long furrows into elongated plates.
float barkH(vec3 q) {
  float n = noise3(q) * 0.65 + noise3(q * 2.1) * 0.35;
  return smoothstep(0.02, 0.3, abs(n - 0.5) * 2.0);
}
// Seamless around the wood: the angle becomes a circle in the first two axes.
vec3 barkQ(float a, float al, float rad, float f) {
  return vec3(cos(a) * rad, sin(a) * rad, f * al);
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  // Bark frame from the branch axis, so furrows run along every branch.
  // Object space matches vP, so the bark stays fixed on the wood while it sways.
  vec3 T = normalize(vT);
  vec3 R = abs(T.z) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
  vec3 B = normalize(cross(T, R)), C = cross(T, B);
  vec3 No = normalize(vO);
  float a = atan(dot(No, C), dot(No, B));
  float rad = 2.2 * mix(1.0, 1.8, vI.z), along = 2.5;
  float e = 0.12;
  float h0 = barkH(barkQ(a, along, rad, vI.w));
  // Steps of e in noise space, once around and once along.
  float ha = barkH(barkQ(a + e / rad, along, rad, vI.w));
  float hl = barkH(barkQ(a, along, rad, vI.w + e / along));
  vec3 Ct = -sin(a) * B + cos(a) * C;
  vec3 gw = (Ct * (ha - h0) + T * (hl - h0)) / e;
  // Plate edges tilt the normal; the slope maps back to object axes.
  gw -= N * dot(gw, N);
  N = normalize(N - gw * 0.1);
  vec3 base = mix(uBark, uTip, vI.z);
  // Plate tops wear lighter and a little grey.
  float lum = dot(base, vec3(0.3, 0.59, 0.11));
  vec3 worn = mix(base, vec3(lum), 0.1) * 1.04;
  base = mix(base * 0.88, worn, h0);
  // Furrows hold less light.
  float ao = mix(0.75, 1.0, h0);
  base *= ao;
  float wrap = max((dot(N, uKeyDir) + 0.45) / 1.45, 0.0);
  // The front of the tree stays dark; the screens light it.
  vec3 col = base * (mix(uGround, uSky, N.y * 0.5 + 0.5) * 0.3 * ao + uKey * wrap * 0.18);
  vec3 tv = vec3(0.0), tvs = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    vec3 L = uTvP[i] - vW;
    float d2 = dot(L, L);
    L *= inversesqrt(d2);
    float att = 1.0 / (1.0 + d2 * 5.0);
    tv += uTvC[i] * max(dot(N, L) * 0.75 + 0.25, 0.0) * att;
    // Rough lobe: normalised Blinn-Phong, power 12, with a 0.04 Fresnel base.
    tvs += uTvC[i] * pow(max(dot(N, normalize(L + V)), 0.0), 12.0) * att;
  }
  col += base * tv * 6.0;
  col += tvs * 0.02 * 6.0 * h0;
  // A cold moon behind the tree rims its edges.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.5);
  col += uRim * rim * (0.25 + 0.75 * max(dot(N, normalize(vec3(0.35, 0.55, -0.75))), 0.0)) * 1.1;
  col += uKey * pow(max(dot(N, normalize(uKeyDir + V)), 0.0), 12.0) * 0.02 * h0;
  // The roots sink into a soft shadow on the stage.
  col *= mix(0.1, 1.0, smoothstep(-0.1, 0.5, vW.y));
  // The lantern at the foot warms the front, past the root shadow.
  vec3 LL = uLanP - vW;
  float ld = dot(LL, LL);
  col += base * uLanC * (max(dot(N, LL * inversesqrt(ld)), 0.0) * 0.85 + 0.08) / (1.0 + ld * 1.6) * 20.0;
  gl_FragColor = vec4(col, 1.0);
}
