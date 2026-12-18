// @ts-check
// Megacity near kit: pieces that a plain box cannot draw.
// A set gives them a box; inside it the room shader traces the real shape.
// Materials: 35 low drawers, 36 tall drawers, 37 round mirror, 38 arched mirror,
// 40 monstera, 41 snake plant, 42 areca palm, 43 fiddle leaf fig, 44 bird of paradise.

/** The most leaves in one plant. The leaf loop takes it as a uniform. */
export const MAX_LEAVES = 28;

/** GLSL: goes after the furniture boxes and `rmPx`. */
export const PROPS_GLSL = /* glsl */`
uniform int uRmLP;
// The traced piece's colour and normal at the last hit.
vec3 rmPrC, rmPrN;
// A thin round stick from a to b: the distance along the ray, or -1.
float rmStick(vec3 o, vec3 d, vec3 a, vec3 b, float r, out vec3 n) {
  vec3 u = b - a, w = o - a;
  float B = dot(d, u), D = dot(d, w), s = clamp((dot(u, w) - B * D) / max(dot(u, u) - B * B, 1e-5), 0.0, 1.0), t = B * s - D;
  vec3 q = w + d * t - u * s;
  r = max(r, 0.6 * rmPx);
  n = normalize(q - d * r);
  return dot(q, q) > r * r ? -1.0 : t;
}
// The box of the plant that the ray met.
int rmPrHit;
// Up to two plants in their boxes pa. One flat loop serves both, so it compiles once.
// Gives the distance to the nearest leaf, stem or pot, or -1 when nothing is nearer than far.
float rmPlants(vec3 p, vec3 d, float far, ivec2 pa, float seed) {
  float best = far, kind, R, H, s, rp, hp;
  vec3 col = vec3(0.0), nn = vec3(0.0, 1.0, 0.0), sn, o;
  // What the nearest leaf is: along it, across it, its own number, its back.
  vec4 lf = vec4(-1.0);
  // The plant that the nearest hit belongs to: kind, half width, height; its foot.
  vec3 own = vec3(0.0), foot = vec3(0.0), at;
  int count = 0, j = 0;
  for (int i = 0; i < 2 * uRmLP; i++) {
    if (i == uRmLP && pa.x < 0) break;
    j = i < uRmLP ? i : i - uRmLP;
    if (j == 0) {
      // A new plant: its size, then its pot.
      int b = i == 0 ? pa.y : pa.x;
      vec3 e = (rmB1[b] - rmB0[b]) * 0.5;
      kind = rmBM[b] - 40.0;
      R = min(e.x, e.z);
      H = e.y * 2.0;
      at = vec3(rmB0[b].x + e.x, rmB0[b].y, rmB0[b].z + e.z);
      o = p - at;
      s = rmPick(seed, rmBM[b]);
      rp = kind > 0.5 && kind < 1.5 ? 0.62 * R : min(0.46 * R, 0.19);
      hp = min(0.3, 0.27 * H);
      count = kind < 0.5 ? 20 : kind < 1.5 ? 14 : kind < 2.5 ? 28 : kind < 3.5 ? 26 : 12;
      float was = best;
      // The pot tapers to its foot.
      float r0 = rp * 0.76, k1 = (rp - r0) / hp, rr = r0 + k1 * o.y;
      float A = dot(d.xz, d.xz) - k1 * k1 * d.y * d.y, B = dot(o.xz, d.xz) - rr * k1 * d.y, C = dot(o.xz, o.xz) - rr * rr, K = B * B - A * C;
      if (K > 0.0) {
        float t = (-B - sqrt(K)) / A, y = o.y + d.y * t;
        if (t > 0.0 && t < best && y > 0.0 && y < hp) {
          best = t;
          nn = normalize(vec3(o.xz + d.xz * t, -k1 * rp).xzy);
          float ps = floor(rmPick(s * 9.0, kind + 3.1) * 4.0), ang = atan(nn.x, nn.z), fine = 1.0 - smoothstep(0.004, 0.01, rmPx);
          // Terracotta with a rim, white glaze, a woven basket, or charcoal.
          if (ps < 0.5) col = vec3(0.46, 0.2, 0.11) * (y > 0.8 * hp ? 1.1 : 0.92 - 0.35 * smoothstep(0.74, 0.8, y / hp));
          else if (ps < 1.5) col = vec3(0.68, 0.66, 0.61);
          else if (ps < 2.5) col = vec3(0.52, 0.37, 0.2) * (0.82 + fine * 0.34 * sin(ang * 22.0) * sin(y * 160.0)) * (y > 0.9 * hp ? 1.2 : 1.0);
          else col = vec3(0.06, 0.06, 0.065);
        }
      }
      float ts = (hp - 0.02 - o.y) / d.y;
      vec2 sp = o.xz + d.xz * ts;
      if (ts > 0.0 && ts < best && dot(sp, sp) < rp * rp * 0.93) { best = ts; nn = vec3(0.0, 1.0, 0.0); col = vec3(0.05, 0.032, 0.02); }
      // The trunk of the fig.
      if (kind > 2.5 && kind < 3.5) {
        float t = rmStick(o, d, vec3(0.0, hp - 0.03, 0.0), vec3(0.02, 0.93 * H, 0.01), 0.013, sn);
        if (t > 0.0 && t < best) { best = t; nn = sn; col = vec3(0.16, 0.1, 0.06); }
      }
      if (best < was) { own = vec3(kind, R, H); foot = at; rmPrHit = b; lf.x = -1.0; }
    }
    if (j >= count) continue;
    float fi = float(j), n = float(count), seg = 0.0;
    // A palm frond takes two flat parts, so it arches.
    if (kind > 1.5 && kind < 2.5) { seg = mod(fi, 2.0); fi = floor(fi * 0.5); n = 14.0; }
    float k = (fi + 0.5) / n, h1 = fract(fi * 0.7548777 + s * 3.7), h2 = fract(fi * 0.5698403 + s * 5.3 + 0.3);
    float a = fi * 2.39996 + s * 6.2832 + (h1 - 0.5) * 0.6, ca = cos(a), sa = sin(a), el, L, W, roll = (h2 - 0.5) * 0.9;
    vec3 b, from = vec3(ca * 0.3 * rp, hp - 0.03, sa * 0.3 * rp);
    bool stem = false;
    if (kind < 0.5) {
      // Monstera: broad leaves on arching stems, the lowest farthest out.
      float rad = R * (0.06 + 0.3 * k);
      b = vec3(ca * rad, H * (0.94 - 0.56 * k + 0.08 * (h1 - 0.5)), sa * rad);
      el = -0.1 - 0.75 * k + 0.5 * (h2 - 0.5);
      L = R * (0.82 - 0.2 * h1);
      W = 0.6 * L;
      stem = true;
    } else if (kind < 1.5) {
      // Snake plant: upright blades, the tallest in the middle.
      float rad = 0.62 * rp * sqrt(k);
      b = vec3(ca * rad, hp - 0.03, sa * rad);
      el = 1.53 - 0.2 * k * h1;
      L = (H - hp) * (1.02 - 0.5 * k * (0.4 + 0.6 * h2));
      W = 0.026 + 0.011 * h1;
      roll = h2 * 3.1416;
    } else if (kind < 2.5) {
      float e0 = 1.5 - 0.3 * k, L0 = (H - hp) * (0.78 - 0.42 * k * (0.5 + 0.5 * h1));
      b = from;
      el = e0;
      L = L0;
      W = 0.11;
      if (seg > 0.5) {
        b = from + L0 * vec3(ca * cos(e0), sin(e0), sa * cos(e0));
        el = 0.62 - 1.2 * k + 0.2 * (h2 - 0.5);
        L = min((R - L0 * cos(e0) - 0.3 * rp) / max(cos(el), 0.35), 0.5 * H);
        W = 0.15;
      }
      roll *= 1.5;
    } else if (kind < 3.5) {
      // Fig: big leaves wind up the upper trunk and stand up at the top.
      b = vec3(0.02 * k, H * (0.36 + 0.55 * k), 0.0);
      el = mix(-0.35, 1.15, k * k) + 0.4 * (h2 - 0.5);
      L = R * (0.98 - 0.25 * k);
      W = 0.4 * L;
    } else {
      // Bird of paradise: long stems, each with one tall paddle.
      float rad = R * (0.08 + 0.3 * k);
      b = vec3(ca * rad, H * (0.66 - 0.3 * k), sa * rad);
      el = 1.4 - 0.42 * k - 0.1 * h1;
      L = 0.33 * H;
      W = 0.2 * L;
      roll = (h2 - 0.5) * 2.2;
      stem = true;
    }
    if (stem) {
      float t = rmStick(o, d, from, b, 0.0045, sn);
      if (t > 0.0 && t < best) { best = t; nn = sn; col = vec3(0.07, 0.15, 0.04); lf.x = -1.0; own = vec3(kind, R, H); foot = at; rmPrHit = i < uRmLP ? pa.y : pa.x; }
    }
    // The leaf's plane: u runs to its tip, v across it.
    float cu = cos(el), su = sin(el), cr = cos(roll), sr = sin(roll);
    vec3 u = vec3(ca * cu, su, sa * cu), v0 = vec3(-sa, 0.0, ca), n0 = vec3(-ca * su, cu, -sa * su), v = v0 * cr + n0 * sr, nl = n0 * cr - v0 * sr;
    float t = dot(b - o, nl) / dot(d, nl);
    if (!(t > 0.0 && t < best)) continue;
    vec3 q = o + d * t - b;
    float x = dot(q, u) / L, y = dot(q, v) / W, ay = abs(y), w;
    if (x < 0.0 || x > 1.0 || ay > 1.0) continue;
    if (kind < 0.5) {
      // A heart, cut from its edge between the veins.
      w = pow(sin(3.1416 * pow(x, 0.52)), 0.75);
      if (ay > 0.42 * w && fract(x * 5.0 - ay * 1.3 + 0.1) < 0.2 && x > 0.12 && x < 0.86) continue;
    } else if (kind < 1.5) w = (0.72 + 0.28 * sin(3.1416 * x)) * sqrt(max(1.0 - smoothstep(0.62, 1.0, x), 0.0));
    else if (kind < 2.5) {
      // Narrow leaflets on both sides of the rib; far away they close up.
      w = seg < 0.5 ? smoothstep(0.28, 1.0, x) : pow(1.0 - x, 0.6);
      float rib = max(0.005, 0.6 * rmPx) / W, lf1 = L * 34.0;
      if (ay > rib && (w < 0.03 || fract(x * lf1 - ay * W * 26.0) > 0.62 + 12.0 * rmPx)) continue;
      w = max(w * (0.85 + 0.15 * sin(floor(x * lf1) * 2.4)), rib);
    } else if (kind < 3.5) w = pow(sin(3.1416 * pow(x, 1.45)), 0.6) * (1.0 - 0.16 * exp(-(x - 0.34) * (x - 0.34) * 60.0));
    else w = pow(sin(3.1416 * pow(x, 0.85)), 0.6);
    if (ay > w) continue;
    best = t;
    own = vec3(kind, R, H);
    foot = at;
    rmPrHit = i < uRmLP ? pa.y : pa.x;
    // A leaf folds at its rib and droops to its tip.
    float side = dot(nl, d) > 0.0 ? -1.0 : 1.0;
    nn = normalize(side * nl + v * y * (kind > 0.5 && kind < 1.5 ? 0.8 : 0.4) + u * (x - 0.5) * 0.35);
    lf = vec4(x, y / max(w, 0.05), h1, side);
    // Light comes through a leaf, so no side goes black.
    nn = normalize(nn * 0.7 + vec3(0.0, 0.75, 0.0));
  }
  if (best >= far) return -1.0;
  kind = own.x;
  if (lf.x >= 0.0) {
    float ay = abs(lf.y), fine = 1.0 - smoothstep(0.002, 0.007, rmPx);
    if (kind < 0.5) col = mix(vec3(0.03, 0.115, 0.028), vec3(0.07, 0.2, 0.04), lf.z);
    else if (kind < 1.5) {
      // Grey-green bands cross each blade; its margins are yellow.
      float band = sin(lf.x * 46.0 + 3.0 * sin(lf.x * 17.0 + lf.z * 9.0) + ay * 1.5);
      col = mix(vec3(0.035, 0.09, 0.04), vec3(0.15, 0.22, 0.12), smoothstep(-0.2, 0.7, band));
      col = mix(col, vec3(0.5, 0.46, 0.14), smoothstep(0.7, 0.8, ay));
    } else if (kind < 2.5) col = mix(vec3(0.06, 0.18, 0.035), vec3(0.14, 0.3, 0.06), lf.z);
    else if (kind < 3.5) col = mix(vec3(0.045, 0.14, 0.03), vec3(0.11, 0.24, 0.05), lf.z);
    else col = mix(vec3(0.045, 0.15, 0.05), vec3(0.09, 0.22, 0.07), lf.z);
    if (kind < 0.5 || kind > 2.5) {
      // Pale veins run out from a pale rib.
      float vein = smoothstep(0.86, 1.0, abs(fract(lf.x * (kind > 3.5 ? 16.0 : 7.0) - ay * 0.9) * 2.0 - 1.0)) * (kind > 3.5 ? 0.22 : 0.4);
      col = mix(col, vec3(0.2, 0.32, 0.12), max(vein * fine, smoothstep(0.09, 0.03, ay)) * 0.75);
    }
    // The back is paler; a leaf seen edge-on shines.
    if (lf.w < 0.0) col = mix(col, vec3(0.13, 0.2, 0.1), 0.35);
    col += 0.09 * pow(1.0 - abs(dot(nn, d)), 3.0);
    // Inner leaves stand in the shade of the outer ones.
    vec3 q = p - foot + d * best;
    col *= 0.6 + 0.4 * smoothstep(0.1, 0.8, length(vec3(q.xz / own.y, (q.y / own.z - 0.5) * 1.6)));
  }
  rmPrC = col;
  rmPrN = nn;
  return best;
}
// A thin standing mirror in its box: round, or arched when m is 38.
float rmMirror(vec3 p, vec3 d, vec3 c, vec3 e, float m, float s) {
  bool onX = e.x < e.z;
  float t = onX ? (c.x - p.x) / d.x : (c.z - p.z) / d.z;
  vec3 q = p + d * t - c;
  vec2 f = vec2(onX ? q.z : q.x, q.y);
  float w = onX ? e.z : e.x, in0 = m > 37.5 ? (f.y > e.y - w ? w - length(f - vec2(0.0, e.y - w)) : min(w - abs(f.x), f.y + e.y)) : e.y - length(f);
  if (t < 0.0 || in0 < 0.0) return -1.0;
  rmPrN = onX ? vec3(-sign(d.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(d.z));
  vec3 rim = rmPick(s, 72.0) < 0.5 ? vec3(0.6, 0.42, 0.18) : vec3(0.03);
  vec3 glass = mix(vec3(0.16, 0.17, 0.19), vec3(0.46, 0.46, 0.45), smoothstep(-0.9, 0.9, (f.y + 0.6 * f.x) / e.y)) * (1.0 + 0.22 * step(in0, 0.03));
  rmPrC = mix(rim * (0.8 + 0.4 * smoothstep(-e.y, e.y, f.y)), glass, smoothstep(-0.5 * rmPx, 0.5 * rmPx, in0 - 0.014));
  return t;
}
// A chest's face: drawers with shadow gaps and their pulls. c, e: its box.
vec3 rmDrawers(vec3 q, vec3 n, vec3 c, vec3 e, float m, float s) {
  float h = rmPick(s, 73.0);
  bool wood = h < 0.5, onX = e.z > e.x;
  // Oak, walnut, white, sage or night blue.
  vec3 col = h < 0.3 ? vec3(0.44, 0.28, 0.14) : h < 0.5 ? vec3(0.17, 0.085, 0.045) : h < 0.72 ? vec3(0.68, 0.66, 0.61) : h < 0.87 ? vec3(0.25, 0.31, 0.24) : vec3(0.06, 0.09, 0.15);
  vec3 f = q - c;
  float along = onX ? f.z : f.x, w = onX ? e.z : e.x;
  if (wood) col *= 0.85 + 0.3 * rmNoise(vec2(along * 5.0 + s, (f.y + (onX ? f.x : f.z)) * 70.0)) * (1.0 - smoothstep(0.004, 0.012, rmPx)) ;
  if (e.y < 0.05 || (onX ? abs(n.x) : abs(n.z)) < 0.5) return col;
  vec2 cells = m > 35.5 ? vec2(1.0, 5.0) : vec2(2.0, 3.0), size = 2.0 * vec2(w, e.y) / cells, g = (vec2(along, f.y) / vec2(w, e.y) * 0.5 + 0.5) * cells, r = (fract(g) - 0.5) * size;
  vec2 k = size * 0.5 - abs(r);
  float edge = min(k.x, k.y), soft = max(rmPx, 0.0015);
  // Each front has its own board and a lit upper edge.
  col *= 0.95 + 0.1 * rmHash(floor(g) + s);
  col *= 1.0 + 0.25 * smoothstep(soft, 0.0, abs(k.y - 0.008)) * step(0.0, r.y);
  col *= mix(0.16, 1.0, smoothstep(0.003, 0.003 + soft, edge));
  // Brass or black pulls: a bar on a wide front, two knobs on a tall chest.
  vec3 metal = rmPick(s, 74.0) < 0.6 ? vec3(0.62, 0.43, 0.18) : vec3(0.025);
  vec2 b = r - vec2(0.0, 0.12 * size.y);
  if (m > 35.5) {
    b.x = abs(b.x) - 0.45 * w;
    col *= 1.0 - 0.45 * smoothstep(0.022, 0.012, length(b + vec2(0.0, 0.012)));
    return mix(col, metal * (0.8 + 24.0 * max(b.y, 0.0)), smoothstep(soft, -soft, length(b) - 0.014));
  }
  float bar = max(abs(b.x) - 0.085, abs(b.y) - 0.006), under = max(abs(b.x) - 0.085, abs(b.y + 0.016) - 0.008);
  col *= 1.0 - 0.45 * smoothstep(0.006, -0.002, under);
  return mix(col, metal * (1.0 + 40.0 * b.y), smoothstep(soft, -soft, bar));
}`;
