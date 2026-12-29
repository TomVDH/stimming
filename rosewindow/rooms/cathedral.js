// The cathedral: a Gothic nave in pale limestone, under a rose of blue and ruby glass.
// Metres; y is up. The end wall's inner face is z = 0; the nave is z > 0.
import { VIEWS } from '../views.js';
import { SCONCES, flameAt } from '../candles.js';

/* ---------- the nave: one distance field ---------- */
const SCENE = /* glsl */`
const float PX = 6.5;       // arcade line, off the axis
const float BAY = 6.5;
const float ZG = -0.55;     // glass plane, inside the wall
const float RW = 4.5;       // window radius
const float WA = RW * RW;   // the window's lamp: its radius, squared
const vec2 W2 = vec2(4.59); // half the glass map
const float SPL = 0.45;     // inner splay at the wall face
const float SNAP = 0.3;     // the glass's own depth
const float YS = 8.5;       // arch springing
const vec3 WC = vec3(0.0, 11.2, 0.0);

float sdOct(vec2 p, float r) { p = abs(p); return max(max(p.x, p.y), (p.x + p.y) * 0.7071) - r; }

// A round pier with four shafts, a moulded base and a capital.
float sdPier(vec3 p) {
  float rr = length(p.xz);
  vec2 a = abs(p.xz);
  float sh = min(rr - 0.62, min(length(a - vec2(0.66, 0.0)), length(a - vec2(0.0, 0.66))) - 0.19);
  sh = max(sh, abs(p.y - 4.2) - 3.6);
  float base = length(vec2(max(rr - 0.8, 0.0), p.y - 0.47)) - 0.17;
  float plinth = max(sdOct(p.xz, 1.04), p.y - 0.3);
  float cap = max(rr - 0.76 - 0.42 * smoothstep(7.7, 8.3, p.y), abs(p.y - 8.0) - 0.32);
  float aba = max(sdOct(p.xz, 1.18), abs(p.y - 8.42) - 0.12);
  return min(min(sh, base), min(plinth, min(cap, aba)));
}
// The arcade wall over the piers, with pointed arches and a string course.
float sdArcade(vec3 p) {
  float ax = abs(p.x - PX);
  float d = min(ax - 0.45, max(ax - 0.58, abs(p.y - 14.15) - 0.13));
  d = max(d, YS - 0.2 - p.y);
  float u = abs(p.z - 3.25 - BAY * floor((p.z - 3.25) / BAY + 0.5));
  float hs = BAY * 0.5 - 0.62, v = p.y - YS;
  float open = v > 0.0 ? length(vec2(u + hs, v)) - 2.0 * hs : u - hs;
  return max(d, -open);
}
// The end wall, with the window's splayed opening down to the glass.
float sdWall(vec3 p) {
  float rr = length(p.xy - WC.xy);
  float hole = max(rr - RW - SPL * clamp((p.z - ZG) / -ZG, 0.0, 1.0), ZG - p.z);
  return max(p.z, -hole);
}
// The pews: two blocks of oak benches that face the rose.
// The floor before them stays open: from the gallery, the noon patch shows whole.
const vec2 PEWX = vec2(3.1, 1.92);      // a bench's middle, and half its length
const vec3 PEWZ = vec3(13.0, 1.0, 10.0); // the first row, the pitch, the last row's number
float sdBox2(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
// One bench at the origin; the sitter looks down -z.
float sdPew(vec3 p) {
  float ax = abs(p.x);
  // The end panel sweeps up from the seat to the back.
  float side = max(sdBox2(p.zy - vec2(0.04, 0.5), vec2(0.3, 0.52)), 0.44 - length(p.zy - vec2(-0.27, 1.03)));
  float foot = sdBox2(p.zy - vec2(0.0, 0.2), vec2(0.2, 0.2));
  float ends = min(max(side, abs(ax - PEWX.y) - 0.035), max(foot, ax - 0.03));
  // The back leans; its rail and the book ledge run the full length.
  float lean = p.z - 0.2 - (p.y - 0.44) * 0.16;
  float back = sdBox2(vec2(lean, p.y - 0.66), vec2(0.014, 0.26));
  float rail = sdBox2(vec2(lean, p.y - 0.93), vec2(0.024, 0.026)) - 0.008;
  float ledge = sdBox2(vec2(lean - 0.07, p.y - 0.74), vec2(0.06, 0.01));
  float seat = sdBox2(p.zy - vec2(-0.01, 0.44), vec2(0.21, 0.016)) - 0.006;
  float run = max(min(min(back, rail), min(ledge, seat)), ax - PEWX.y);
  return min(ends, run);
}
float sdPews(vec3 p) {
  vec3 q = vec3(abs(p.x) - PEWX.x, p.y, p.z - PEWZ.x);
  // A box round the whole block saves the detail for the rays that come near.
  float mid = PEWZ.y * PEWZ.z * 0.5;
  vec3 b = abs(q - vec3(0.0, 0.5, mid)) - vec3(PEWX.y + 0.1, 0.6, mid + 0.45);
  float far = max(b.x, max(b.y, b.z));
  if (far > 0.4) return far;
  q.z -= PEWZ.y * clamp(floor(q.z / PEWZ.y + 0.5), 0.0, PEWZ.z);
  // The next row stands at least this far away; a longer step misses its thin back.
  return min(sdPew(q), max(0.66 - abs(q.z), 0.16));
}
// The sconces: iron, three candles each, on the nave side of every pier.
// The pier in the end wall has none.
const float SCY = 2.65;                 // the crossbar's height
const float SCG = 0.22;                 // the gap between two candles
// Sconce space. x: out from the shaft's face; y: up from the crossbar; z: along the nave.
vec3 sconceAt(vec3 p) {
  float row = clamp(floor(p.z / BAY + 0.5), 1.0, 6.0);
  return vec3(PX - 0.85 - abs(p.x), p.y - SCY, p.z - BAY * row);
}
float candleTop(float i) { return i == 0.0 ? 0.33 : i < 0.0 ? 0.2 : 0.26; }
float sdWax(vec3 s) {
  float i = clamp(floor(s.z / SCG + 0.5), -1.0, 1.0);
  float r = length(vec2(s.x - 0.32, s.z - i * SCG)), top = candleTop(i);
  return max(r - 0.027, abs(s.y - 0.5 * top) - 0.5 * top);
}
float sdIron(vec3 s) {
  // A strap and two bands hold the arm to the shaft.
  float strap = max(sdBox2(s.xy - vec2(0.0, -0.12), vec2(0.022, 0.34)), abs(s.z) - 0.04);
  float bands = max(length(s.xz + vec2(0.19, 0.0)) - 0.206, abs(abs(s.y + 0.12) - 0.24) - 0.022);
  // The arm: a quarter turn from the strap up to the crossbar.
  vec2 e = s.xy - vec2(0.02, 0.0);
  float arm = max(length(vec2(length(e) - 0.3, s.z)) - 0.014, max(-e.x, e.y));
  float bar = max(length(s.xy - vec2(0.32, 0.0)) - 0.013, abs(s.z) - SCG);
  // A drip pan and a wick for each candle.
  float i = clamp(floor(s.z / SCG + 0.5), -1.0, 1.0);
  float r = length(vec2(s.x - 0.32, s.z - i * SCG)), top = candleTop(i);
  float pan = max(r - 0.066 - 0.4 * (s.y - 0.02), abs(s.y - 0.025) - 0.013);
  float wick = max(r - 0.005, abs(s.y - top) - 0.028);
  return min(min(min(strap, bands), min(arm, bar)), min(pan, wick));
}
float sdSconces(vec3 p) {
  vec3 s = sconceAt(p);
  vec3 b = abs(s - vec3(0.0, -0.05, 0.0)) - vec3(0.45, 0.48, 0.34);
  float far = max(b.x, max(b.y, b.z));
  if (far > 0.25) return far;
  // The next candle stands at least this far away.
  float gap = max(0.14 - abs(s.z - SCG * clamp(floor(s.z / SCG + 0.5), -1.0, 1.0)), 0.035);
  return min(min(sdIron(s), sdWax(s)), gap);
}
// The stone and the pews.
float mapRoom(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = min(p.y, sdWall(p));
  d = min(d, 44.0 - p.z);
  d = min(d, 13.5 - q.x);
  d = min(d, max(10.6 - p.y, PX + 0.45 - q.x));
  d = min(d, max(2.0 * PX - length(vec2(q.x + PX, p.y - 19.0)), 19.0 - p.y));
  d = min(d, sdArcade(q));
  vec3 l = vec3(q.x - PX, p.y, p.z - BAY * clamp(floor(p.z / BAY + 0.5), 0.0, 6.0));
  return min(d, min(sdPier(l), sdPews(p)));
}
float map(vec3 p) { return min(mapRoom(p), sdSconces(p)); }
// No mirrors hang here.
const int MIRRORS = 0;
const float MX = 1.0;
bool mirrorAt(vec3 p) { return false; }
float fold(inout vec3 p) { return 1.0; }
// The window's outline: metres outside its edge.
float glassEdge(vec2 xy) { return length(xy - WC.xy) - RW; }
`;

/* ---------- the rose, baked once ---------- */
// rgb: linear transmission. a: stone tracery cover.
const GLASS = /* glsl */`
const float PI = 3.14159265;
// Glass colours: transmission, linear.
const vec3 BLUE = vec3(0.03, 0.085, 0.42), DEEP = vec3(0.018, 0.045, 0.3), RUBY = vec3(0.52, 0.025, 0.035);
const vec3 GOLD = vec3(0.72, 0.43, 0.06), GREEN = vec3(0.06, 0.33, 0.12), MURREY = vec3(0.26, 0.04, 0.22), PALE = vec3(0.56, 0.6, 0.5);

// One lancet: a wedge between two mullions, ending in a pointed head.
// x: radius; y: the angle off its axis; n: lancets in the ring.
// Returns the inside distance (negative inside), in units of the radius.
float lancet(float r, float da, float n, float r0, float r1) {
  float half_ = PI / n;
  float hw0 = r1 * sin(half_) - 0.014;
  float w = r * sin(abs(da));
  float side = w - (r * sin(half_) - 0.014);
  float body = max(side, max(r0 - r, r - r1));
  float s = r - r1;
  // A blunt two-centred arch: radius 1.3 half-widths.
  float head = s > 0.0 ? length(vec2(w + 0.3 * hw0, s)) - 1.3 * hw0 : side;
  return min(body, max(head, -s));
}
// Returns: x = region (0 stone, 1 glass), y = colour id, z = a seed for the panel.
vec3 region(vec2 p) {
  float r = length(p);
  float a = atan(p.y, p.x) + PI * 0.5;
  if (r > 0.985) return vec3(0.0);
  // The centre: a quatrefoil of ruby and gold on blue.
  if (r < 0.215) {
    if (r > 0.195) return vec3(0.0);
    float lob = min(min(length(p - vec2(0.075, 0.0)), length(p + vec2(0.075, 0.0))), min(length(p - vec2(0.0, 0.075)), length(p + vec2(0.0, 0.075))));
    if (r < 0.05) return vec3(1.0, 3.0, 1.0);
    if (lob < 0.072) return vec3(1.0, lob > 0.06 ? 3.0 : 2.0, 2.0);
    return vec3(1.0, 0.0, 3.0);
  }
  if (r < 0.25) return vec3(0.0);
  // The inner ring: twelve lancets, with roundels between their heads.
  if (r < 0.6) {
    float n = 12.0, k = floor(a / (2.0 * PI) * n + 0.5);
    float da = a - k * 2.0 * PI / n;
    float ka = floor(a / (2.0 * PI) * n) + 0.5;
    vec2 rc = 0.56 * vec2(sin(ka * 2.0 * PI / n), -cos(ka * 2.0 * PI / n));
    float rd = length(p - rc);
    if (rd < 0.044) return vec3(1.0, rd < 0.02 ? 3.0 : rd < 0.03 ? 4.0 : 2.0, 10.0 + ka);
    if (rd < 0.056) return vec3(0.0);
    float l = lancet(r, da, n, 0.27, 0.455);
    if (l > 0.0) return vec3(0.0);
    // Two medallions in each lancet, ruby on blue; a pale and ruby border.
    float m1 = length(vec2(r - 0.33, r * sin(da))), m2 = length(vec2(r - 0.47, r * sin(da)));
    float m = min(m1, m2);
    if (m < 0.052) return vec3(1.0, m < 0.04 ? 2.0 : 3.0, 20.0 + k * 2.0 + step(m2, m1));
    if (l > -0.014) return vec3(1.0, 6.0, 40.0 + k);
    return vec3(1.0, 0.0, 60.0 + k);
  }
  if (r < 0.64) return vec3(0.0);
  // The outer ring: 24 lancets, a roundel above each head.
  float n = 24.0, k = floor(a / (2.0 * PI) * n + 0.5);
  float da = a - k * 2.0 * PI / n;
  vec2 rc = 0.935 * vec2(sin(k * 2.0 * PI / n), -cos(k * 2.0 * PI / n));
  float rd = length(p - rc);
  if (rd < 0.038) return vec3(1.0, rd < 0.016 ? 3.0 : 2.0, 80.0 + k);
  if (rd < 0.048) return vec3(0.0);
  float l = lancet(r, da, n, 0.655, 0.77);
  if (l > 0.0) return vec3(0.0);
  float m = length(vec2(r - 0.745, r * sin(da)));
  float alt = mod(k, 3.0);
  if (m < 0.05) return vec3(1.0, m < 0.038 ? (alt < 1.0 ? 2.0 : alt < 2.0 ? 4.0 : 5.0) : 3.0, 110.0 + k);
  if (l > -0.012) return vec3(1.0, 6.0, 140.0 + k);
  return vec3(1.0, alt < 2.0 ? 0.0 : 1.0, 170.0 + k);
}
vec3 colourOf(float id) {
  if (id < 0.5) return BLUE;
  if (id < 1.5) return DEEP;
  if (id < 2.5) return RUBY;
  if (id < 3.5) return GOLD;
  if (id < 4.5) return GREEN;
  if (id < 5.5) return MURREY;
  return PALE;
}
// The pieces: a Voronoi net of cut glass, about 12 cm a piece.
vec3 pieces(vec2 p) {
  vec2 g = p / 0.03, i = floor(g), f = fract(g);
  float d1 = 9.0, d2 = 9.0; vec2 best = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(x, y), h = hash2(i + c);
    float d = length(c + h * 0.85 + 0.075 - f);
    if (d < d1) { d2 = d1; d1 = d; best = i + c; } else if (d < d2) d2 = d;
  }
  return vec3(best, (d2 - d1) * 0.03);
}
void main() {
  vec2 p = (vUv * 2.0 - 1.0) * 1.02;
  vec3 R = region(p);
  // Lead where the region changes: four taps 1.6 cm apart.
  float e = 0.0038;
  float lead = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o4 = vec2(i == 0 ? e : i == 1 ? -e : 0.0, i == 2 ? e : i == 3 ? -e : 0.0);
    vec3 Q = region(p + o4);
    lead = max(lead, step(0.5, abs(Q.y - R.y) + abs(Q.z - R.z) + abs(Q.x - R.x) * 9.0));
  }
  if (R.x < 0.5) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec3 pc = pieces(p);
  float h = hash1(pc.xy + R.z * 3.1);
  vec3 c = colourOf(R.y);
  // A few odd pieces in the blue ground: a pale or a ruby quarry.
  if (R.y < 1.5) { float q = hash1(pc.xy * 1.7 + 3.0); c = q > 0.965 ? PALE * 0.6 : q > 0.93 ? RUBY : c; }
  // Each pot of glass differs in depth of colour.
  c *= 0.62 + 0.62 * h;
  // Painted matting darkens each piece toward its leads.
  c *= mix(0.45, 1.0, smoothstep(0.0, 0.011, pc.z));
  // Figure painting in the medallions: dark strokes.
  if (R.y > 1.5 && R.y < 5.5) {
    vec2 s = p * 90.0;
    float st = abs(sin(s.x + 2.0 * sin(s.y * 0.7 + h * 6.0)) * sin(s.y * 1.3 + 1.7 * sin(s.x * 0.6)));
    c *= mix(0.35, 1.0, smoothstep(0.0, 0.35, st));
  }
  lead = max(lead, 1.0 - smoothstep(0.0012, 0.0026, pc.z));
  // Iron bars ring each lancet every 30 cm or so.
  float rr = length(p);
  float bar = abs(fract(rr / 0.072 + 0.3) - 0.5) * 0.072;
  lead = max(lead, (rr > 0.27 && rr < 0.84) ? 1.0 - smoothstep(0.0028, 0.0042, bar) : 0.0);
  o = vec4(c * (1.0 - lead), 0.0);
}`;

/* ---------- the stone's colours ---------- */
const SURFACE = /* glsl */`
// Ashlar: courses, staggered joints, a tone a block.
vec3 ashlar(vec2 f, float hh, float ww, out float joint) {
  float row = floor(f.y / hh);
  float x = f.x / ww + hash1(vec2(row, 7.0)) * 3.0;
  float col = floor(x);
  float jy = abs(fract(f.y / hh) - 0.5) * hh, jx = abs(fract(x) - 0.5) * ww;
  joint = min(hh * 0.5 - jy, ww * 0.5 - jx);
  return vec3(hash1(vec2(row, col)), hash1(vec2(col, row) + 3.3), 0.0);
}
void surface(vec3 p, vec3 n, float t, out vec3 alb) {
  float joint = 1.0;
  vec3 b;
  vec3 sc = sconceAt(p);
  if (sdWax(sc) < 0.002 + 0.0004 * t) {
    alb = vec3(0.72, 0.64, 0.47);
  } else if (sdIron(sc) < 0.002 + 0.0004 * t) {
    // Wrought iron: near black, with a worn grey bloom.
    alb = mix(vec3(0.05, 0.05, 0.053), vec3(0.12, 0.115, 0.11), nz(p * 1.7));
  } else if (sdPews(p) < 0.004 + 0.0004 * t) {
    // Oak: a tone a board, and the grain along the bench; hands polish the rails pale.
    float row = floor((p.z - PEWZ.x) / PEWZ.y + 0.5);
    float board = hash1(vec2(row + 31.0 * step(0.0, p.x), floor(p.y / 0.17)));
    vec3 g = abs(n.x) > 0.7 ? p * vec3(1.0, 0.16, 1.7) : p * vec3(0.16, 1.7, 1.7);
    // Far grain is finer than a pixel, so it fades to its mean.
    float grain = mix(nz(g) * 0.6 + nz(g * 2.3) * 0.4, 0.5, smoothstep(5.0, 16.0, t));
    alb = mix(vec3(0.34, 0.21, 0.115), vec3(0.58, 0.39, 0.225), grain) * (0.75 + 0.4 * board);
    alb *= mix(0.6, 1.0, smoothstep(0.0, 0.3, p.y)) * mix(1.0, 1.25, smoothstep(0.88, 0.96, p.y));
  } else if (p.y < 0.01) {
    // Floor: worn flags, darker and cooler than the walls.
    b = ashlar(p.xz * vec2(1.0, 1.0), 0.92, 1.35, joint);
    alb = vec3(0.34, 0.315, 0.28) * (0.78 + 0.34 * b.x);
    alb *= 0.85 + 0.3 * nz(p * 0.35);
  } else {
    // Walls and piers: pale limestone ashlar.
    vec2 f;
    if (abs(n.z) > 0.75) f = p.xy;
    else if (abs(n.x) > 0.75 && abs(abs(p.x) - PX) > 1.3) f = p.zy;
    else if (abs(n.y) > 0.75) f = p.xz;
    else { vec2 c = vec2(abs(p.x) - PX, p.z - BAY * floor(p.z / BAY + 0.5)); f = vec2(atan(c.y, c.x) * 0.9, p.y); }
    b = ashlar(f, 0.52, 1.05, joint);
    alb = vec3(0.5, 0.46, 0.385) * (0.84 + 0.26 * b.x);
    alb *= mix(vec3(0.96, 0.98, 1.0), vec3(1.04, 1.0, 0.94), b.y);
    alb *= 0.86 + 0.28 * nz(p * 0.5);
    // Grime climbs a metre and a half from the floor.
    alb *= mix(0.68, 1.0, smoothstep(0.0, 1.6, p.y));
  }
  alb *= 0.88 + 0.24 * nz(p * 6.0);
  alb *= mix(0.72, 1.0, smoothstep(0.003, 0.014, joint));
}
`;

// The probes see the stone and the pews; the thin sconces stay out.
const GI = /* glsl */`
vec3 giAlbedo(vec3 p, vec3 n) {
  if (sdPews(p) < 0.03) return vec3(0.44, 0.29, 0.165);
  if (p.y < 0.03) return vec3(0.31, 0.29, 0.255);
  return vec3(0.46, 0.425, 0.355) * mix(0.68, 1.0, smoothstep(0.0, 1.6, p.y));
}
`;

/* ---------- the lit view ---------- */
const LOOK = /* glsl */`
// The tracery's stone, lit by the room and the panes round it.
const vec3 FRAME = vec3(0.42, 0.39, 0.34);
// The high windows light the upper stone more than the floor.
float fillAt(vec3 p) { return mix(0.75, 1.5, smoothstep(2.0, 18.0, p.y)); }
// The worn floor's sheen of the rose. x: strength; y: blur, as a mip; z: how uneven; w: its shine seen from straight above.
vec4 polish(vec3 p, vec3 n, float ao) {
  if (p.y >= 0.02) return vec4(0.0);
  float wear = smoothstep(0.35, 0.75, texture(uNoise, p * 0.12).r) * (1.0 - smoothstep(2.5, 5.5, abs(p.x)));
  return vec4(0.15 + 0.5 * wear, 5.5, 0.05, 0.006);
}
// All panes scatter the sun alike.
float scatter(vec3 glass) { return 1.0; }
// The sky behind the glass.
vec3 beyond(vec2 xy, vec3 rd, vec3 glass) { return uSky; }
`;

/* ---------- the candles ---------- */
const LAMP = /* glsl */`
// The light a sconce gives its own wax; under 0 for any other surface.
float lampSelf(vec3 p, float t) {
  vec3 s = sconceAt(p);
  // The half-float depth is coarse far away, so the reach grows with it.
  if (sdWax(s) >= 0.006 + 0.0014 * t) return -1.0;
  // The flame shines down through its own wax.
  float i = clamp(floor(s.z / SCG + 0.5), -1.0, 1.0);
  return 0.35 + 2.6 * exp(-max(candleTop(i) - s.y, 0.0) * 16.0);
}
`;
const WICK = /* glsl */`
// The foot of one flame. s: the sconce; j: the candle, -1 to 1.
vec3 wickAt(int s, float j) {
  float side = s % 2 == 1 ? 1.0 : -1.0;
  return vec3(side * (PX - 0.85 - 0.32), SCY + candleTop(j) + 0.012, BAY * float(s / 2 + 1) + j * SCG);
}
`;

export default {
  id: 'cathedral', label: 'Cathedral', place: 'nave',
  scene: SCENE, glass: GLASS, surface: SURFACE, gi: GI, look: LOOK, lamp: LAMP, wick: WICK,
  // The same field in WGSL. A room without it keeps the probes.
  wgsl: () => import('./cathedral-wgsl.js'),
  // The dust thins high in the vault. The motes fill a box before the rose.
  air: /* glsl */`
float airAt(vec3 p) { return mix(1.0, 0.5, smoothstep(10.0, 22.0, p.y)); }
const vec3 AIR0 = vec3(-7.0, 0.3, 0.0), AIR = vec3(14.0, 16.5, 26.0);
`,
  // Metres that the ambient shadow's first sample stands off the stone.
  shadow: 0.12,
  glassSize: [1024, 1024], lightSize: [512, 512], glassWidth: 2 * 4.59,
  // The probes fill the nave and both aisles, up to the vault.
  probes: { lo: [-13, 0.6, 0.4], hi: [13, 24.6, 43.6], count: [11, 9, 17] },
  lamps: Array.from({ length: SCONCES }, (_, i) => flameAt(i)),
  // Candle light in linear RGB: about 1900 K, times its strength.
  glow: { color: [0.9, 0.396, 0.117], steady: false },
  // Where a tap lands on a sconce, below its flames, and the reach round it. Metres.
  tap: { drop: 0.12, size: 0.45 },
  words: {
    label: 'Candles', key: 'C', short: 'light a sconce',
    tap: 'Tap a sconce to light its candles; tap again to put them out', all: 'Light all the candles, or put them out',
    icon: '<path d="M8 1.2c1.5 1.7 2 2.6 2 3.6a2 2 0 0 1-4 0c0-1 .5-1.9 2-3.6z"/><path d="M5.7 8.6h4.6v5.9H5.7z"/>',
  },
  views: VIEWS,
  light: {
    // The fill the rose throws is softer in hue: its pale and gold panes spread widest.
    fill: [0.16, 0.12, 0.19], win: 0.14,
    sun: 1, sky: 1, amb: 1, dens: 0.05, expo: 2.2, adapt: 0, motes: 1,
  },
  // A stone nave: a long, dark echo off far walls. ring: seconds until it is silent.
  sound: { echo: { len: 5.5, fall: 1.25, bright: 0.55, dim: 1.6, near: 0.03, ring: 4 }, bell: true },
  // The midnight moon and the candle order belong to this room.
  eggs: true,
};
