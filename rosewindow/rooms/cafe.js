// The café: a Paris street front, clear panes below and flowers in coloured glass above.
// Metres; y is up. The street front's inner face is z = 0; the room is z > 0.
// Mirrors hang on both side walls, on the planes x = +-MX.

/* ---------- the room: one distance field ---------- */
const SCENE = /* glsl */`
const float ZG = -0.12;                  // glass plane, inside the front
const vec3 WC = vec3(0.0, 2.35, 0.0);
const vec2 W2 = vec2(4.4, 2.2);          // half the glass map
const float WA = 10.0;                   // the window's lamp: its radius, squared
const float SNAP = 0.012;                // the glass's own depth
const float SIDE = 4.74, TOP = 5.25, BACK = 13.0;
const int MIRRORS = 3;
const float MX = 4.8;
const float PITCH = 2.6, MZ = 1.95;      // the mirrors: one each 2.6 m, and the first one's middle
const vec2 COL = vec2(2.6, 5.4);         // the iron columns

float sdBox2(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
// The window's outline: a wide front with round upper corners. Metres outside its edge.
float glassEdge(vec2 xy) {
  vec2 q = vec2(abs(xy.x), xy.y - 2.35), b = vec2(4.2, 2.05);
  float r = q.y > 0.0 ? 1.1 : 0.03;
  vec2 d = abs(q) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
// The mirrors' outline, along one wall. z repeats.
float mirrorEdge(vec2 zy) {
  float k = clamp(floor((zy.x - MZ) / PITCH + 0.5), 0.0, 3.0);
  vec2 q = vec2(zy.x - MZ - k * PITCH, zy.y - 2.3), b = vec2(0.98, 1.1);
  float r = q.y > 0.0 ? 0.5 : 0.03;
  vec2 d = abs(q) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
bool mirrorAt(vec3 p) { return abs(p.x) > MX - 0.012 && mirrorEdge(p.zy) < 0.0; }
// A point past a mirror is the image of one in the room. Returns the side: 1, or -1 for an image.
float fold(inout vec3 p) {
  float k = floor((p.x + MX) / (2.0 * MX));
  bool odd = mod(k, 2.0) > 0.5;
  p.x = odd ? 2.0 * MX * k - p.x : p.x - 2.0 * MX * k;
  return odd ? -1.0 : 1.0;
}
// The timber front: posts, a transom, low panels and a double door.
float sdFront(vec3 p) {
  float ax = abs(p.x), z = p.z + 0.05;
  float post = min(abs(ax - 0.95), abs(ax - 2.6)) - 0.05;
  float bars = min(post, abs(p.y - 2.36) - 0.045);
  // The panels under the side panes, and the door's kick plate.
  float low = ax > 0.95 ? p.y - 0.72 : p.y - 0.5;
  float d = max(min(bars, low), abs(z) - 0.09);
  // The door: a leaf each side of the middle.
  vec2 leaf = vec2(ax - 0.475, p.y - 1.4);
  float door = max(abs(sdBox2(leaf, vec2(0.415, 0.94))) - 0.055, abs(z + 0.01) - 0.045);
  float pull = max(length(vec2(ax - 0.09, z - 0.09)) - 0.013, abs(p.y - 1.25) - 0.24);
  d = min(d, min(door, pull));
  // A bevel round each low panel.
  vec2 pan = vec2(ax > 2.6 ? ax - 3.4 : ax - 1.775, p.y - 0.36);
  float bead = length(vec2(abs(sdBox2(pan, vec2(0.62, 0.2))), z - 0.09)) - 0.016;
  return min(d, max(bead, 0.95 - ax));
}
float sdEnd(vec3 p) {
  float hole = max(glassEdge(p.xy) , ZG - p.z);
  float wall = max(p.z, -hole);
  // An architrave round the opening.
  float trim = sdBox2(vec2(glassEdge(p.xy) - 0.09, p.z - 0.02), vec2(0.075, 0.03)) - 0.012;
  return min(min(wall, trim), sdFront(p));
}
// One side wall: panels, pilasters, mirrors and a cornice.
float sdSide(vec3 p) {
  float ax = abs(p.x), m = mirrorEdge(p.zy);
  float d = min(MX - ax, max(SIDE - ax, -m));
  // The gilt frame: a round moulding on a flat one.
  d = min(d, sdBox2(vec2(m - 0.045, ax - SIDE), vec2(0.045, 0.035)) - 0.006);
  d = min(d, length(vec2(m - 0.05, ax - 4.695)) - 0.022);
  // The panelling, to the height of a chair's back.
  float u = p.z - MZ - PITCH * clamp(floor((p.z - MZ) / PITCH + 0.5), -1.0, 4.0);
  float inset = 0.02 * smoothstep(0.012, -0.012, sdBox2(vec2(abs(u) - 0.55, p.y - 0.6), vec2(0.42, 0.3)));
  d = min(d, max(p.y - 1.02, SIDE - 0.05 + inset - ax) * 0.8);
  d = min(d, sdBox2(vec2(ax - 4.68, p.y - 1.04), vec2(0.05, 0.02)) - 0.012);
  d = min(d, max(p.y - 0.16, 4.66 - ax));
  // The pilasters stand between the mirrors.
  float pz = abs(abs(u) - 0.5 * PITCH);
  d = min(d, max(sdBox2(vec2(pz, ax - SIDE), vec2(0.13, 0.05)) - 0.006, abs(p.y - 2.3) - 1.3));
  d = min(d, sdBox2(vec2(max(pz - 0.13, 0.0), ax - SIDE), vec2(0.03, 0.09)) + max(0.0, abs(p.y - 3.62) - 0.07));
  return d;
}
float sdColumn(vec3 p) {
  vec2 q = vec2(abs(p.x) - COL.x, p.z - COL.y);
  float r = length(q);
  if (r > 0.7) return r - 0.45;
  // Shallow flutes on the lower third.
  float a = atan(q.y, q.x);
  float d = r - 0.058 - 0.014 * smoothstep(1.3, 1.24, p.y) - 0.003 * cos(a * 12.0) * step(p.y, 1.2);
  d = min(d, length(vec2(max(r - 0.068, 0.0), p.y - 1.28)) - 0.024);
  // The base: two rings on a low drum.
  d = min(d, length(vec2(max(r - 0.075, 0.0), p.y - 0.27)) - 0.026);
  d = min(d, length(vec2(max(r - 0.1, 0.0), p.y - 0.17)) - 0.036);
  d = min(d, max(r - 0.15, p.y - 0.13));
  // The capital: two rows of leaves that curl out under a small slab.
  float low = smoothstep(4.02, 4.2, p.y), high = smoothstep(4.2, 4.42, p.y);
  float bell = p.y < 4.2 ? 0.06 + 0.05 * low * low * (1.0 + 0.5 * cos(a * 8.0)) : 0.07 + 0.12 * high * high * (1.0 + 0.35 * cos(a * 8.0 + 3.14));
  d = min(d, max(r - bell, abs(p.y - 4.22) - 0.22) * 0.6);
  d = min(d, length(vec2(max(r - 0.062, 0.0), p.y - 3.98)) - 0.022);
  return min(d, max(max(abs(q.x), abs(q.y)) - 0.19, abs(p.y - 4.47) - 0.035) - 0.008);
}
// The ceiling: plaster coffers between beams, with a cornice round the room.
float sdCeiling(vec3 p) {
  float ax = abs(p.x);
  float beam = max(abs(ax - COL.x) - 0.12, max(4.5 - p.y, 0.3 - p.z));
  vec2 g = vec2(abs(p.x - 1.3 * floor(p.x / 1.3 + 0.5)), abs(p.z - 0.2 - 1.3 * floor((p.z - 0.2) / 1.3 + 0.5)));
  float cof = 0.65 - max(g.x, g.y);
  float rib = max(cof - 0.07, 5.12 - p.y);
  float bead = length(vec2(cof - 0.15, p.y - TOP)) - 0.035;
  float d = min(TOP - p.y, min(beam, min(rib, bead)));
  float wall = min(SIDE - ax, min(p.z, BACK - p.z));
  d = min(d, sdBox2(vec2(wall, p.y - 4.8), vec2(0.1, 0.05)) - 0.02);
  d = min(d, sdBox2(vec2(wall, p.y - 4.97), vec2(0.17, 0.07)) - 0.03);
  return min(d, sdBox2(vec2(SIDE - ax, p.y - 3.78), vec2(0.035, 0.03)) - 0.01);
}
float mapRoom(vec3 p) {
  float d = min(p.y, BACK - p.z);
  d = min(d, min(sdEnd(p), sdSide(p)));
  return min(d, min(sdColumn(p), sdCeiling(p)));
}
float map(vec3 p) { return mapRoom(p); }
`;

/* ---------- the glass, baked once ---------- */
// rgb: linear transmission. a: lead and glazing bars show through the frame's own depth, so it stays 0.
const GLASS = /* glsl */`
${SCENE}
const vec3 CLEAR = vec3(0.64, 0.68, 0.65), CREAM = vec3(0.7, 0.42, 0.11), AMBER = vec3(0.74, 0.28, 0.025);
const vec3 ROSE = vec3(0.68, 0.09, 0.15), RUBY = vec3(0.44, 0.012, 0.022), VIOLET = vec3(0.24, 0.045, 0.4);
const vec3 LEAF = vec3(0.045, 0.24, 0.035), OLIVE = vec3(0.2, 0.34, 0.03), AQUA = vec3(0.075, 0.27, 0.22), BLUE = vec3(0.04, 0.115, 0.33);
const vec3 LILAC = vec3(0.42, 0.16, 0.62);
const float SILL = 2.4;       // the foot of the coloured panels

float stemAt(float u0, float v, float s) { return u0 * (0.35 + 0.65 * smoothstep(0.0, 0.8, v)) + 0.09 * sin(v * 4.2) * s; }
// A leaf: two arcs that meet in a point. Returns the distance over its half width.
float leafAt(vec2 p, vec2 at, float turn, float len) {
  p -= at;
  float c = cos(turn), s = sin(turn);
  p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
  float x = p.x / len;
  if (x < 0.0 || x > 1.0) return 9.0;
  return abs(p.y - 0.18 * len * sin(x * 3.1)) / (0.2 * len * sin(3.14159 * pow(x, 0.8)) + 1e-4);
}
// A poppy: five broad petals in front of five more, with a ruffled edge.
// Returns x: 0 outside, 1 back petal, 2 front petal, 3 its base, 4 heart; y: the petal's number.
vec2 poppyAt(vec2 p, float R, float turn) {
  float r = length(p) / R, a = atan(p.y, p.x) + turn;
  if (r < 0.15) return vec2(4.0, 0.0);
  for (int i = 0; i < 2; i++) {
    float b = a + float(i) * 0.62832, k = floor(b / 1.256637 + 0.5), da = b - k * 1.256637;
    float edge = (i == 0 ? 0.86 : 1.0) * (0.62 + 0.38 * sqrt(max(cos(da * 2.3), 0.0))) + 0.022 * sin(b * 15.0);
    if (r < edge) return vec2(i > 0 ? 1.0 : r < 0.36 + 0.1 * cos(da * 5.0) ? 3.0 : 2.0, k + (da > 0.0 ? 0.5 : 0.0));
  }
  return vec2(0.0);
}
// An iris: three petals that stand and three that fall, each a pointed leaf.
vec2 irisAt(vec2 p, float R) {
  if (length(p) < 0.09 * R) return vec2(4.0, 0.0);
  float side = p.x < 0.0 ? -1.0 : 1.0;
  vec2 q = vec2(abs(p.x), p.y);
  float fall = leafAt(q, vec2(0.0), -0.5, R * 1.05) * 0.62, drop = abs(q.x) / (0.24 * R * sin(3.14 * clamp(-q.y / (0.95 * R), 0.0, 1.0)) + 1e-4);
  float up = q.x / (0.27 * R * sin(3.14 * pow(clamp(q.y / R, 0.0, 1.0), 0.75)) + 1e-4), wing = leafAt(q, vec2(0.0), 0.55, R * 0.9) * 0.7;
  if (up < 1.0) return vec2(up < 0.3 ? 3.0 : 2.0, 0.0);
  if (drop < 1.0) return vec2(drop < 0.3 ? 4.0 : 1.0, 5.0);
  if (fall < 1.0) return vec2(fall < 0.25 ? 3.0 : 1.0, 1.0 + side);
  if (wing < 1.0) return vec2(2.0, 3.0 + side);
  return vec2(0.0);
}
// x: 1 glass, 0 lead. y: a colour. z: a seed for the piece.
vec3 region(vec2 q) {
  float ax = abs(q.x), sx = q.x < 0.0 ? -1.0 : 1.0;
  float bay = ax < 0.95 ? 0.0 : ax < 2.6 ? 1.0 : 2.0;
  float mid = bay < 0.5 ? 0.0 : bay < 1.5 ? 1.775 : 3.4, hw = bay < 0.5 ? 0.9 : bay < 1.5 ? 0.775 : 0.75;
  float u = bay < 0.5 ? q.x : (ax - mid) * sx, v = q.y - SILL;
  // The timber hides this glass; the reflections still need its shape.
  if (sdFront(vec3(q, -0.05)) < 0.0) return vec3(0.0);
  if (v < 0.0) return vec3(1.0, 0.0, 1.0);
  // A border of small squares follows the panel and the round corner.
  float rim = min(min(hw - abs(u), v), -glassEdge(q) - 0.02);
  if (rim < 0.0) return vec3(0.0);
  if (rim < 0.06) {
    float along = abs(hw - abs(u) - rim) < 1e-4 ? v : u;
    float k = floor(along / 0.09);
    return vec3(1.0, mod(k, 3.0) < 1.0 ? 2.0 : mod(k, 3.0) < 2.0 ? 7.0 : 4.0, 300.0 + k);
  }
  // Poppies in the door and the outer bays; irises between them.
  bool iris = bay > 0.5 && bay < 1.5;
  // Three flowers: the middle one stands before a halo.
  vec2 heart = vec2(0.0, 1.16);
  for (int i = 1; i >= -1; i--) {
    float s = float(i);
    vec2 at = i == 0 ? heart : vec2(s * 0.45, s * sx > 0.0 ? 0.68 : 0.5), d = vec2(u, v) - at;
    float R = i == 0 ? 0.33 : 0.2;
    vec2 f = iris ? irisAt(d, R * 1.12) : poppyAt(d, R, 1.3 + s * 0.4);
    if (f.x > 0.5) {
      float c = f.x > 3.5 ? 2.0 : iris ? (f.x > 2.5 ? 1.0 : f.x > 1.5 ? 10.0 : 5.0) : (f.x > 2.5 ? 2.0 : f.x > 1.5 ? 3.0 : 4.0);
      return vec3(1.0, c, 20.0 + 40.0 * f.x + f.y + 9.0 * s + 100.0 * bay);
    }
  }
  for (int i = -1; i <= 1; i++) {
    float s = float(i), top = i == 0 ? 1.1 : s * sx > 0.0 ? 0.62 : 0.44, bend = i == 0 ? sx * 1.5 : s * 1.3;
    float x = stemAt(s * 0.45, v / top * 0.8, bend);
    if (v < top && abs(u - x) < 0.012) return vec3(1.0, 6.0, 400.0 + s);
    for (int j = 0; j < 3; j++) {
      float h = (0.08 + 0.2 * float(j)) * (i == 0 ? 1.5 : 0.8), side = (j == 1) == (i > 0) ? 1.0 : -1.0;
      vec2 foot = vec2(stemAt(s * 0.45, h / top * 0.8, bend), h);
      vec2 w = vec2((u - foot.x) * side, v - foot.y);
      // The leaves are long blades that bend over.
      float len = (i == 0 ? 0.46 : 0.32) * (1.0 - 0.13 * float(j)), l = leafAt(w, vec2(0.0), iris ? 0.95 : 0.6, len) * (iris ? 1.6 : 1.15);
      if (l < 1.0) return vec3(1.0, l < 0.42 ? 7.0 : 6.0, 420.0 + 10.0 * s + 3.0 * float(j) + step(0.42, l));
    }
  }
  float ring = length(vec2(u, v) - heart);
  if (ring < 0.5) return vec3(1.0, 1.0, 500.0);
  if (ring < 0.565) {
    float k = floor((atan(v - heart.y, u) + 3.1416) / 6.28318 * 28.0);
    return vec3(1.0, mod(k, 2.0) < 1.0 ? 8.0 : 2.0, 520.0 + k);
  }
  return vec3(1.0, v > 0.75 + 0.16 * sin(u * 5.0) ? 9.0 : 8.0, 560.0);
}
vec3 colourOf(float id) {
  if (id < 0.5) return CLEAR;
  if (id < 1.5) return CREAM;
  if (id < 2.5) return AMBER;
  if (id < 3.5) return ROSE;
  if (id < 4.5) return RUBY;
  if (id < 5.5) return VIOLET;
  if (id < 6.5) return LEAF;
  if (id < 7.5) return OLIVE;
  if (id < 8.5) return AQUA;
  if (id < 9.5) return BLUE;
  return LILAC;
}
// The ground: a net of cut glass, about 14 cm a piece.
vec3 pieces(vec2 p) {
  vec2 g = p / vec2(0.15, 0.13), i = floor(g), f = fract(g);
  float d1 = 9.0, d2 = 9.0; vec2 best = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(x, y), h = hash2(i + c);
    float d = length(c + h * 0.8 + 0.1 - f);
    if (d < d1) { d2 = d1; d1 = d; best = i + c; } else if (d < d2) d2 = d;
  }
  return vec3(best, (d2 - d1) * 0.14);
}
void main() {
  vec2 q = WC.xy + (vUv * 2.0 - 1.0) * W2;
  vec3 R = region(q);
  if (R.x < 0.5) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  // Lead where the piece changes.
  float e = 0.0042, lead = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o4 = vec2(i == 0 ? e : i == 1 ? -e : 0.0, i == 2 ? e : i == 3 ? -e : 0.0);
    vec3 Q = region(q + o4);
    lead = max(lead, step(0.5, abs(Q.y - R.y) + abs(Q.z - R.z) + abs(Q.x - R.x) * 9.0));
  }
  vec3 c = colourOf(R.y);
  if (R.y > 0.5) {
    vec3 pc = pieces(q);
    bool ground = R.z > 499.0 && (R.z < 501.0 || R.z > 559.0);
    float h = hash1(ground ? pc.xy : vec2(R.z, R.y));
    c *= 0.7 + 0.5 * h;
    // Opal streaks run through each sheet.
    c *= 0.88 + 0.12 * sin(q.x * 60.0 + 9.0 * sin(q.y * 14.0 + h * 6.0));
    if (ground) lead = max(lead, 1.0 - smoothstep(0.003, 0.006, pc.z));
  }
  o = vec4(c * (1.0 - lead), 0.0);
}`;

/* ---------- the colours of the room ---------- */
const SURFACE = /* glsl */`
void surface(vec3 p, vec3 n, float t, out vec3 alb) {
  float ax = abs(p.x), m = mirrorEdge(p.zy), tone = nz(p * 0.6);
  vec2 col = vec2(ax - COL.x, p.z - COL.y);
  // A pixel's length on the floor, seen at a slant.
  float foot = t * t * 0.0007;
  if (p.y < 0.01) {
    // Cement tiles: cream octagons, small black diamonds, a red border.
    float edge = min(4.66 - ax, p.z);
    vec2 g = p.xz / 0.24, c = floor(g), f = abs(fract(g) - 0.5);
    float far = smoothstep(0.02, 0.12, foot);
    float dia = 1.0 - smoothstep(-0.02, 0.02, (1.0 - f.x - f.y) - 0.24);
    float grout = 1.0 - smoothstep(0.008, 0.02, min(0.5 - max(f.x, f.y), abs((1.0 - f.x - f.y) - 0.24)));
    vec3 cream = vec3(0.56, 0.5, 0.4) * (0.86 + 0.24 * hash1(c));
    alb = mix(cream, vec3(0.05, 0.05, 0.055), mix(dia, 0.115, far));
    alb = mix(alb, vec3(0.3, 0.28, 0.25), grout * (1.0 - far) * 0.7);
    if (edge < 0.48) alb = edge < 0.04 || abs(edge - 0.44) < 0.04 ? vec3(0.06, 0.055, 0.055) : vec3(0.36, 0.1, 0.07) * (0.85 + 0.3 * hash1(floor(p.xz / 0.12)));
    alb *= 0.84 + 0.32 * tone;
  } else if (p.z < 0.14 && p.y < 4.5 && (glassEdge(p.xy) < 0.19)) {
    // The front: varnished mahogany, with brass pulls.
    float grain = nz(p * vec3(9.0, 0.7, 9.0)) * 0.6 + nz(p * vec3(24.0, 2.0, 24.0)) * 0.4;
    alb = mix(vec3(0.13, 0.045, 0.02), vec3(0.32, 0.13, 0.055), grain);
    if (p.z > 0.012 && ax < 0.12 && abs(p.y - 1.25) < 0.26) alb = vec3(0.75, 0.5, 0.18);
  } else if (length(col) < 0.3 && p.y < 4.52) {
    // The columns: dark green iron, gilt rings and capitals.
    alb = vec3(0.035, 0.085, 0.06);
    if (abs(p.y - 1.28) < 0.035 || abs(p.y - 3.98) < 0.03 || (p.y > 4.02 && p.y < 4.43)) alb = vec3(0.62, 0.42, 0.15) * (0.8 + 0.3 * tone);
  } else if (ax > 4.6 && m > -0.01 && m < 0.105 && p.y > 1.1) {
    alb = vec3(0.66, 0.45, 0.16) * (0.75 + 0.4 * tone);
  } else if (ax > 4.6 && p.y < 1.08) {
    float grain = nz(p * vec3(9.0, 0.7, 9.0)) * 0.6 + nz(p * vec3(24.0, 2.0, 24.0)) * 0.4;
    alb = mix(vec3(0.13, 0.045, 0.02), vec3(0.3, 0.12, 0.05), grain);
  } else {
    // Plaster: cream that years of smoke have browned, most of all up high.
    alb = mix(vec3(0.66, 0.56, 0.4), vec3(0.56, 0.43, 0.26), smoothstep(3.2, 5.2, p.y));
    alb *= 0.86 + 0.28 * tone;
  }
  alb *= 0.93 + 0.14 * nz(p * 5.0);
}
`;

const GI = /* glsl */`
vec3 giAlbedo(vec3 p, vec3 n) {
  if (p.y < 0.03) return vec3(0.46, 0.41, 0.33);
  if (abs(p.x) > 4.6 && p.y < 1.08) return vec3(0.21, 0.08, 0.035);
  if (abs(p.x) > MX - 0.03) return vec3(0.62);
  return mix(vec3(0.62, 0.52, 0.37), vec3(0.52, 0.4, 0.25), smoothstep(3.2, 4.9, p.y));
}
`;

/* ---------- the lit view ---------- */
const LOOK = /* glsl */`
const vec3 FRAME = vec3(0.09, 0.04, 0.02);
float fillAt(vec3 p) { return 1.0; }
// The tiles shine: a soft picture of the front. x: strength; y: blur, as a mip; z: how uneven.
vec3 polish(vec3 p) { return vec3(0.35 + 0.6 * texture(uNoise, p * 0.4).r, 4.0, 0.012); }
// Clear panes let the sun straight through; coloured panes glow with it.
float scatter(vec3 glass) { return mix(0.6, 0.03, smoothstep(0.42, 0.56, min(glass.r, min(glass.g, glass.b)))); }
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// The street behind the clear panes: pale stone houses, tall windows, iron balconies, a kerb.
// Coloured glass scatters it to one soft light.
vec3 beyond(vec2 xy, vec3 rd, vec3 glass) {
  float clear = smoothstep(0.42, 0.56, min(glass.r, min(glass.g, glass.b)));
  if (clear <= 0.0) return uSky;
  float k = 13.0 / max(-rd.z, 0.05);
  vec2 q = xy + rd.xy * k;
  vec3 stone = vec3(0.6, 0.56, 0.48);
  float b = 0.05;
  vec3 c, lit = vec3(0.0);
  if (q.y < 0.12) {
    // The road and the far kerb, by its true distance.
    float z = (xy.y + 0.05) / max(-rd.y, 1e-3) * -rd.z;
    c = z > 11.0 ? vec3(0.42, 0.41, 0.4) : mix(vec3(0.24, 0.245, 0.26), vec3(0.42, 0.41, 0.4), 1.0 - smoothstep(2.8, 3.0, z));
  } else {
    float house = floor(q.x / 11.0 + 0.3);
    stone *= 0.86 + 0.24 * h2(vec2(house, 3.0));
    vec2 w = vec2(mod(q.x, 2.2) - 1.1, q.y < 4.2 ? q.y - 1.7 : mod(q.y - 4.2, 3.3) - 1.55);
    vec2 cell = vec2(floor(q.x / 2.2), floor((q.y - 0.9) / 3.3));
    c = stone;
    if (q.y < 4.2) {
      // Shops: a painted front, a sign, big panes, and a lit room behind some.
      float n = floor(q.x / 5.2), x = mod(q.x, 5.2) - 2.6, id = h2(vec2(n, 9.0));
      vec3 paint = id < 0.35 ? vec3(0.05, 0.12, 0.09) : id < 0.7 ? vec3(0.19, 0.04, 0.035) : vec3(0.05, 0.075, 0.16);
      float front = smoothstep(b, -b, abs(x) - 2.2) * smoothstep(b, -b, q.y - 3.75);
      c = mix(stone * 0.85, paint * (0.8 + 0.5 * smoothstep(3.0, 3.1, q.y)), front);
      // Pale letters on the sign, too soft to read.
      c = mix(c, vec3(0.62, 0.5, 0.26), 0.55 * smoothstep(0.1, 0.0, abs(q.y - 3.4) - 0.1) * smoothstep(b, -b, abs(x) - 1.2) * smoothstep(0.35, 0.65, h2(vec2(floor(x * 5.0), n))));
      float pane = smoothstep(b, -b, max(max(abs(q.y - 1.75) - 1.1, abs(abs(x) - 1.25) - 0.72), 0.0) - 0.01) + smoothstep(b, -b, max(abs(q.y - 1.5) - 1.3, abs(x) - 0.38));
      vec3 inside = mix(vec3(0.07, 0.08, 0.09), vec3(0.34, 0.24, 0.12), step(0.45, h2(vec2(n, 2.0))) * smoothstep(0.4, 2.4, q.y));
      // The panes show the bright sky over this side of the street.
      inside += vec3(0.1, 0.115, 0.13) * smoothstep(0.35, 0.0, abs(fract(q.x * 0.19 + q.y * 0.16 + id) - 0.5) - 0.06);
      c = mix(c, inside, clamp(pane, 0.0, 1.0) * front);
      lit = vec3(0.5, 0.25, 0.08) * clamp(pane, 0.0, 1.0) * front * (0.35 + 0.65 * step(0.45, h2(vec2(n, 2.0)))) * smoothstep(-0.5, 2.6, q.y);
      float aw = smoothstep(b, -b, abs(q.y - 2.75) - 0.3) * smoothstep(b, -b, abs(x) - 2.3) * step(0.5, h2(vec2(n, 5.0)));
      c = mix(c, mix(vec3(0.7, 0.64, 0.5), id < 0.35 ? vec3(0.1, 0.24, 0.16) : vec3(0.45, 0.09, 0.07), smoothstep(-0.25, 0.25, sin(q.x * 9.0))), aw);
    } else {
      float win = smoothstep(b, -b, max(abs(w.x) - 0.52, abs(w.y) - 1.05));
      vec3 pane = mix(vec3(0.1, 0.12, 0.15), vec3(0.3, 0.34, 0.38), h2(cell));
      c = mix(c, pane, win);
      // Shutters, and an iron rail before each window.
      c = mix(c, vec3(0.44, 0.46, 0.46), smoothstep(b, -b, max(abs(abs(w.x) - 0.76) - 0.2, abs(w.y) - 1.05)) * step(0.4, h2(cell + 7.0)));
      c = mix(c, vec3(0.06), smoothstep(b, -b, max(abs(w.y + 0.85) - 0.3, abs(w.x) - 0.7)) * 0.6);
    }
  }
  // Plane trees on the near kerb: mottled trunks, and an iron lamp post.
  vec2 near = xy + rd.xy * (4.6 / max(-rd.z, 0.05));
  float tree = floor(near.x / 5.6 + 0.5), tx = near.x - tree * 5.6 - 0.9 + 0.12 * sin(near.y * 0.7 + tree * 2.0);
  float bark = texture(uNoise, vec3(near * vec2(0.55, 0.3), 0.6)).r;
  // Lights come on across the street as the sky fades.
  float l = dot(uSky, vec3(0.3, 0.5, 0.2)), dusk = 1.0 - smoothstep(0.12, 0.7, l);
  vec3 trunk = mix(vec3(0.17, 0.155, 0.12), vec3(0.42, 0.4, 0.29), smoothstep(0.45, 0.6, bark)) * (1.0 - 0.5 * smoothstep(-0.2, 0.2, tx));
  float cover = smoothstep(0.03, -0.03, abs(tx) - 0.17 - 0.12 * exp(-max(near.y, 0.0) * 4.0)) * step(-0.02, near.y);
  c = mix(c, trunk, cover);
  lit *= 1.0 - cover;
  float px = near.x + 1.1;
  c = mix(c, vec3(0.045, 0.07, 0.055), smoothstep(0.015, -0.015, abs(px) - (near.y < 0.75 ? 0.1 : 0.045)) * step(-0.02, near.y));
  // The street lies in shade: the sky lights it, a little warmer than the sky itself.
  return mix(uSky * 0.75, mix(uSky, vec3(1.04, 1.0, 0.92) * l, 0.75) * c * 1.15 + lit * dusk * 0.55, clear);
}
`;

const LAMP = /* glsl */`
float lampSelf(vec3 p, float t) { return -1.0; }
`;

export default {
  id: 'cafe', label: 'Parisian café', place: 'room',
  about: 'Inside an old Paris café, the street front glows: poppies and irises in coloured glass over clear panes, with the shops across the street behind them. Sunlight lays the flowers on a tiled floor, and gilt mirrors on both walls show the room again. Drag across the room, or use the Sun slider or the arrow keys, to move the sun through the day. Tap to stir the dust. Press Space to run the day on to dusk.',
  scene: SCENE, glass: GLASS, surface: SURFACE, gi: GI, look: LOOK, lamp: LAMP,
  air: /* glsl */`
float airAt(vec3 p) { return 1.0; }
const vec3 AIR0 = vec3(-4.6, 0.1, 0.1), AIR = vec3(9.2, 4.6, 9.0);
`,
  shadow: 0.05,
  glassSize: [2048, 1024], lightSize: [1024, 512], glassWidth: 2 * 4.4,
  probes: { lo: [-4.4, 0.35, 0.35], hi: [4.4, 4.2, 12.5], count: [9, 6, 13] },
  lamps: [],
  views: [
    // A standing guest at the back of the room, a little left of the middle.
    { id: 'room', label: 'Room', pos: [-1.1, 1.65, 10.4], at: [0.3, 2.15, 0], tan: 0.46, minX: 0.3, tall: { pos: [0, 1.65, 11.6], at: [0, 2.35, 0] } },
  ],
  light: { fill: [0.45, 0.42, 0.38], win: 0.13, sun: 0.9, sky: 1, amb: 0.6, dens: 0.02, expo: 0.95, motes: 0.2 },
  eggs: false,
};
