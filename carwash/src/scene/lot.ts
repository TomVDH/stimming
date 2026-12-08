// Load order: scene/tunnel runs first.
import './tunnel.ts';

// The lot: building, office, canopy, booth, lamp post, pylon, car.
export const LOT = `/* the building outside */
// The building's skin: sun-bleached stucco, glass blocks that glow, painted words, the door frame.
void buildingAt(vec3 H, vec3 n, vec3 D, float t) {
  vec2 q = abs(n.x) > 0.5 ? H.zy : H.xy;
  float patch_ = smoothstep(0.55, 0.62, cwFbm2(q * 0.9 + 4.0));
  vec3 alb = STUCCO * (0.85 + 0.25 * cwN(q * 13.0)) * mix(1.0, 0.8, patch_);
  // Rain stains run down from the roof's edge.
  alb *= 1.0 - 0.4 * smoothstep(0.5, 0.85, cwN(vec2(q.x * 5.0, q.y * 0.35))) * smoothstep(1.5, 4.1, H.y);
  alb = mix(alb, DADO, step(H.y, 0.85) * 0.85);
  // The render is coarse: a lamp's light rakes across its grain.
  sfSet(H, bumpN(n, H, 0.35 - 0.2 * patch_), alb, 0.92, 0.0);
  if (abs(n.x) > 0.5) {
    // A row of glass blocks lets the tunnel's light out along each side.
    float pz = mod(H.z - 7.9, 2.6);
    if (H.z > 7.9 && H.z < 18.6 && pz < 2.1 && H.y > 2.5 && H.y < 3.25) {
      vec2 gb = abs(fract(vec2(pz, H.y - 2.5) / 0.25) - 0.5);
      float blk = smoothstep(0.5, 0.25, max(gb.x, gb.y));
      vec3 inside = lightAt(vec3(0.0, 2.2, H.z), vec3(0.0, 1.0, 0.0)) * 2.5 + zoneCol(H.z) * 0.12;
      sfN = n; sfAlb = vec3(0.01); sfRough = 0.2;
      sfEmit = inside * (0.25 + 0.75 * blk) * (0.75 + 0.5 * cwN(H.zy * 18.0));
    }
    // Hand-painted words along the left side, faded by the sun.
    if (n.x < 0.0 && H.z > 8.2 && H.z < 17.8 && H.y > 1.2 && H.y < 2.2) {
      float w = atlas(SIDE_R, vec2((H.z - 8.2) / 9.6, (H.y - 1.2) / 1.0)).r;
      sfAlb = mix(sfAlb, PAINTR, w * 0.75 * (0.6 + 0.4 * cwN(H.zy * 7.0)));
    }
  } else if (n.z < -0.5) {
    float jamb = abs(H.x) - DW;
    // The door's steel frame, gone dull.
    if ((jamb > 0.0 && jamb < 0.12 && H.y < DH + 0.12) || (H.y > DH && H.y < DH + 0.12 && jamb < 0.12)) {
      sfSet(H, n, vec3(0.3) * (0.6 + 0.4 * cwN(H.xy * 20.0)), 0.45, 0.6);
      sfEmit = glareAlong(H, reflect(D, n)) * 0.05;
    }
    // Hazard stripes on the jambs, peeling.
    if (jamb > 0.12 && jamb < 0.4 && H.y < 0.9) {
      float st = step(0.5, fract((H.y + abs(H.x)) * 3.0));
      float peel = smoothstep(0.5, 0.65, cwFbm(H.xy * 4.0));
      sfAlb = mix(sfAlb, mix(vec3(0.5, 0.38, 0.03), vec3(0.03), st), 0.85 * (1.0 - peel));
      sfRough = mix(sfRough, 0.6, 1.0 - peel);
    }
    // ENTER, painted over the door.
    if (abs(H.x) < 1.3 && H.y > 3.45 && H.y < 4.05) sfAlb = mix(sfAlb, PAINTR, signAt(11, vec2((H.x + 1.3) / 2.6, (H.y - 3.45) / 0.6)) * 0.8);
  }
}
// The office beside the tunnel: stucco, a screen of breeze blocks, a dark window.
void officeAt(vec3 H, vec3 n, vec3 D, float t) {
  vec2 q = abs(n.x) > 0.5 ? H.zy : H.xy;
  vec3 alb = STUCCO * (0.85 + 0.25 * cwN(q * 13.0)) * (1.0 - 0.35 * smoothstep(0.55, 0.8, cwN(vec2(q.x * 4.0, q.y * 0.5))));
  alb = mix(alb, DADO, step(H.y, 0.85) * 0.85);
  sfSet(H, bumpN(n, H, 0.3), alb, 0.92, 0.0);
  if (n.z < -0.5) {
    // Breeze blocks: cast squares, each pierced with four round holes.
    if (H.x > 4.75 && H.x < 6.15 && H.y > 0.1 && H.y < 3.25) {
      vec2 b = abs(fract(vec2(H.x - 4.75, H.y - 0.1) / 0.35) - 0.5) * 0.35;
      float hole = smoothstep(0.062, 0.05, length(b - vec2(0.075)));
      // Cast concrete is smoother than render; the holes are dark.
      sfN = n;
      sfAlb = mix(alb * 1.1, vec3(0.002), hole);
      sfRough = 0.8;
    }
    // The office window: dark glass behind slatted blinds.
    if (H.x > 3.0 && H.x < 4.4 && H.y > 0.95 && H.y < 2.3) {
      vec3 R = reflect(D, n);
      sfSet(H, n, vec3(0.004, 0.004, 0.005) * (0.6 + 0.4 * step(0.5, fract(H.y * 22.0))), 0.05, 0.0);
      sfEmit = farView(R) * 0.15 + glareAlong(H, R) * 0.08;
    }
  }
}
// The canopy: a thin slab sweeping up from the facade, on two pipe posts, bulbs under it.
void canopy(vec3 P, vec3 D, inout float t) {
  const float K = (CY1 - CY0) / CZ;
  float den = D.y - K * D.z;
  if (den > 1e-5) {
    float tu = (CY0 + K * P.z - P.y) / den;
    vec3 U = P + D * tu;
    if (tu > 0.0 && tu < t && U.z < 0.0 && U.z > CZ && abs(U.x) < CXW) {
      t = tu;
      // Painted boards under the canopy, joined every 60 cm.
      float pan = step(0.5, fract(U.x / 0.6 + 0.5));
      sfSet(U - vec3(0.0, 0.02, 0.0), vec3(0.0, -1.0, 0.0), SOFFIT * (0.88 + 0.12 * pan) * (0.8 + 0.3 * cwN(U.xz * 3.0)), 0.7, 0.0);
    }
  }
  // The front edge: a fascia band with a dull chrome lip.
  if (D.z > 1e-4 && P.z < CZ) {
    float tf = (CZ - P.z) / D.z;
    vec3 F = P + D * tf;
    if (tf < t && abs(F.x) < CXW && F.y > CY1 - 0.02 && F.y < CY1 + 0.4) {
      t = tf;
      float lip = smoothstep(0.02, 0.0, abs(F.y - CY1 - 0.05) - 0.015);
      vec3 fn = normalize(mix(vec3(0.0, 0.0, -1.0), vec3(0.0, 0.6, -0.8), lip));
      sfSet(F, lip > 0.5 ? fn : bumpN(fn, F, 0.3), mix(STUCCO * 0.9 * (0.8 + 0.3 * cwN(F.xy * 6.0)), vec3(0.6), lip), mix(0.9, 0.3, lip), lip);
      sfEmit = farView(reflect(D, vec3(0.0, 0.0, -1.0))) * 0.3 * lip;
    }
  }
  // The side edge toward the camera.
  float sx = D.x > 0.0 ? -CXW : CXW;
  float ts = (sx - P.x) / (abs(D.x) > 1e-5 ? D.x : 1e-5);
  vec3 S = P + D * ts;
  float yu = CY0 + K * S.z;
  if (ts > 0.0 && ts < t && abs(P.x) > CXW && S.z < 0.0 && S.z > CZ && S.y > yu - 0.01 && S.y < yu + 0.2 + 0.2 * (S.z / CZ)) {
    t = ts;
    sfSet(S, vec3(-sign(D.x), 0.0, 0.0), STUCCO * 0.85, 0.9, 0.0);
  }
  // Two pipe posts hold the front edge: galvanised, gone dull.
  for (int i = 0; i < 2; i++) {
    vec2 at = vec2(i == 0 ? -CXW + 0.3 : CXW - 0.3, CZ + 0.45);
    float tp = pipeT(P, D, at, 0.07);
    if (tp > 0.0 && tp < t) {
      vec3 Q = P + D * tp;
      if (Q.y < CY1) {
        t = tp;
        vec3 pn = normalize(vec3(Q.x - at.x, 0.0, Q.z - at.y));
        sfSet(Q, pn, vec3(0.5, 0.5, 0.48) * (0.7 + 0.3 * cwN(vec2(atan(pn.z, pn.x) * 2.0, Q.y * 3.0))), 0.42, 0.85);
        sfEmit = farView(reflect(D, pn)) * 0.1;
      }
    }
  }
  bulbAt(P, D, BULB1, WARM * 30.0 * uOut.y, t);
  bulbAt(P, D, BULB2, WARM * 24.0 * uOut.y, t);
}
// The cashier's booth: a small box with windows, a dim bulb inside and the price board.
void booth(vec3 P, vec3 D, inout float t) {
  vec3 n;
  vec2 bt = boxT(P, D, BTH0, BTH1, n);
  if (bt.x <= 0.0 || bt.x >= bt.y || bt.x >= t) return;
  t = bt.x;
  vec3 H = P + D * bt.x;
  vec3 mid = 0.5 * (BTH0 + BTH1);
  vec2 q = abs(n.x) > 0.5 ? H.zy : H.xy;
  vec3 alb = STUCCO * (0.8 + 0.3 * cwN(q * 12.0));
  alb = mix(alb, PAINTR * 0.8, step(abs(H.y - 0.95), 0.06));
  // The roof is tar paper; the walls are render.
  if (n.y > 0.5) sfSet(H, n, vec3(0.08), 0.8, 0.0);
  else sfSet(H, bumpN(n, H, 0.3), alb, 0.9, 0.0);
  bool win = (n.x > 0.5 && H.y > 1.05 && H.y < 1.9 && abs(H.z - mid.z) < 0.42) || (n.z < -0.5 && H.y > 0.95 && H.y < 1.55 && abs(H.x - mid.x) < 0.4);
  if (win) {
    vec3 R = reflect(D, n);
    sfSet(H, n, vec3(0.01), 0.05, 0.0);
    sfEmit = WARM * 0.03 * uOut.w * (0.6 + 0.4 * cwN(q * 6.0)) + farView(R) * 0.12 + glareAlong(H, R) * 0.06;
  }
  // The price board over the front window, faded.
  if (n.z < -0.5 && H.y > 1.65 && H.y < 2.3 && abs(H.x - mid.x) < 0.52) {
    float w = atlas(PRICE_R, vec2((H.x - mid.x + 0.52) / 1.04, (H.y - 1.65) / 0.65)).r;
    sfSet(H, n, mix(vec3(0.62, 0.58, 0.5) * (0.7 + 0.3 * cwN(H.xy * 25.0)), vec3(0.05, 0.04, 0.06), w * 0.85), 0.6, 0.0);
  }
}
// The lamp: a wooden pole, an arm, and the sodium head.
void lampPost(vec3 P, vec3 D, inout float t) {
  float tp = pipeT(P, D, POLE, 0.12);
  if (tp > 0.0 && tp < t) {
    vec3 Q = P + D * tp;
    if (Q.y < LAMP.y + 0.15) {
      t = tp;
      // Weathered wood, split along the grain.
      vec3 pn = normalize(vec3(Q.x - POLE.x, 0.0, Q.z - POLE.y));
      float grain = cwN(vec2(atan(pn.z, pn.x) * 3.0, Q.y * 8.0));
      sfSet(Q, pn, vec3(0.13, 0.1, 0.075) * (0.7 + 0.5 * grain), 0.8 - 0.2 * grain, 0.0);
    }
  }
  float ta = (LAMP.z - P.z) / (abs(D.z) > 1e-5 ? D.z : 1e-5);
  if (ta > 0.0 && ta < t) {
    vec3 A = P + D * ta;
    bool arm = A.x > LAMP.x && A.x < POLE.x && abs(A.y - LAMP.y - 0.1) < 0.035;
    bool head = abs(A.x - LAMP.x) < 0.32 && A.y > LAMP.y - 0.06 && A.y < LAMP.y + 0.12;
    if (arm || head) {
      t = ta;
      // Painted steel, with the glowing lens under the head.
      sfSet(A + vec3(0.0, 0.25, 0.0), vec3(0.0, 0.0, -1.0), vec3(0.12), 0.45, 0.5);
      if (head && A.y < LAMP.y) sfGlow(uSod * 30.0 * uOut.x * (0.6 + 0.4 * smoothstep(0.32, 0.0, abs(A.x - LAMP.x))));
    }
  }
}
// The arrow on the pylon, as a distance in metres: negative inside.
float arrowD(vec2 s) {
  float body = max(abs(s.y - 7.0) - 0.3, max(-1.3 - s.x, s.x - 1.55));
  vec2 h = vec2(s.x - 1.55, abs(s.y - 7.0));
  float head = max(-h.x, (h.y - 0.68 + h.x * 0.68) * 0.83);
  return min(body, head);
}
// The pylon: two pipes, a painted panel, an arrow ringed with bulbs, and the neon.
void pylon(vec3 P, vec3 D, inout float t) {
  for (int i = 0; i < 2; i++) {
    vec2 at = vec2(PYX + (i == 0 ? -0.55 : 0.55), PYZ + 0.12);
    float tp = pipeT(P, D, at, 0.1);
    if (tp > 0.0 && tp < t) {
      vec3 Q = P + D * tp;
      // Painted steel pipe, rusting through.
      if (Q.y < 11.2) {
        t = tp;
        vec3 pn = normalize(vec3(Q.x - at.x, 0.0, Q.z - at.y));
        float rust = smoothstep(0.55, 0.8, cwN(vec2(atan(pn.z, pn.x) * 2.0, Q.y * 2.5)));
        sfSet(Q, pn, mix(vec3(0.24, 0.22, 0.2), RUST * 0.5, rust), mix(0.45, 0.85, rust), 0.4 * (1.0 - rust));
      }
    }
  }
  float tz = (PYZ - P.z) / (abs(D.z) > 1e-5 ? D.z : 1e-5);
  if (tz <= 0.0 || tz >= t) return;
  vec3 S = P + D * tz;
  vec2 s = vec2(S.x - PYX, S.y);
  vec3 nf = vec3(0.0, 0.0, -sign(D.z));
  // The name panel: a slanted board, cream with a red border, faded.
  vec2 pp = vec2(s.x - (s.y - 8.0) * 0.12, s.y);
  if (abs(pp.x) < 1.15 && pp.y > 8.0 && pp.y < 11.1) {
    t = tz;
    float border = clamp(step(1.03, abs(pp.x)) + step(10.98, pp.y) + step(pp.y, 8.12), 0.0, 1.0);
    vec3 alb = mix(vec3(0.64, 0.6, 0.5), PAINTR, border) * (0.8 + 0.3 * cwN(pp * 9.0));
    alb = mix(alb, PAINTR, atlas(PYLON_R, vec2((pp.x + 1.0) / 2.0, (pp.y - 8.25) / 2.6)).r * 0.9);
    alb *= 1.0 - 0.4 * smoothstep(0.6, 0.85, cwN(vec2(pp.x * 6.0, pp.y * 0.7)));
    // Enamel on sheet steel, chalky with age.
    sfSet(S, bumpN(nf, S, 0.12), alb, 0.55, 0.0);
    sfEmit = alb * WARM * 0.05 * uNeon.w;
    return;
  }
  // The arrow points to the door; bulbs run round its edge, most of them dead.
  float ar = arrowD(s);
  if (ar < 0.0) {
    t = tz;
    vec3 alb = vec3(0.62, 0.46, 0.1) * (0.75 + 0.3 * cwN(s * 7.0));
    sfSet(S, nf, alb, 0.5, 0.0);
    sfEmit = alb * WARM * 0.06 * uNeon.w;
    vec2 gq = floor(s / 0.2 + 0.5) * 0.2;
    float ga = arrowD(gq);
    if (ga > -0.14 && ga < -0.03) {
      float id = cwH(gq * 7.3 + 1.0);
      float chase = 0.55 + 0.45 * smoothstep(0.35, 0.0, abs(fract(uChase - gq.x * 0.35 - gq.y * 0.2) - 0.5) - 0.12);
      float b = smoothstep(0.06, 0.035, length(s - gq));
      // A dead bulb is clear glass: a small dome that catches the lamps.
      if (id > 0.58) sfOver(WARM * 22.0 * uNeon.w * chase, b);
      else if (b > 0.5) { sfN = normalize(nf * 0.6 + vec3(s - gq, 0.0) / 0.06); sfAlb = vec3(0.3, 0.27, 0.21); sfRough = 0.12; }
    }
    return;
  }
  // The neon box under the arrow: a dark backing with the tubes.
  if (abs(s.x) < 1.3 && s.y > 4.8 && s.y < 6.3) {
    t = tz;
    vec2 np = vec2((s.x + 1.3) / 2.6, (s.y - 4.8) / 1.5);
    vec4 tb = atlas(NEON_AT, np), halo = textureLod(tSign, atlasUV(NEON_AT, np), 4.5);
    vec3 lit = NEONR * (tb.g * uNeon.x + tb.r * uNeon.z) + NEONB * tb.b * uNeon.y;
    vec3 glo = NEONR * (halo.g * uNeon.x + halo.r * uNeon.z) + NEONB * halo.b * uNeon.y;
    // Dead glass catches only a little light.
    float dead = tb.r * (1.0 - uNeon.z);
    sfSet(S, nf, vec3(0.01) + vec3(0.36, 0.36, 0.42) * dead, mix(0.6, 0.15, dead), 0.0);
    sfEmit = glo * 0.45 + lit * 6.0 + vec3(0.12, 0.12, 0.14) * dead * glo;
  }
}
// The car from outside: a long, low sedan with fins. p is relative to its middle, on the ground.
float carD(vec3 p) {
  float body = sdBox(p - vec3(0.0, 0.68, 0.0), vec3(0.86, 0.22, 2.55), 0.12);
  float h = clamp(p.y - 1.0, 0.0, 0.4);
  float cab = sdBox(p - vec3(0.0, 1.17, -0.3), vec3(0.73 - 0.25 * h, 0.15, 0.95 - 0.5 * h), 0.1);
  float fin = sdBox(vec3(abs(p.x) - 0.82, p.y - 0.98, p.z + 2.0), vec3(0.04, 0.08 + 0.1 * clamp(-(p.z + 2.0) / 0.5, 0.0, 1.0), 0.5), 0.03);
  vec2 wq = vec2(p.y - 0.36, abs(p.z) - 1.55);
  float wheel = max(length(wq) - 0.36, abs(abs(p.x) - 0.78) - 0.11);
  return min(min(body, cab), min(fin, wheel));
}
void carBody(vec3 P, vec3 D, inout float t) {
  vec3 o = P - vec3(0.0, 0.0, uS - 0.2), n;
  vec2 bb = boxT(o, D, vec3(-1.05, 0.0, -2.8), vec3(1.05, 1.45, 2.8), n);
  if (bb.x >= bb.y || bb.y < 0.0 || bb.x > t) return;
  float s = max(bb.x, 0.0);
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = carD(o + D * s);
    if (d < 0.003 * (1.0 + s * 0.03)) { hit = true; break; }
    s += d * 0.9;
    if (s > bb.y) break;
  }
  if (!hit || s > t) return;
  t = s;
  vec3 p = o + D * s, W = P + D * s;
  vec2 e = vec2(0.003, 0.0);
  vec3 nn = normalize(vec3(carD(p + e.xyy) - carD(p - e.xyy), carD(p + e.yxy) - carD(p - e.yxy), carD(p + e.yyx) - carD(p - e.yyx)));
  vec3 R = reflect(D, nn);
  float fr = 0.04 + 0.96 * pow(clamp(1.0 - dot(-D, nn), 0.0, 1.0), 5.0);
  vec3 env = farView(R) + glareAlong(W, R) * 0.15;
  // Paint under a clear coat: the coat mirrors the night, the paint takes the lamps.
  sfSet(W, nn, uPaint, 0.22, 0.0);
  sfCar = true;
  sfEmit = env * fr * 0.9;
  // Glass all round the cabin; chrome on the bumpers and a spear down the side.
  if (p.y > 1.04 && p.y < 1.33 && abs(nn.y) < 0.75) { sfAlb = vec3(0.015); sfRough = 0.05; sfEmit = env * (0.06 + 0.7 * fr); }
  if ((abs(p.y - 0.45) < 0.07 && abs(p.z) > 2.5) || abs(p.y - 0.8) < 0.012) { sfAlb = vec3(0.8); sfMetal = 1.0; sfRough = 0.12; sfEmit = env * 0.7; }
  // The tail lamps glow; the brakes are on.
  if (p.z < -2.6 && abs(abs(p.x) - 0.76) < 0.1 && p.y > 0.68 && p.y < 1.0) sfGlow(TAILC * 3.0);
  // Black tyres and the dark wheel wells.
  if (p.y < 0.5 && abs(abs(p.z) - 1.55) < 0.4) { sfAlb *= 0.12; sfEmit *= 0.12; sfRough = 0.85; sfMetal = 0.0; }
}
// A ray from outside: tg meets the ground, bt the building, n its face.
// Returns 0 for a miss, 1 for the building, 2 for the front door.
int frontDoor(vec3 P, vec3 D, out float tg, out vec2 bt, out vec3 n) {
  tg = D.y < -1e-5 ? -P.y / D.y : 1e9;
  bt = boxT(P, D, vec3(-2.65, 0.0, 0.0), vec3(2.65, 4.1, TL), n);
  if (!(bt.x > 0.0 && bt.x < bt.y && bt.x < min(tg, 1e4))) return 0;
  vec3 H = P + D * bt.x;
  return n.z < -0.5 && abs(H.x) < DW && H.y < DH ? 2 : 1;
}
// Everything outside, seen from P along D. Rays through the front door go on into the tunnel.
vec3 exterior(vec3 P, vec3 D, out float t) {
#ifdef PASS_L
  vec4 s = segIn();
  t = s.a;
  return s.rgb;
#else
  // PASS_O draws the ground, the building, the office and the canopy; PASS_P the rest.
#ifdef PASS_P
  vec4 s = segIn();
  t = s.a;
  vec3 c = s.rgb;
#else
  t = 1e4;
  vec3 c = vec3(0.0), n;
  sfGlow(c);
  float tg;
  vec2 bt;
  int part = frontDoor(P, D, tg, bt, n);
  if (tg < t) { t = tg; groundAt(P + D * tg, D, tg); }
  if (part > 0) {
    vec3 H = P + D * bt.x;
    if (part == 2) { float ti; sfGlow(tunnelFrom(H, D, bt.x, ti)); t = ti; }
    else { t = bt.x; buildingAt(H, n, D, bt.x); }
  }
  vec2 ot = boxT(P, D, vec3(2.65, 0.0, 0.0), vec3(6.4, 3.4, 7.5), n);
  if (ot.x > 0.0 && ot.x < ot.y && ot.x < t) { t = ot.x; officeAt(P + D * ot.x, n, D, ot.x); }
  // The stepped parapet over the door.
  vec2 pt = boxT(P, D, vec3(-1.7, 4.1, -0.12), vec3(1.7, 4.7, 0.3), n);
  if (pt.x > 0.0 && pt.x < pt.y && pt.x < t) { t = pt.x; buildingAt(P + D * pt.x, n, D, pt.x); }
  canopy(P, D, t);
#endif
#ifdef PASS_O
  return sfShade(D);
#else
  // The pass before is a glow here: a nearer model replaces it.
  sfGlow(c);
  booth(P, D, t);
  lampPost(P, D, t);
  pylon(P, D, t);
  if (uShot > 0.5) carBody(P, D, t);
  if (t >= 1e4) sfGlow(farView(D));
  return phonePoles(P, D, t, sfShade(D));
#endif
#endif
}
// The entrance again, with no way in: the door glows, but no ray enters it.
// PASS_E draws the ground, the building, the office and the canopy; PASS_F the rest.
vec3 entranceLite(vec3 P, vec3 D, out float t) {
#ifdef PASS_F
  vec4 s = segIn();
  t = s.a;
  vec3 c = s.rgb;
#else
  t = 1e4;
  vec3 c = vec3(0.0), n;
  sfGlow(c);
  float tg = D.y < -1e-5 ? -P.y / D.y : 1e9;
  if (tg < t) { t = tg; groundAt(P + D * tg, D, tg); }
  vec2 bt = boxT(P, D, vec3(-2.65, 0.0, 0.0), vec3(2.65, 4.1, TL), n);
  if (bt.x > 0.0 && bt.x < bt.y && bt.x < t) {
    vec3 H = P + D * bt.x;
    t = bt.x;
    // The door shows only a lit haze and the first tubes, far inside.
    if (n.z < -0.5 && abs(H.x) < DW && H.y < DH) sfGlow((uZone[0] * 0.16 + uArchC[0] * 0.02) * (0.4 + 0.6 * smoothstep(0.0, 2.6, H.y)) + uArchC[0] * 0.5 * exp(-pow((H.y - 2.75) / 0.03, 2.0)) * step(abs(H.x), 0.5));
    else buildingAt(H, n, D, bt.x);
  }
  vec2 ot = boxT(P, D, vec3(2.65, 0.0, 0.0), vec3(6.4, 3.4, 7.5), n);
  if (ot.x > 0.0 && ot.x < ot.y && ot.x < t) { t = ot.x; officeAt(P + D * ot.x, n, D, ot.x); }
  canopy(P, D, t);
#endif
#ifdef PASS_E
  return sfShade(D);
#else
  sfGlow(c);
  booth(P, D, t);
  lampPost(P, D, t);
  pylon(P, D, t);
  if (t >= 1e4) sfGlow(farView(D));
  return phonePoles(P, D, t, sfShade(D));
#endif
}
`;
