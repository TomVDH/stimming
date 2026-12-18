// @ts-check
// Screens, computers and offices: TVs, home desks, office desks, office ceilings.
// Each piece is boxes; its paint draws the frame, the picture and the keys.
// Used by: `sets.js` (the boxes), `rooms.js` (the paint).

import { eggBox, turnedBox as T } from './turned.js';

// Materials 97 and 98 hold ten kinds each, in tenths.
const TV = 97, MONITOR = 97.1, SHELL = 97.2, KEYS = 97.3, SPEAKER = 97.4, CRT = 97.6, PROJECTION = 97.7, OLD_MONITOR = 97.8;
const TOP = 98, PEDESTAL = 98.1, DIVIDER = 98.2, GLAZED = 98.3, BOARD = 98.4;
const WOOD = 92, FRONT = 93, SOFA = 90;
const face = (/** @type {number[]} */ b, /** @type {number} */ i) => { b[6] += 0.1 + i * 0.1; return b; };

// A TV stands with its back to x = 0. Its picture's middle is near 1.1 m.
/** TVs: on the wall over a cabinet; a large one between speakers; an old set; a projector screen; one on a tripod. */
export const TV_SETS = [
  [[0, 0.42, 0.06, 0.43, -0.9, 0.9, FRONT], [0, 0.43, 0.43, 0.45, -0.91, 0.91, WOOD], [0.04, 0.09, 0.72, 1.44, -0.64, 0.64, TV], [0.16, 0.26, 0.45, 0.52, -0.46, 0.46, SPEAKER], T('succulent', 0.2, 0.45, 0.72)],
  [[0, 0.4, 0.14, 0.42, -0.6, 0.6, FRONT], [0, 0.41, 0.42, 0.44, -0.61, 0.61, WOOD], [0, 0.05, 0.72, 1.56, -0.74, 0.74, TV], [0.06, 0.34, 0, 0.92, -0.9, -0.68, SPEAKER], [0.06, 0.34, 0, 0.92, 0.68, 0.9, SPEAKER]],
  [[0, 0.46, 0.06, 0.5, -0.6, 0.6, FRONT], [0, 0.47, 0.5, 0.52, -0.61, 0.61, WOOD], [0.03, 0.44, 0.52, 1.04, -0.46, 0.26, CRT], eggBox('tech', 1, 0.22, 1.04, -0.1, 0.36), T('lava lamp', 0.22, 0.52, 0.45)],
  [[0, 0.1, 2.14, 2.24, -0.9, 0.9, 4], [0.04, 0.05, 1.06, 2.14, -0.86, 0.86, PROJECTION], [0, 0.4, 0.06, 0.4, -0.9, 0.9, FRONT], [0, 0.41, 0.4, 0.42, -0.91, 0.91, WOOD], [0.1, 0.22, 0.42, 0.5, -0.5, 0.5, SPEAKER]],
  [eggBox('tech', 0, 0.46, 0, 0, 0.9), [0.5, 0.54, 0.74, 1.44, -0.62, 0.62, TV]],
];
/** The back wall of a narrow room, with its sofa. */
export const TV_SOFA_SET = [[-0.9, 0.9, 0.06, 0.43, 0, 0.42, FRONT, 1], [-0.91, 0.91, 0.43, 0.45, 0, 0.43, WOOD, 1], [-0.64, 0.64, 0.72, 1.44, 0.04, 0.09, TV, 1],
  [-0.9, 0.9, 0.1, 0.45, 2.2, 3.1, SOFA, 1], [-0.9, 0.9, 0.45, 0.85, 2.9, 3.1, SOFA, 1], [-0.9, -0.74, 0.45, 0.62, 2.2, 2.9, SOFA, 1], [0.74, 0.9, 0.45, 0.62, 2.2, 2.9, SOFA, 1]];

// A desk stands with its back to x = 0; its chair stands near x = 1.02.
// The place at x 0.42, z -0.6 stays clear for the desk lamp.
const deskChair = (x = 1.02) => face(T('desk chair', x, 0, 0), 3);
/** Home desks: study; two screens and a tower; a laptop on trestles; an old computer; one wide screen. */
export const DESK_SETS = [
  [[0, 0.65, 0.72, 0.76, -0.7, 0.7, WOOD], [0.02, 0.62, 0.1, 0.72, 0.3, 0.68, FRONT], [0.02, 0.62, 0, 0.72, -0.68, -0.64, WOOD], [0.12, 0.15, 0.92, 1.3, -0.32, 0.32, MONITOR], [0.08, 0.12, 0.76, 1.05, -0.03, 0.03, 20],
    [0.4, 0.54, 0.76, 0.775, -0.22, 0.22, KEYS], T('cup', 0.36, 0.76, 0.46), deskChair()],
  [[0, 0.75, 0.72, 0.76, -0.8, 0.8, 3], [0, 0.75, 0, 0.72, -0.8, -0.76, 3], [0, 0.75, 0, 0.72, 0.76, 0.8, 3], [0.12, 0.15, 0.9, 1.26, -0.66, -0.01, MONITOR], [0.12, 0.15, 0.9, 1.26, 0.01, 0.66, MONITOR], [0.07, 0.12, 0.76, 1.1, -0.04, 0.04, 3],
    [0.08, 0.54, 0, 0.48, 0.48, 0.7, SHELL], [0.45, 0.6, 0.76, 0.785, -0.24, 0.2, KEYS], [0, 0.02, 0.69, 0.72, -0.76, 0.76, 10], eggBox('tech', 2, 0.3, 0.76, 0.68, 0.2), deskChair(1.06)],
  [[0, 0.65, 0.72, 0.75, -0.72, 0.72, WOOD], [0.06, 0.6, 0, 0.72, -0.56, -0.5, 4], [0.06, 0.6, 0, 0.72, 0.5, 0.56, 4], [0.27, 0.28, 0.77, 0.99, -0.17, 0.17, MONITOR], [0.28, 0.51, 0.75, 0.768, -0.17, 0.17, KEYS],
    T('succulent', 0.2, 0.75, 0.55), [0.1, 0.32, 0.75, 0.86, 0.22, 0.38, 48], deskChair()],
  [[0, 0.68, 0.72, 0.76, -0.7, 0.7, WOOD], [0.02, 0.62, 0.06, 0.72, 0.28, 0.68, FRONT], [0.02, 0.62, 0.06, 0.72, -0.68, -0.64, WOOD], [0.03, 0.44, 0.76, 0.88, -0.22, 0.22, SHELL], [0.05, 0.4, 0.88, 1.24, -0.2, 0.2, OLD_MONITOR],
    [0.48, 0.65, 0.76, 0.79, -0.23, 0.23, KEYS], T('cup', 0.4, 0.76, 0.44), deskChair(1.05)],
  [[0, 0.72, 0.72, 0.75, -0.8, 0.8, WOOD], [0.1, 0.62, 0, 0.72, -0.72, -0.66, 20], [0.1, 0.62, 0, 0.72, 0.66, 0.72, 20], [0.14, 0.17, 0.88, 1.24, -0.44, 0.44, MONITOR], [0.08, 0.14, 0.75, 1.06, -0.04, 0.04, 20],
    [0.08, 0.26, 0.75, 1.0, 0.5, 0.64, SPEAKER], [0.08, 0.5, 0.02, 0.44, 0.4, 0.6, SHELL], [0.42, 0.56, 0.75, 0.768, -0.22, 0.22, KEYS], deskChair(1.05)],
];

// An office room holds six desks, so each takes six boxes at most.
// A desk's back is at -z; its chair is on the window side.
const officeChair = (x = -0.12) => face(T('desk chair', x, 0, 0.74), 2);
const bench = () => [[-0.8, 0.8, 0.71, 0.74, -0.4, 0.4, TOP], [-0.78, -0.74, 0, 0.71, -0.38, 0.38, 20], [0.4, 0.78, 0, 0.71, -0.3, 0.34, PEDESTAL]];
const divider = () => [-0.8, 0.8, 0.5, 1.14, -0.43, -0.4, DIVIDER];
/** Office desks: one screen; two screens; a laptop; a high desk; a wide screen and a tower; a free desk. */
export const OFFICE_SETS = [
  [...bench(), divider(), [-0.31, 0.31, 0.86, 1.21, -0.24, -0.21, MONITOR], officeChair()],
  [...bench(), divider(), [-0.62, 0.62, 0.86, 1.2, -0.24, -0.21, MONITOR], officeChair()],
  [...bench(), [-0.17, 0.17, 0.75, 0.97, -0.06, -0.05, MONITOR], T('succulent', 0.55, 0.74, -0.2), officeChair()],
  [[-0.75, 0.75, 1.05, 1.08, -0.38, 0.38, TOP], [-0.5, -0.43, 0, 1.05, -0.3, 0.3, 20], [0.43, 0.5, 0, 1.05, -0.3, 0.3, 20], [-0.31, 0.31, 1.2, 1.55, -0.2, -0.17, MONITOR], [-0.03, 0.03, 1.08, 1.4, -0.25, -0.2, 20], T('bar stool', 0.3, 0, 0.68)],
  [[-0.8, 0.8, 0.71, 0.74, -0.4, 0.4, TOP], [-0.76, 0.76, 0, 0.71, -0.36, -0.33, 20], [-0.44, 0.44, 0.86, 1.22, -0.22, -0.19, MONITOR], [-0.04, 0.04, 0.74, 1.0, -0.27, -0.22, 20], [0.42, 0.62, 0.02, 0.47, -0.26, 0.2, SHELL], officeChair()],
  [...bench(), divider(), T('cup', 0.3, 0.74, 0.1), officeChair(0)],
];
/** An office's back wall: low cupboards under a board, and a glazed meeting room. */
export const OFFICE_WALL = [[0, 0, 0, 1.06, 0, 0.42, FRONT, 1, -0.5, 0.05], [-1.2, 1.2, 1.2, 2.25, 0, 0.04, BOARD, 1, -0.26, -0.26], [-4.5, -4.44, 0, 2.5, 0, 3, GLAZED, 1, 0.5, 0.5]];
/** The office ceilings, as `rmOfficeCeil` numbers them. */
export const OFFICE_CEILINGS = ['Mineral tiles and square panels', 'Plaster and light slots', 'Open slab, ducts and tubes', 'Baffles and light lines', 'Discs and rafts', 'Black grid and spots', 'Concrete waffle', 'Old tubes in louvres'];
/** The TV frames, as the paint numbers them. */
export const TV_FRAMES = ['Thin black edge', 'Oak frame, white mount', 'White frame', 'Brushed metal frame', 'Gilt frame', 'Walnut frame'];

/** GLSL: goes after the room's TV functions. */
export const TECH_GLSL = /* glsl */`
// 1 inside a box of half size h, soft at its edge.
float rmIn(vec2 p, vec2 h, float soft) { return smoothstep(-soft, soft, min(h.x - abs(p.x), h.y - abs(p.y))); }
// A desk screen's picture k at uv; asp is its width over its height.
vec3 rmDeskPic(vec2 uv, float k, float h, float asp, vec2 cell) {
  vec2 p = vec2(uv.x * asp, uv.y), g;
  vec3 col;
  if (k < 0.5) {
    // Code: a side list, then lines in many colours.
    g = vec2(p.x / 0.018, (1.0 - uv.y) / 0.034);
    float ln = floor(g.y), hl = rmHash(vec2(ln, h * 91.0)), from = 0.34 + 0.05 * floor(hl * 4.0), to = from + 0.12 + 0.75 * fract(hl * 7.0), w = floor(g.x / 5.0);
    col = p.x < 0.27 ? vec3(0.03, 0.035, 0.045) : vec3(0.013, 0.015, 0.022);
    float on = step(0.3, fract(g.y)) * step(fract(g.y), 0.75) * step(0.12, rmHash(vec2(w, ln)));
    if (p.x > from && p.x < min(to, asp - 0.08)) col = mix(col, rmHue(rmHash(vec2(w, ln + h))) * 0.5 + 0.12, on * step(0.14, hl));
    if (p.x > 0.04 && p.x < 0.1 + 0.14 * hl) col = mix(col, vec3(0.3), on * 0.7);
  } else if (k < 1.5) {
    // A table: a green bar, thin rules, figures, and some filled cells.
    g = vec2(p.x / 0.17, (1.0 - uv.y) / 0.045);
    vec2 id = floor(g), f = fract(g);
    float hc = rmHash(id + h * 17.0);
    col = vec3(0.8);
    if (hc > 0.9 && id.x > 0.5) col = vec3(0.45, 0.75, 0.45);
    col = mix(col, vec3(0.2), step(f.x, 0.2 + 0.5 * hc) * step(0.15, f.x) * step(0.35, f.y) * step(f.y, 0.65) * step(hc, 0.8));
    col *= 1.0 - 0.25 * max(step(f.x, 0.04), step(f.y, 0.08));
    if (uv.y > 0.9) col = vec3(0.02, 0.25, 0.1);
  } else if (k < 2.5) {
    // A web page: a bar, a large picture, then text in columns.
    col = vec3(0.85);
    g = vec2(p.x / (asp / 3.0), (1.0 - uv.y) / 0.035);
    if (uv.y > 0.92) col = vec3(0.35, 0.38, 0.45);
    else if (uv.y > 0.48) col = textureLod(tTv, cell + clamp(vec2(uv.x, (uv.y - 0.48) / 0.44), 0.02, 0.98) * vec2(0.25, 0.5), 1.0).rgb;
    else col = mix(col, vec3(0.3), step(0.1, fract(g.x)) * step(fract(g.x), 0.6 + 0.3 * rmHash(floor(g))) * step(0.4, fract(g.y)) * step(fract(g.y), 0.75));
  } else if (k < 3.5) {
    // A drawing program: grey, with bright boards and two side panels.
    g = vec2((p.x - 0.2) / ((asp - 0.4) / 3.0), uv.y / 0.5);
    col = vec3(0.12);
    vec2 f = fract(g) - 0.5;
    float hb = rmHash(floor(g) + h * 13.0);
    if (rmIn(f, vec2(0.42, 0.4), 0.01) > 0.5) col = mix(rmHue(hb) * 0.7 + 0.2, rmHue(hb + 0.4), step(length(f - vec2(0.1 * hb, 0.05)), 0.22));
    if (p.x < 0.2 || p.x > asp - 0.2) col = vec3(0.05) + 0.2 * step(0.5, fract(uv.y / 0.06)) * step(0.6, rmHash(vec2(floor(uv.y / 0.06), floor(p.x / 0.05))));
  } else if (k < 4.5) {
    // A video call: four to six people, each with a plain wall behind.
    g = vec2(uv.x * (asp > 2.0 ? 3.0 : 2.0), uv.y * 2.0);
    vec2 f = fract(g) - 0.5;
    float hp = rmHash(floor(g) + h * 5.0), nod = 0.02 * sin(uRoomT * (0.6 + hp) + hp * 20.0);
    col = rmHue(hp) * 0.25 + 0.2;
    vec3 skin = mix(vec3(0.7, 0.46, 0.33), vec3(0.16, 0.08, 0.05), fract(hp * 5.0));
    if (length((f - vec2(0.0, -0.5)) * vec2(1.0, 1.1)) < 0.36) col = rmHue(hp * 3.0) * 0.4 + 0.05;
    if (length((f - vec2(nod, 0.1)) * vec2(1.25, 1.0)) < 0.2) col = f.y > 0.17 ? vec3(0.05, 0.03, 0.02) : skin;
    if (max(abs(f.x), abs(f.y)) > 0.48) col = vec3(0.02);
  } else if (k < 5.5) col = textureLod(tTv, cell + clamp(uv, 0.02, 0.98) * vec2(0.25, 0.5), 0.0).rgb;
  else if (k < 6.5) {
    // Charts: bars, a ring and a line on dark cards.
    col = vec3(0.025, 0.03, 0.05);
    vec2 f = fract(uv * 2.0), id = floor(uv * 2.0);
    float bar = 0.15 + 0.7 * rmHash(vec2(floor(f.x * 9.0), h + id.x + id.y * 2.0)), wave = 0.45 + 0.2 * sin(f.x * 9.0 + h * 9.0 + id.y) + 0.1 * sin(f.x * 23.0);
    if (min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y)) > 0.05) {
      col = vec3(0.06, 0.07, 0.1);
      if (id.x == id.y) { if (f.y < bar && fract(f.x * 9.0) > 0.3) col = vec3(0.1, 0.5, 0.75); }
      else if (id.x < 0.5) { if (abs(f.y - wave) < 0.025) col = vec3(0.9, 0.5, 0.1); else if (f.y < wave) col = vec3(0.16, 0.1, 0.06); }
      else { float r = length((f - 0.5) * vec2(asp, 1.0)); if (r > 0.2 && r < 0.36) col = rmHue(floor(atan(f.y - 0.5, f.x - 0.5) * 0.8 + h * 4.0) * 0.23) * 0.6 + 0.1; }
    }
  } else {
    // A terminal: one colour of text, which scrolls at times.
    g = vec2(p.x / 0.02, (1.0 - uv.y) / 0.045 + floor(uRoomT * 1.5 + h * 9.0) * step(0.5, fract(uRoomT * 0.05 + h)));
    float ln = floor(g.y);
    col = vec3(0.004, 0.012, 0.008);
    if (g.x < 8.0 + 44.0 * rmHash(vec2(ln, h * 7.0)) && g.x > 1.5) col = mix(col, vec3(0.15, 0.85, 0.35), step(0.3, fract(g.y)) * step(0.25, rmHash(floor(g))));
  }
  return col;
}
// Paints screens, computers and speakers. q: the place; n: the face; c, e: the box.
// Gives the colour, and the gloss in a; the light it gives goes to rmKitG.
vec4 rmTech(vec3 q, vec3 n, vec3 c, vec3 e, float m, float s, vec2 cell) {
  rmKitG = vec3(0.0);
  float k = floor(fract(m) * 10.0 + 0.5), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.002, 0.007, rmPx);
  vec3 f = q - c;
  // Right and up, as one sees the face.
  vec2 p = abs(n.y) > 0.5 ? f.xz : vec2(dot(f, vec3(n.z, 0.0, -n.x)), f.y), h = abs(n.y) > 0.5 ? e.xz : vec2(abs(n.z) > 0.5 ? e.x : e.z, e.y);
  float id = rmHash(floor(c.xz * 7.3 + 0.5) + vec2(s, 1.0)), ho = rmPick(s, 125.0);
  // A screen is wide and thin: its broad sides are its front.
  bool front = abs(n.y) < 0.5 && (e.z > e.x ? abs(n.x) : abs(n.z)) > 0.5;
  if (k < 0.5) {
    float fr = floor(rmPick(s, 121.0) * 6.0), wd = fr < 0.5 ? 0.009 : fr < 1.5 ? 0.028 : fr < 3.5 ? 0.02 : fr < 4.5 ? 0.06 : 0.035;
    float edge = min(h.x - abs(p.x), h.y - abs(p.y)), along = h.x - abs(p.x) < h.y - abs(p.y) ? p.y : p.x;
    vec3 col = fr < 0.5 ? vec3(0.015) : fr < 1.5 ? rmTimber(0.1, vec2(along, edge), s) : fr < 2.5 ? vec3(0.66, 0.65, 0.62) : fr < 3.5 ? vec3(0.42, 0.42, 0.44) * (0.85 + 0.2 * rmNoise(vec2(along * 8.0, edge * 900.0))) : fr < 4.5 ? vec3(0.62, 0.42, 0.13) : rmTimber(0.4, vec2(along, edge), s);
    if (!front) return vec4(col * 0.7, 0.3);
    if (fr > 3.5 && fr < 4.5) col *= 0.65 + 0.4 * abs(sin(edge * 130.0)) + 0.18 * fine * sin(along * 190.0) * step(0.02, edge) * step(edge, 0.045);
    col *= 0.75 + 0.25 * smoothstep(0.0, 0.006, edge);
    // The oak frame holds a white mount, as a picture does.
    float mount = fr > 0.5 && fr < 1.5 ? 0.05 : 0.0, in1 = smoothstep(-soft, soft, edge - wd), in2 = smoothstep(-soft, soft, edge - wd - mount - 0.004);
    vec2 uv = (p / (h - wd - mount) + 1.0) * 0.5;
    vec3 pic = textureLod(tTv, rmTvUv(s, cell, clamp(uv, 0.0, 1.0)), 0.0).rgb;
    if (mount > 0.0) col = mix(col, vec3(0.74, 0.73, 0.69) * (0.8 + 0.2 * smoothstep(0.0, 0.01, edge - wd)), in1);
    col = mix(col, vec3(0.006), mount > 0.0 ? smoothstep(-soft, soft, edge - wd - mount) : in1);
    rmKitG = pic * (mount > 0.0 ? 1.5 : 2.2) * in2 * (0.82 + 0.18 * smoothstep(0.0, 0.05, edge - wd));
    if (fr < 0.5) rmKitG += vec3(1.0, 0.05, 0.02) * (1.0 - smoothstep(0.002, 0.004 + soft, length(p - vec2(h.x - 0.05, -h.y + 0.005))));
    return vec4(col, 0.8 * in2 + 0.25);
  }
  if (k < 1.5) {
    vec3 shell = ho < 0.7 ? vec3(0.02) : vec3(0.5, 0.5, 0.51);
    if (!front) return vec4(shell, 0.4);
    // A very wide box is two screens, side by side.
    float two = step(3.0, h.x / h.y), hw = two > 0.5 ? h.x * 0.5 : h.x, sideN = two > 0.5 ? step(0.0, p.x) : 0.0;
    vec2 r = vec2(two > 0.5 ? p.x + hw - 2.0 * hw * sideN : p.x, p.y);
    float hk = rmHash(vec2(id * 31.0, sideN + 2.0)), low = h.y > 0.13 ? 0.016 : 0.008;
    vec2 at = r - vec2(0.0, low * 0.5), sz = vec2(hw - 0.007, h.y - 0.007 - low * 0.5);
    float in1 = rmIn(at, sz, soft);
    // Some office screens sleep.
    float lit = rmUse > 6.5 && fract(hk * 13.0) < 0.12 ? 0.0 : 1.0;
    vec3 pic = rmDeskPic(clamp(at / sz * 0.5 + 0.5, 0.0, 1.0), floor(hk * 8.0), hk, hw / h.y, cell);
    rmKitG = pic * 1.35 * in1 * lit;
    vec3 col = mix(shell * (0.8 + 0.4 * step(p.y, -h.y + low)), vec3(0.008), in1);
    if (two > 0.5) col *= smoothstep(0.0, 0.003 + soft, abs(p.x));
    rmKitG += vec3(0.5, 0.8, 1.0) * lit * (1.0 - smoothstep(0.002, 0.003 + soft, length(r - vec2(hw - 0.03, -h.y + 0.008))));
    return vec4(col, 0.35 + 0.5 * in1);
  }
  if (k < 2.5) {
    // A tower runs back from its front; a flat case lies under an old screen.
    bool lies = e.y < 0.09;
    vec3 body = lies ? vec3(0.5, 0.46, 0.36) : rmPick(s, 126.0) < 0.65 ? vec3(0.025) : vec3(0.62, 0.62, 0.61), hue = rmHue(uRoomT * 0.05 + id);
    if (abs(n.y) > 0.5) return vec4(body * (1.0 - 0.5 * fine * step(0.5, fract(p.x / 0.014)) * rmIn(p, h * 0.75, soft) * (lies ? 0.0 : 1.0)), 0.25);
    if (lies) {
      // Two disk slots, a badge, a grille and a light.
      float sl = max(rmIn(p - vec2(0.12, 0.018), vec2(0.07, 0.004), soft), rmIn(p - vec2(0.12, -0.018), vec2(0.07, 0.004), soft));
      body = mix(body, vec3(0.03), sl);
      body = mix(body, body * 0.6, 0.6 * fine * step(0.5, fract(p.x / 0.012)) * rmIn(p + vec2(0.1, 0.02), vec2(0.07, 0.016), soft));
      rmKitG = vec3(0.1, 1.0, 0.25) * (1.0 - smoothstep(0.004, 0.005 + soft, length(p - vec2(-0.18, 0.03))));
      return vec4(body, 0.15);
    }
    if (e.x > e.z ? abs(n.x) > 0.5 : abs(n.z) > 0.5) {
      // Three fans behind a mesh; at home each has a lit ring.
      vec2 r = vec2(p.x, (fract((p.y + h.y) / (h.y * 2.0) * 3.0) - 0.5) * h.y * 2.0 / 3.0);
      float rr = length(r), R = min(h.x, h.y / 3.0) * 0.82;
      float ring = 1.0 - smoothstep(0.004, 0.008 + soft, abs(rr - R)), blade = 0.5 + 0.5 * sin(atan(r.y, r.x) * 7.0 + uRoomT * 5.0);
      body = mix(body, vec3(0.012) + 0.04 * blade * fine, 1.0 - smoothstep(-soft, soft, rr - R)) * (1.0 - 0.35 * fine * step(0.5, fract(p.x / 0.005)) * step(0.5, fract(p.y / 0.005)));
      if (rmUse < 6.5) rmKitG = hue * 1.3 * ring;
      rmKitG += vec3(0.9) * (1.0 - smoothstep(0.004, 0.006 + soft, length(p - vec2(h.x - 0.02, h.y - 0.018))));
      return vec4(body, 0.3);
    }
    // At home one side is glass: a fan and a lit bar show.
    if (rmUse < 6.5) {
      float in1 = rmIn(p, h - 0.02, soft), bar = rmIn(p + vec2(0.0, 0.05), vec2(h.x * 0.6, 0.012), soft), ring = 1.0 - smoothstep(0.003, 0.008 + soft, abs(length(p - vec2(h.x * 0.2, h.y * 0.45)) - 0.05));
      rmKitG = hue * ((bar + ring) * 1.3 + 0.06) * in1;
      return vec4(mix(body, vec3(0.01, 0.012, 0.016), in1), 0.3 + 0.5 * in1);
    }
    return vec4(body, 0.25);
  }
  if (k < 3.5) {
    // Keys: rows of caps about 19 mm apart.
    vec3 body = ho < 0.5 ? vec3(0.03) : ho < 0.8 ? vec3(0.55, 0.55, 0.56) : vec3(0.5, 0.46, 0.36), cap = ho < 0.5 ? vec3(0.06) : vec3(0.72, 0.71, 0.68);
    if (n.y < 0.5) return vec4(body, 0.3);
    bool onX = e.z > e.x;
    vec2 g = onX ? f.zx : f.xz, gh = onX ? e.zx : e.xz, u = g / 0.019;
    float in1 = rmIn(g, gh - 0.009, soft), row = floor(u.y);
    vec2 cf = abs(fract(vec2(u.x + 0.25 * row, u.y)) - 0.5);
    float key = mix(0.75, 1.0 - smoothstep(0.42, 0.5, max(cf.x, cf.y)), fine) * in1;
    if (rmPick(s, 126.0) < 0.55 && ho < 0.5) rmKitG = rmHue(g.x * 2.0 + uRoomT * 0.15) * 0.55 * in1 * (1.0 - key);
    return vec4(mix(body, cap * (0.85 + 0.3 * step(0.9, rmHash(floor(u)))), key), 0.2);
  }
  if (k < 4.5) {
    // Speakers: a wide bar in cloth, or a tall case with two or three cones.
    float hc = rmPick(s, 127.0);
    vec3 body = hc < 0.4 ? vec3(0.025) : hc < 0.75 ? rmTimber(hc, vec2(f.y, p.x), s) : vec3(0.64, 0.63, 0.6);
    if (e.y < 0.06) {
      float weave = 0.75 + 0.35 * fine * step(0.5, fract(p.x / 0.004)) * step(0.5, fract(p.y / 0.004));
      if (front) rmKitG = vec3(0.4, 0.9, 1.0) * (1.0 - smoothstep(0.002, 0.003 + soft, length(p - vec2(h.x * 0.8, 0.0))));
      return vec4(mix(vec3(0.03), vec3(0.16), step(0.75, hc)) * weave, 0.05);
    }
    // The case is deeper than it is wide, so its narrow side is the front.
    if (e.x > e.z ? abs(n.x) < 0.5 : abs(n.z) < 0.5) return vec4(body, 0.25);
    float R = h.x * 0.8, y1 = -h.y * 0.25, y2 = min(h.y - R * 0.6, y1 + R * 1.7), r2 = length(p - vec2(0.0, y2));
    float big = length(p - vec2(0.0, e.y > 0.3 ? y1 + R * 0.2 : y1));
    if (e.y > 0.3) big = min(big, length(p - vec2(0.0, y1 - R * 2.0)));
    vec3 cone = vec3(0.03) + 0.07 * smoothstep(0.2, 0.9, big / R) + 0.1 * (1.0 - smoothstep(0.2, 0.3, big / R));
    body = mix(body, cone, 1.0 - smoothstep(-soft, soft, big - R));
    body = mix(body, vec3(0.3), 1.0 - smoothstep(0.002, 0.004 + soft, abs(big - R)));
    body = mix(body, vec3(0.05) + 0.25 * (1.0 - smoothstep(0.006, 0.016, r2)), 1.0 - smoothstep(-soft, soft, r2 - R * 0.42));
    return vec4(body, 0.25);
  }
  if (k < 6.5) {
    // An old set: a case in wood, cream, orange or black; a round-cornered tube; two dials over a grille.
    float hc = rmPick(s, 128.0);
    vec3 body = hc < 0.45 ? rmTimber(hc, p, s) : hc < 0.62 ? vec3(0.62, 0.56, 0.42) : hc < 0.82 ? vec3(0.62, 0.17, 0.03) : vec3(0.025);
    if (!front) return vec4(body * (1.0 - 0.5 * fine * step(0.5, fract(p.y / 0.016)) * rmIn(p, h * vec2(0.6, 0.5), soft)), 0.25);
    body *= 0.7 + 0.3 * smoothstep(0.0, 0.012, min(h.x - abs(p.x), h.y - abs(p.y)));
    vec2 r = p + vec2(h.x * 0.17, 0.0), sh = vec2(h.x * 0.76, h.y * 0.84), a = abs(r) - sh + 0.05;
    float d = length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.05;
    body = mix(body, vec3(0.05), 1.0 - smoothstep(-soft, soft, d));
    vec2 uv = r / (sh - 0.022);
    float tube = 1.0 - smoothstep(-soft, soft, d + 0.022);
    // The tube bulges, and its lines show up close.
    uv *= 1.0 + 0.06 * dot(uv, uv);
    vec3 pic = textureLod(tTv, rmTvUv(s, cell, clamp(uv * 0.5 + 0.5, 0.0, 1.0)), 0.0).rgb;
    rmKitG = (pic * 1.7 + 0.02) * tube * (1.0 - 0.25 * fine * sin(p.y * 1500.0)) * (1.0 - 0.17 * dot(uv, uv));
    body = mix(body, vec3(0.01), tube);
    vec2 kp = p - vec2(h.x * 0.8, 0.0);
    float y1 = h.y * 0.6, y2 = h.y * 0.18, kr = min(length(kp - vec2(0.0, y1)), length(kp - vec2(0.0, y2)));
    body = mix(body, vec3(0.5, 0.48, 0.44), 1.0 - smoothstep(-soft, soft, kr - 0.032));
    body = mix(body, vec3(0.03), max(1.0 - smoothstep(-soft, soft, abs(kr - 0.032) - 0.002), rmIn(vec2(kp.x, min(abs(kp.y - y1), abs(kp.y - y2))), vec2(0.003, 0.026), soft)));
    body = mix(body, vec3(0.02), 0.8 * rmIn(kp + vec2(0.0, h.y * 0.5), vec2(h.x * 0.12, h.y * 0.3), soft) * step(0.5, fract(p.y / 0.018)));
    return vec4(body, 0.3 + 0.6 * tube);
  }
  if (k < 7.5) {
    // A projector's cloth: white, with a black edge all round.
    if (!front) return vec4(vec3(0.02), 0.0);
    float in1 = rmIn(p, h - 0.04, soft);
    vec2 uv = (p / (h - 0.04) + 1.0) * 0.5;
    rmKitG = textureLod(tTv, rmTvUv(s, cell, clamp(uv, 0.0, 1.0)), 0.0).rgb * 1.35 * in1;
    return vec4(mix(vec3(0.012), vec3(0.3), in1), 0.0);
  }
  // An old computer's screen: a beige case, a deep edge, and green or amber text.
  vec3 body = vec3(0.5, 0.46, 0.36);
  if (!front) return vec4(body * (1.0 - 0.45 * fine * step(0.6, fract(p.y / 0.018)) * rmIn(p, h * vec2(0.6, 0.55), soft)), 0.12);
  vec2 r = p - vec2(0.0, 0.018), sh = h - vec2(0.035, 0.05);
  float in1 = rmIn(r, sh, soft), in2 = rmIn(r, sh - 0.016, soft);
  body *= mix(1.0, r.y > 0.0 ? 0.45 : 0.75, in1);
  vec3 pic = rmDeskPic(clamp(r / (sh - 0.016) * 0.5 + 0.5, 0.0, 1.0), 7.0, id, sh.x / sh.y, cell);
  if (ho < 0.5) pic = pic.ggg * vec3(1.15, 0.6, 0.15);
  rmKitG = pic * 1.5 * in2 * (0.8 + 0.2 * sin(p.y * 1500.0) * fine) + vec3(0.1, 1.0, 0.2) * (1.0 - smoothstep(0.003, 0.005 + soft, length(p - vec2(h.x - 0.04, -h.y + 0.018))));
  return vec4(mix(body, vec3(0.015, 0.02, 0.017), in2), 0.12 + 0.6 * in2);
}
// Paints an office's own pieces: tops, drawers, dividers, glass walls and boards.
vec4 rmOfficeKit(vec3 q, vec3 n, vec3 c, vec3 e, float m, float s) {
  rmKitG = vec3(0.0);
  float k = floor(fract(m) * 10.0 + 0.5), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.009, rmPx);
  vec3 f = q - c;
  vec2 p = abs(n.y) > 0.5 ? f.xz : vec2(dot(f, vec3(n.z, 0.0, -n.x)), f.y), h = abs(n.y) > 0.5 ? e.xz : vec2(abs(n.z) > 0.5 ? e.x : e.z, e.y);
  float id = rmHash(floor(c.xz * 7.3 + 0.5) + vec2(s, 3.0)), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  // One top and one cloth a floor.
  float ht = rmPick(s, 122.0), hc = rmPick(s, 123.0);
  if (k < 0.5) {
    vec3 top = ht < 0.4 ? vec3(0.66, 0.65, 0.62) : ht < 0.85 ? rmTimber((ht - 0.4) * 1.5, f.xz, s) : vec3(0.1, 0.1, 0.11);
    if (n.y < 0.5) return vec4(ht < 0.4 ? vec3(0.4, 0.28, 0.16) : top * 0.7, 0.2);
    if (id > 0.14) {
      // What lies flat: a mat, keys, a mouse, papers, a notebook, a phone.
      top = mix(top, rmCloth(fract(id * 5.0), false) * 0.8, rmIn(p - vec2(0.05, 0.16), vec2(0.36, 0.15), soft) * step(0.55, fract(id * 3.0)));
      vec2 kb = p - vec2(0.0, 0.17), g = kb / 0.019;
      float kin = rmIn(kb, vec2(0.21, 0.065), soft), kc = fract(id * 7.0);
      vec2 cf = abs(fract(g + vec2(0.25 * floor(g.y), 0.0)) - 0.5);
      top = mix(top, (kc < 0.5 ? vec3(0.04) : vec3(0.62)) * mix(0.85, 0.55 + 0.5 * step(max(cf.x, cf.y), 0.42), fine), kin);
      top = mix(top, kc < 0.5 ? vec3(0.03) : vec3(0.6), 1.0 - smoothstep(-soft, soft, length((p - vec2(0.3, 0.17)) * vec2(1.6, 1.0)) - 0.05));
      for (int i = 0; i < 3; i++) {
        // Sheets lie a little turned; each has lines of text.
        float hs = rmHash(vec2(id * 53.0, float(i))), a = (hs - 0.5) * 0.9;
        vec2 o = p - vec2((hs < 0.5 ? -0.52 : 0.55) + 0.05 * float(i), -0.12 + 0.2 * fract(hs * 9.0));
        o = vec2(o.x * cos(a) + o.y * sin(a), o.y * cos(a) - o.x * sin(a));
        float on = rmIn(o, vec2(0.105, 0.148), soft) * step(0.3, fract(hs * 17.0));
        vec3 sheet = i == 2 ? rmCloth(fract(hs * 31.0), false) : vec3(0.74) - 0.4 * fine * step(0.6, fract(o.y / 0.016)) * rmIn(o, vec2(0.08, 0.12), soft);
        top = mix(top, sheet, on);
      }
      top = mix(top, vec3(0.02), rmIn(p - vec2(-0.3, 0.2), vec2(0.036, 0.074), soft) * step(0.4, fract(id * 11.0)));
    }
    // A cable hole at the back.
    top = mix(top, vec3(0.04), 1.0 - smoothstep(-soft, soft, length(p - vec2(0.0, -h.y + 0.07)) - 0.03));
    return vec4(top * (0.9 + 0.1 * smoothstep(0.0, 0.01, edge)), 0.25);
  }
  if (k < 1.5) {
    // Drawers in painted steel: two shallow, one deep, with a lock.
    vec3 body = hc < 0.5 ? vec3(0.6, 0.6, 0.59) : hc < 0.75 ? vec3(0.1, 0.1, 0.11) : rmCloth(fract(hc * 9.0), false);
    if (abs(n.z) < 0.5) return vec4(body, 0.25);
    float y = p.y + h.y, d = min(abs(y - h.y), abs(y - h.y * 1.5));
    body *= mix(0.35, 1.0, smoothstep(0.0, 0.003 + soft, min(d, edge)));
    float hy = y > h.y * 1.5 ? h.y * 1.93 : y > h.y ? h.y * 1.43 : h.y * 0.92;
    body = mix(body, vec3(0.04), rmIn(vec2(p.x, y - hy), vec2(h.x * 0.45, 0.008), soft));
    return vec4(mix(body, vec3(0.7), 1.0 - smoothstep(-soft, soft, length(vec2(p.x - h.x * 0.8, y - h.y * 1.9)) - 0.009)), 0.25);
  }
  if (k < 2.5) {
    // A cloth divider in an alloy edge; notes are pinned to some.
    vec3 cloth = mix(rmCloth(hc, false), vec3(0.3, 0.31, 0.32), 0.25);
    if (hc > 0.8) cloth = rmCloth(fract(hc + id), false);
    vec3 col = cloth * (0.85 + 0.2 * fine * rmNoise(p * 700.0));
    if (n.z > 0.5 && id > 0.35) for (int i = 0; i < 4; i++) {
      float hs = rmHash(vec2(id * 71.0, float(i) + 5.0)), small = step(0.5, fract(hs * 3.0));
      vec2 o = p - vec2((float(i) - 1.5) * 0.4 + 0.12 * (hs - 0.5), 0.2 + 0.05 * hs);
      vec3 note = small > 0.5 ? (fract(hs * 13.0) < 0.6 ? vec3(0.85, 0.7, 0.15) : vec3(0.85, 0.3, 0.45)) : vec3(0.72) - 0.35 * fine * step(0.6, fract(o.y / 0.014));
      col = mix(col, note, rmIn(o, small > 0.5 ? vec2(0.038) : vec2(0.055, 0.075), soft) * step(0.25, fract(hs * 29.0)));
    }
    return vec4(mix(vec3(0.5), col, smoothstep(0.012 - soft, 0.012 + soft, edge)), 0.05);
  }
  if (k < 3.5) {
    // A glass wall in black bars: a milky band at eye height, and a lit room behind.
    if (h.x < 0.05) return vec4(vec3(0.02), 0.2);
    float y = p.y + h.y, line = min(abs(fract(p.x + h.x + 0.5) - 0.5), min(edge, abs(p.y - h.y + 0.45)));
    float bar = 1.0 - smoothstep(0.025 - soft, 0.025 + soft, line), milk = step(0.9, y) * step(y, 1.5);
    vec3 col = mix(vec3(0.12, 0.14, 0.15) + 0.06 * smoothstep(-h.y, h.y, p.y), vec3(0.42, 0.45, 0.46), milk * (0.75 + 0.25 * step(0.5, fract(y / 0.06))));
    rmKitG = vec3(0.16, 0.15, 0.13) * (1.0 - bar) * (1.0 - 0.6 * milk) * (0.5 + 0.5 * smoothstep(-h.y, h.y, p.y));
    return vec4(mix(col, vec3(0.02), bar), 0.7 * (1.0 - bar));
  }
  // A white board: rows of cards, or writing in three pens with a sketch.
  if (abs(n.z) < 0.5) return vec4(vec3(0.4), 0.3);
  vec3 col = vec3(0.76);
  if (ht < 0.5) {
    vec2 g = vec2((p.x + h.x) / 0.3, p.y / 0.15), gf = fract(g) - 0.5;
    float hb = rmHash(floor(g) + s);
    col = mix(col, hb < 0.4 ? vec3(0.85, 0.7, 0.15) : hb < 0.6 ? vec3(0.4, 0.65, 0.8) : vec3(0.85, 0.35, 0.45), rmIn(gf * vec2(0.3, 0.15), vec2(0.05), soft) * step(hb, 0.75) * step(0.1, edge));
    col = mix(col, vec3(0.1), 0.5 * (1.0 - smoothstep(0.004, 0.006 + soft, (0.5 - abs(gf.x)) * 0.3)));
  } else {
    float ln = floor(p.y / 0.07), hl = rmHash(vec2(ln, s)), x = p.x + h.x * 0.92, ink;
    vec3 pen = hl < 0.5 ? vec3(0.03, 0.06, 0.3) : hl < 0.8 ? vec3(0.02) : vec3(0.5, 0.03, 0.03);
    vec2 o = p - vec2(h.x * 0.5, 0.05);
    if (p.x > 0.0) ink = (1.0 - smoothstep(0.005, 0.008 + soft, min(abs(length(o) - 0.22), min(abs(o.y - o.x * 0.6), abs(abs(o.x) - 0.36))))) * step(abs(o.x), 0.38) * step(abs(o.y), 0.3);
    else ink = step(x, 0.3 + 0.6 * hl) * step(0.0, x) * step(0.15, hl) * (1.0 - smoothstep(0.008, 0.012 + soft, abs((fract(p.y / 0.07) - 0.5) * 0.07 - 0.012 * sin(x * 160.0 + hl * 30.0) * sin(x * 37.0))));
    col = mix(col, pen, ink * step(0.08, edge));
  }
  return vec4(mix(vec3(0.4), col, smoothstep(0.02 - soft, 0.02 + soft, edge)), 0.5);
}
// An office ceiling at q, along the ray d: k picks one of eight.
// Gives the colour, and the lamp's light in a.
vec4 rmOfficeCeil(vec3 q, vec3 d, float k, float s) {
  float soft = max(rmPx, 0.003), fine = 1.0 - smoothstep(0.004, 0.016, rmPx), hb = rmPick(s, 131.0), lit = 0.0;
  // How far the ray goes sideways for each metre it climbs.
  vec2 slip = d.xz / max(d.y, 0.08);
  vec3 col = vec3(0.72, 0.71, 0.68);
  if (k < 1.0 || k >= 7.0) {
    // Tiles 60 cm wide in a thin grid.
    vec2 g = q.xz / 0.6, id = floor(g), t = (fract(g) - 0.5) * 0.6;
    float ht = rmHash(id + s), bar = smoothstep(0.288 - soft, 0.288 + soft, max(abs(t.x), abs(t.y)));
    col *= (k < 1.0 ? vec3(1.0) : vec3(0.92, 0.86, 0.72)) * (0.94 + 0.06 * ht) * (1.0 - 0.35 * fine * step(0.8, rmNoise(q.xz * 130.0)));
    // Old tiles hold brown rings where water came through.
    if (k >= 7.0 && ht > 0.93) col *= mix(vec3(0.75, 0.6, 0.4), vec3(1.0), smoothstep(0.02, 0.07, abs(length(t) - 0.16)));
    // An air grille: square rings inside each other.
    if (mod(id.x, 5.0) > 3.5 && mod(id.y, 4.0) < 0.5) col *= 0.45 + 0.55 * smoothstep(0.25, 0.6, abs(fract(max(abs(t.x), abs(t.y)) / 0.05) - 0.5) * 2.0);
    col = mix(col, vec3(0.08), (1.0 - smoothstep(0.022 - soft, 0.022 + soft, length(t - 0.1))) * step(0.8, fract(ht * 7.0)));
    col = mix(col, vec3(0.8), bar);
    if (k < 1.0) { if (mod(id.x, 3.0) > 1.5 && mod(id.y, 3.0) > 1.5) lit = rmIn(t, vec2(0.275), soft) * 1.35; }
    else {
      // Long fittings, two tiles each: bright tubes over a louvre; some are dead or flicker.
      vec2 b = vec2(mod(id.x, 4.0), mod(id.y, 3.0)), at = vec2((fract(q.x / 1.2) - 0.5) * 1.2, t.y);
      if (b.x < 1.5 && b.y > 1.5) {
        float in1 = rmIn(at, vec2(0.575, 0.275), soft), one = rmHash(vec2(floor(id.x / 4.0), id.y) + s), cellx = abs(fract(at.x / 0.1) - 0.5), tube = 1.0 - smoothstep(0.01, 0.03, abs(abs(abs(at.y + slip.y * 0.05) - 0.09) - 0.09));
        float on = one < 0.11 ? 0.0 : one < 0.17 ? 0.35 + 0.65 * step(0.25, rmHash(vec2(floor(uRoomT * 3.0), one))) : 1.0;
        col = mix(col, vec3(0.5), in1);
        lit = in1 * on * mix(1.0, (0.5 + 1.3 * tube) * (1.0 - smoothstep(0.44, 0.5, cellx)), fine);
      }
    }
  } else if (k < 2.0) {
    // Plaster with slots of light along the desks, and air slots between them.
    float z = (fract(q.z / 1.55) - 0.5) * 1.55;
    lit = (1.0 - smoothstep(0.045 - soft, 0.045 + soft, abs(z))) * 1.9;
    col *= 1.0 + 0.35 * exp(-abs(z) * 9.0);
    vec2 t = (fract(q.xz / vec2(2.4, 1.55) + vec2(0.0, 0.5)) - 0.5) * vec2(2.4, 1.55);
    col = mix(col, vec3(0.06), rmIn(t, vec2(0.6, 0.018), soft));
  } else if (k < 3.0) {
    // The bare slab, with ribs, a round duct, a cable tray and hung tubes.
    vec3 slab = hb < 0.5 ? vec3(0.07, 0.07, 0.075) : vec3(0.42, 0.41, 0.39);
    col = slab * (0.8 + 0.3 * rmNoise(q.xz * 2.3)) * (abs(fract(q.x / 1.9) - 0.5) < 0.07 ? 1.25 : 0.95);
    // Each hung part is lower than the slab, so the ray meets it sooner.
    vec2 lo = q.xz - slip * 0.3, tr = q.xz - slip * 0.22, hg = q.xz - slip * 0.45;
    float dz = (fract(lo.y / 4.4 + 0.2) - 0.5) * 22.0, tz = (fract(tr.y / 4.4 + 0.68) - 0.5) * 4.4;
    if (abs(dz) < 1.0) col = vec3(0.5, 0.51, 0.53) * (0.3 + 0.75 * sqrt(1.0 - dz * dz)) * (1.0 - 0.3 * step(abs(fract(lo.x / 1.1) - 0.5), 0.018)) * (1.0 - 0.1 * fine * step(0.5, fract((lo.x + dz * 0.05) / 0.11)));
    if (abs(tz) < 0.15) col = mix(col * 0.5, vec3(0.4), max(step(0.13, abs(tz)), step(abs(fract(tr.x / 0.25) - 0.5), 0.05)));
    vec2 lp = (fract(hg / vec2(2.6, 2.2)) - 0.5) * vec2(2.6, 2.2);
    col = mix(col, vec3(0.02), rmIn(lp, vec2(0.78, 0.055), soft));
    lit = rmIn(lp, vec2(0.75, 0.035), soft) * 2.4;
  } else if (k < 4.0) {
    // Baffles 22 cm deep hang in rows; a light line takes the place of every sixth.
    float pitch = 0.16, i = floor(q.x / pitch + 0.5), x = q.x - i * pitch, way = slip.x > 0.0 ? 1.0 : -1.0;
    vec3 wood = hb < 0.5 ? rmTimber(hb, vec2(q.z, i * 0.37), s) : hb < 0.8 ? vec3(0.3, 0.31, 0.32) : rmCloth(fract(hb * 5.0), false);
    // Between two baffles the ray meets the next one's side, or the dark above.
    float up = (pitch - 0.02 - x * way) / max(abs(slip.x), 1e-3);
    col = abs(x) < 0.02 ? wood : up < 0.22 ? wood * mix(0.75, 0.18, up / 0.22) : vec3(0.02);
    col = mix(wood * 0.45, col, 1.0 - smoothstep(0.02, 0.06, rmPx));
    if (mod(i, 6.0) < 0.5) lit = (1.0 - smoothstep(0.026 - soft, 0.026 + soft, abs(x))) * step(0.06, fract(q.z / 2.4)) * 2.6;
  } else if (k < 5.0) {
    // Round lamps and round felt rafts take turns.
    vec2 g = q.xz / vec2(1.5, 1.4), id = floor(g), t = (fract(g) - 0.5) * vec2(1.5, 1.4);
    bool lamp = mod(id.x + id.y, 2.0) < 0.5;
    float R = lamp ? 0.36 : 0.56, r = length(t), in1 = 1.0 - smoothstep(R - soft, R + soft, r);
    // Each hangs clear, so it leaves a soft shade on the plaster.
    col *= 1.0 - 0.3 * (1.0 - smoothstep(R, R + 0.2, length(t + slip * 0.1)));
    if (lamp) { col = mix(col, vec3(0.12), 1.0 - smoothstep(R + 0.025 - soft, R + 0.025 + soft, r)); lit = in1 * (1.1 + 0.4 * exp(-r * r * 12.0)); }
    else col = mix(col, rmCloth(fract(hb + 0.31 * mod(id.x, 3.0)), false) * 1.1 * (0.88 + 0.15 * fine * rmNoise(t * 300.0)), in1);
  } else if (k < 6.0) {
    // A black grid of open cells, with spots set in it.
    vec2 g = q.xz / 0.12, t = abs(fract(g) - 0.5), lp = (fract(q.xz / vec2(1.2, 1.32)) - 0.5) * vec2(1.2, 1.32);
    col = any(notEqual(floor(g), floor((q.xz + slip * 0.07) / 0.12))) ? vec3(0.03) : vec3(0.012);
    col = mix(vec3(0.03), mix(col, vec3(0.075), step(0.44, max(t.x, t.y))), fine);
    float r = length(lp);
    col = mix(col, vec3(0.1), 1.0 - smoothstep(0.1 - soft, 0.1 + soft, r));
    lit = (1.0 - smoothstep(0.075 - soft, 0.075 + soft, r)) * 4.5;
  } else {
    // A cast waffle: deep cells, with a lamp in every second one.
    vec2 g = q.xz / 0.95, id = floor(g), t = (fract(g) - 0.5) * 0.95;
    bool lamp = mod(id.x + id.y, 2.0) < 0.5;
    col = vec3(0.46, 0.45, 0.42) * (0.82 + 0.22 * rmNoise(q.xz * 3.1));
    if (max(abs(t.x), abs(t.y)) < 0.39) {
      // The ray climbs to the cell's side or to its top, 30 cm up.
      vec2 w = (0.39 - t * sign(slip)) / (abs(slip) + 1e-3);
      float up = min(w.x, w.y);
      if (up < 0.3) col *= (w.x < w.y ? 0.62 : 0.5) * (1.0 - 1.5 * up);
      else col *= 0.42;
      // The lamp hangs level with the beams and lights its own cell.
      float r = length(t);
      if (lamp) { col *= 1.6; col = mix(col, vec3(0.02), 1.0 - smoothstep(0.19 - soft, 0.19 + soft, r)); lit = (1.0 - smoothstep(0.17 - soft, 0.17 + soft, r)) * 2.2; }
    }
  }
  return vec4(col, lit);
}`;
