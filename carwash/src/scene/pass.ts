// Load order: scene/stations runs first.
import './stations.ts';

// The pass: each program picks its part with a PASS_ define.
export const PASS = `void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  // The car's ray, then the world's: the car pitches and heaves on the conveyor.
  // Both are set on every path: FXC overflows its stack on a branch here.
  vec3 d = uRot * normalize(vec3((uv.x - 0.5) * uAsp, uv.y - uHZ, -uF));
  float cp = cos(uBob.x), sp = sin(uBob.x);
  vec3 dw = vec3(d.x, d.y * cp - d.z * sp, d.y * sp + d.z * cp);
  float tG = max(glassHit(uEye, d).x, 0.0);
  vec3 E = vec3(EX + uEye.x, EY + uEye.y + uBob.y, uS - uEye.z);
  vec3 D = vec3(dw.x, dw.y, -dw.z);
  if (uShot > 0.5) {
    // The establishing shot: the place from across the lot.
    E = uShotP;
    D = normalize(uShotR * vec3((uv.x - 0.5) * uAsp, uv.y - 0.5, uShotF));
    tG = 0.0;
  }
  bool outside = uShot > 0.5 || E.z < 0.0;
#if !defined(PASS_L) && !defined(PASS_M) && !defined(PASS_N)
  // The world's parts, deepest first: desert, tunnel, outside.
  // A ray that starts deeper keeps the result of the pass before.
  float t = 0.0;
  vec3 col = vec3(0.0);
#if defined(PASS_D) || defined(PASS_E) || defined(PASS_F)
  vec4 de = desertEntry(E, D, outside);
  if (de.w >= 0.0) col = desertBeyond(de.xyz, D, t);
#elif defined(PASS_T)
  vec4 tn = tunnelEntry(E, D, outside);
  if (tn.w >= 0.0) col = tunnelFrom(tn.xyz, D, tn.w, t);
  else { vec4 s = segIn(); col = s.rgb; t = s.a; }
#else
  if (outside) col = exterior(E, D, t);
  else { vec4 s = segIn(); col = s.rgb; t = s.a; }
#endif
  outC = vec4(col, t);
#else
  vec4 s = segIn();
  float t = s.a;
  vec3 col = s.rgb;
#if defined(PASS_L)
  // Solid things in front of the world.
  col = arches(E, D, tG, t, col);
  col = figure(E, D, vec3(uFig.x, 0.0, uFig.y), uFig.z, t, col);
  if (uShot < 0.5) col = bonnet(d, D, t, col);
  outC = vec4(col, t);
#elif defined(PASS_M)
  // The blower, then see-through layers, far to near. The alpha becomes the lens's depth.
  // With the bonnet in one pass, the blower takes FXC 16 s.
  if (uShot < 0.5) col = blower(dw, tG, t, col);
  float depth = t;
  if (uShot < 0.5) {
    col = curtain(E, D, tG, t, A_SPOT + 0.22, uArchC[7], uOnSpot * 0.8, col);
    col = waxMist(E, D, tG, t, col);
    col = curtain(E, D, tG, t, A_RINSE + 0.2, uArchC[5], uOn.z * 1.3, col);
    vec4 tb = topBrush(dw, tG, t);
    col = col * (1.0 - tb.a) + tb.rgb;
    if (tb.a > 0.5) depth = min(depth, max(length(vec2(uTop.y, uTop.x)) - 0.3, tG));
    vec4 wb = wrapBrushes(dw, tG, t);
    col = col * (1.0 - wb.a) + wb.rgb;
    if (wb.a > 0.5) depth = min(depth, max(A_WRAP - uS - 0.3, tG));
    vec4 mt = mitters(dw, tG, t);
    col = mix(col, mt.rgb, mt.a);
    col = foamFall(E, D, tG, t, uOn.y, col);
    col = curtain(E, D, tG, t, A_SOAK + 0.22, uArchC[0], uOn.x, col);
  }
  outC = vec4(col, depth);
#else
  // The strips on the glass, light in the air, then snow and spray.
  // The alpha holds the lens's depth. In M, these strips crash FXC.
  float depth = t;
  if (uShot < 0.5) {
    vec4 mg = mittersOnGlass(d, tG);
    col = mix(col, mg.rgb, mg.a);
  }
  col = airGlow(E, D, depth, col);
  if (uShot > 0.5) {
    if (uWorld.x > 0.0) col += vec3(0.05, 0.052, 0.058) * snowAt(uv, uAsp, uTime) * uWorld.x;
    outC = vec4(fgSafe(col), clamp(depth, 0.3, 80.0));
    return;
  }
  if (uWorld.x > 0.0) col += vec3(0.05, 0.052, 0.058) * snowAt(uv, uAsp, uTime) * uWorld.x * smoothstep(TL - 1.0, TL + 2.0, uS);
  // Spray in the air just outside the glass, thickest near the nozzles overhead.
  float asp = uAsp;
  int nl = int(uAirN);
  float high = smoothstep(0.2, 0.9, uv.y);
  if (uSpray.x > 0.0) col += zoneCol(uS + 2.0) * 0.12 * high * ppRain(uv, asp, uTime, uSpray.x * 0.6, vec2(0.12, -0.99), nl);
  if (uSpray.y > 0.0) col += uArchC[5] * 0.14 * ppRain(uv * 1.3, asp, uTime * 1.6, uSpray.y * 0.7, normalize(vec2(-0.5, -0.86)), nl);
  if (uSpray.z > 0.0) {
    float m = cwFbm(vec2(uv.x * uAsp * 2.0 + uTime * 0.15, uv.y * 2.0 - uTime * 0.25));
    col = mix(col, uArchC[6] * 0.09 * (0.5 + m), uSpray.z * (0.25 + 0.35 * m));
  }
  // The air knife throws a fine spray up off the glass.
  if (uSpray.w > 0.0) col += uArchC[8] * 0.12 * high * ppRain(uv, asp, uTime * 1.4, uSpray.w * 0.5, vec2(0.0, 1.0), nl);
  // The guard keeps broken light out of the lens blurs and the bloom.
  outC = vec4(fgSafe(col), clamp(depth, 0.3, 80.0));
#endif
#endif
}`;
