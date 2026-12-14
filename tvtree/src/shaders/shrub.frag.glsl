uniform vec3 uLeaf, uLeafLit, uRim, uKey, uKeyDir, uSky, uGround, uLanP, uLanC;
uniform vec3 uTvP[16], uTvC[16];
varying vec3 vW, vN;
varying float vTone, vCav;
float h31(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
// Smooth value noise; the leaf texture reads from it.
float vn(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  vec3 V = normalize(cameraPosition - vW);
  // Fine leaf noise: about 60 leaves per unit.
  vec3 lp = vW * 60.0;
  float leaf = vn(lp);
  // A small normal push makes each leaf catch light on its own.
  vec3 e = vec3(0.7, 0.0, 0.0);
  vec3 grad = vec3(vn(lp + e.xyz) - leaf, vn(lp + e.zxy) - leaf, vn(lp + e.yzx) - leaf);
  vec3 N = normalize(normalize(vN) - grad * 0.35);
  if (dot(N, V) < 0.0 && dot(normalize(vN), V) < 0.0) N = -N;
  // Dark gaps between leaves, light leaf faces.
  float face = smoothstep(0.25, 0.7, leaf);
  float ao = mix(0.45, 1.0, vCav) * (0.45 + 0.55 * smoothstep(0.0, 0.22, vW.y)) * mix(0.6, 1.0, face);
  vec3 leafCol = mix(uLeaf, uLeafLit, clamp(vTone * 0.7 + face * 0.3, 0.0, 1.0));
  vec3 base = leafCol * ao;
  float wrap = max((dot(N, uKeyDir) + 0.45) / 1.45, 0.0);
  vec3 col = base * (mix(uGround, uSky, N.y * 0.5 + 0.5) * 0.3 + uKey * wrap * 0.18);
  vec3 tv = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    vec3 L = uTvP[i] - vW;
    float d2 = dot(L, L);
    L *= inversesqrt(d2);
    // Leaves pass light: the back side glows when a set stands behind.
    float lit = max(dot(N, L) * 0.75 + 0.25, 0.0) + pow(max(dot(-N, L), 0.0), 2.0) * 0.35;
    tv += uTvC[i] * lit / (1.0 + d2 * 5.0);
  }
  col += base * tv * 6.0;
  vec3 LL = uLanP - vW;
  float ld = dot(LL, LL);
  vec3 LD = LL * inversesqrt(ld);
  col += base * uLanC * (max(dot(N, LD), 0.0) * 0.9 + 0.05 + pow(max(dot(-N, LD), 0.0), 2.0) * 0.35) / (1.0 + ld * 2.0) * 16.0;
  // The moon behind gives the leaves a soft sheen.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uRim * rim * max(dot(N, normalize(vec3(0.35, 0.55, -0.75))) + 0.2, 0.0) * 0.4;
  gl_FragColor = vec4(col, 1.0);
}
