#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes, uCentre;
uniform float uFocal, uCamD, uPix;
uniform mat3 uRot;
uniform int uN, uNP, uSteps, uKind;
uniform float uHalf, uLift, uBound, uInner, uBite, uStrand;
uniform highp sampler2D uCells;
uniform vec4 uPress[3];
uniform vec3 uWide;
uniform vec3 uKey, uRim, uKeyW, uRimW;
uniform vec3 uGoo, uNetCol, uBg, uHalo, uFlake;
uniform vec3 uRing[5];
uniform float uGlowK, uSpecK;
out vec4 o;

const float PI = 3.14159265;

vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.103, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

// The cube face of a direction, and its equal-angle face coordinates.
vec2 faceUV(vec3 d, out int face) {
  vec3 a = abs(d);
  vec2 uv;
  if (a.x >= a.y && a.x >= a.z) { face = d.x > 0.0 ? 0 : 1; uv = d.yz / a.x; }
  else if (a.y >= a.z) { face = d.y > 0.0 ? 2 : 3; uv = d.zx / a.y; }
  else { face = d.z > 0.0 ? 4 : 5; uv = d.xy / a.z; }
  return atan(uv) * (4.0 / PI);
}

// A direction from face coordinates.
// w may run past the face edge.
vec3 faceDir(int face, vec2 w) {
  vec2 uv = tan(w * (PI / 4.0));
  if (face == 0) return vec3(1.0, uv.x, uv.y);
  if (face == 1) return vec3(-1.0, uv.x, uv.y);
  if (face == 2) return vec3(uv.y, 1.0, uv.x);
  if (face == 3) return vec3(uv.y, -1.0, uv.x);
  if (face == 4) return vec3(uv.x, uv.y, 1.0);
  return vec3(uv.x, uv.y, -1.0);
}
// The cell of a hole on this face.
// A hole past the face edge lies on the next face.
ivec2 cellTexel(int face, vec2 cc, float n) {
  if (cc.x >= 0.0 && cc.y >= 0.0 && cc.x < n && cc.y < n) return ivec2(int(cc.x) + face * uN, int(cc.y));
  int f2;
  vec2 w2 = faceUV(normalize(faceDir(face, (cc + 0.5) / n * 2.0 - 1.0)), f2);
  vec2 c2 = clamp(floor((w2 * 0.5 + 0.5) * n), 0.0, n - 1.0);
  return ivec2(int(c2.x) + f2 * uN, int(c2.y));
}

// The net's radius in a direction.
// Each press dents it.
// The sides spread to keep the volume.
float baseR(vec3 d) {
  float r = 1.0 + uLift;
  for (int k = 0; k < 3; k++) {
    if (k >= uNP) break;
    float c = dot(d, uPress[k].xyz);
    r += uPress[k].w * (0.24 * (1.0 - c * c) - exp((c - 1.0) / uWide[k]));
  }
  return r;
}
// How much a press covers this point, from 0 to 1.
// A finger blocks the light where it presses.
float pressCover(vec3 d) {
  float s = 0.0;
  for (int k = 0; k < 3; k++) {
    if (k >= uNP) break;
    s += clamp(uPress[k].w / 0.13, 0.0, 1.0) * exp((dot(d, uPress[k].xyz) - 1.0) / (uWide[k] * 0.8));
  }
  return clamp(s, 0.0, 1.0);
}
float pressShade(vec3 d) { return 1.0 - 0.15 * pressCover(d); }

// One bubble: two texels per hole hold its sphere, then its height.
// q is the point's place from the bubble's centre, in half cells.
// A low bubble keeps a cap's curve over the net here,
// so a pressed bubble follows the dent and leaves the strands clear.
float bubbleAt(vec3 p, ivec2 t, float r, float B, vec2 q, out vec4 bb) {
  vec4 s = texelFetch(uCells, ivec2(t.x * 2, t.y), 0);
  float h = texelFetch(uCells, ivec2(t.x * 2 + 1, t.y), 0).y;
  bb = vec4(s.xyz, h);
  float top = mix(h * (1.06 - dot(q, q) / 0.8836), 10.0, smoothstep(0.5, 1.0, h / (0.94 * uHalf * B)));
  return smax(length(p - s.xyz) - s.w, r - B - top, uHalf * 0.076);
}

// Scene distance in the ball frame.
// mat is 0 for goo, 1 for net.
// bub: the nearest bubble's centre, then its height above the net.
// cell.x is the height above the net.
// cell.y is the arc to the nearest strand.
// cell.z is the safe step.
// cell.w is the net radius.
float scene(vec3 p, out float mat, out vec4 bub, out vec4 cell) {
  float r = length(p);
  vec3 d = p / r;
  int face;
  vec2 w = faceUV(d, face);
  float n = float(uN);
  vec2 g = (w * 0.5 + 0.5) * n;
  vec2 ci = clamp(floor(g), 0.0, n - 1.0);
  vec2 f = (g - ci) * 2.0 - 1.0;
  vec2 sg = vec2(f.x >= 0.0 ? 1.0 : -1.0, f.y >= 0.0 ? 1.0 : -1.0);
  float B = baseR(d);
  // This hole's bubble and its three nearest neighbours.
  ivec2 t0 = ivec2(int(ci.x) + face * uN, int(ci.y));
  ivec2 tx = cellTexel(face, ci + vec2(sg.x, 0.0), n), ty = cellTexel(face, ci + vec2(0.0, sg.y), n), tz = cellTexel(face, ci + sg, n);
  vec4 b0, bx, by, bz;
  float d0 = bubbleAt(p, t0, r, B, f, b0);
  float dx = bubbleAt(p, tx, r, B, f - vec2(2.0 * sg.x, 0.0), bx), dy = bubbleAt(p, ty, r, B, f - vec2(0.0, 2.0 * sg.y), by);
  // At a cube corner the diagonal is one of the side neighbours.
  bz = by;
  float dz = (tz == tx || tz == ty) ? 1e3 : bubbleAt(p, tz, r, B, f - 2.0 * sg, bz);
  // Arc lengths to the strands on each side of the hole.
  vec2 e = (1.0 - abs(f)) * uHalf * r;
  // Bubbles push the strands out a little.
  // The net then rides in the creases between bubbles.
  float lk = 0.35 * max(min(min(b0.w, bx.w), min(by.w, bz.w)), 0.0);
  float lx = mix(lk, 0.35 * max(min(b0.w, bx.w), 0.0), smoothstep(0.0, 0.6, 1.0 - abs(f.y)));
  float ly = mix(lk, 0.35 * max(min(b0.w, by.w), 0.0), smoothstep(0.0, 0.6, 1.0 - abs(f.x)));
  // A strand is a round cord, half sunk in the goo.
  // A knot sits at each corner.
  float rs = B - uBite + uStrand * 0.55;
  float sx = length(vec2(e.x, r - rs - lx)) - uStrand, sy = length(vec2(e.y, r - rs - ly)) - uStrand;
  float dNet = smin(min(sx, sy), length(vec3(e, r - rs - lk)) - uStrand * 1.6, uStrand * 0.8);
  // The goo sinks into a groove under each strand.
  float edge = min(e.x, e.y);
  float groove = 1.0 - smoothstep(0.0, uStrand * 3.2, edge);
  float dBase = (r - B + uBite * groove) * 0.8;
  // Neighbours merge into one mass of goo.
  // Each cord cuts a channel in the goo.
  // The blends scale with the hole size.
  // A fine mesh thus keeps its strands clear.
  float kb = uHalf * 0.38;
  float dBub = smin(smin(d0, dx, kb), smin(dy, dz, kb), kb);
  float dGoo = smax(smin(dBase, dBub, kb), uStrand * 0.3 - min(sx, sy), uStrand * 0.6);
  bub = b0;
  float near = d0;
  if (dx < near) { near = dx; bub = bx; }
  if (dy < near) { near = dy; bub = by; }
  if (dz < near) bub = bz;
  mat = dNet < dGoo ? 1.0 : 0.0;
  // Bubbles beyond the four reach a little past their own hole.
  cell = vec4(r - B, edge, (0.7 + min(abs(f.x), abs(f.y))) * uHalf * r, B);
  return min(dGoo, dNet);
}
float sdf(vec3 p) { float m; vec4 b, c; return scene(p, m, b, c); }
vec3 normalAt(vec3 p) {
  float e = uPix * 0.6;
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * sdf(p + k.xyy * e) + k.yyx * sdf(p + k.yyx * e) + k.yxy * sdf(p + k.yxy * e) + k.xxx * sdf(p + k.xxx * e));
}

// A soft rectangle of light, seen in direction r.
float softbox(vec3 r, vec3 dir, vec2 size) {
  float k = dot(r, dir);
  if (k <= 0.0) return 0.0;
  vec3 ax = normalize(cross(vec3(0.0, 1.0, 0.0), dir));
  vec3 ay = cross(dir, ax);
  vec2 s = abs(vec2(dot(r, ax), dot(r, ay)) / k) - size;
  float box = length(max(s, 0.0)) + min(max(s.x, s.y), 0.0);
  return smoothstep(0.05, -0.03, box);
}
// The studio, in the world frame.
// It holds a key softbox, a rim strip and a dim ceiling.
vec3 studio(vec3 r) {
  vec3 c = vec3(0.012, 0.012, 0.016) * (0.3 + 0.7 * smoothstep(-0.2, 0.9, r.y));
  c += vec3(1.0, 0.95, 0.88) * 60.0 * softbox(r, uKeyW, vec2(0.17, 0.12));
  c += vec3(0.85, 0.92, 1.0) * 18.0 * softbox(r, uRimW, vec2(0.05, 0.45));
  // A faint glow round the key gives every bubble a sheen.
  c += vec3(1.0, 0.95, 0.88) * 0.9 * pow(max(dot(r, uKeyW), 0.0), 6.0);
  return c;
}

// The goo colour at a point of the ball.
vec3 gooColour(vec3 d) {
  if (uKind != 2) return uGoo;
  // Rainbow: tie-dye bands wrap the ball.
  float s = dot(d, vec3(0.45, 0.78, 0.43)) * 1.1 + 0.2 * sin(d.x * 4.0 + d.y * 2.5) + 0.14 * sin(d.z * 5.0 - d.x * 3.0);
  float t = fract(s * 0.9 + 0.5) * 5.0;
  int i = int(t);
  return mix(uRing[i], uRing[(i + 1) % 5], smoothstep(0.2, 0.8, fract(t)));
}

// Gold flakes in the gel catch the key and the rim light.
vec3 flakes(vec3 d, vec3 n, vec3 v) {
  vec3 q = d * 34.0, iq = floor(q), h = hash33(iq);
  float dist = length(fract(q) - 0.5 - (h - 0.5) * 0.5);
  vec3 fn = normalize(hash33(iq + 17.0) - 0.5 + n * 1.1);
  float g = pow(clamp(dot(reflect(-uKey, fn), v), 0.0, 1.0), 20.0) * 14.0 + pow(clamp(dot(reflect(-uRim, fn), v), 0.0, 1.0), 20.0) * 6.0;
  // Each flake glints a little even away from the light.
  return uFlake * (g + 0.12 + 0.3 * h.y * h.y) * step(0.3, h.x) * smoothstep(0.24, 0.1, dist);
}

const vec3 KEY = vec3(1.0, 0.95, 0.88) * 1.25;
const vec3 RIMC = vec3(0.9, 0.95, 1.0);
// The gel's absorption per unit path, from its colour.
vec3 sig1(vec3 c) { return -log(clamp(c, 0.002, 0.999)); }

vec3 shadeGoo(vec3 p, vec3 n, vec3 v, vec4 cell, vec4 bub) {
  vec3 d = normalize(p);
  vec3 sig = sig1(gooColour(d));
  float NV = clamp(dot(n, v), 0.0, 1.0);
  // A bubble stretches thin as it grows.
  // The ball's body stays thick.
  float bubH = bub.w;
  float tall = smoothstep(0.01, 0.16, bubH);
  float up = clamp(cell.x / max(bubH, 0.012), 0.0, 1.0);
  float thin = tall * (0.4 + 0.6 * up);
  // The feet of tall bubbles and the strand grooves sit in shade.
  float crease = smoothstep(0.02, 0.16, bubH) * (1.0 - smoothstep(0.0, 0.75 * bubH, cell.x));
  float ao = (1.0 - 0.5 * crease) * (0.55 + 0.45 * smoothstep(0.0, uStrand * 3.0, cell.y));
  float shade = ao * pressShade(d);
  // Thick gel is deep and dark.
  // Thin, lit gel keeps a bright colour.
  vec3 deep = exp(-sig * 2.0), mid = exp(-sig), lit = exp(-sig * 0.85);
  float NL = dot(n, uKey);
  // Thick goo takes the light like a soft solid.
  // The light wraps far round the form.
  vec3 col = mix(deep, mid, 0.5 * thin) * (0.15 + 0.85 * clamp((NL + 0.8) / 1.8, 0.0, 1.0)) * KEY * (1.0 - 0.6 * thin);
  // Through a bubble's middle the eye meets the deep body behind it.
  col += mix(mid, deep, NV) * thin * 0.35 * KEY;
  // A bubble's thin walls glow.
  // They glow most on the side away from the light.
  float wall = smoothstep(0.95, 0.35, NV);
  col += lit * wall * (0.35 + 1.5 * smoothstep(0.35, -0.85, NL)) * thin * 0.9 * uGlowK * KEY;
  // The rim light shines through thin goo toward the eye.
  float back = pow(clamp(dot(v, -normalize(uRim + n * 0.45)), 0.0, 1.0), 2.0);
  col += lit * back * (0.2 + thin) * RIMC * 1.1 * uGlowK;
  // A grazing look crosses more gel.
  // The edges therefore go a little deeper.
  col *= mix(0.78, 1.0, smoothstep(0.0, 0.6, NV)) * shade;
  // Light seeps through the bubble walls, so the creases glow.
  col += lit * crease * 0.45 * uGlowK * KEY * pressShade(d);
  if (uKind == 1) col += flakes(d, n, v) * (0.4 + 0.6 * shade);
  // A wet skin mirrors the studio.
  vec3 R = reflect(-v, n) * uRot;
  float F = 0.04 + 0.96 * pow(1.0 - NV, 5.0);
  col += studio(R) * F * mix(0.25, 1.0, shade) * (1.0 - 0.5 * pressCover(d)) * uSpecK;
  return col;
}

vec3 shadeNet(vec3 p, vec3 n, vec3 v, vec4 cell, vec4 bub) {
  vec3 d = normalize(p);
  float bubH = bub.w;
  float NL = dot(n, uKey);
  // Strands between fat bubbles sit deep in shade.
  float occl = 1.0 - 0.55 * smoothstep(0.03, 0.2, bubH);
  vec3 col = uNetCol * (max((NL + 0.45) / 1.45, 0.0) * KEY + 0.06) * occl * pressShade(d);
  // The goo's light falls on the strands it presses round.
  col += exp(-sig1(gooColour(d)) * 0.9) * (0.08 + 0.3 * smoothstep(0.02, 0.2, bubH)) * uGlowK;
  vec3 R = reflect(-v, n) * uRot;
  float F = 0.04 + 0.96 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
  col += studio(R) * F * 0.3 * occl;
  return col;
}

vec3 background(vec2 px, float closest) {
  vec3 c = uBg * (0.75 + 0.6 * smoothstep(-0.7, 0.7, px.y / uRes.y));
  // The goo's light spills round the ball.
  return c + uHalo * 0.08 * exp(-max(closest - 1.0, 0.0) * 2.6);
}

void main() {
  vec2 px = gl_FragCoord.xy - uCentre;
  vec3 ro = uRot * vec3(0.0, 0.0, uCamD);
  vec3 rd = uRot * normalize(vec3(px / uFocal, -1.0));
  float bq = dot(ro, rd), cq = dot(ro, ro);
  vec3 col = background(px, sqrt(max(cq - bq * bq, 0.0)));
  float disc = bq * bq - cq + uBound * uBound;
  if (disc > 0.0) {
    float sq = sqrt(disc), t = -bq - sq, t1 = -bq + sq;
    float d = 1.0, mat = 0.0;
    vec4 bub, cell;
    bool hit = false;
    for (int i = 0; i < 120; i++) {
      if (i >= uSteps) break;
      vec3 p = ro + rd * t;
      d = scene(p, mat, bub, cell);
      if (d < uPix * 0.35) { hit = true; break; }
      // A step stays short of bubbles the scene did not look at.
      t += min(d, cell.z);
      if (t > t1 || length(p) < uInner) break;
    }
    if (!hit && d < uPix * 4.0) hit = true;
    if (hit) {
      vec3 p = ro + rd * t, n = normalAt(p), v = -rd;
      scene(p, mat, bub, cell);
      col = mat > 0.5 ? shadeNet(p, n, v, cell, bub) : shadeGoo(p, n, v, cell, bub);
    }
  }
  o = vec4(col, 1.0);
}