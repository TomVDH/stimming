uniform vec3 uBark, uTip, uRim, uKey, uKeyDir, uSky, uGround, uLanP, uLanC;
uniform vec3 uTvP[16], uTvC[16];
varying vec3 vW, vN;
varying vec4 vI;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  vec3 base = mix(uBark, uTip, vI.z);
  // Fine grooves run along the wood.
  base *= 0.92 + 0.08 * sin(vI.w * 140.0 + atan(N.z, N.x) * 5.0);
  float wrap = max((dot(N, uKeyDir) + 0.45) / 1.45, 0.0);
  // The front of the tree stays dark; the screens light it.
  vec3 col = base * (mix(uGround, uSky, N.y * 0.5 + 0.5) * 0.3 + uKey * wrap * 0.18);
  vec3 tv = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    vec3 L = uTvP[i] - vW;
    float d2 = dot(L, L);
    L *= inversesqrt(d2);
    tv += uTvC[i] * max(dot(N, L) * 0.75 + 0.25, 0.0) / (1.0 + d2 * 5.0);
  }
  col += base * tv * 6.0;
  // A cold moon behind the tree rims its edges.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.5);
  col += uRim * rim * (0.25 + 0.75 * max(dot(N, normalize(vec3(0.35, 0.55, -0.75))), 0.0)) * 1.1;
  col += uKey * pow(max(dot(N, normalize(uKeyDir + V)), 0.0), 36.0) * 0.07;
  // The roots sink into a soft shadow on the stage.
  col *= mix(0.1, 1.0, smoothstep(-0.1, 0.5, vW.y));
  // The lantern at the foot warms the front, past the root shadow.
  vec3 LL = uLanP - vW;
  float ld = dot(LL, LL);
  col += base * uLanC * (max(dot(N, LL * inversesqrt(ld)), 0.0) * 0.85 + 0.08) / (1.0 + ld * 1.6) * 20.0;
  gl_FragColor = vec4(col, 1.0);
}
