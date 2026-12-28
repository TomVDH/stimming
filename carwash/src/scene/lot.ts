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
    if (H.z > 0.1 && H.z < 18.6 && pz < 2.1 && H.y > 2.5 && H.y < 3.25) {
      vec2 gb = abs(fract(vec2(pz, H.y - 2.5) / 0.25) - 0.5);
      float blk = smoothstep(0.5, 0.25, max(gb.x, gb.y));
      vec3 inside = lightAt(vec3(0.0, 2.2, H.z), vec3(0.0, 1.0, 0.0)) * 2.5 + zoneCol(H.z) * 0.12;
      sfN = n; sfAlb = vec3(0.01); sfRough = 0.2;
      sfEmit = inside * (0.08 + 0.8 * blk) * (0.45 + 0.8 * cwN(H.zy * 18.0));
    }
    // Hand-painted words along the left side, faded by the sun.
    if (n.x < 0.0 && H.z > 8.2 && H.z < 17.8 && H.y > 1.2 && H.y < 2.2) {
      float w = atlas(SIDE_R, vec2((H.z - 8.2) / 9.6, (H.y - 1.2) / 1.0)).r;
      sfAlb = mix(sfAlb, PAINTR, w * 0.75 * (0.6 + 0.4 * cwN(H.zy * 7.0)));
    }
  } else if (n.z < -0.5) {
    float jamb = abs(H.x) - DW;
    float frame = max(jamb, H.y - DH);
    if (frame < 0.47) {
      vec2 tile = fract(H.xy * 6.0);
      sfAlb = DADO * (0.8 + 0.35 * cwH(floor(H.xy * 6.0)));
      sfAlb += vec3(0.13) * step(min(tile.x, tile.y), 0.05);
      sfRough = 0.34;
    }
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
    if (abs(H.x) < 0.76 && H.y > 3.31 && H.y < 3.65) {
      float ink = signAt(11, vec2((H.x + 0.76) / 1.52, (H.y - 3.31) / 0.34));
      sfAlb = mix(STUCCO, PAINTR, ink);
      sfRough = 0.7;
    }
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
      float blinds = fract(H.y * 11.0 + H.x * 0.18);
      float sash = step(0.024, abs(H.x - 3.7));
      sfEmit = farView(R) * 0.15 + glareAlong(H, R) * 0.08
        + WARM * uOut.w * sash * (0.02 + 0.23 * step(0.77, blinds)) * smoothstep(1.0, 2.3, H.y);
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
      float pan = smoothstep(0.0, 0.045, fract(U.x / 0.6 + 0.5));
      float rib = step(0.95, fract(U.z / 1.3));
      vec3 board = mix(vec3(0.035, 0.32, 0.3), STUCCO, rib);
      sfSet(U - vec3(0.0, 0.02, 0.0), normalize(vec3(0.0, -1.0, K)), board * (0.45 + 0.55 * pan) * (0.8 + 0.3 * cwN(U.xz * 3.0)), 0.7, 0.0);
      sfEmit = board * 0.16 * uOut.y;
    }
  }
  // The front edge: a fascia band with a dull chrome lip.
  if (D.z > 1e-4 && P.z < CZ) {
    float tf = (CZ - P.z) / D.z;
    vec3 F = P + D * tf;
    if (tf < t && abs(F.x) < CXW && F.y > CY1 - 0.02 && F.y < CY1 + 0.77) {
      t = tf;
      float y = F.y - CY1;
      float lip = step(0.333, abs(y - 0.375));
      float flake = smoothstep(0.59, 0.81, cwN(F.xy * vec2(19.0, 5.0)));
      float word = atlas(SIDE_R, vec2(F.x / 5.75 + 0.5, (y - 0.065) / 0.62)).r;
      vec3 face = mix(vec3(0.022, 0.23, 0.22), STUCCO, word);
      if (abs(y - 0.375) > 0.28) face = PAINTR;
      face = mix(face, vec3(0.5), lip);
      face *= 1.0 - 0.24 * flake;
      sfSet(F, vec3(0.0, 0.0, -1.0), face, mix(0.66, 0.28, lip), lip);
      sfEmit = face * (0.22 + 0.27 * word) * uOut.y;
    }
  }
  // The side edge toward the camera.
  float sx = D.x > 0.0 ? -CXW : CXW;
  float ts = (sx - P.x) / (abs(D.x) > 1e-5 ? D.x : 1e-5);
  vec3 S = P + D * ts;
  float yu = CY0 + K * S.z;
  float depth = 0.18 + 0.59 * (S.z / CZ);
  if (ts > 0.0 && ts < t && abs(P.x) > CXW && S.z < 0.0 && S.z > CZ && S.y > yu - 0.01 && S.y < yu + depth) {
    t = ts;
    float trim = min(S.y - yu, yu + depth - S.y);
    sfSet(S, vec3(-sign(D.x), 0.0, 0.0), trim < 0.04 ? STUCCO : trim < 0.095 ? PAINTR : DADO, 0.62, 0.0);
    sfEmit = sfAlb * 0.13 * uOut.y;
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
        sfEmit = farView(reflect(D, pn)) * 0.1 + SOFFIT * 0.18 * max(pn.x, 0.0) * uOut.y;
        if (Q.y < 0.85) { sfMetal = 0.0; sfAlb = Q.y < 0.76 ? DADO : STUCCO; }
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
  float side = abs(n.x) > 0.5 ? abs(H.z - mid.z) : abs(H.x - mid.x);
  vec3 alb = STUCCO * (0.8 + 0.3 * cwN(q * 12.0));
  alb = mix(alb, PAINTR * 0.8, step(abs(H.y - 0.95), 0.06));
  // The roof is tar paper; the walls are render.
  if (n.y > 0.5) sfSet(H, n, vec3(0.08), 0.8, 0.0);
  else sfSet(H, bumpN(n, H, 0.3), alb, 0.9, 0.0);
  if (H.y < 0.87 || H.y > 2.35) sfAlb = DADO * (0.6 + 0.5 * step(0.07, fract(q.x * 9.0)));
  sfEmit = sfAlb * (0.1 + 0.19 * smoothstep(0.2, 2.5, H.y)) * uOut.w;
  bool win = H.y > 1.02 && side < 0.52 && H.y < (abs(n.x) > 0.5 ? 2.27 : 1.63);
  if (win) {
    vec3 R = reflect(D, n);
    sfSet(H, n, vec3(0.01), 0.05, 0.0);
    float pane = step(0.02, side) * step(0.018, abs(H.y - 1.48));
    sfEmit = WARM * 0.25 * uOut.w * pane * smoothstep(0.98, 2.1, H.y) * (0.6 + 0.4 * cwN(q * 6.0)) + farView(R) * 0.12 + glareAlong(H, R) * 0.06;
  }
  // The price board over the front window, faded.
  if (n.z < -0.5 && H.y > 1.65 && H.y < 2.3 && abs(H.x - mid.x) < 0.52) {
    float w = atlas(PRICE_R, vec2((H.x - mid.x + 0.52) / 1.04, (H.y - 1.65) / 0.65)).r;
    sfSet(H, n, mix(vec3(0.62, 0.58, 0.5) * (0.7 + 0.3 * cwN(H.xy * 25.0)), vec3(0.05, 0.04, 0.06), w * 0.85), 0.6, 0.0);
    sfEmit = sfAlb * WARM * uOut.w * (0.45 + 0.9 * smoothstep(1.65, 2.36, H.y));
  }
}
// A concrete block stands at the foot of the lamp pole and of each pylon leg.
vec2 footAt(int i) { return i == 0 ? POLE : vec2(PYX + (i == 1 ? -0.55 : 0.55), PYZ + 0.12); }
void footings(vec3 P, vec3 D, inout float t) {
  for (int i = 0; i < 3; i++) {
    vec2 c = footAt(i);
    vec3 n;
    vec2 bt = boxT(P, D, vec3(c.x - 0.3, 0.0, c.y - 0.3), vec3(c.x + 0.3, 0.28, c.y + 0.3), n);
    if (bt.x <= 0.0 || bt.x >= bt.y || bt.x >= t) continue;
    t = bt.x;
    vec3 H = P + D * bt.x;
    vec2 q = abs(n.x) > 0.5 ? H.zy : abs(n.z) > 0.5 ? H.xy : H.xz;
    float grit = cwN(q * 14.0) * 0.5 + cwN(q * 41.0) * 0.5;
    // Rust runs down the sides from the post; the edges are chipped pale.
    float rust = n.y > 0.5 ? smoothstep(0.3, 0.1, length(H.xz - c)) : smoothstep(0.05, 0.28, H.y) * smoothstep(0.45, 0.7, cwN(vec2(q.x * 9.0, q.y * 2.0)));
    sfSet(H, bumpN(n, H, 0.3), mix(vec3(0.46, 0.45, 0.42) * (0.7 + 0.4 * grit), RUST * 0.6, rust * 0.6), 0.9, 0.0);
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
// The pylon: two pipes, a painted panel, an arrow ringed with bulbs, and the neon.
void pylon(vec3 P, vec3 D, inout float t) {
  for (int i = 0; i < 2; i++) {
    vec2 at = vec2(PYX + (i == 0 ? -0.55 : 0.55), PYZ + 0.12);
    float tp = pipeT(P, D, at, 0.1);
    if (tp > 0.0 && tp < t) {
      vec3 Q = P + D * tp;
      // Painted steel pipe, rusting through.
      if (Q.y < 10.4) {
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
  // The rolled edge protects the enamel from the weather.
  vec2 pp = s - vec2(-0.1, 9.37);
  pp.x -= pp.y * 0.17;
  pp.y -= pp.x * 0.09;
  vec2 corner = abs(pp) - vec2(1.68, 1.12);
  float edge = 0.26 - length(max(corner, 0.0)) - min(max(corner.x, corner.y), 0.0);
  if (edge > 0.0) {
    t = tz;
    float ink = atlas(PYLON_R, pp / vec2(3.5, 2.38) + 0.5).r;
    float pit = cwN(pp * 44.0);
    float drip = cwN(s * vec2(13.0, 0.78));
    vec3 alb = mix(vec3(0.8, 0.71, 0.52), vec3(0.32, 0.013, 0.01), ink);
    if (edge < 0.18) alb = edge < 0.045 ? vec3(0.32) : edge < 0.13 ? DADO : PAINTR;
    alb = mix(alb, RUST, smoothstep(1.35, 1.65, pit + drip - min(edge, 0.3)));
    alb *= (0.82 + 0.23 * pit) * (1.0 - 0.38 * drip);
    sfSet(S, bumpN(nf, S, 0.12), alb, 0.55, 0.0);
    sfEmit = alb * vec3(1.0, 0.79, 0.54) * (0.22 + 0.61 / (1.0 + dot(pp + vec2(0.3, 0.9), pp + vec2(0.3, 0.9)))) * uNeon.w;
    return;
  }
  // Both runs share the same spacing at the arrowhead.
  vec2 a = vec2(s.x, abs(s.y - 7.12 + 0.055 * s.x));
  float shaft = max(a.y - 0.36, -1.96 - a.x);
  float tip = (a.y + 0.63 * (a.x - 3.04)) * 0.846;
  float ar = max(tip, min(shaft, 1.53 - a.x));
  if (ar < 0.0) {
    t = tz;
    vec3 alb = (ar > -0.04 ? vec3(0.73, 0.53, 0.21) : PAINTR) * (0.65 + 0.4 * cwN(s * 17.0));
    sfSet(S, nf, alb, 0.5, 0.0);
    sfEmit = alb * WARM * 0.48 * uNeon.w;
    float j = clamp(round((a.x + 1.8) / 0.24), 0.0, 14.0);
    vec2 delta = a - vec2(j * 0.24 - 1.8, 0.213);
    vec2 dir = vec2(-0.23, 0.145);
    vec2 end = a - vec2(2.8, 0.0);
    float k = clamp(round(dot(end, dir) / dot(dir, dir)), 0.0, 5.0);
    if (length(end - k * dir) < length(delta)) { delta = end - k * dir; j = 20.0 - k; }
    float r = length(delta);
    float row = j == 20.0 ? 1.0 : step(7.12, s.y + 0.055 * s.x);
    float live = step(6.0, mod(j * 7.0 + row * 4.0, 11.0));
    float chase = 0.3 + 0.7 * smoothstep(0.18, 0.49, fract(uChase - j * 0.09));
    if (r < 0.094) { sfAlb = vec3(0.09); sfEmit = vec3(0.008); sfRough = 0.23; }
    float b = 1.0 - smoothstep(0.044, 0.067, r);
    sfOver(mix(vec3(0.065, 0.045, 0.022), WARM * 4.2 * uNeon.w * chase, live), b);
    return;
  }
  vec2 box = abs(s - vec2(0.0, 5.55)) - vec2(1.53, 0.76);
  float rim = length(max(box, 0.0));
  if (rim < 0.17) {
    t = tz;
    vec2 np = (s - vec2(0.0, 5.55)) / vec2(3.4, 1.86) + 0.5;
    vec4 tb = atlas(NEON_AT, np), halo = textureLod(tSign, atlasUV(NEON_AT, np), 4.5);
    vec3 lit = NEONR * (tb.g * uNeon.x + tb.r * uNeon.z) + NEONB * tb.b * uNeon.y;
    vec3 glo = NEONR * (halo.g * uNeon.x + halo.r * uNeon.z) + NEONB * halo.b * uNeon.y;
    // Dead glass catches only a little light.
    float dead = tb.r * (1.0 - uNeon.z);
    sfSet(S, nf, vec3(0.01) + vec3(0.36, 0.36, 0.42) * dead, mix(0.6, 0.15, dead), 0.0);
    sfLit = 0.06;
    sfEmit = glo * 0.26 + lit * 2.1 + vec3(0.09) * dead + vec3(0.055, 0.045, 0.035) * step(0.132, rim);
  } else if (abs(s.x) < 0.58 && abs(s.y - 4.24 - 1.32 * s.x * s.x) < 0.018) {
    t = tz;
    sfSet(S, nf, vec3(0.025), 0.7, 0.0);
  }
}
// The car from outside: a long, low sedan with fins. p is relative to its middle, on the ground.
float finTop(float z) {
  float sweep = clamp((-z - 0.32) / 2.38, 0.0, 1.0);
  return 0.97 + 0.46 * sweep * sweep;
}
float carD(vec3 p) {
  float x = abs(p.x);
  float crown = 0.036 * p.z * p.z * 0.16 + 0.13 * (p.y - 0.7) * (p.y - 0.7);
  float body = sdBox(vec3(x + crown, p.y - 0.666 + 0.04 * x * x, p.z), vec3(0.86, 0.21, 2.46), 0.145);
  vec2 axle = vec2(p.y - 0.362, abs(p.z) - 1.575);
  float radius = length(axle);
  body = max(body, min(0.405 - radius, x - 0.714));
  float wheel = length(max(vec2(radius - 0.317, abs(x - 0.842) - 0.057), 0.0)) - 0.045;
  float hub = (length(vec2((x - 0.927) * 2.9, radius)) - 0.185) / 2.9;
  float h = clamp(p.y - 0.97, 0.0, 0.47);
  vec3 q = vec3(x + 0.32 * h, p.y - 1.145 + 0.04 * x * x, p.z + 0.24);
  float cab = sdBox(q, vec3(0.73, 0.17, 1.25 - h * 0.98), 0.15);
  float top = finTop(p.z);
  vec3 f = vec3(x - 0.89 - 0.1 * (p.y - 1.0), p.y - (0.68 + top) * 0.5, p.z + 1.42 + 0.21 * (p.y - 1.0));
  float fin = sdBox(f, vec3(max(0.014, 0.071 - 0.13 * (p.y - 0.9)), (top - 0.68) * 0.5 - 0.034, 1.215), 0.034);
  float bumper = sdBox(vec3(x, p.y - 0.437, abs(p.z) - 2.55 + 0.09 * x * x), vec3(0.932, 0.052, 0.119), 0.069);
  return min(min(body, min(cab, fin)), min(bumper, min(wheel, hub)));
}
void carBody(vec3 P, vec3 D, inout float t) {
  vec3 o = P - vec3(0.0, 0.0, uS - 0.2), n;
  vec2 bb = boxT(o, D, vec3(-1.06, 0.0, -2.86), vec3(1.06, 1.52, 2.8), n);
  if (bb.x >= bb.y || bb.y < 0.0 || bb.x > t) return;
  float s = max(bb.x, 0.0);
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = carD(o + D * s);
    if (d < 0.0015 * (1.0 + s * 0.03)) { hit = true; break; }
    s += d * 0.68;
    if (s > bb.y) break;
  }
  if (!hit || s > t) return;
  t = s;
  vec3 p = o + D * s, W = P + D * s;
  vec2 e = vec2(0.003, 0.0);
  vec3 nn = normalize(vec3(carD(p + e.xyy) - carD(p - e.xyy), carD(p + e.yxy) - carD(p - e.yxy), carD(p + e.yyx) - carD(p - e.yyx)));
  vec3 R = reflect(D, nn);
  float fr = 0.04 + 0.96 * pow(clamp(1.0 - dot(-D, nn), 0.0, 1.0), 5.0);
  float x = abs(p.x);
  float radius = length(vec2(p.y - 0.362, abs(p.z) - 1.575));
  vec3 env = farView(R) + glareAlong(W, R) * 0.15;
  // The chrome catches the sky, canopy and sodium-lit concrete.
  float sky = smoothstep(-0.03, 0.045, R.y);
  env += mix(vec3(0.092, 0.044, 0.024), vec3(0.12, 0.19, 0.32), sky);
  env += SOFFIT * uOut.y * smoothstep(0.55, 0.9, R.y);
  env += WARM * uOut.y * exp(-abs(R.y - 0.31) * 22.0) * 1.55;
  env += NEONR * uNeon.x * max(-R.x, 0.0) * exp(-abs(R.y - 0.62) * 13.0);
  // Paint under a clear coat: the coat mirrors the night, the paint takes the lamps.
  sfSet(W, nn, uPaint, 0.22, 0.0);
  sfCar = true;
  sfEmit = env * (fr * 0.74 + 0.07) + uPaint * 0.14;
  bool chrome = abs(p.y - 0.437) < 0.128 && abs(p.z) > 2.37;
  if (radius < 0.405 && x > 0.7) {
    float wall = step(0.9, x) * smoothstep(0.18, 0.202, radius) * (1.0 - smoothstep(0.27, 0.285, radius));
    sfAlb = mix(vec3(0.009), STUCCO, wall);
    sfEmit = sfAlb * 0.23;
    sfRough = 0.78;
    chrome = radius < 0.188 && x > 0.9;
  } else if (p.y > 1.022 && x < 0.88 && abs(p.z + 0.24) < 1.43 && (x < 0.8 || p.y > finTop(p.z) + 0.006)) {
    float y = p.y + 0.04 * x * x;
    float post = abs(p.z + 1.48 - (y - 1.0) * 0.99);
    chrome = y < 1.059 || abs(y - 1.368) < 0.016 || (post < 0.036 && x > 0.64)
      || (abs(p.z + 0.31) < 0.019 && x > 0.58);
    if (y > 1.38) {
      sfAlb = STUCCO;
      sfEmit = env * fr + STUCCO * 0.12;
    } else {
      sfAlb = vec3(0.006, 0.012, 0.018);
      sfRough = 0.08;
      sfEmit = min(env, vec3(0.83)) * (0.042 + 0.16 * fr);
      sfLit = 0.18;
    }
  } else {
    float spear = 0.816 + 0.21 * smoothstep(0.0, 2.5, -p.z);
    chrome = chrome || (x > 0.875 && abs(p.y - spear) < 0.019);
    if (x > 0.94 && p.y < 0.9 && abs(p.z) < 1.17) {
      if (abs(p.z + 0.31) < 0.012 || abs(p.z - 1.09) < 0.012) sfEmit *= 0.18;
      if (abs(p.z + 0.14) < 0.092 && abs(p.y - 0.88) < 0.015) chrome = true;
    }
    if (x > 0.82 && p.z < -0.42 && abs(p.y - finTop(p.z)) < 0.036) chrome = true;
    if (p.z < -2.56 && x < 0.81) {
      chrome = chrome || abs(p.y - 0.76 - x * 0.119) < 0.018;
      if (x < 0.225 && abs(p.y - 0.644) < 0.073) {
        sfAlb = vec3(0.07);
        sfEmit = vec3(0.095, 0.079, 0.046) * (1.0 - 0.83 * step(0.53, fract(p.x * 17.0)) * step(abs(p.y - 0.644), 0.043));
      }
    }
  }
  // The rear lenses follow the rake of the fin.
  if (p.z < -2.52 && x > 0.791) {
    float lens = length(vec2((p.z + 2.674 + 0.21 * (p.y - 1.0)) / 0.083, (p.y - 1.039) / 0.296));
    if (lens < 1.15) chrome = true;
    if (lens < 0.96) {
      sfGlow(TAILC * (1.55 + 1.75 * (1.0 - lens) + 0.27 * sin(p.y * 155.0)));
      return;
    }
  }
  if (chrome) {
    sfAlb = vec3(0.77); sfMetal = 1.0; sfRough = 0.16;
    sfEmit = min(env, vec3(1.5)) * (0.33 + 0.52 * smoothstep(-0.15, 0.12, R.y));
    if (radius < 0.188) sfEmit += vec3(0.21) * step(0.151, radius);
  }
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
  footings(P, D, t);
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
  footings(P, D, t);
  if (t >= 1e4) sfGlow(farView(D));
  return phonePoles(P, D, t, sfShade(D));
#endif
}
`;
