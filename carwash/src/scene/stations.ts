// Load order: scene/lot runs first.
import './lot.ts';

// The figure, snow, arches, bonnet, brushes, mitters, blower, foam, air.
export const STATIONS = `// A person, standing: a dark shape on a plane that faces the eye. base is the feet.
vec3 figure(vec3 P, vec3 D, vec3 base, float k, inout float t, vec3 col) {
  if (k <= 0.0) return col;
  vec2 to = base.xz - P.xz, nr = normalize(to);
  float den = dot(D.xz, nr);
  if (den <= 1e-4) return col;
  float tf = dot(to, nr) / den;
  if (tf <= 0.0 || tf >= t) return col;
  vec3 H = P + D * tf;
  vec2 q = vec2(dot(H.xz - base.xz, vec2(-nr.y, nr.x)), H.y);
  // A head, a coat to the knee, two legs.
  float d = length(q - vec2(0.0, 1.62)) - 0.105;
  d = min(d, length(max(abs(q - vec2(0.0, 1.0)) - vec2(0.17 - 0.06 * smoothstep(1.3, 1.47, q.y), 0.42), 0.0)) - 0.04);
  d = min(d, length(max(abs(vec2(abs(q.x) - 0.075, q.y - 0.3)) - vec2(0.045, 0.3), 0.0)) - 0.01);
  float w = max(0.006, tf * uPix), a = smoothstep(w, -w, d) * k;
  if (a <= 0.0) return col;
  if (a > 0.5) t = tf;
  // Inside, a silhouette; outside, a dark coat in the lamp's or the car's light.
  bool out_ = H.z < 0.0 || H.z > TL;
  vec3 fn = out_ ? normalize(vec3(-nr.x * 0.6, 0.8, -nr.y * 0.6)) : vec3(-nr.x, 0.0, -nr.y);
  return mix(col, vec3(0.0016, 0.0015, 0.0017) + (out_ ? outLight(H, fn) * 0.22 : lightAt(H, fn) * 0.02), a);
}
// Snow in the air: three layers of slow flakes, the near ones larger.
float snowAt(vec2 uv, float asp, float t) {
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i), sc = 14.0 + fi * 12.0;
    vec2 p = vec2(uv.x * asp, uv.y) * sc + vec2(sin(t * 0.3 + fi) * 0.5, t * (0.6 + fi * 0.25));
    vec2 c = floor(p), f = fract(p) - 0.5;
    if (cwH(c + fi * 7.0) < 0.6) continue;
    vec2 o = vec2(cwH(c + 3.0), cwH(c + 5.0)) - 0.5;
    s += smoothstep(0.12 - fi * 0.03, 0.0, length(f - o * 0.6)) * (1.0 - fi * 0.25);
  }
  return s;
}
// Where the pixel's ray enters the tunnel, and its distance there; w is -1 for never.
vec4 tunnelEntry(vec3 E, vec3 D, bool outside) {
  if (!outside) return E.z > TL ? vec4(-1.0) : vec4(E, 0.0);
  float tg;
  vec2 bt;
  vec3 n;
  return frontDoor(E, D, tg, bt, n) == 2 ? vec4(E + D * bt.x, bt.x) : vec4(-1.0);
}
// Where the pixel's ray enters the desert past the exit; w is -1 for never.
vec4 desertEntry(vec3 E, vec3 D, bool outside) {
  if (!outside && E.z > TL) return vec4(E, 0.0);
  vec4 tn = tunnelEntry(E, D, outside);
  vec3 H;
  return tn.w >= 0.0 && exitDoor(tn.xyz, D, H) ? vec4(H, 0.0) : vec4(-1.0);
}
// The arches: frames of plain pipe with spray bars, lamps, motors, and small painted signs.
vec3 arches(vec3 E, vec3 D, float tG, inout float t, vec3 col) {
  for (int k = 0; k < 9; k++) {
    if (k == 3) continue;
    float tk = (AK[k] - 0.07 - E.z) / D.z;
    if (tk <= tG || tk >= t) continue;
    vec2 X = E.xy + D.xy * tk;
    float rail = abs(X.y - 2.95) - 0.04, leg = abs(abs(X.x) - 2.0) - 0.04;
    bool frame = (rail < 0.0 && abs(X.x) < 2.04) || (leg < 0.0 && X.y < 2.99);
    bool spray = abs(X.y - 2.66) < 0.025 && abs(X.x) < 1.96 && (k == 0 || k == 5 || k == 6 || k == 7);
    // Twin tubes fill a housing; a bulb fixture is two bulbs on short sockets.
    bool lamp = false;
    if (abs(X.x) < 0.66 && X.y > 2.72 && X.y < 2.91) {
      float bx = abs(X.x) - 0.36;
      lamp = FX[k] == 0 || length(vec2(bx, X.y - 2.8)) < 0.065 || (X.y > 2.85 && abs(bx) < 0.025);
    }
    bool board = X.x > -1.85 && X.x < -1.05 && X.y > 2.28 && X.y < 2.58;
    bool hang = abs(abs(X.x + 1.45) - 0.33) < 0.006 && X.y > 2.58 && X.y < 2.95;
    bool motor = (k == 2 || k == 4 || k == 8) && abs(X.x - 2.0) < 0.17 && X.y > 2.2 && X.y < 2.62;
    bool belt = (k == 2 || k == 4 || k == 8) && abs(abs(X.x - 1.78) - 0.05) < 0.012 && X.y > 2.3 && X.y < 2.92;
    if (!(frame || spray || lamp || board || hang || motor || belt)) continue;
    t = tk;
    vec3 W = vec3(X, AK[k] - 0.07);
    vec3 L = lightAt(W, vec3(0.0, 0.0, -1.0));
    if (board) {
      vec3 wood = vec3(0.62, 0.58, 0.48) * (0.7 + 0.4 * cwN(X * vec2(30.0, 4.0))) * (1.0 - 0.3 * smoothstep(0.5, 0.8, cwN(X * 13.0)));
      col = mix(wood, vec3(0.05, 0.03, 0.03), signAt(k < 3 ? k : k - 1, vec2((X.x + 1.85) / 0.8, (X.y - 2.28) / 0.3)) * 0.92) * L * 0.65;
      continue;
    }
    if (hang) { col = vec3(0.02) * L; continue; }
    if (motor || belt) {
      // The arch's lamp lights the motor's round case from above and inside.
      float ma = motor ? clamp((X.x - 2.0) / 0.17, -1.0, 1.0) : 0.0;
      vec3 mn = vec3(ma, 0.0, -sqrt(1.0 - ma * ma));
      vec3 mv = vec3(clamp(X.x, -0.5, 0.5) - X.x, 2.8 - X.y, -0.25);
      vec3 md = mv * inversesqrt(dot(mv, mv));
      vec3 own = uArchC[k] * (max(dot(mn, md), 0.0) + 0.25) / (0.35 + dot(mv, mv));
      // The belt is worn rubber.
      if (belt && !motor) { col = vec3(0.035) * (L + own); continue; }
      // An old motor with cooling fins, painted green and chipped to rust; steel end caps.
      float fin = 0.55 + 0.45 * step(0.5, fract(X.y * 40.0));
      float chip = smoothstep(0.68, 0.84, cwN(X * vec2(14.0, 30.0) + float(k) * 5.0));
      bool cap = X.y > 2.56 || X.y < 2.26;
      vec3 alb = cap ? vec3(0.3, 0.31, 0.32) : mix(vec3(0.13, 0.3, 0.2) * fin, RUST * 0.6, chip);
      col = alb * (L * 0.4 + own * 0.9) * (0.8 + 0.4 * cwN(X * 20.0));
      col += uArchC[k] * pow(max(dot(reflect(-md, mn), vec3(0.0, 0.0, -1.0)), 0.0), 16.0) * 0.12 * (1.0 - chip) / (0.6 + dot(mv, mv));
      continue;
    }
    if (lamp && !frame) {
      // Twin tubes in a housing, or two bulbs in wire cages.
      vec3 hot = uArchC[k] * 7.0;
      if (FX[k] == 0) {
        float t1 = smoothstep(0.012, 0.004, abs(X.y - 2.765)), t2 = smoothstep(0.012, 0.004, abs(X.y - 2.795));
        float ends = smoothstep(0.66, 0.58, abs(X.x));
        float dead1 = (DEAD[k] & 1) != 0 ? 0.0 : 1.0, dead2 = (DEAD[k] & 2) != 0 ? 0.0 : 1.0;
        col = vec3(0.05) * L + hot * ends * (t1 * dead1 + t2 * dead2) + vec3(0.12) * L * (t1 * (1.0 - dead1) + t2 * (1.0 - dead2));
        col = X.y > 2.82 ? vec3(0.07) * L : col;
      } else {
        float bx = abs(X.x) - 0.36;
        float r = length(vec2(bx, X.y - 2.8));
        bool on = (X.x < 0.0 ? (DEAD[k] & 1) : (DEAD[k] & 2)) == 0;
        float wire = smoothstep(0.004, 0.0015, abs(abs(bx) - 0.025)) * step(r, 0.065);
        col = r < 0.065 ? (on ? hot * 1.6 * smoothstep(0.065, 0.02, r) * (1.0 - 0.75 * wire) : vec3(0.08) * L) : vec3(0.05) * L;
      }
      continue;
    }
    // Galvanised pipe, dull and rusting at the joints.
    float a = spray ? (X.y - 2.66) / 0.025 : (rail < 0.0 && abs(X.x) < 2.0 ? (X.y - 2.95) / 0.04 : (abs(X.x) - 2.0) / 0.04);
    a = clamp(a, -1.0, 1.0);
    vec3 pn = spray || (rail < 0.0 && abs(X.x) < 2.0) ? vec3(0.0, a, -sqrt(1.0 - a * a)) : vec3(sign(X.x) * a, 0.0, -sqrt(1.0 - a * a));
    vec3 Lp = lightAt(W, pn);
    float rust = smoothstep(0.55, 0.8, cwN(X * vec2(6.0, 9.0) + float(k) * 3.0));
    col = mix(vec3(0.42, 0.43, 0.44), RUST, rust) * Lp * 0.16 + Lp * 0.06 * pow(max(pn.y, 0.0), 6.0) * (1.0 - rust);
    // The arch's own lamp lights the side of each pipe that faces it, with a glint on bare zinc.
    vec3 lv = vec3(clamp(X.x, -0.5, 0.5) - X.x, 2.8 - X.y, -0.25);
    vec3 ld = lv * inversesqrt(dot(lv, lv));
    float own = max(dot(pn, ld), 0.0) / (0.35 + dot(lv, lv));
    col += uArchC[k] * (mix(vec3(0.42, 0.43, 0.44), RUST, rust) * own * 0.5 + pow(max(dot(reflect(-ld, pn), vec3(0.0, 0.0, -1.0)), 0.0), 24.0) * 0.35 * (1.0 - rust) / (0.6 + dot(lv, lv)));
    // Hazard paint peels at the foot of each leg.
    if (leg < 0.0 && X.y < 0.9) {
      float st = step(0.5, fract((X.y + abs(X.x)) * 4.0));
      float peel = smoothstep(0.45, 0.62, cwFbm(X * vec2(20.0, 5.0) + float(k)));
      col = mix(col, mix(vec3(0.55, 0.42, 0.03), vec3(0.02), st) * (Lp * 0.35 + 0.003), 0.85 * (1.0 - peel));
    }
    // Nozzles hang under the spray bar.
    if (spray) col *= 1.0 - 0.6 * step(abs(fract(X.x * 3.0) - 0.5), 0.06) * step(X.y, 2.655);
  }
  // Strange: a station that was not there last time, with a sign nobody can read.
  if (uExtra > 0.0) {
    float tk = (14.83 - E.z) / D.z;
    if (tk > tG && tk < t) {
      vec2 X = E.xy + D.xy * tk;
      bool fr = (abs(X.y - 2.95) < 0.04 && abs(X.x) < 2.04) || (abs(abs(X.x) - 2.0) < 0.04 && X.y < 2.99);
      bool board = X.x > -1.85 && X.x < -1.05 && X.y > 1.25 && X.y < 1.55;
      float rb = length(X - vec2(-1.45, 1.72));
      if (fr || board || rb < 0.05) {
        t = tk;
        vec3 L = lightAt(vec3(X, 14.83), vec3(0.0, 0.0, -1.0));
        col = fr ? RUST * L * 0.2 : board ? mix(vec3(0.5, 0.47, 0.4), vec3(0.05), signAt(10, vec2((X.x + 1.85) / 0.8, (X.y - 1.25) / 0.3)) * 0.9) * L * 0.65 : vec3(1.0, 0.1, 0.04) * 3.0 * uExtra;
      }
    }
  }
  return col;
}
// Light on a point anywhere: the tunnel's lamps inside, the night's outside.
vec3 anyLight(vec3 W, vec3 n) { return W.z < 0.0 || W.z > TL ? outLight(W, n) : lightAt(W, n); }
// The closest approach of a ray (o, d) to the segment a-b: the distance, then the ray's t.
vec2 raySeg(vec3 o, vec3 d, vec3 a, vec3 b) {
  vec3 ba = b - a, oa = o - a;
  float bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oa), dd = dot(d, d), dO = dot(d, oa);
  float s = clamp((bo * dd - bd * dO) / max(bb * dd - bd * bd, 1e-9), 0.0, 1.0);
  float tr = max(dot(a + ba * s - o, d) / dd, 0.0);
  return vec2(length(o + d * tr - a - ba * s), tr);
}
// The bonnet, from the eye: a long dark mirror with a chrome strip and an ornament on the nose.
vec3 bonnet(vec3 d, vec3 Dw, inout float t, vec3 col) {
  // The ornament: a small chrome swoosh that rises toward the nose.
  vec3 o1 = vec3(CX, BC - BK * 2.12 + 0.015, -2.12), o2 = vec3(CX, BC - BK * 2.32 + 0.07, -2.32);
  vec2 orn = raySeg(uEye, d, o1, o2);
  float orad = 0.014 + 0.006 * smoothstep(0.0, 1.0, (orn.y - 1.9) * 2.0);
  bool orb = orn.x < orad && orn.y < t;
  float den = d.y - BK * d.z;
  float tb = (BC - uEye.y + BK * uEye.z) / den;
  vec3 B = uEye + d * tb;
  float u = -B.z, x = B.x - CX;
  float k = clamp((u - CU) / (BN - CU), 0.0, 1.0);
  float hw = mix(0.8, 0.7, k);
  // The nose curves back at its corners.
  if (!orb && (den >= -1e-5 || u < CU || u > BN - 0.3 * pow(abs(x) / hw, 4.0) || abs(x) > hw || tb >= t)) return col;
  // One mirror ray serves the ornament, or the paint and its chrome strip.
  // Three rays took FXC 12 s.
  vec3 W, R, n = vec3(0.0, 1.0, 0.0);
  float wid = 0.004;
  if (orb) {
    t = orn.y;
    vec3 P = uEye + d * orn.y;
    W = vec3(P.x + EX, P.y + EY, uS - P.z);
    R = normalize(vec3(d.x * 0.3, abs(d.y) + 0.4, -d.z));
  } else {
    t = tb;
    n = normalize(vec3(-0.22 * x / hw, 1.0, -(BK + 0.12 * k)));
    W = vec3(B.x + EX, B.y + EY, uS + u);
    vec3 r = reflect(d, n);
    R = vec3(r.x, r.y, -r.z);
    wid += 0.02 * (1.0 - uGloss);
  }
  vec3 chrome;
  vec3 mir = emitRay2(orb ? W : W + R * 0.01, R, wid, 0.002, chrome);
  vec3 Lb = anyLight(W, n);
  if (orb) return mir * 0.85 + Lb * 0.12;
  // The paint: a little diffuse light and a clear coat that mirrors the place.
  float fr = 0.04 + 0.96 * pow(clamp(1.0 - dot(-d, n), 0.0, 1.0), 5.0);
  vec3 c = uPaint * Lb * 0.35;
  c += mir * fr * (0.6 + 0.4 * uGloss);
  // A chrome strip runs down the middle of the bonnet.
  float strip = smoothstep(0.016, 0.009, abs(x)) * smoothstep(CU, CU + 0.1, u);
  if (strip > 0.0) c = mix(c, chrome * 0.7 + Lb * 0.15, strip);
  // The foam that fell on it, then the rinse that took it.
  float a = uS + u;
  float foamed = smoothstep(A_FOAM + 0.2, A_FOAM + 0.35, a) * (1.0 - smoothstep(A_RINSE + 0.1, A_RINSE + 0.4, a));
  if (foamed > 0.0) {
    float brushed = smoothstep(A_TOP - 0.2, A_TOP + 0.2, a);
    float f = cwFbm(vec2(x * 5.0, u * 4.0) + 3.0);
    float cov = smoothstep(0.35 + 0.25 * brushed, 0.55 + 0.25 * brushed, f) * foamed;
    float hx = fract(x * 1.1 + 0.35 * cwFbm(vec2(x, u) * 3.0 + 3.0));
    vec3 dye = hx < 0.333 ? uDye[0] : hx < 0.666 ? uDye[1] : uDye[2];
    vec3 fc = (Lb * 0.6 + 0.02) * dye * (0.75 + 0.5 * cwN(vec2(x, u) * 40.0));
    c = mix(c, fc, cov);
  }
  // Mitter strips lie on it while the curtain stands over it.
  if (uMit.z > 0.5 && u > uMit.x && u < uMit.x + 0.5) {
    float lf = fract((W.x + uMit.y) / 0.15);
    float sm = smoothstep(0.0, 0.06, lf) * smoothstep(0.78, 0.72, lf);
    c = mix(c, MITT_FELT * Lb * 1.6, sm * smoothstep(uMit.x + 0.5, uMit.x + 0.3, u));
  }
  return c;
}
// One sample of brush cloth. x runs along the axis, a round it, rr is the share of the radius.
// Strips 6 cm wide, rounded and wet; a second layer behind fills the gaps; tips fly out as a fringe.
// back is the light behind the cloth, which rims its wet edges.
vec4 cloth(float x, float a, float rr, float seed, vec3 light, vec3 back) {
  // The strips whip sideways as the drum turns, more toward the tips.
  float whip = (cwN(vec2(x * 3.0 + seed, a * 2.0 - uTime * 5.0)) - 0.5) * 2.4 * rr;
  float sx = x / 0.06 + seed + whip, si = floor(sx), sf = fract(sx);
  float sx2 = sx + 0.5, si2 = floor(sx2), sf2 = fract(sx2);
  // Sections of five strips share a dye.
  float h = cwH(vec2(floor(si / 5.0), seed)), h2 = cwH(vec2(floor(si2 / 5.0), seed + 1.0));
  vec3 dye = h < 0.333 ? uCloth[0] : h < 0.666 ? uCloth[1] : uCloth[2];
  vec3 dye2 = h2 < 0.333 ? uCloth[0] : h2 < 0.666 ? uCloth[1] : uCloth[2];
  float round1 = sin(sf * 3.1416), round2 = sin(sf2 * 3.1416);
  // Each strip flaps on its own; the spin smears it round the drum.
  float flap = cwN(vec2(si * 3.7, a * 1.2 - uTime * 2.0 + si));
  float sheen = pow(max(round1, 0.0), 10.0) * (0.3 + 0.9 * flap);
  vec3 front = dye * light * (0.2 + 0.8 * round1) * (0.75 + 0.5 * flap) + light * 0.55 * sheen;
  vec3 behind = dye2 * light * 0.4 * (0.3 + 0.7 * round2);
  float gap = smoothstep(0.0, 0.12, sf) * smoothstep(1.0, 0.88, sf);
  vec3 c = mix(behind, front, gap);
  // The tips fly out to their own lengths: the drum's edge is a fringe of strips.
  float tipLen = 0.8 + 0.2 * cwN(vec2(si * 5.3, uTime * 2.5 + a * 0.6));
  float cov = rr > tipLen ? 0.0 : mix(1.0, 0.15 + 0.85 * gap, smoothstep(0.6, 0.95, rr));
  // Light from behind catches the wet edges of the outer strips.
  c += back * smoothstep(0.65, 1.0, rr) * (1.0 - 0.7 * round1) * 0.8;
  c *= mix(0.35, 1.0, rr);
  return vec4(c, cov);
}
// The top brush: a drum of cloth across the tunnel, rolling over the car.
vec4 topBrush(vec3 d, float tG, float t) {
  if (uTop.w < 0.5) return vec4(0.0);
  vec2 cc = vec2(uTop.y, -uTop.x), c = cc - uEye.yz;
  const float R = 0.5;
  vec2 to = vec2(-1.0);
  vec2 dd = d.yz;
  float a = dot(dd, dd), b = dot(dd, c), h = b * b - a * (dot(c, c) - R * R);
  if (h < 0.0) return vec4(0.0);
  to = vec2(b - sqrt(h), b + sqrt(h)) / a;
  if (to.y <= tG || to.x >= t) return vec4(0.0);
  vec4 acc = vec4(0.0);
  // Shells from the cloth tips to the core: close ones through the fringe, so its edge is ragged.
  for (int i = 0; i < 8; i++) {
    float rr = i < 5 ? 1.0 - float(i) * 0.05 : 0.8 - float(i - 4) * 0.19;
    float r = R * rr;
    float hh = b * b - a * (dot(c, c) - r * r);
    if (hh < 0.0) continue;
    float ti = (b - sqrt(hh)) / a;
    // Cloth cut by the glass lies pressed on it.
    ti = max(ti, tG);
    float to2 = (b + sqrt(hh)) / a;
    if (ti >= t || ti > to2) continue;
    vec3 P = uEye + d * ti;
    float X = P.x + EX;
    if (abs(X) > 1.95) continue;
    vec2 rel = P.yz - cc;
    float ang = atan(rel.y, rel.x) - uTop.z;
    vec3 n = normalize(vec3(0.0, rel.x, -rel.y));
    vec3 W = vec3(X, P.y + EY, uS - P.z);
    // Work lights on the gantry rake the drum from above and in front.
    vec3 L = lightAt(W, n) + uArchC[4] * 0.32 * (0.35 + 0.65 * max(dot(n, vec3(0.0, 0.8, 0.6)), 0.0));
    vec4 s = cloth(X, ang, rr, 3.0, L, lightAt(W, vec3(0.0, 0.3, -1.0)) * 1.5 + uArchC[5] * 0.04);
    // The core is solid.
    if (i == 7) s.a = 1.0;
    acc.rgb += (1.0 - acc.a) * s.rgb * s.a;
    acc.a += (1.0 - acc.a) * s.a;
    if (acc.a > 0.98) break;
  }
  return acc;
}
// The wrap brushes: two upright drums that meet in front of the car, then part.
vec4 wrapBrushes(vec3 d, float tG, float t) {
  if (uWrap.w < 0.5) return vec4(0.0);
  vec4 acc = vec4(0.0);
  float best = 1e9;
  for (int j = 0; j < 2; j++) {
    vec2 cc = vec2((j == 0 ? uWrap.x : uWrap.y) - EX, -(A_WRAP + (j == 0 ? 0.0 : 0.55) - uS)), c = cc - uEye.xz;
    const float R = 0.45;
    vec2 dd = d.xz;
    float a = dot(dd, dd), b = dot(dd, c), h = b * b - a * (dot(c, c) - R * R);
    if (h < 0.0) continue;
    float t0 = (b - sqrt(h)) / a;
    if (t0 >= t || t0 <= tG || t0 > best) continue;
    vec4 one = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      float rr = 1.0 - float(i) * 0.24;
      float r = R * rr;
      float hh = b * b - a * (dot(c, c) - r * r);
      if (hh < 0.0) continue;
      float ti = (b - sqrt(hh)) / a;
      if (ti >= t || ti <= tG) continue;
      vec3 P = uEye + d * ti;
      float Y = P.y + EY;
      if (Y < 0.12 || Y > 2.25) continue;
      vec2 rel = P.xz - cc;
      float ang = atan(rel.y, rel.x) * (j == 0 ? 1.0 : -1.0) - uWrap.z;
      vec3 n = normalize(vec3(rel.x, 0.0, -rel.y));
      vec3 W = vec3(P.x + EX, Y, uS - P.z);
      vec3 L = lightAt(W, n) + uArchC[3] * 0.3 * (0.35 + 0.65 * max(dot(n, vec3(0.0, 0.0, 1.0)), 0.0));
      vec4 s = cloth(Y, ang, rr, 7.0 + float(j) * 5.0, L, lightAt(W, vec3(0.0, 0.0, -1.0)) * 1.5);
      if (i == 3) s.a = 1.0;
      one.rgb += (1.0 - one.a) * s.rgb * s.a;
      one.a += (1.0 - one.a) * s.a;
    }
    if (one.a > 0.0) { acc = one; best = t0; }
  }
  return acc;
}
// The mitter curtain: strips of cloth hang from a beam and drag over the car.
vec4 mitters(vec3 d, float tG, float t) {
  if (uMit.z < 0.5) return vec4(0.0);
  float um = uMit.x;
  if (um < 0.05) return vec4(0.0);
  float tm = (-um - uEye.z) / d.z;
  if (tm <= tG || tm >= t) return vec4(0.0);
  vec3 P = uEye + d * tm;
  float X = P.x + EX, Y = P.y + EY;
  if (abs(X) > 1.95 || Y > 2.75 || P.y < carTop(um) || Y < 0.05) return vec4(0.0);
  // Each strip sways on its own.
  float sw = (cwN(vec2(floor((X + uMit.y) / 0.15) * 3.1, uTime * 0.8)) - 0.5) * 0.09 * (2.75 - Y);
  float lf = fract((X + uMit.y + sw) / 0.15);
  // Each strip has its own width and length, so the row does not repeat.
  vec2 own = fract(sin(floor((X + uMit.y + sw) / 0.15) * vec2(127.1, 311.7)) * 43758.5);
  float wide = mix(0.52, 0.9, own.x);
  float strip = smoothstep(0.0, 0.05, lf) * smoothstep(wide, wide - 0.06, lf) * smoothstep(0.0, 0.04, Y - 0.05 - 0.55 * own.y * own.y);
  vec3 W = vec3(X, Y, uS + um);
  vec3 L = lightAt(W, vec3(0.0, 0.0, -1.0)), back = lightAt(W, vec3(0.0, 0.0, 1.0));
  // Wet felt in a deep blue: each strip rounded across, a sheen down its middle.
  float round1 = sin(clamp(lf / (wide - 0.03), 0.0, 1.0) * 3.1416);
  vec3 c = MITT_FELT * L * 2.0 * (0.3 + 0.7 * round1) * (0.8 + 0.4 * cwN(vec2(X * 14.0, Y * 1.5)));
  c += L * 0.15 * pow(max(round1, 0.0), 14.0) * (0.6 + 0.6 * cwN(vec2(X * 9.0, Y * 3.0 - uTime)));
  // The tunnel's light behind rims each strip's edges.
  c += back * 0.22 * (1.0 - round1) * strip;
  // In the gaps a second row of strips hangs behind, in shadow.
  vec3 behindC = MITT_FELT * L * 0.6 * sin(fract((X + uMit.y + 0.075) / 0.15) * 3.1416);
  return vec4(mix(behindC, c, strip), mix(0.5, 0.97, strip));
}
// The strips that lie on the glass itself, below the curtain's line.
vec4 mittersOnGlass(vec3 d, float tG) {
  if (uMit.z < 0.5) return vec4(0.0);
  vec3 g = uEye + d * tG;
  float ug = -g.z;
  if (ug < uMit.x || ug > uMit.x + 0.42) return vec4(0.0);
  float X = g.x + EX;
  float lf = fract((X + uMit.y) / 0.15);
  float strip = smoothstep(0.0, 0.05, lf) * smoothstep(0.8, 0.74, lf);
  vec3 W = vec3(X, g.y + EY, uS + ug);
  vec3 L = lightAt(W, vec3(0.0, 0.5, -0.8));
  // From inside, the felt pressed on the glass is dark, rimmed where light gets round it.
  float fold = 0.6 + 0.4 * cos((lf - 0.37) * 8.0);
  vec3 c = MITT_FELT * L * 0.9 * fold + L * 0.08 * (smoothstep(0.1, 0.0, lf) + smoothstep(0.66, 0.8, lf));
  float fade = smoothstep(uMit.x + 0.42, uMit.x + 0.32, ug);
  return vec4(c, strip * fade * 0.98);
}
// The blower: a long nozzle box rides down over the car; two more stand at the sides.
vec3 blower(vec3 d, float tG, inout float t, vec3 col) {
  if (uBlow.z < 0.5) return col;
  // The duct: a round sheet-metal pipe across the tunnel, a circle in the y-z plane.
  vec2 dc = vec2(uBlow.y + 0.15, -uBlow.x) - uEye.yz;
  float qa = dot(d.yz, d.yz), qb = dot(d.yz, dc), qd = qb * qb - qa * (dot(dc, dc) - 0.0225);
  if (qd > 0.0) {
    float t0 = (qb - sqrt(qd)) / qa;
    float X = uEye.x + d.x * t0 + EX;
    if (t0 > tG && t0 < t && abs(X) < 1.8) {
      t = t0;
      vec2 n2 = (d.yz * t0 - dc) / 0.15;
      vec3 n = vec3(0.0, n2.x, -n2.y);
      vec3 W = vec3(X, uEye.y + d.y * t0 + EY, uS - uEye.z - d.z * t0);
      vec3 Lp = lightAt(W, n);
      float ang = atan(n2.x, n2.y);
      // Flanged joints every 0.9 m, each with a ring of rivets.
      float fx = abs(fract(X / 0.9 + 0.5) - 0.5) * 0.9;
      float ring = smoothstep(0.03, 0.022, fx);
      float rivet = ring * smoothstep(0.012, 0.006, length(vec2(fx, (fract(ang * 2.2) - 0.5) * 0.068)));
      // Green paint, chipped to bare steel at the joints and along the belly.
      float chip = smoothstep(0.5, 0.62, cwFbm(vec2(X * 7.0, ang * 1.6)) + 0.25 * ring - 0.2 * n2.x);
      vec3 alb = mix(vec3(0.16, 0.24, 0.2) * (0.8 + 0.4 * cwN(vec2(X * 30.0, ang * 5.0))), vec3(0.36, 0.36, 0.37), chip);
      alb = mix(alb, RUST, smoothstep(0.6, 0.8, cwN(vec2(X * 4.0, ang * 2.0 + 7.0))) * chip);
      alb *= (1.0 + 0.25 * ring) * (1.0 - 0.5 * smoothstep(0.012, 0.0, abs(fx - 0.03))) * (1.0 - 0.6 * rivet);
      col = alb * Lp * 0.5 + Lp * (0.1 + 0.25 * chip) * pow(max(n.y, 0.0), 8.0);
      // The arch's two bulbs glint along the wet duct.
      vec3 V = normalize(vec3(-d.x, -d.y, d.z));
      float gl = 0.0;
      for (int j = 0; j < 2; j++) {
        vec3 lv = vec3(j == 0 ? -0.36 : 0.36, 2.8, A_BLOW - 0.07) - W;
        gl += pow(max(dot(n, normalize(normalize(lv) + V)), 0.0), 40.0) / (0.3 + dot(lv, lv));
      }
      col += uArchC[8] * gl * (0.25 + 0.5 * chip) * (1.0 - 0.5 * rivet);
    }
  }
  // The nozzle: a narrow lip under the duct, with the air slot along its underside.
  vec2 lo = vec2(uBlow.y - 0.11, -(uBlow.x + 0.04)) - uEye.yz, hi = vec2(uBlow.y + 0.03, -(uBlow.x - 0.04)) - uEye.yz;
  vec2 inv = 1.0 / d.yz;
  vec2 ta = lo * inv, tb = hi * inv;
  vec2 tn = min(ta, tb), tf = max(ta, tb);
  float t0 = max(max(tn.x, tn.y), tG), t1 = min(tf.x, tf.y);
  if (t0 < t1 && t0 < t) {
    vec3 P = uEye + d * t0;
    float X = P.x + EX;
    if (abs(X) < 1.8) {
      t = t0;
      vec3 W = vec3(X, P.y + EY, uS - P.z);
      bool under = tn.x > tn.y;
      // Bare steel, worn bright along the lip.
      col = vec3(0.3, 0.31, 0.32) * (0.75 + 0.5 * cwN(vec2(X * 25.0, P.y * 60.0))) * lightAt(W, under ? vec3(0.0, -1.0, 0.0) : vec3(0.0, 0.0, -1.0)) * 0.4;
      float pw = max(0.004, t0 * uPix);
      if (under) col *= 1.0 - 0.85 * smoothstep(pw * 2.0, 0.0, abs(-P.z - uBlow.x) - 0.012);
    }
  }
  // The side towers.
  for (int j = 0; j < 2; j++) {
    float sx = j == 0 ? -1.45 : 1.45;
    float tz = (-(A_BLOW - 0.18 - uS) - uEye.z) / d.z;
    if (tz <= tG || tz >= t) continue;
    vec3 P = uEye + d * tz;
    float X = P.x + EX, Y = P.y + EY;
    if (abs(X - sx) > 0.22 || Y > 2.3 || Y < 0.1) continue;
    t = tz;
    col = vec3(0.16, 0.24, 0.2) * lightAt(vec3(X, Y, A_BLOW - 0.18), vec3(0.0, 0.0, -1.0)) * 0.5;
    col *= 1.0 - 0.75 * smoothstep(0.02, 0.0, abs(X - sx + sign(sx) * 0.17) - 0.012);
  }
  return col;
}
// A falling water curtain on the plane at a, lit by its arch.
vec3 curtain(vec3 E, vec3 D, float tG, float t, float a, vec3 lc, float k, vec3 col) {
  if (k <= 0.0) return col;
  float tc = (a - E.z) / D.z;
  if (tc <= tG || tc >= t) return col;
  vec3 H = E + D * tc;
  float u = a - uS;
  if (abs(H.x) > 1.95 || H.y > 2.86 || H.y - EY < carTop(u) || H.y < 0.0) return col;
  // Clear falling water: thin bright threads where it catches the arch light.
  float fall = H.y + uTime * 3.4;
  float s1 = cwN(vec2(H.x * 38.0, fall * 0.9)), s2 = cwN(vec2(H.x * 110.0, fall * 2.4 + 3.0));
  float thread = pow(smoothstep(0.55, 1.0, s1 * 0.55 + s2 * 0.45), 3.0);
  // The sheet thins as it falls, and breaks into drops near the bottom.
  float top = 0.3 + 0.7 * smoothstep(0.0, 2.8, H.y);
  float drops = smoothstep(0.78, 0.95, cwN(vec2(H.x * 60.0, fall * 9.0))) * (1.0 - top);
  vec3 lit = lc * 0.35 + lightAt(H, vec3(0.0, 0.0, -1.0)) * 1.2;
  if (a < A_FOAM) {
    float depth = 2.65 - H.y;
    if (depth < 0.0) return col;
    float x = abs(fract(H.x * 3.0 + 0.07 * depth * (s1 - 0.5)) - 0.5);
    float fan = 1.0 - smoothstep(0.01, 0.04 + depth * 0.33, x);
    float spray = fan * (0.16 + 0.84 * s2) + thread;
    return mix(col, lit * (0.09 + 0.13 * s1), min(0.85, k * spray));
  }
  // The rinse falls as broad sheets that the lens blur cannot remove.
  float wide = abs(a - A_RINSE - 0.2) < 0.01 ? smoothstep(0.3, 0.75, cwN(vec2(H.x * 4.0 + 0.3 * s1, fall * 0.35))) * (0.6 + 0.4 * s1) : 0.0;
  return col * (1.0 - k * top * (0.12 + 0.3 * wide)) + lit * (thread * top + drops * 0.2 + wide * 1.5) * k * 0.18;
}
// The foam fall: a sheet of lather leaves a slot across the tunnel and tears.
// Lower down it hangs in ropes of mixed widths, which break into clumps.
vec3 foamFall(vec3 E, vec3 D, float tG, float t, float on, vec3 col) {
  if (on <= 0.0) return col;
  float tc = (A_FOAM + 0.22 - E.z) / D.z;
  if (tc <= tG || tc >= t) return col;
  vec3 H = E + D * tc;
  float u = A_FOAM + 0.22 - uS;
  float floorY = max(carTop(u) + EY, 0.0);
  // The foam starts at the slot and reaches down as the fall begins.
  float reach = 2.86 - (2.86 - floorY) * on;
  if (abs(H.x) > 1.92 || H.y > 2.86 || H.y < reach) return col;
  float drop = 2.86 - H.y;
  // The sheet under the slot: its torn edge creeps along the slot.
  float edge = 0.1 + 0.42 * cwFbm(vec2(H.x * 2.2, uTime * 0.35));
  float cov = smoothstep(edge, edge - 0.07, drop);
  // Holes open in the sheet as it thins toward the edge.
  cov *= smoothstep(0.32, 0.48, cwFbm(vec2(H.x * 7.0, drop * 5.0 - uTime * 2.0)) + 0.4 * (1.0 - drop / edge));
  float shade = 0.85, fy = drop - uTime * 2.4;
  // Ropes hang from the edge at uneven places; each falls at its own speed.
  float base = floor((H.x + 1.92) / 0.19);
  for (int j = -1; j <= 1; j++) {
    float i = base + float(j);
    vec3 h = vec3(cwH(vec2(i, 2.0)), cwH(vec2(i, 5.0)), cwH(vec2(i, 8.0)));
    // Some places on the slot pour no rope.
    if (h.z < 0.18) continue;
    float ry = drop - uTime * (1.9 + 1.4 * h.y) + h.x * 9.0;
    float cx = (i + 0.2 + 0.6 * h.x) * 0.19 - 1.92 + (cwN(vec2(i * 3.7, ry * 0.7)) - 0.5) * 0.06 * (0.3 + drop);
    // The rope swells and pinches along its length, never in a beat.
    float thick = cwN(vec2(i * 7.1, ry * (1.3 + h.z))) * 0.75 + cwN(vec2(i * 3.3 + 50.0, ry * 4.0)) * 0.25;
    // Lower down a pinch snaps, so the rope falls as clumps.
    float pinch = smoothstep(0.15, 1.3, drop) * (0.5 + 0.25 * h.y);
    float body = smoothstep(pinch - 0.06, pinch + 0.1, thick);
    float hw = (0.012 + 0.055 * thick * thick * (0.5 + h.z)) * (1.0 + 0.6 * smoothstep(0.2, 1.5, drop));
    float dx = abs(H.x - cx) / hw + (cwN(vec2(H.x * 40.0, ry * 6.0)) - 0.5) * 0.35;
    float b = smoothstep(1.0, 0.6, dx) * body;
    if (b > cov) { cov = b; shade = 0.7 + 0.3 * (1.0 - dx * dx); fy = ry; }
  }
  if (cov <= 0.0) return col;
  // Lumps tumble down each stream; the fall smears them into streaks.
  vec2 lp = vec2(H.x * 11.0, fy * 6.0);
  float l1 = cwFbm(lp), l1u = cwFbm(lp + vec2(0.0, 0.25));
  float lump = l1 * 0.75 + cwN(vec2(H.x * 45.0, fy * 1.2)) * 0.25;
  // Light from the slot catches the tops of the lumps.
  shade *= 0.45 + 0.9 * lump + clamp((l1u - l1) * 4.0, -0.25, 0.35);
  // Lather: round bubbles in the body, each a small bright dome.
  vec2 bp = vec2(H.x * 55.0, fy * 40.0), bi = floor(bp), bf = fract(bp);
  float bd = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y) + vec2(cwH(bi + vec2(x, y)), cwH(bi + vec2(x, y) + 3.1)) - bf;
    bd = min(bd, dot(o, o));
  }
  shade *= 0.72 + 0.45 * smoothstep(0.5, 0.0, bd);
  float xw = H.x + 0.14 * (cwFbm(vec2(H.x * 1.5, fy * 0.3)) - 0.5);
  float hb = clamp(0.5 + (xw + 0.17) * 1.2, 0.0, 1.0);
  vec3 dye = hb < 0.5 ? mix(uDye[0], uDye[1], smoothstep(0.2, 0.35, hb)) : mix(uDye[1], uDye[2], smoothstep(0.65, 0.8, hb));
  vec3 L = lightAt(H, vec3(0.0, 0.0, -1.0));
  // Floods in the slot light the foam from above; it carries the light down inside itself.
  float flood = 0.35 + 0.65 * exp(-drop * 0.7);
  vec3 fc = (L * 1.2 + 0.34 * flood) * mix(vec3(1.0), dye, 0.6) * shade;
  return mix(col, fc, cov * 0.97);
}
// Wax mist: a glowing cloud round its arch.
vec3 waxMist(vec3 E, vec3 D, float tG, float t, vec3 col) {
  if (uOn.w <= 0.0) return col;
  float tc = (A_WAX + 0.15 - E.z) / D.z;
  if (tc <= tG || tc >= t) return col;
  vec3 H = E + D * tc;
  if (abs(H.x) > 2.2 || H.y > 3.0) return col;
  float m = cwFbm(H.xy * 1.4 + vec2(uTime * 0.25, -uTime * 0.45));
  float body = smoothstep(3.0, 1.6, H.y) * smoothstep(0.0, 0.6, H.y);
  return col * (1.0 - 0.3 * body * uOn.w) + uArchC[6] * 0.15 * smoothstep(0.3, 0.8, m) * body * uOn.w;
}

// Light in the air: mist round the tunnel lamps, the sodium cone and its dust, moths and bugs.
vec3 airGlow(vec3 E, vec3 D, float t, vec3 col) {
  float tt = min(t, 80.0);
  for (int k = 0; k < 9; k++) {
    if (E.z > TL + 0.5) break;
    vec3 Lp = vec3(0.0, 2.78, AK[k]) - E;
    float tl = dot(Lp, D);
    vec3 off = Lp - D * tl;
    float h = max(length(off), 0.12);
    // Each lamp lights the damp air round it, more below it than above.
    float I = (atan((tt - tl) / h) - atan(-tl / h)) / h;
    col += uArchC[k] * I * uArchM[k] * (0.35 + 0.65 * smoothstep(-0.2, 0.6, off.y / h));
    // Two moths circle each lit lamp.
    if (max(uArchC[k].r, max(uArchC[k].g, uArchC[k].b)) < 0.05) continue;
    for (int m = 0; m < 2; m++) {
      vec3 mp = uMoth[k * 2 + m];
      vec3 v = mp - E;
      float tm = dot(v, D);
      if (tm <= 0.0 || tm > t) continue;
      float r = length(v - D * tm), rad = max(0.007, tm * uPix * 1.2);
      col += uArchC[k] * 1.4 * smoothstep(rad, rad * 0.3, r) * min(1.0, 0.012 / rad);
    }
  }
  if (E.z < 0.5) {
    // The sodium lamp's cone: a glow in the dusty air under the head.
    vec3 Lp = LAMP - E;
    float tl = dot(Lp, D);
    vec3 off = Lp - D * tl;
    float h = max(length(off), 0.15);
    float I = (atan((tt - tl) / h) - atan(-tl / h)) / h;
    col += uSod * uOut.x * I * 0.012 * smoothstep(-0.1, 0.7, off.y / h);
    // Dust drifts through the cone: specks in a jittered grid, met at four depths.
    for (int i = 0; i < 4; i++) {
      float dep = tl + (float(i) - 1.5) * 0.9;
      if (dep <= 0.0 || dep > tt) continue;
      vec3 cell = floor((E + D * dep) * 4.0);
      float hs = cwH(cell.xy + cell.z * 7.31);
      if (hs < 0.62) continue;
      vec3 mp = (cell + 0.5 + 0.38 * vec3(sin(uTime * 0.31 + hs * 40.0), sin(uTime * 0.23 + hs * 17.0), sin(uTime * 0.27 + hs * 29.0))) / 4.0;
      vec3 v = mp - E, lv = LAMP - mp;
      float tm = dot(v, D);
      float r = length(v - D * tm), rad = max(0.004, tm * uPix * 1.1);
      // The motes are dense in the cone, fade out of it, and differ in size.
      float cone = smoothstep(0.55, 0.97, lv.y * inversesqrt(dot(lv, lv)));
      float big = fract(hs * 57.0);
      col += uSod * uOut.x * 0.5 * cone * cone * big * big * smoothstep(rad * 1.8, 0.0, r) * min(1.0, 0.006 / rad) / (0.2 + dot(lv, lv) * 0.2);
    }
    // Bugs circle the lamp's head and the canopy bulbs.
    for (int i = 0; i < 7; i++) {
      vec3 mp = uMoth[18 + i];
      vec3 v = mp - E;
      float tm = dot(v, D);
      if (tm <= 0.0 || tm > t) continue;
      float r = length(v - D * tm), rad = max(0.008, tm * uPix * 1.2);
      col += (i < 4 ? uSod * uOut.x * 3.0 : WARM * uOut.y * 2.0) * smoothstep(rad, rad * 0.3, r) * min(1.0, 0.014 / rad);
    }
  }
  // Damp air hazes the far tunnel in its own light.
  if (E.z > -6.0 && E.z < TL) col += zoneCol(max(E.z, 0.0) + 4.0) * 0.022 * (1.0 - exp(-min(tt, 30.0) * 0.1));
  return col;
}
`;
