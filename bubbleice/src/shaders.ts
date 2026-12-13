// Bubble ice shader: one ray a pixel through a slab of clear lake ice.
// Reference: Abraham Lake photos. Shallow bubbles are crisp white coins.
// Deep bubbles blur into pale halos: the ice scatters light.

export const ICE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec3 uCam, uR, uU, uF;
uniform float uTanH, uAsp, uThick, uFrame, uPix;
uniform vec3 uSun;
// The ice front: today's thickness, growing down through the winter.
uniform float uIce;
// Crack segments: ends (a.xy, b.xy); then age, depth cut, seed.
#define MAXSEG 48
uniform vec4 uSeg[MAXSEG], uSegI[MAXSEG];
uniform int uNSeg;

// One stack at most per cell, in metres.
const float CELL = 0.42;
// Big merged sheets sit deep, one at most per large cell.
const float BIG = 1.4;
// Clear ice drinks red first, so deep things turn teal.
const vec3 ABS = vec3(1.0, 0.48, 0.4);
const float PI = 3.14159265;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hash3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; } return s; }
float fbm3(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; } return s; }

// The far shore: dark forest, then blue ridges with snow on the tops.
// Returns the land colour in rgb, and 1 in a where land hides the sky.
vec4 land(vec3 d) {
  float az = atan(d.x, d.y);
  float el = d.z / length(d.xy);
  float ridge = 0.012 + 0.07 * pow(fbm3(vec2(az * 2.2, 3.0)), 1.6) + 0.025 * fbm3(vec2(az * 9.0, 1.0));
  float trees = 0.006 + 0.004 * vn(vec2(az * 140.0, 0.0));
  if (el > ridge) return vec4(0);
  float snowLine = ridge * (0.55 + 0.25 * vn(vec2(az * 30.0, 2.0)));
  vec3 rock = vec3(0.16, 0.2, 0.27);
  float sn = step(snowLine, el) * smoothstep(0.35, 0.6, fbm3(vec2(az * 60.0, el * 400.0)));
  vec3 c = mix(rock, vec3(0.78, 0.82, 0.9), sn);
  // Far ridges sit in haze.
  c = mix(c, vec3(0.62, 0.7, 0.8), 0.45);
  if (el < trees) c = vec3(0.05, 0.07, 0.07);
  return vec4(c, 1.0);
}

// A cold clear afternoon: pale at the horizon, blue above, a few clouds.
vec3 sky(vec3 d) {
  float h = max(d.z, 0.0);
  vec3 c = mix(vec3(0.74, 0.8, 0.88), vec3(0.22, 0.38, 0.66), pow(h, 0.55));
  float g = max(dot(d, uSun), 0.0);
  c += vec3(1.0, 0.85, 0.65) * (0.6 * pow(g, 40.0) + 0.15 * pow(g, 4.0));
  // Clouds on a plane far above.
  if (d.z > 0.02) {
    vec2 q = d.xy / d.z * 0.6;
    float cl = smoothstep(0.5, 0.8, fbm(q + 4.0));
    c = mix(c, vec3(0.92, 0.93, 0.96) * (0.85 + 0.15 * g), cl * smoothstep(0.02, 0.15, d.z) * 0.85);
  }
  vec4 l = land(d);
  return mix(c, l.rgb, l.a);
}

// A lobed blob: two merged circles with a wobbly edge. 1 at the edge.
float blob(vec2 q, float r, vec3 j) {
  float a = atan(q.y, q.x);
  float wob = 1.0 + 0.09 * sin(3.0 * a + j.x * 6.3) + 0.05 * sin(5.0 * a + j.y * 6.3);
  float d1 = length(q) / (r * wob);
  vec2 o2 = vec2(cos(j.z * 6.3), sin(j.z * 6.3)) * r * 0.45;
  float d2 = length(q - o2) / (r * 0.62 * wob);
  // Only some bubbles merged with a neighbour.
  return j.x > 0.45 ? min(d1, d2) : d1;
}

// One flat bubble at depth z. Adds it front to back into acc and tr.
// deep: 0 just under the top, 1 at the bottom of the slab.
void bubble(float d, float z, float r, bool pocket, inout vec3 acc, inout float tr) {
  float deep = clamp(-z / uThick, 0.0, 1.0);
  // The ice scatters, so deep edges go soft.
  float soft = mix(0.03, 0.4, deep);
  float body = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, d);
  if (body <= 0.0) return;
  float rim = smoothstep(0.7, 0.97, d) * (1.0 - smoothstep(0.97, 1.05, d));
  float ring = smoothstep(0.42, 0.5, d) * (1.0 - smoothstep(0.5, 0.6, d));
  vec3 col = vec3(0.9, 0.93, 0.96) * (0.82 + 0.3 * rim * (1.0 - deep) + 0.06 * ring);
  float a = body * mix(0.93, 0.38, deep);
  if (pocket) { col = vec3(0.82, 0.9, 0.98) * 1.1; a = body * 0.85; }
  // Light goes down to the bubble and back up through the ice.
  col *= exp(-ABS * (-z) * 1.3);
  acc += tr * a * col;
  tr *= 1.0 - a;
}

// The flat plane z, where the ray rd from p crosses it.
vec2 at(vec3 p, vec3 rd, float z) { return p.xy + rd.xy * (z - p.z) / rd.z; }

// The stack in one cell, composited front to back into acc and tr.
void cell(vec2 id, vec3 p, vec3 rd, inout vec3 acc, inout float tr) {
  vec3 h = hash3(id);
  // Low noise groups the seeps: dense clusters and bare ice.
  float dens = smoothstep(0.22, 0.6, fbm3(id * CELL * 0.35 + 2.0));
  // Gaps even in dense patches, so no lattice shows far off.
  if (h.x > dens * 0.72) return;
  vec3 g = hash3(id + 17.3);
  vec2 xy = (id + 0.5) * CELL + (g.xy - 0.5) * 0.12;
  float rb = mix(0.035, 0.13, pow(h.z, 1.5));
  // Some seeps start late, so their stacks begin deeper.
  float z = -0.02 - g.z * g.z * 0.3;
  float zp = 0.0;
  float gap = mix(0.035, 0.08, hash(id + 3.7));
  int n = 2 + int(h.y * 8.0);
  for (int i = 0; i < 10; i++) {
    if (i >= n || z < -uThick + 0.03 || tr < 0.02) break;
    vec3 j = hash3(id + float(i) * 5.13);
    // Deeper bubbles grow: the ice grows slower, so more gas gathers.
    float r = min(rb * (0.7 + 0.5 * j.x) * (1.0 + 0.6 * (-z / uThick)), 0.13);
    vec2 c = xy + (j.yz - 0.5) * 0.05;
    float zc = z;
    // Below the front the gas still collects: a pocket under the ice.
    bool pocket = z < -uIce;
    if (pocket) {
      float fill = clamp((zp + uIce) / max(zp - z, 1e-3), 0.0, 1.0);
      if (fill < 0.05) break;
      r *= sqrt(fill);
      zc = -uIce - 0.004;
    }
    vec2 q = at(p, rd, zc) - c;
    bubble(blob(q, r, j), zc, r, pocket, acc, tr);
    if (pocket) break;
    zp = z;
    z -= gap * (0.8 + 0.4 * j.x);
  }
}

// Big pale sheets deep in the ice, at three depths, behind the stacks.
void sheets(vec3 p, vec3 rd, inout vec3 acc, inout float tr) {
  for (int k = 0; k < 3; k++) {
    float z = -0.4 - 0.15 * float(k);
    if (z < -uIce || tr < 0.02) break;
    vec2 w = at(p, rd, z);
    vec2 base = floor(w / BIG);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 id = base + vec2(x, y);
      vec3 h = hash3(id + float(k) * 31.7);
      if (h.x > 0.22) continue;
      vec2 c = (id + 0.5) * BIG + (h.yz - 0.5) * 0.5;
      float r = 0.25 + 0.2 * h.y;
      bubble(blob(w - c, r, hash3(id + 9.1)), z, r, false, acc, tr);
    }
  }
}

// Fine white specks: tiny frozen bubbles at three depths.
void specks(vec3 p, vec3 rd, float t0, inout vec3 acc, inout float tr) {
  const float SC = 0.035;
  for (int k = 0; k < 3; k++) {
    float z = -0.012 - 0.07 * float(k * k + k);
    if (z < -uIce) break;
    vec2 w = at(p, rd, z);
    vec2 id = floor(w / SC);
    vec3 h = hash3(id + float(k) * 13.1);
    float px = (t0 + (-z) * 1.3) * uPix;
    float rs = SC * (0.04 + 0.06 * h.z);
    float dd = length(w - (id + 0.2 + 0.6 * h.xy) * SC);
    float dot1 = step(0.82, h.x) * (1.0 - smoothstep(rs - px * 0.5, rs + px * 0.5, dd));
    // Far off the specks blend into a faint average.
    float mean = 0.18 * PI * rs * rs / (SC * SC);
    float a = mix(dot1, mean, smoothstep(0.3, 1.0, px / rs * 0.4)) * mix(0.8, 0.35, float(k) / 2.0);
    vec3 col = vec3(0.9, 0.94, 0.97) * exp(-ABS * (-z) * 1.3);
    acc += tr * a * col;
    tr *= 1.0 - a;
  }
}

// The edge distance of a Voronoi cell, and an id for the nearest edge.
vec2 voronoiEdge(vec2 x) {
  vec2 n = floor(x), f = fract(x), mg = vec2(0), mr = vec2(0);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j), r = g + hash3(n + g).xy - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.0;
  float eid = 0.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(i, j), r = g + hash3(n + g).xy - f;
    if (dot(mr - r, mr - r) > 1e-5) {
      float d = dot(0.5 * (mr + r), normalize(r - mr));
      if (d < md) { md = d; eid = hash(n + mg + n + g); }
    }
  }
  return vec2(md, eid);
}

// Old cracks: straight fractures from the cold snaps before.
// Only some Voronoi edges cracked, so the web stays broken.
float oldCracks(vec2 q, float px) {
  const float S = 1.6;
  vec2 e = voronoiEdge(q / S + 0.03 * vec2(vn(q * 3.0), vn(q * 3.0 + 9.0)));
  float w = max(0.0025, px * 1.6) / S;
  float line = 1.0 - smoothstep(w * 0.4, w, e.x);
  // Far cracks thin out instead of breaking into dashes.
  float fade = clamp(0.004 / px, 0.25, 1.0);
  return line * fade * step(0.55, e.y) * (0.6 + 0.4 * e.y);
}

// Tap cracks: thin vertical sheets, a line where they meet the top.
// Returns colour in rgb and cover in a.
vec4 cracks(vec3 p, vec3 rd, float tEnd, float t0) {
  vec3 sum = vec3(0);
  float keep = 1.0;
  float w = max(0.004, t0 * uPix * 1.2);
  for (int i = 0; i < MAXSEG; i++) {
    if (i >= uNSeg) break;
    vec2 a = uSeg[i].xy, b = uSeg[i].zw;
    vec2 ab = b - a;
    float len = length(ab);
    if (len < 1e-4) continue;
    vec2 dir = ab / len, n = vec2(-dir.y, dir.x);
    float age = uSegI[i].x, depth = uSegI[i].y, seed = uSegI[i].z;
    // A new crack flashes white, then settles.
    float flash = 1.0 + 3.0 * exp(-age * 6.0);
    float u0 = clamp(dot(p.xy - a, dir), 0.0, len);
    float dl = length(p.xy - (a + dir * u0));
    float line = (1.0 - smoothstep(w * 0.5, w, dl)) * 0.85;
    float sheet = 0.0;
    float dn = dot(rd.xy, n);
    if (abs(dn) > 1e-4) {
      float t = dot(a - p.xy, n) / dn;
      if (t > 0.0 && t < tEnd) {
        vec3 hp = p + rd * t;
        float u = dot(hp.xy - a, dir);
        float floorZ = -depth * (0.55 + 0.45 * vn(vec2(u * 2.5, seed * 13.0)));
        if (u > 0.0 && u < len && hp.z > floorZ) {
          float edge = pow(1.0 - abs(dn), 8.0);
          float hack = vn(vec2(u * 9.0 + seed * 7.0, hp.z * 26.0)) * vn(vec2(u * 2.0, hp.z * 4.0 + seed));
          sheet = (0.015 + 0.35 * edge) * (0.25 + 1.5 * hack) * smoothstep(floorZ, floorZ + 0.06, hp.z) * exp(hp.z * 1.2);
        }
      }
    }
    float c = clamp((line + sheet) * flash, 0.0, 1.0);
    sum += keep * c * vec3(0.92, 0.95, 1.0);
    keep *= 1.0 - c;
  }
  return vec4(sum, 1.0 - keep);
}

void main() {
  vec2 s = vUv * 2.0 - 1.0;
  vec3 d = normalize(uF + s.x * uTanH * uAsp * uR + s.y * uTanH * uU);
  vec3 col;
  if (d.z > -1e-4) {
    col = sky(d);
  } else {
    float t0 = -uCam.z / d.z;
    vec3 p = uCam + d * t0;
    float px = t0 * uPix;
    float fres = 0.02 + 0.98 * pow(1.0 - (-d.z), 5.0);
    vec3 rd = refract(d, vec3(0, 0, 1), 1.0 / 1.31);
    vec3 acc = vec3(0);
    float tr = 1.0;
    // Near ice: walk the stack cells the ray crosses, in order.
    float tEnd = (-uIce - 0.02 - p.z) / rd.z;
    if (t0 < 40.0) {
      specks(p, rd, t0, acc, tr);
      // The stack grid turns off the view axes, so no rows line up.
      mat2 G = mat2(0.866, 0.5, -0.5, 0.866);
      vec3 gp = vec3(G * p.xy, p.z), grd = vec3(G * rd.xy, rd.z);
      vec2 cid = floor(gp.xy / CELL);
      vec2 st = sign(grd.xy);
      vec2 inv = 1.0 / max(abs(grd.xy), vec2(1e-5));
      vec2 tm = abs((cid + max(st, 0.0)) * CELL - gp.xy) * inv;
      vec2 dt = CELL * inv;
      for (int k = 0; k < 8; k++) {
        cell(cid, gp, grd, acc, tr);
        if (min(tm.x, tm.y) > tEnd || tr < 0.02) break;
        if (tm.x < tm.y) { cid.x += st.x; tm.x += dt.x; } else { cid.y += st.y; tm.y += dt.y; }
      }
      sheets(p, rd, acc, tr);
    }
    // Under the ice: black water. Teal glow in the ice itself.
    vec3 water = vec3(0.004, 0.018, 0.024);
    vec3 glow = vec3(0.02, 0.07, 0.08) * (1.0 - exp(-uIce * 2.0));
    vec3 under = acc + tr * (water + glow);
    vec4 ck = cracks(p, rd, tEnd, t0);
    under = under * (1.0 - ck.a) + ck.rgb;
    float oc = oldCracks(p.xy, px) * 0.75;
    under = mix(under, vec3(0.85, 0.9, 0.95), oc);
    col = mix(under, sky(reflect(d, vec3(0, 0, 1))) * 0.8, fres);
    // Snow: wind-scoured patches with hard edges, and loose flecks.
    vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * p.xy;
    float sn = fbm(q * vec2(0.3, 0.75) + 1.3);
    float ew = max(fwidth(sn), 1e-4);
    float drift = smoothstep(0.72 - ew, 0.72 + ew, sn);
    vec2 fid = floor(p.xy / 0.05);
    vec3 fh = hash3(fid + 77.0);
    float fleck = step(0.93, fh.x) * smoothstep(0.012, 0.004, length(p.xy - (fid + fh.yz) * 0.05)) * smoothstep(0.02, 0.006, px);
    float grain = 0.88 + 0.12 * vn(p.xy * 40.0);
    vec3 snowCol = vec3(0.86, 0.89, 0.94) * grain;
    col = mix(col, snowCol, clamp(drift + fleck * 0.8, 0.0, 1.0));
    // Far ice fades into the low haze.
    col = mix(col, vec3(0.6, 0.67, 0.76), 1.0 - exp(-t0 * 0.018));
  }
  col = 1.0 - exp(-col * 1.4);
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + uFrame) - 0.5) / 255.0;
  o = vec4(col, 1.0);
}
`;
