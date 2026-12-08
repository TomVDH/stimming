uniform vec3 uLeaf, uLeafLit, uRim, uKey, uKeyDir, uSky, uGround, uLanP, uLanC;
uniform vec3 uTvP[16], uTvC[16];
varying vec3 vW;
varying float vTone;
void main() {
  // Each facet takes one flat normal, turned to the eye.
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), V = normalize(cameraPosition - vW);
  if (dot(N, V) < 0.0) N = -N;
  vec3 base = mix(uLeaf, uLeafLit, vTone) * (0.45 + 0.55 * smoothstep(0.0, 0.22, vW.y));
  float wrap = max((dot(N, uKeyDir) + 0.45) / 1.45, 0.0);
  vec3 col = base * (mix(uGround, uSky, N.y * 0.5 + 0.5) * 0.3 + uKey * wrap * 0.18);
  vec3 tv = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    vec3 L = uTvP[i] - vW;
    float d2 = dot(L, L);
    L *= inversesqrt(d2);
    tv += uTvC[i] * max(dot(N, L) * 0.75 + 0.25, 0.0) / (1.0 + d2 * 5.0);
  }
  col += base * tv * 6.0;
  vec3 LL = uLanP - vW;
  float ld = dot(LL, LL);
  col += base * uLanC * (max(dot(N, LL * inversesqrt(ld)), 0.0) * 0.9 + 0.05) / (1.0 + ld * 2.0) * 16.0;
  // The moon behind catches the top edges.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.0);
  col += uRim * rim * max(dot(N, normalize(vec3(0.35, 0.55, -0.75))) + 0.2, 0.0) * 0.5;
  gl_FragColor = vec4(col, 1.0);
}
