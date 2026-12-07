// Load order: scene/outside runs first.
import './outside.ts';

// The tunnel inside: walls, floor, ceiling, the end wall, the exit.
export const TUNNEL = `/* the tunnel inside */
// A tunnel wall at side s (-1 left, 1 right): painted block, a pipe, rust and wet streaks.
vec3 wall(vec3 H, vec3 D, float s, float t) {
  vec3 n = vec3(-s, 0.0, 0.0);
  float pw = max(0.006, t * uPix);
  vec3 L = lightAt(H, n);
  // Block courses 20 cm high and 40 cm long, in running bond.
  float row = floor(H.y / 0.2);
  vec2 bq = vec2(fract((H.z + 0.2 * mod(row, 2.0)) / 0.4) * 0.4, fract(H.y / 0.2) * 0.2);
  float joint = smoothstep(pw * 1.5 + 0.003, 0.003, min(min(bq.x, 0.4 - bq.x), min(bq.y, 0.2 - bq.y)));
  // Two-tone paint: a sea-green dado under cream, both flaking to grey block.
  float peel = smoothstep(0.58, 0.66, cwFbm2(H.zy * vec2(1.7, 2.3) + s * 7.0));
  vec3 alb = mix(H.y < 1.25 ? DADO : STUCCO * 0.8, vec3(0.24, 0.24, 0.23), peel) * (1.0 - 0.3 * joint) * (0.85 + 0.3 * cwN(H.zy * 9.0));
  alb = mix(alb, DADO * 0.6, smoothstep(0.02, 0.0, abs(H.y - 1.27) - 0.02) * (1.0 - peel));
  // Rust bleeds down from each pipe bracket.
  float br = abs(fract(H.z / 1.6 + 0.3) - 0.5) * 1.6;
  float rust = smoothstep(0.05 + 0.03 * (2.4 - H.y), 0.0, br) * step(H.y, 2.42) * exp(-(2.42 - H.y) * 0.9) * (0.4 + 0.6 * cwN(vec2(H.z * 40.0, H.y * 3.0)));
  alb = mix(alb, RUST, clamp(rust, 0.0, 1.0) * 0.85);
  // Water darkens the foot of the wall and runs down in sheets.
  float damp = clamp(smoothstep(0.9, 0.0, H.y) + 0.5 * smoothstep(0.55, 0.8, cwN(vec2(H.z * 7.0, H.y * 0.4 + uTime * 0.25))), 0.0, 1.0);
  alb *= 1.0 - 0.45 * damp;
  vec3 c = alb * L * 0.6;
  // A galvanised pipe runs along the wall on brackets.
  float py = (H.y - 2.45) / 0.045;
  if (abs(py) < 1.0) {
    vec3 pn = normalize(vec3(-s * sqrt(1.0 - py * py), py, 0.0));
    vec3 Lp = lightAt(H, pn);
    c = vec3(0.34, 0.34, 0.35) * Lp * (0.5 + 0.4 * cwN(vec2(H.z * 3.0, 1.0))) + Lp * 0.25 * pow(max(pn.y, 0.0), 8.0);
    c = mix(c, RUST * Lp * 0.5, smoothstep(0.6, 0.85, cwN(vec2(H.z * 5.0, 3.0))));
  }
  // Wet block mirrors a little at a glance.
  vec3 R = vec3(-D.x, D.y, D.z);
  float F = 0.04 + 0.96 * pow(max(1.0 - abs(D.x), 0.0), 5.0);
  c += emitRay(H + n * 0.003, R, 0.03) * F * 0.12 * (0.3 + damp);
  // The corners hold shadow.
  return c * (0.55 + 0.45 * smoothstep(0.0, 0.5, H.y) * smoothstep(CH, CH - 0.6, H.y));
}
// The wet floor: stained concrete, the chain in its slot, drains, and the lamps mirrored.
vec3 floorAt(vec3 H, vec3 D, float t) {
  vec3 L = lightAt(H, vec3(0.0, 1.0, 0.0));
  float pw = max(0.01, t * uPix);
  float stain = smoothstep(0.45, 0.75, cwFbm2(H.xz * vec2(0.7, 0.35) + 5.0));
  vec3 alb = vec3(0.3, 0.29, 0.27) * (0.8 + 0.4 * cwN(H.xz * 11.0)) * (1.0 - 0.5 * stain);
  // Rust from the chain bleeds along its slot.
  float slot = abs(H.x + 0.78) - 0.13;
  alb = mix(alb, RUST * 0.7, smoothstep(0.35, 0.0, slot) * 0.5 * (0.5 + 0.5 * cwN(H.xz * vec2(9.0, 2.0))));
  // Faded yellow lines by the walls.
  alb = mix(alb, vec3(0.5, 0.38, 0.08), smoothstep(pw * 2.0, 0.0, abs(abs(H.x) - 1.95) - 0.04) * 0.6 * step(0.35, cwN(H.xz * vec2(3.0, 0.8))));
  // A drain grate every few metres, right of the middle.
  vec2 dq = vec2(H.x - 0.55, mod(H.z, 4.2) - 2.1);
  float grate = step(abs(dq.x), 0.25) * step(abs(dq.y), 0.18);
  alb *= 1.0 - grate * (0.45 + 0.5 * step(0.5, fract(dq.y * 22.0)));
  vec3 c = alb * L * 0.5;
  if (slot < 0.0) {
    // The chain: links and push rollers that travel with the car.
    float cz = H.z - uS;
    float link = step(0.5, fract(cz / 0.15)) * smoothstep(0.045, 0.02, abs(H.x + 0.78));
    float roller = smoothstep(0.04, 0.0, abs(fract(cz / 1.8) - 0.5) - 0.035);
    c = (vec3(0.1, 0.085, 0.075) * (0.25 + 0.6 * link) + vec3(0.2) * roller) * L * 0.6;
  }
  c *= 0.5 + 0.5 * smoothstep(0.0, 0.7, HW - abs(H.x));
  // Puddles mirror cleanly; the wet concrete between them blurs the mirror.
  float pud = smoothstep(0.42, 0.62, cwFbm(H.xz * vec2(0.9, 0.45)));
  vec2 rp = H.xz * vec2(2.2, 1.2);
  float amp = mix(1.0, 0.25, pud);
  vec3 R = normalize(vec3(D.x + (cwN(rp + uTime * 0.4) - 0.5) * 0.012 * amp, -D.y, D.z + (cwN(rp + 9.0 - uTime * 0.35) - 0.5) * 0.03 * amp));
  float F = 0.03 + 0.97 * pow(1.0 - clamp(-D.y, 0.0, 1.0), 5.0);
  c += emitRay(H + vec3(0.0, 0.002, 0.0), R, mix(0.03, 0.006, pud)) * F * mix(0.3, 0.85, pud) * (slot < 0.0 ? 0.3 : 1.0) * (1.0 - grate * 0.8);
  return c;
}
// The ceiling: corrugated sheet on purlins, dark with damp.
vec3 ceilingAt(vec3 H, float t) {
  float pw = max(0.01, t * uPix);
  float corr = 1.0 - 0.25 * smoothstep(0.08, 0.02, pw) * (0.5 + 0.5 * sin(H.x * 40.0));
  float purlin = smoothstep(pw * 2.0, 0.0, abs(fract(H.z / 2.0) - 0.5) * 2.0 - 0.94);
  return vec3(0.22) * lightAt(H, vec3(0.0, -1.0, 0.0)) * 0.35 * corr * (1.0 - 0.6 * purlin);
}
// The end wall inside, round the exit door, with its signal and a painted word.
vec3 endWall(vec3 H) {
  vec3 L = lightAt(H, vec3(0.0, 0.0, -1.0));
  vec3 c = STUCCO * 0.7 * L * 0.5 * (0.85 + 0.3 * cwN(H.xy * 7.0));
  if (abs(H.x) < 0.75 && H.y > 3.22 && H.y < 3.52) {
    float w = signAt(8, vec2((H.x + 0.75) / 1.5, (H.y - 3.22) / 0.3));
    c = mix(c, PAINTR * L * 0.4, w * 0.9);
  }
  for (int i = 0; i < 2; i++) {
    vec2 dv = H.xy - vec2(i == 0 ? -1.35 : 1.35, 3.25);
    c += uArchC[8] * 0.05 / (0.04 + dot(dv, dv));
    if (length(dv) < 0.065) return uArchC[8] * 6.0 * smoothstep(0.065, 0.025, length(dv)) + c * 0.2;
  }
  bool hit = false;
  vec3 sg = signal(H.xy, vec2(-2.22, 1.75), uSig.y, hit);
  return hit ? sg : c;
}
// Where a ray from P inside the tunnel first meets it: tx a wall, ty the floor or ceiling.
float tunnelT(vec3 P, vec3 D, out float tx, out float ty) {
  tx = ((D.x > 0.0 ? HW : -HW) - P.x) / (abs(D.x) > 1e-5 ? D.x : 1e-5);
  ty = D.y > 0.0 ? (CH - P.y) / D.y : (D.y < 0.0 ? -P.y / D.y : 1e9);
  float ta = D.z > 1e-5 ? (TL - P.z) / D.z : 1e9;
  return min(tx, min(ty, ta));
}
// True when a ray from P inside the tunnel leaves by the far door at H.
bool exitDoor(vec3 P, vec3 D, out vec3 H) {
  float tx, ty;
  float tt = tunnelT(P, D, tx, ty);
  H = P + D * tt;
  return tt != tx && tt != ty && abs(H.x) < DW && H.y < DH;
}
// The tunnel from a point P inside it: walls, floor, ceiling, and the far door to the desert.
vec3 tunnelFrom(vec3 P, vec3 D, float t0, out float t) {
#if defined(PASS_O) || defined(PASS_P) || defined(PASS_L)
  vec4 s = segIn();
  t = s.a;
  return s.rgb;
#else
  float tx, ty;
  float tt = tunnelT(P, D, tx, ty);
  vec3 H = P + D * tt;
  t = t0 + tt;
  if (tt == tx) return wall(H, D, sign(D.x), t);
  if (tt == ty) return D.y < 0.0 ? floorAt(H, D, t) : ceilingAt(H, t);
  if (abs(H.x) < DW && H.y < DH) { float to; vec3 c = desertBeyond(H, D, to); t += to; return c; }
  return endWall(H);
#endif
}

`;
