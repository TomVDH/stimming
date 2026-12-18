// @ts-check
// Megacity near kit: the things that stand by the glass.
// Each is a small set of real shapes, placed at the window the ray comes in by.
// A window's code picks a pair of sets; the window's own number picks one, and each piece's kind.
// Materials 45 to 49 are painted boxes: 45 radio, 46 photograph, 47 aquarium, 48 pile of books, 49 grow strip.
import { turnedBox as T } from './turned.js';

/** The sets a window code picks from. */
export const SILL_ALTS = 2;

// A set stands within 0.33 m each side, 0.12 m front and back; a lit one may be 0.95 m tall, another 0.42 m.
/** Two sets for each code: ten everyday things, then four that stay lit. */
export const SILL_SETS = [
  // 1: plants.
  [T('succulent', -0.2, 0, 0), T('succulent', 0, 0, 0.02, 1.15), T('succulent', 0.2, 0, -0.01, 0.9)],
  [T('sill plant', -0.16, 0, 0), T('succulent', 0.06, 0, 0.03), T('curio two', 0.22, 0, -0.01, 0.8)],
  // 2: books and tea.
  [[-0.16, 0.1, 0, 0.12, -0.09, 0.09, 48], T('cup', -0.02, 0.12, 0), T('succulent', 0.22, 0, 0, 0.9)],
  [[-0.27, -0.05, 0, 0.08, -0.08, 0.08, 48], T('cup', -0.16, 0.08, 0), T('teapot', 0.14, 0, 0, 0.75)],
  // 3: a drink, or fruit.
  [T('bottle', -0.14, 0, -0.02), T('drinking glass', 0.02, 0, 0.03), T('drinking glass', 0.15, 0, -0.03)],
  [T('fruit bowl', -0.06, 0, 0, 0.68), T('bottle', 0.2, 0, 0)],
  // 4: candles.
  [T('candle', -0.14, 0, 0, 1, 1.25), T('candle', 0, 0, 0.03, 1, 0.75), T('candle', 0.13, 0, -0.02, 1, 1)],
  [T('candle', -0.14, 0, 0, 1, 1.3), T('candle', -0.03, 0, 0.03, 1, 0.9), T('curio', 0.17, 0, 0, 0.9)],
  // 5: a small lamp.
  [T('table lamp', 0, 0, 0, 0.85)],
  [T('table lamp', -0.14, 0, 0, 0.8), [0, 0.22, 0, 0.07, -0.08, 0.08, 48], T('curio', 0.11, 0.07, 0, 0.7)],
  // 6: a radio; its aerial is a thin box.
  [[-0.17, 0.17, 0, 0.18, -0.07, 0.07, 45], [0.13, 0.135, 0.18, 0.36, 0, 0.005, 20]],
  [T('curio two', -0.16, 0, 0), [0.02, 0.24, 0, 0.13, -0.05, 0.05, 45]],
  // 7: photographs and flowers.
  [[-0.27, -0.14, 0, 0.19, -0.03, -0.015, 46], [-0.12, -0.02, 0, 0.14, 0.03, 0.045, 46], T('flowers', 0.17, 0, 0, 0.68)],
  [T('flowers', -0.12, 0, 0, 0.7), [0.08, 0.26, 0, 0.14, -0.01, 0.005, 46]],
  // 8: books on end.
  [[-0.17, 0.15, 0, 0.21, -0.07, 0.07, 9], [-0.2, -0.17, 0, 0.13, -0.06, 0.06, 3], [0.15, 0.18, 0, 0.13, -0.06, 0.06, 3]],
  [[-0.24, 0, 0, 0.21, -0.07, 0.07, 9], [0, 0.03, 0, 0.13, -0.06, 0.06, 20], T('curio', 0.17, 0, 0)],
  // 9: a fish bowl.
  [T('fish bowl', 0, 0, 0)],
  [T('fish bowl', -0.12, 0, 0, 0.85), T('succulent', 0.18, 0, 0.02)],
  // 10: a soft toy, and building blocks.
  [T('toy', 0, 0, 0)],
  [T('toy', -0.12, 0, 0, 0.9), [0.08, 0.13, 0, 0.05, -0.04, 0.01, 19], [0.15, 0.2, 0, 0.05, 0, 0.05, 17], [0.11, 0.16, 0.05, 0.1, -0.02, 0.03, 16]],
  // 11: plants under a grow light.
  [[-0.31, -0.295, 0, 0.9, -0.01, 0.01, 3], [0.295, 0.31, 0, 0.9, -0.01, 0.01, 3], [-0.3, 0.3, 0.44, 0.455, -0.09, 0.09, 3], [-0.3, 0.3, 0.885, 0.9, -0.09, 0.09, 3],
    [-0.27, 0.27, 0.43, 0.44, -0.015, 0.015, 49], [-0.27, 0.27, 0.875, 0.885, -0.015, 0.015, 49],
    T('succulent', -0.19, 0, 0), T('sill plant', 0.04, 0, 0, 0.9), T('succulent', 0.22, 0, 0, 0.9), T('sill plant', -0.14, 0.455, 0, 0.85), T('succulent', 0.08, 0.455, 0), T('succulent', 0.22, 0.455, 0, 1.1)],
  [[-0.27, 0.27, 0, 0.1, -0.07, 0.07, 7], T('sill plant', -0.14, 0.09, 0, 0.6), T('sill plant', 0.1, 0.09, 0, 0.6), [0.275, 0.29, 0, 0.5, -0.008, 0.008, 3], [-0.25, 0.29, 0.5, 0.512, -0.015, 0.015, 49]],
  // 12: an aquarium under its lid.
  [[-0.27, 0.27, 0, 0.32, -0.1, 0.1, 47], [-0.275, 0.275, 0.32, 0.345, -0.105, 0.105, 3]],
  [[-0.15, 0.15, 0, 0.46, -0.1, 0.1, 47], [-0.155, 0.155, 0.46, 0.485, -0.105, 0.105, 3]],
  // 13: lava lamps.
  [T('lava lamp', 0, 0, 0, 0.9)],
  [T('lava lamp', -0.11, 0, 0, 0.85), T('lava lamp', 0.1, 0, 0.02, 0.62)],
  // 14: a night light.
  [T('night light', 0, 0, 0)],
  [T('night light', -0.1, 0, 0, 0.85), T('succulent', 0.16, 0, 0.02)],
];

/** GLSL: goes after `KITCHEN_GLSL`, whose helpers it uses. */
export const GADGET_GLSL = /* glsl */`
// Paints a small box: a radio, a photograph, an aquarium, a pile of books, a grow strip.
// Its own light goes to rmKitG. The glass looks in at the +z face.
vec4 rmGadget(vec3 q, vec3 n, vec3 c, vec3 e, float m, float s) {
  rmKitG = vec3(0.0);
  vec3 f = q - c;
  float soft = max(rmPx, 0.001), fine = 1.0 - smoothstep(0.002, 0.007, rmPx);
  vec2 p = vec2(f.x, f.y);
  bool front = n.z > 0.5;
  if (m < 45.5) {
    // A radio: wood, coloured or black; a cloth speaker, a lit dial, two knobs.
    float k = rmPick(s, 91.0);
    vec3 body = k < 0.4 ? vec3(0.36, 0.2, 0.1) * (0.85 + 0.3 * rmNoise(vec2(f.x * 6.0, f.y * 90.0))) : k < 0.7 ? rmKitPaint(fract(k * 13.0) * 0.82) : vec3(0.04);
    if (!front) return vec4(body, 0.3);
    vec2 sp = p - vec2(-e.x * 0.42, 0.0);
    float cloth = rmKi(sp, vec2(e.x * 0.42, e.y * 0.72), soft);
    body = mix(body, vec3(0.42, 0.34, 0.22) * (0.75 + 0.25 * fine * sin(p.x * 900.0) * sin(p.y * 900.0)), cloth);
    float dial = rmKi(p - vec2(e.x * 0.48, e.y * 0.35), vec2(e.x * 0.36, e.y * 0.22), soft);
    body = mix(body, vec3(0.05), dial);
    rmKitG = vec3(1.0, 0.62, 0.22) * dial * (0.9 - 0.7 * smoothstep(0.004, 0.0, abs(p.x - e.x * (0.3 + 0.4 * rmPick(s, 92.0)))));
    vec2 kn = vec2(abs(p.x - e.x * 0.48) - e.x * 0.2, p.y + e.y * 0.42);
    return vec4(mix(body, vec3(0.6, 0.57, 0.5), smoothstep(soft, -soft, length(kn) - e.y * 0.17)), 0.4);
  }
  if (m < 46.5) {
    // A photograph in a frame: a head and shoulders, or hills under a sky.
    float k = rmHash(vec2(floor(c.x * 31.0), s));
    vec3 frame = k < 0.3 ? vec3(0.55, 0.4, 0.16) : k < 0.55 ? vec3(0.03) : k < 0.8 ? vec3(0.34, 0.2, 0.1) : vec3(0.66, 0.64, 0.6);
    if (!front) return vec4(frame * 0.8, 0.5);
    float in1 = rmKi(p, e.xy - 0.012, soft), in2 = rmKi(p, e.xy - 0.024, soft);
    vec3 pic;
    if (fract(k * 7.0) < 0.55) {
      vec3 bg = mix(vec3(0.3, 0.33, 0.36), vec3(0.5, 0.42, 0.34), fract(k * 3.0));
      float body = smoothstep(soft, -soft, length((p - vec2(0.0, -e.y * 0.75)) / vec2(1.3, 1.0)) - e.y * 0.5), head = smoothstep(soft, -soft, length(p - vec2(0.0, e.y * 0.12)) - e.x * 0.3);
      pic = mix(mix(bg, rmKitPaint(fract(k * 11.0)) * 0.8, body), vec3(0.5, 0.34, 0.25), head);
    } else pic = p.y > e.y * (0.1 * sin(p.x * 60.0 + k * 9.0) - 0.1) ? mix(vec3(0.5, 0.56, 0.62), vec3(0.72, 0.6, 0.45), fract(k * 5.0)) : vec3(0.12, 0.2, 0.12) * (0.7 + 2.0 * (p.y + e.y));
    return vec4(mix(frame, mix(vec3(0.7, 0.68, 0.62), pic, in2), in1), 0.5);
  }
  if (m < 47.5) {
    // An aquarium: lit water, gravel, weed, and fish that cross it.
    if (n.y > 0.5) return vec4(vec3(0.03), 0.3);
    vec2 w = front || n.z < -0.5 ? p : vec2(f.z, f.y);
    vec3 water = mix(vec3(0.02, 0.2, 0.26), vec3(0.08, 0.5, 0.55), smoothstep(-e.y, e.y, w.y)) * (0.9 + 0.12 * sin(w.x * 40.0 + uRoomT * 0.8) * sin(w.y * 31.0 - uRoomT * 0.5));
    float weed = 0.0, fish = 0.0;
    vec3 fc = vec3(1.0, 0.4, 0.08);
    for (int i = 0; i < 4; i++) {
      float k = float(i), hx = rmHash(vec2(k + 3.0, s));
      float wx = (hx - 0.5) * 1.7 * e.x, tall = e.y * (0.5 + 1.0 * rmHash(vec2(s, k)));
      weed = max(weed, smoothstep(soft, -soft, abs(w.x - wx - 0.012 * sin(w.y * 30.0 + uRoomT + k)) - 0.007) * step(w.y + e.y, tall));
      // A fish turns round at each end of the glass.
      float ph = uRoomT * (0.11 + 0.05 * hx) + k * 1.7, sw = sin(ph), dir = cos(ph) > 0.0 ? 1.0 : -1.0;
      vec2 fp = (w - vec2(sw * e.x * 0.75, (hx - 0.5) * e.y * 1.1 + 0.01 * sin(ph * 5.0))) * vec2(dir, 1.0);
      float one = max(smoothstep(soft, -soft, (length(fp / vec2(0.026, 0.012)) - 1.0) * 0.012), smoothstep(soft, -soft, max(abs(fp.y) - 0.45 * (-0.02 - fp.x) - 0.003, abs(fp.x + 0.031) - 0.011)));
      if (one > fish) { fish = one; fc = i == 1 ? vec3(0.25, 0.6, 1.0) : i == 3 ? vec3(1.0, 0.85, 0.2) : vec3(1.0, 0.4, 0.08); }
    }
    water = mix(water, vec3(0.05, 0.3, 0.1), weed);
    water = mix(water, fc, fish);
    water = mix(water, vec3(0.45, 0.4, 0.3) * (0.7 + 0.5 * rmHash(floor(w * 260.0))), step(w.y + e.y, 0.035 + 0.008 * sin(w.x * 50.0)));
    rmKitG = water * 1.5;
    return vec4(water * 0.2, 1.2);
  }
  if (m < 48.5) {
    // Books lying in a pile: each has its own cover, and pages on the open sides.
    float bk = floor((f.y + e.y) / 0.036), fy = fract((f.y + e.y) / 0.036), h = rmHash(vec2(bk, s + floor(c.x * 17.0)));
    vec3 cover = rmMat(5.0 + h * 0.9, 0.0);
    if (n.y > 0.5) return vec4(cover, 0.2);
    // Each book sits a little off the one below; the spine faces the glass on some.
    bool pages = (front ? h > 0.45 : true) && fy > 0.14 && fy < 0.86;
    vec3 col = pages ? vec3(0.66, 0.62, 0.52) * (0.9 + 0.1 * fine * step(0.5, fract(f.y * 700.0))) : cover;
    if (front && !pages && h <= 0.45) col = mix(col, vec3(0.7, 0.6, 0.35), fine * rmKi(vec2(f.x - (h - 0.2) * e.x, fy - 0.5), vec2(e.x * 0.35, 0.09), 0.01));
    return vec4(col * mix(0.5, 1.0, smoothstep(0.0, 0.1, min(fy, 1.0 - fy))), 0.15);
  }
  // A grow strip: pink-white, single lamps up close.
  vec3 grow = mix(vec3(1.0, 0.4, 0.8), vec3(1.0, 0.9, 0.97), 0.45);
  rmKitG = grow * (n.y < -0.5 ? 2.6 + 1.2 * fine * cos(f.x * 260.0) : 0.5);
  return vec4(vec3(0.3), 0.0);
}`;
