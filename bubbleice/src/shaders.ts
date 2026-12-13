// Bubble ice shader: one ray a pixel through a slab of clear lake ice.
// Gas discs sit in stacks, one stack at most per grid cell.

export const ICE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform vec3 uCam, uR, uU, uF;
uniform float uTanH, uAsp, uThick, uFrame;
// The ice front: today's thickness, growing down through the winter.
uniform float uIce;
// Crack segments: ends (a.xy, b.xy); then age, depth cut, seed.
#define MAXSEG 48
uniform vec4 uSeg[MAXSEG], uSegI[MAXSEG];
uniform int uNSeg;
uniform vec3 uSun;

// One stack at most per cell, in metres.
const float CELL = 0.6;
// Discs are flat: height over radius.
const float FLAT = 0.11;
// Clear ice drinks red first, so deep things turn teal.
const vec3 ABS = vec3(1.2, 0.38, 0.26);

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hash3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }

// Dusk: a warm low band, a deep blue top, a glow round the sun.
vec3 sky(vec3 d) {
  float h = max(d.z, 0.0);
  vec3 c = mix(vec3(0.62, 0.36, 0.3), vec3(0.03, 0.06, 0.16), pow(h, 0.45));
  float g = max(dot(d, uSun), 0.0);
  return c + vec3(1.0, 0.55, 0.3) * (0.5 * pow(g, 12.0) + 0.25 * pow(g, 3.0));
}

// The entry distance into a flattened ellipsoid, or -1.
float hitDisc(vec3 ro, vec3 rd, vec3 c, float r, out vec3 n) {
  vec3 k = vec3(1.0 / r, 1.0 / r, 1.0 / (r * FLAT));
  vec3 oc = (ro - c) * k, d = rd * k;
  float a = dot(d, d), b = dot(oc, d), cc = dot(oc, oc) - 1.0;
  float h = b * b - a * cc;
  if (h < 0.0) return -1.0;
  float t = (-b - sqrt(h)) / a;
  n = normalize((ro + rd * t - c) * k * k);
  return t;
}

// The stacks in one cell, composited front to back into acc and tr.
void cell(vec2 id, vec3 ro, vec3 rd, inout vec3 acc, inout float tr) {
  vec3 h = hash3(id);
  if (h.x > 0.58) return;
  vec3 g = hash3(id + 17.3);
  vec2 xy = (id + 0.5) * CELL + (g.xy - 0.5) * 0.14;
  float rb = mix(0.05, 0.17, h.z * h.z);
  // Some seeps start late, so their stacks begin deeper.
  float z = -0.03 - g.z * g.z * 0.3;
  float zp = 0.0;
  float gap = mix(0.05, 0.11, hash(id + 3.7));
  int n = 3 + int(h.y * 8.0);
  for (int i = 0; i < 11; i++) {
    if (i >= n || z < -uThick + 0.03 || tr < 0.02) break;
    vec3 j = hash3(id + float(i) * 5.13);
    float r = rb * (0.6 + 0.55 * j.x);
    vec3 c = vec3(xy + (j.yz - 0.5) * 0.06, z);
    // Below the front the gas still collects: a pocket under the ice.
    bool pocket = z < -uIce;
    if (pocket) {
      float fill = clamp((zp + uIce) / max(zp - z, 1e-3), 0.0, 1.0);
      if (fill < 0.05) break;
      r *= sqrt(fill);
      c.z = -uIce - r * FLAT * 0.9;
    }
    vec3 nr;
    float t = hitDisc(ro, rd, c, r, nr);
    if (t > 0.0) {
      // Light skims the edge, so the rim glows white.
      float rr = length(ro.xy + rd.xy * t - c.xy) / r;
      float ring = smoothstep(0.72, 0.97, rr);
      vec3 col = vec3(0.86, 0.91, 0.95) * (0.62 + 0.5 * ring + 0.15 * nr.z);
      col += vec3(1.0, 0.6, 0.4) * 0.18 * max(dot(nr, uSun), 0.0);
      float a = mix(mix(0.93, 0.62, r / 0.19), 1.0, ring);
      // Loose gas under the ice is a mirror: bright, a little blue.
      if (pocket) { col = mix(col, vec3(0.75, 0.85, 0.95), 0.4) * 1.15; a = mix(0.8, 1.0, ring); }
      // Light goes down to the disc and back up through the ice.
      col *= exp(-ABS * (-z) * 1.1);
      acc += tr * a * col;
      tr *= 1.0 - a;
    }
    if (pocket) break;
    zp = z;
    z -= gap * (0.8 + 0.4 * j.x);
  }
}

// Cracks: thin vertical sheets through the ice, a line where they meet the top.
// Returns colour in rgb and cover in a.
vec4 cracks(vec3 p, vec3 rd, float tEnd, float t0) {
  vec3 sum = vec3(0);
  float keep = 1.0;
  float w = 0.003 + t0 * 0.0012;
  for (int i = 0; i < MAXSEG; i++) {
    if (i >= uNSeg) break;
    vec2 a = uSeg[i].xy, b = uSeg[i].zw;
    vec2 ab = b - a;
    float len = length(ab);
    if (len < 1e-4) continue;
    vec2 dir = ab / len, n = vec2(-dir.y, dir.x);
    float age = uSegI[i].x, depth = uSegI[i].y, seed = uSegI[i].z;
    // A new crack flashes white, then settles to a faint sheet.
    float flash = 1.0 + 3.0 * exp(-age * 6.0);
    // The line on top, where the crack breaks the surface.
    float u0 = clamp(dot(p.xy - a, dir), 0.0, len);
    float dl = length(p.xy - (a + dir * u0));
    float line = (1.0 - smoothstep(w * 0.4, w, dl)) * 0.55;
    // The sheet inside: brightest seen edge on.
    float sheet = 0.0;
    float dn = dot(rd.xy, n);
    if (abs(dn) > 1e-4) {
      float t = dot(a - p.xy, n) / dn;
      if (t > 0.0 && t < tEnd) {
        vec3 h = p + rd * t;
        float u = dot(h.xy - a, dir);
        // The cut's floor is ragged.
        float floorZ = -depth * (0.55 + 0.45 * vn(vec2(u * 2.5, seed * 13.0)));
        if (u > 0.0 && u < len && h.z > floorZ) {
          float edge = pow(1.0 - abs(dn), 8.0);
          // Hackle marks streak the face, so it reads as broken ice.
          float hack = vn(vec2(u * 9.0 + seed * 7.0, h.z * 26.0)) * vn(vec2(u * 2.0, h.z * 4.0 + seed));
          sheet = (0.012 + 0.3 * edge) * (0.25 + 1.5 * hack) * smoothstep(floorZ, floorZ + 0.06, h.z);
          sheet *= exp(-(-h.z) * 1.2);
        }
      }
    }
    float c = clamp((line + sheet) * flash, 0.0, 1.0);
    sum += keep * c * vec3(0.85, 0.92, 1.0);
    keep *= 1.0 - c;
  }
  return vec4(sum, 1.0 - keep);
}

void main() {
  vec2 s = vUv * 2.0 - 1.0;
  vec3 d = normalize(uF + s.x * uTanH * uAsp * uR + s.y * uTanH * uU);
  vec3 col;
  if (d.z > -1e-3) {
    col = sky(d);
  } else {
    float t0 = -uCam.z / d.z;
    vec3 p = uCam + d * t0;
    float fres = 0.02 + 0.98 * pow(1.0 - (-d.z), 5.0);
    fres *= 0.8;
    vec3 refl = sky(reflect(d, vec3(0, 0, 1)));
    vec3 rd = refract(d, vec3(0, 0, 1), 1.0 / 1.31);
    // Walk the cells the ray crosses inside the slab, in order.
    float tEnd = (-uIce - 0.05 - p.z) / rd.z;
    vec2 cid = floor(p.xy / CELL);
    vec2 st = sign(rd.xy);
    vec2 inv = 1.0 / max(abs(rd.xy), vec2(1e-5));
    vec2 nb = (cid + max(st, 0.0)) * CELL;
    vec2 tm = abs(nb - p.xy) * inv;
    vec2 dt = CELL * inv;
    vec3 acc = vec3(0);
    float tr = 1.0;
    for (int k = 0; k < 6; k++) {
      cell(cid, p, rd, acc, tr);
      float tn = min(tm.x, tm.y);
      if (tn > tEnd || tr < 0.02) break;
      if (tm.x < tm.y) { cid.x += st.x; tm.x += dt.x; } else { cid.y += st.y; tm.y += dt.y; }
    }
    // Below the slab: dark water, lit faintly from the sky.
    vec3 water = vec3(0.006, 0.03, 0.04) * exp(-ABS * uIce * 2.0);
    vec3 under = acc + tr * water;
    vec4 ck = cracks(p, rd, tEnd, t0);
    under = under * (1.0 - ck.a) + ck.rgb;
    col = mix(under, refl, fres);
    // Wind-packed snow lies on the ice in streaks.
    vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * p.xy;
    float sn = fbm(q * vec2(0.35, 1.6));
    float snow = smoothstep(0.68, 0.8, sn) * 0.9 + smoothstep(0.62, 0.68, sn) * 0.3 * smoothstep(0.45, 0.75, fbm(q * 9.0));
    vec3 snowCol = vec3(0.55, 0.58, 0.66) + vec3(0.4, 0.22, 0.12) * 0.5;
    col = mix(col, snowCol * 0.85, clamp(snow, 0.0, 1.0));
    // Far ice fades into the low haze.
    col = mix(col, sky(normalize(vec3(d.xy, 0.02))) * 0.55, 1.0 - exp(-t0 * 0.012));
  }
  col = 1.0 - exp(-col * 1.5);
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + uFrame) - 0.5) / 255.0;
  o = vec4(col, 1.0);
}
`;
