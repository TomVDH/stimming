// Load order: scene/common runs first.
import './common.ts';

// The cabin and lot use the same metal and paint response.
export const CAR_BRDF = `
vec3 carBRDF(vec3 n, vec3 V, vec3 l, vec3 dif, vec3 F0, float rough) {
  float nl = dot(n, l);
  if (nl <= 0.0) return vec3(0.0);
  float nv = max(dot(n, V), 1e-3);
  float a = max(rough * rough, 0.004), a2 = a * a, k = (rough + 1.0) * (rough + 1.0) / 8.0;
  vec3 h = normalize(l + V);
  float nh = clamp(dot(n, h), 0.0, 1.0), vh = clamp(dot(V, h), 0.0, 1.0);
  float dd = nh * nh * (a2 - 1.0) + 1.0;
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - vh, 5.0);
  vec3 spec = F * min(a2 / (dd * dd), 400.0) / (4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  return nl * (dif * (1.0 - F) + spec);
}
`;

// The desert, the lights outside, the surface model, the ground.
export const OUTSIDE = `/* the desert: sky, hills, lightning */
${CAR_BRDF}
// The desert sky: the shared sky and stars, a dense faint field, the galaxy's band.
vec3 skyCol(vec3 D) {
  vec3 c = skDusk(D, uSunD, uZen, uMid, uBand, uAnti);
  float up = max(D.y, 0.0);
  if (uStars > 0.0) {
    c += skStarField(D, uTime) * uStars * 0.4;
    c += vec3(0.8, 0.85, 1.0) * skStars(D) * uStars * 2.5;
    // The galaxy: a soft band across the sky, cut by dark lanes of dust.
    vec3 gp = GALAXY, e1 = normalize(cross(gp, vec3(0.0, 1.0, 0.0))), e2 = cross(gp, e1);
    float b = dot(D, gp), along = atan(dot(D, e2), dot(D, e1));
    float band = exp(-b * b * 20.0);
    float cl = cwFbm2(vec2(along * 6.0, b * 9.0) + 2.0);
    float lanes = smoothstep(0.52, 0.7, cwFbm2(vec2(along * 8.0, b * 12.0) + 7.0)) * exp(-b * b * 80.0);
    c += vec3(0.018, 0.017, 0.02) * band * (0.35 + 0.9 * cl) * (1.0 - 0.55 * lanes) * uStars * smoothstep(0.02, 0.3, up);
    // The band is thick with faint stars.
    c += vec3(0.85, 0.85, 1.0) * skStars(vec3(D.x, D.y, -D.z)) * band * (1.0 - lanes) * uStars * 4.0;
  }
  // The far towns glow low on one side.
  float az = atan(D.x, D.z);
  c += vec3(0.06, 0.032, 0.016) * exp(-up * 14.0) * exp(-pow((az - 0.7) * 3.0, 2.0)) * (1.0 - uDay);
  // Strange: four lights hang still over the hills; one slowly fades and returns.
  if (uWorld.z > 0.0) {
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 dd = vec2(az - (0.03 + 0.15 * fi + 0.05 * sin(fi * 5.3)), D.y - (0.06 + 0.016 * sin(fi * 2.9 + 1.0)));
      float r2 = dot(dd, dd), lv = i == 3 ? 0.5 + 0.5 * cos(uTime * 0.3) : 1.0;
      c += vec3(1.0, 0.85, 0.6) * (exp(-r2 / 1.2e-6) * 12.0 + exp(-sqrt(r2) * 160.0) * 0.08) * uWorld.z * lv;
    }
  }
  // Strange: a low grey overcast, and no stars.
  return mix(c, vec3(0.006, 0.006, 0.007) * (0.8 + 0.4 * cwN(D.xz / (D.y + 0.2) * 2.0)), uWorld.x * smoothstep(-0.02, 0.05, D.y));
}
// Heat lightning: a cloud bank behind the hills lights up, far off and silent.
vec3 flashAt(vec3 D) {
  if (uFlash.x <= 0.0) return vec3(0.0);
  float az = atan(D.x, D.z), da = az - uFlash.y;
  float bank = smoothstep(0.42, 0.72, cwFbm(vec2(az * 8.0, D.y * 34.0) + 5.0)) * smoothstep(0.16, 0.02, D.y) * smoothstep(-0.004, 0.02, D.y);
  return vec3(0.62, 0.58, 0.8) * uFlash.x * (bank * 0.1 + 0.012 * smoothstep(0.2, 0.0, D.y)) * exp(-da * da * 5.0);
}
// The ranges on the horizon: a far one, pale with haze, and nearer dark hills.
// rgb is their colour; a is 1 where the ray meets them.
vec4 hills(vec3 D) {
  float az = atan(D.x, D.z);
  float far = 0.012 + 0.03 * cwFbm2(vec2(az * 3.1 + 1.7, 0.5)) + 0.008 * cwN(vec2(az * 19.0, 2.0));
  float near = 0.003 + 0.016 * smoothstep(0.3, 0.8, cwFbm2(vec2(az * 6.3 + 8.0, 1.5))) + 0.004 * cwN(vec2(az * 42.0, 4.0));
  vec3 hz = uAnti * 0.7 + uDay * uMid * 0.6;
  vec3 dayRock = vec3(0.55, 0.42, 0.33) * uDay;
  if (D.y < near) return vec4(mix(hz * 0.18 + dayRock * 0.5, hz * 0.4, exp(-max(D.y, 0.0) * 260.0) * 0.6), 1.0);
  if (D.y < far) {
    // Night haze lifts the far range toward the sky's colour, most at its foot.
    vec3 sk = skDusk(normalize(vec3(D.x, far + 0.02, D.z)), uSunD, uZen, uMid, uBand, uAnti) * (1.0 - uDay);
    float t = clamp(D.y / far, 0.0, 1.0);
    return vec4(mix(hz * 0.5, hz * 0.3, t) + sk * mix(0.7, 0.4, t) + dayRock * 0.7, 1.0);
  }
  return vec4(0.0);
}
vec3 farLite(vec3 D) {
  vec4 h = hills(D);
  return mix(skDusk(D, uSunD, uZen, uMid, uBand, uAnti), h.rgb, h.a);
}
vec3 farView(vec3 D) {
  vec3 c = skyCol(D) + flashAt(D);
  vec4 h = hills(D);
  return mix(c, h.rgb, h.a);
}

/* the lights outside */
// The lights that fall on a point P outside, with normal n.
vec3 outLight(vec3 P, vec3 n) {
  // Starlight and the far towns' glow, or the day.
  vec3 L = uZen * 1.4 + vec3(0.0012, 0.0012, 0.0016) + uDay * (uMid * 0.45 + vec3(0.9, 0.85, 0.75) * max(dot(n, uSunD), 0.0) * 0.75);
  // The sodium lamp throws a wide cone down on the lot.
  vec3 v = LAMP - P;
  L += pointL(P, n, LAMP, uSod * 6.0 * uOut.x) * smoothstep(0.1, 0.5, v.y * inversesqrt(dot(v, v) + 1e-6));
  // Bulbs under the canopy light the lane; the canopy shades the rest.
  float under = step(P.y, CY0) * step(CZ - 0.4, P.z) * step(P.z, 0.3) * step(abs(P.x), CXW + 0.4);
  L += (pointL(P, n, BULB1, WARM * 1.4) + pointL(P, n, BULB2, WARM * 1.1)) * uOut.y * mix(0.15, 1.0, under) * (P.y > 3.4 ? 0.1 : 1.0);
  // The tunnel's light spills out of each door.
  float front = step(P.z, 0.05), back = step(TL - 0.05, P.z);
  vec3 sp = vec3(clamp(P.x, -1.7, 1.7), clamp(P.y, 0.3, 2.7), front > 0.5 ? 0.8 : TL - 0.8);
  L += pointL(P, n, sp, (uZone[0] * 1.2 + uArchC[0] * 0.5) * front + (uZone[4] * 1.2 + uArchC[8] * 0.4) * back) * uOut.z;
  // The pylon's neon and bulbs.
  vec3 py = vec3(PYX, 5.5, PYZ - 0.3);
  L += pointL(P, n, py, NEONR * 0.6 * uNeon.x + NEONB * 0.4 * uNeon.y) + pointL(P, n, py + vec3(0.6, 1.5, 0.0), WARM * 0.3 * uNeon.w);
  L += (pointL(P, n, EXL1, WARM * 0.45) + pointL(P, n, EXL2, WARM * 0.45)) * uOut.y * step(TL, P.z);
  // The car's tail lamps, seen from outside.
  if (uShot > 0.5) L += pointL(P, n, vec3(0.0, 0.8, uS - 3.0), TAILC * 0.35);
  return L + headL(P, n);
}
// The bright lamps outside, seen along a ray: for mirrors and glass.
vec3 glareAlong(vec3 P, vec3 D) {
  return glint(P, D, LAMP - vec3(0.0, 0.08, 0.0), uSod * uOut.x * 30.0)
    + glint(P, D, BULB1, WARM * uOut.y * 20.0) + glint(P, D, BULB2, WARM * uOut.y * 16.0)
    + glint(P, D, vec3(PYX, 5.5, PYZ), NEONR * uNeon.x * 6.0 + NEONB * uNeon.y * 4.0);
}
// What a mirror outside sees along D: the sky, the canopy's lit underside, the facade and its door, the lamps.
vec3 outEmit(vec3 P, vec3 D) {
  vec3 c = farLite(D);
  float tb = 1e9;
  const float K = (CY1 - CY0) / CZ;
  float den = D.y - K * D.z;
  if (den > 1e-5) {
    float tu = (CY0 + K * P.z - P.y) / den;
    vec3 U = P + D * tu;
    if (tu > 0.0 && U.z < 0.0 && U.z > CZ && abs(U.x) < CXW) { tb = tu; c = SOFFIT * outLight(U, vec3(0.0, -1.0, 0.0)); }
  }
  if (D.z > 1e-4 && P.z < 0.0) {
    float tf = -P.z / D.z;
    vec3 F = P + D * tf;
    if (tf < tb && F.y > 0.0 && F.y < 4.1 && F.x > -2.65 && F.x < 6.4) {
      c = abs(F.x) < DW && F.y < DH ? (uZone[0] * 0.15 + uArchC[0] * 0.02) : STUCCO * outLight(F, vec3(0.0, 0.0, -1.0));
    }
  }
  return c + glareAlong(P, D);
}

/* shading outside: each model leaves its surface, and the pass shades it once */
// The nearest surface: place, normal, albedo, roughness, metalness, glow, and how much light it takes.
vec3 sfP, sfN, sfAlb, sfEmit;
float sfRough, sfMetal, sfLit;
// The car in the shot does not shadow itself.
bool sfCar;
// A surface that takes light.
void sfSet(vec3 P, vec3 n, vec3 alb, float rough, float metal) {
  sfP = P; sfN = n; sfAlb = alb; sfRough = rough; sfMetal = metal;
  sfEmit = vec3(0.0); sfLit = 1.0; sfCar = false;
}
// A colour that only glows: a lamp, or the view through a door.
void sfGlow(vec3 e) { sfEmit = e; sfLit = 0.0; }
// A glow laid over the surface, with coverage a.
void sfOver(vec3 e, float a) { sfEmit = mix(sfEmit, e, a); sfLit *= 1.0 - a; }
// A rough render: the normal leans a little with the noise.
vec3 bumpN(vec3 n, vec3 H, float k) {
  vec3 g = vec3(cwN(H.yz * 31.0), cwN(H.xz * 31.0 + 3.0), cwN(H.xy * 31.0 + 7.0)) - 0.5;
  return normalize(n + (g - n * dot(g, n)) * k);
}
// True when the segment from P to P + v meets the box short of its end.
bool segBox(vec3 P, vec3 v, vec3 lo, vec3 hi) {
  vec3 iv = 1.0 / (v + vec3(1e-7));
  vec3 a = (lo - P) * iv, b = (hi - P) * iv, tn = min(a, b), tf = max(a, b);
  float t0 = max(max(tn.x, tn.y), tn.z), t1 = min(min(tf.x, tf.y), tf.z);
  return t0 < t1 && t1 > 0.0 && t0 < 0.98;
}
// True when the segment meets an upright pipe below its top.
bool segPipe(vec3 P, vec3 v, vec2 c, float r, float top) {
  float t = pipeT(P, v, c, r);
  return t > 0.0 && t < 0.98 && P.y + v.y * t < top;
}
// 1 when a lamp at P + v reaches P; the lot's solid shapes cast shadows.
float outVis(vec3 P, vec3 v) {
  if (segBox(P, v, vec3(-2.65, 0.0, 0.0), vec3(2.65, 4.1, TL))) return 0.0;
  if (segBox(P, v, vec3(2.65, 0.0, 0.0), vec3(6.4, 3.4, 7.5))) return 0.0;
  if (segBox(P, v, vec3(-1.7, 4.1, -0.12), vec3(1.7, 4.7, 0.3))) return 0.0;
  if (segBox(P, v, BTH0, BTH1)) return 0.0;
  // The canopy: a slab that slopes up from the facade to its front edge.
  const float K = (CY1 - CY0) / CZ;
  float den = v.y - K * v.z;
  if (abs(den) > 1e-6) {
    float tc = (CY0 + K * P.z - P.y) / den;
    vec3 U = P + v * tc;
    if (tc > 0.0 && tc < 0.98 && U.z < 0.0 && U.z > CZ && abs(U.x) < CXW) return 0.0;
  }
  if (segPipe(P, v, POLE, 0.12, LAMP.y)) return 0.0;
  // The concrete blocks at the feet of the lamp pole and the pylon.
  for (int i = 0; i < 3; i++) {
    vec2 c = i == 0 ? POLE : vec2(PYX + (i == 1 ? -0.55 : 0.55), PYZ + 0.12);
    if (segBox(P, v, vec3(c.x - 0.3, 0.0, c.y - 0.3), vec3(c.x + 0.3, 0.28, c.y + 0.3))) return 0.0;
  }
  for (int i = 0; i < 2; i++) {
    if (segPipe(P, v, vec2(i == 0 ? -CXW + 0.3 : CXW - 0.3, CZ + 0.45), 0.07, CY1)) return 0.0;
    if (segPipe(P, v, vec2(PYX + (i == 0 ? -0.55 : 0.55), PYZ + 0.12), 0.1, 10.4)) return 0.0;
  }
  // The car in the shot: its body and its cabin as two boxes.
  if (uShot > 0.5 && !sfCar) {
    vec3 o = P - vec3(0.0, 0.0, uS - 0.2);
    if (segBox(o, v, vec3(-0.95, 0.27, -2.65), vec3(0.95, 1.0, 2.65))) return 0.0;
    if (segBox(o, v, vec3(-0.75, 1.0, -1.45), vec3(0.75, 1.44, 0.97))) return 0.0;
  }
  return 1.0;
}
// How much soft light a point gets: less at a wall's foot, under the car and round the booth.
float aoOut(vec3 P, vec3 n) {
  if (n.y < 0.5) return 0.5 + 0.5 * smoothstep(0.0, 1.2, P.y);
  vec2 bq = max(max(vec2(-2.65, 0.0) - P.xz, P.xz - vec2(6.4, TL)), 0.0);
  float ao = 0.45 + 0.55 * smoothstep(0.0, 1.4, length(bq));
  vec2 kq = max(max(BTH0.xz - P.xz, P.xz - BTH1.xz), 0.0);
  ao *= 0.5 + 0.5 * smoothstep(0.0, 0.8, length(kq));
  if (uShot > 0.5) {
    vec2 cq = max(abs(P.xz - vec2(0.0, uS - 0.2)) - vec2(0.85, 2.5), 0.0);
    ao *= 0.15 + 0.85 * smoothstep(0.0, 0.7, length(cq));
  }
  return ao;
}
// The soft lights outside that cast no shadow: the doors' spill, the arrow's bulbs, the far lamps.
vec3 outFill(vec3 P, vec3 n) {
  float front = step(P.z, 0.05), back = step(TL - 0.05, P.z);
  vec3 sp = vec3(clamp(P.x, -1.7, 1.7), clamp(P.y, 0.3, 2.7), front > 0.5 ? 0.8 : TL - 0.8);
  vec3 L = pointL(P, n, sp, (uZone[0] * 1.2 + uArchC[0] * 0.5) * front + (uZone[4] * 1.2 + uArchC[8] * 0.4) * back) * uOut.z;
  L += pointL(P, n, vec3(PYX + 0.6, 7.0, PYZ - 0.3), WARM * 0.3 * uNeon.w);
  L += (pointL(P, n, EXL1, WARM * 0.45) + pointL(P, n, EXL2, WARM * 0.45)) * uOut.y * step(TL, P.z);
  if (uShot > 0.5) L += pointL(P, n, vec3(0.0, 0.8, uS - 3.0), TAILC * 0.35);
  // Gravel and scrub stand up in the low beams and throw their light back.
  if (n.y > 0.5) L += headL(P, vec3(0.0, 0.0, -1.0)) * 0.12;
  return L + headL(P, n);
}
// The surface lit and seen along D: soft light, then four lamps with shadows, and the sun.
// Diffuse and GGX specular; F is Schlick's.
vec3 sfShade(vec3 D) {
  if (sfLit <= 0.0) return sfEmit;
  vec3 P = sfP, n = sfN, V = -D;
  if (dot(n, V) < 0.0) n = -n;
  vec3 Ps = P + n * 0.03;
  vec3 F0 = mix(vec3(0.04), sfAlb, sfMetal), dif = sfAlb * (1.0 - sfMetal);
  vec3 sky = uZen * 1.4 + vec3(0.0012, 0.0012, 0.0016) + uDay * uMid * 0.45;
  // Away from the lamps, the road and the desert show more in the starlight.
  sky *= 1.0 + 3.0 * smoothstep(ROAD1 + 1.5, ROAD1 - 1.5, P.x) * step(0.5, n.y);
  vec3 L = dif * (sky * (0.7 + 0.3 * n.y) + outFill(P, n)) * aoOut(P, n);
  // The bulbs hang in shades: they light the lane under the canopy most.
  float under = mix(0.15, 1.0, step(P.y, CY0) * step(CZ - 0.4, P.z) * step(P.z, 0.3) * step(abs(P.x), CXW + 0.4));
  for (int i = 0; i < 5; i++) {
    vec3 at = i == 0 ? LAMP : i == 1 ? BULB1 : i == 2 ? BULB2 : i == 3 ? vec3(PYX, 5.5, PYZ - 0.3) : Ps + uSunD * 1e3;
    vec3 col = i == 0 ? uSod * 20.0 * uOut.x : i == 1 ? WARM * 2.4 * uOut.y * under : i == 2 ? WARM * 1.9 * uOut.y * under : i == 3 ? NEONR * 2.4 * uNeon.x + NEONB * 1.6 * uNeon.y : uDay * vec3(0.9, 0.85, 0.75) * 0.75;
    if (dot(col, col) < 1e-12) continue;
    vec3 v = at - Ps;
    float d2 = dot(v, v);
    vec3 l = v * inversesqrt(d2);
    if (dot(n, l) <= 0.0) continue;
    // The sodium lamp's reflector throws its light down.
    if (i == 0) col *= smoothstep(0.1, 0.5, l.y);
    if (i < 4) col *= outVis(Ps, v) / (d2 + 0.05);
    L += col * carBRDF(n, V, l, dif, F0, sfRough);
  }
  return sfEmit + L * sfLit;
}

/* the ground outside */
// The open ground: desert dust and gravel, the lot's cracked concrete, the road.
void groundAt(vec3 G, vec3 D, float t) {
  float pw = max(0.01, t * uPix);
  float lot = step(ROAD1, G.x) * step(G.x, 7.0) * step(-18.0, G.z) * step(G.z, 0.3);
  float pad = step(abs(G.x), 3.2) * step(TL - 0.3, G.z) * step(G.z, TL + 7.0);
  float road = step(ROAD0, G.x) * step(G.x, ROAD1);
  float grit = cwN(G.xz * 6.0) * 0.5 + cwN(G.xz * 23.0) * 0.5;
  // Pale dust, darker gravel, and patches of dry scrub.
  float scrub = smoothstep(0.58, 0.72, cwFbm2(G.xz * 0.45));
  vec3 alb = vec3(0.36, 0.31, 0.25) * (0.5 + 0.85 * grit) * (1.0 - 0.55 * scrub);
  if (lot + pad > 0.5) {
    // Concrete slabs, cracked, patched and stained with oil.
    vec2 sl = abs(fract(G.xz / 3.0) - 0.5) * 3.0;
    float joint = smoothstep(1.5 - pw * 1.5 - 0.02, 1.5 - 0.01, max(sl.x, sl.y));
    float crack = smoothstep(0.025, 0.0, abs(cwFbm2(G.xz * 0.7) - 0.5)) * 0.6;
    alb = vec3(0.4, 0.39, 0.37) * (0.8 + 0.3 * grit) * (1.0 - 0.4 * joint - 0.35 * crack);
    alb *= 1.0 - 0.5 * smoothstep(0.55, 0.8, cwFbm2(G.xz * 0.6 + 9.0)) * step(abs(G.x), 1.6);
    alb = mix(alb, vec3(0.36, 0.31, 0.25) * (0.7 + 0.5 * grit), smoothstep(0.62, 0.8, cwFbm2(G.xz * 0.3 + 4.0)) * 0.7);
  }
  if (road > 0.5) {
    alb = vec3(0.075, 0.072, 0.07) * (0.85 + 0.3 * grit);
    // A faded centre line, dashed; sand drifts over the edges.
    float cl = smoothstep(pw + 0.03, 0.0, abs(G.x - 0.5 * (ROAD0 + ROAD1)) - 0.06) * step(0.45, fract(G.z / 9.0));
    alb = mix(alb, vec3(0.46, 0.44, 0.36), cl * 0.55);
    alb = mix(alb, vec3(0.36, 0.31, 0.25), smoothstep(0.7, 0.0, min(G.x - ROAD0, ROAD1 - G.x)) * 0.8);
  }
  // Strange: snow lies on everything.
  alb = mix(alb, vec3(0.8, 0.82, 0.86), uWorld.x * (0.85 - 0.3 * grit));
  // Dust and concrete are matt; the road's tar a little less.
  sfSet(G, vec3(0.0, 1.0, 0.0), alb, road > 0.5 ? 0.75 : 0.92, 0.0);
  // Water runs out of the doors and lies in puddles that mirror the lights.
  float wet = (1.0 - smoothstep(2.3, 3.1, abs(G.x) + grit)) * smoothstep(-13.5, -4.0, G.z + grit * 2.0) * step(G.z, 0.0) + pad * smoothstep(TL + 5.0, TL, G.z);
  if (lot > 0.0 && abs(G.x) < 2.6) {
    float track = abs(abs(G.x) - 0.82);
    sfAlb *= 1.0 - 0.38 * (1.0 - smoothstep(0.09, 0.19, track)) * grit;
    float gz = abs(G.z + 7.95);
    if (gz < 0.14) {
      // The drain grate: worn steel bars over dark slots.
      float bar = step(0.55, fract(G.x * 7.0));
      sfAlb = vec3(0.4, 0.39, 0.36) * (0.2 + 0.8 * bar);
      sfMetal = 0.25 * bar;
      sfRough = 0.4;
      wet = 0.0;
    } else if (gz < 0.2) {
      // A pale steel frame holds the grate in the concrete.
      sfAlb = vec3(0.46, 0.45, 0.42) * (0.8 + 0.3 * grit);
      sfMetal = 0.5;
      sfRough = 0.38;
      wet = 0.0;
    }
  }
  if (wet > 0.0) {
    float pud = smoothstep(0.45, 0.6, cwFbm2(G.xz * vec2(0.9, 0.6) + 2.0));
    vec3 R = normalize(vec3(D.x, -D.y, D.z) + vec3(cwN(G.xz * 3.0) - 0.5, 0.0, cwN(G.xz * 3.0 + 4.0) - 0.5) * 0.03 * (1.0 - pud));
    float F = 0.03 + 0.97 * pow(1.0 - clamp(-D.y, 0.0, 1.0), 5.0);
    sfAlb *= 1.0 - 0.4 * wet;
    // Standing water is smooth: the lamps make long streaks in it.
    sfRough = mix(sfRough, 0.1, pud * wet);
    sfEmit = outEmit(G, R) * F * mix(0.2, 0.9, pud) * wet;
    if (uShot > 0.5 && G.z < uS - 2.9) {
      vec3 hit = G + R * ((uS - 2.92 - G.z) / max(R.z, 0.01));
      vec2 d = vec2(abs(hit.x) - 0.9, hit.y - 1.05) / vec2(0.14, 0.44);
      sfEmit += TAILC * exp(-dot(d, d)) * wet * (0.2 + pud) * grit;
    }
  }
  if (uShot > 0.5 && lot > 0.0) {
    vec2 car = abs(G.xz - vec2(0.0, uS - 0.2));
    float contact = smoothstep(0.13, 0.48, length(car - vec2(0.842, 1.575)));
    float shade = smoothstep(0.0, 0.54, length(max(car - vec2(0.84, 2.44), 0.0)));
    sfLit *= mix(0.035, 1.0, contact) * mix(0.24, 1.0, shade);
    sfEmit *= contact * mix(0.03, 1.0, shade);
  }
  // Far off, the ground goes into the haze at the hills' foot.
  if (t > 120.0) sfOver(hills(normalize(vec3(D.x, 0.0005, D.z))).rgb * 0.9, smoothstep(120.0, 2400.0, t));
}
// Telephone poles along the far side of the road, and two wires between them.
vec3 phonePoles(vec3 P, vec3 D, inout float t, vec3 c) {
  if (D.x > 0.0 && P.x > POLEX + 1.3) return c;
  if (D.x < 0.0 && (POLEX + 1.3 - P.x) / D.x > t) return c;
  for (int k = 0; k < 16; k++) {
    float pz = -110.0 + 45.0 * float(k);
    vec2 pc = vec2(POLEX, pz);
    float dist = length(pc - P.xz);
    // Far poles are thinner than a pixel: they widen and fade instead.
    float r = max(0.14, dist * uPix * 0.8);
    float tp = pipeT(P, D, pc, r);
    if (tp > 0.0 && tp < t) {
      vec3 Q = P + D * tp;
      if (Q.y < 8.4) { t = tp; c = mix(c, vec3(0.1, 0.08, 0.06) * outLight(Q, normalize(vec3(Q.x - POLEX, 0.0, Q.z - pz))), 0.14 / r); }
    }
    float tz = (pz - P.z) / (abs(D.z) > 1e-5 ? D.z : 1e-5);
    if (tz > 0.0 && tz < t) {
      vec3 Q = P + D * tz;
      float w = max(0.06, tz * uPix * 0.8);
      if (abs(Q.y - 7.9) < w && abs(Q.x - POLEX) < 1.15) { t = tz; c = mix(c, vec3(0.002), 0.06 / w); }
    }
  }
  // The wires sag between the poles.
  for (int j = 0; j < 2; j++) {
    float wx = POLEX + (j == 0 ? -0.9 : 0.9);
    float tw = (wx - P.x) / (abs(D.x) > 1e-5 ? D.x : 1e-5);
    if (tw <= 0.0 || tw >= t) continue;
    vec3 Q = P + D * tw;
    float sp = fract((Q.z + 110.0) / 45.0) * 2.0 - 1.0;
    float wy = 7.85 - 0.55 * (1.0 - sp * sp);
    float w = max(0.012, tw * uPix * 0.7);
    if (abs(Q.y - wy) < w) c = mix(c, vec3(0.001), 0.6 * 0.012 / w);
  }
  return c;
}
// A bulb in a wire cage: a hot core crossed by dark wires.
void bulbAt(vec3 P, vec3 D, vec3 at, vec3 hot, inout float t) {
  vec3 v = at - P;
  float tl = dot(v, D);
  if (tl <= 0.0 || tl > t) return;
  vec3 off = v - D * tl;
  float r = length(off), rad = max(0.07, tl * uPix * 1.5);
  if (r > rad) return;
  vec3 side = normalize(cross(D, vec3(0.0, 1.0, 0.0)));
  float ox = dot(off, side);
  float wire = smoothstep(0.006, 0.002, abs(abs(ox) - 0.03)) + smoothstep(0.006, 0.002, abs(ox));
  t = tl;
  sfOver(hot * smoothstep(rad, rad * 0.4, r) * (1.0 - 0.7 * min(wire, 1.0)) * (0.07 / rad), smoothstep(rad, rad * 0.8, r));
}
vec3 entranceLite(vec3 P, vec3 D, out float t);
// The world past the exit door: no building, only the open desert.
vec3 desertBeyond(vec3 P, vec3 D, out float t) {
#if defined(PASS_E) || defined(PASS_F)
  // Strange: the exit opens onto the entrance.
  return entranceLite(P - vec3(0.0, 0.0, TL + 18.0), D, t);
#elif !defined(PASS_D)
  vec4 s = segIn();
  t = s.a;
  return s.rgb;
#else
  t = 1e4;
  float tg = D.y < -1e-5 ? -P.y / D.y : 1e9;
  sfGlow(farView(D));
  if (tg < t) groundAt(P + D * tg, D, tg);
  t = min(t, tg);
  for (int i = 0; i < 2; i++) {
    vec3 at = i == 0 ? EXL1 : EXL2;
    float tp = pipeT(P, D, at.xz, 0.04);
    if (tp > 0.0 && tp < t && P.y + D.y * tp < at.y - 0.05) { t = tp; sfSet(P + D * tp, normalize(-vec3(D.x, 0.0, D.z)), vec3(0.04), 0.5, 0.5); }
    bulbAt(P, D, at, WARM * 20.0 * uOut.y, t);
  }
  return phonePoles(P, D, t, sfShade(D));
#endif
}
// A traffic signal: a dark box with a red lamp over a green one. g is 1 for green.
vec3 signal(vec2 p, vec2 at, float g, inout bool hit) {
  vec2 d = p - at;
  if (abs(d.x) > 0.09 || abs(d.y) > 0.2) return vec3(0.0);
  hit = true;
  vec3 c = vec3(0.0025);
  float rr = length(d - vec2(0.0, 0.085)), rg = length(d + vec2(0.0, 0.085));
  c += vec3(1.0, 0.08, 0.04) * smoothstep(0.05, 0.04, rr) * (1.0 - g) * 6.0;
  c += vec3(0.1, 1.0, 0.4) * smoothstep(0.05, 0.04, rg) * g * 6.0;
  return c;
}

// Lights seen along a ray from P: for mirrors. wid widens each line for rough surfaces.
// emitRay2 follows one ray at two widths: c2 returns the second.
vec3 emitRay2(vec3 P, vec3 D, float wid, float wid2, out vec3 c2) {
  if (P.z > TL) { c2 = farLite(D); return c2; }
  if (P.z < 0.0) { c2 = outEmit(P, D); return c2; }
  vec3 c = vec3(0.0);
  float tx = ((D.x > 0.0 ? HW : -HW) - P.x) / (abs(D.x) > 1e-5 ? D.x : 1e-5);
  float ty = D.y > 0.0 ? (CH - P.y) / D.y : (D.y < 0.0 ? -P.y / D.y : 1e9);
  float ta = D.z > 1e-5 ? (TL - P.z) / D.z : (D.z < -1e-5 ? -P.z / D.z : 1e9);
  float t = min(tx, min(ty, ta));
  vec3 H = P + D * t;
  if (t == tx) c += lightAt(H, vec3(-sign(D.x), 0.0, 0.0)) * 0.1;
  else if (t == ta) {
    if (abs(H.x) < DW && H.y < DH) c += D.z > 0.0 ? farLite(D) : WARM * 0.01 * uOut.y;
    else c += lightAt(H, vec3(0.0, 0.0, -sign(D.z))) * 0.08;
  } else c += lightAt(H, vec3(0.0, -sign(D.y), 0.0)) * 0.05;
  c2 = c;
  for (int k = 0; k < 9; k++) {
    float tk = (AK[k] - 0.07 - P.z) / D.z;
    if (tk <= 0.0 || tk >= t) continue;
    vec2 X = P.xy + D.xy * tk;
    float w = 0.02 + wid * tk;
    float bar = (X.y - 2.8) / w;
    c += uArchC[k] * exp(-bar * bar) * smoothstep(0.7, 0.55, abs(X.x)) * 0.06 / w;
    float w2 = 0.02 + wid2 * tk;
    float bar2 = (X.y - 2.8) / w2;
    c2 += uArchC[k] * exp(-bar2 * bar2) * smoothstep(0.7, 0.55, abs(X.x)) * 0.06 / w2;
  }
  return c;
}
vec3 emitRay(vec3 P, vec3 D, float wid) {
  vec3 c2;
  return emitRay2(P, D, wid, wid, c2);
}

`;
