// @ts-check
// Megacity near kit: kitchens.
// A kitchen is a few boxes; one function paints all that shows on them.
// The room's number picks the door style, colours, handles, worktop, tiles and fridge.
// Materials: 31 base units, 32 worktop, tiles and shelves, 33 wall units and pantry, 34 fridge and hood.
// A set drawn mirrored adds 0.4, so the sink stays under its tap.
import { turnedBox } from './turned.js';

/** The kitchen layouts on one wall. */
export const KITCHEN_KINDS = 4;

/**
 * One kitchen as a set's boxes. Its x runs along the wall; the fridge stands at the far end.
 * @param {number} kind 0 wall units, 1 open shelves and a chimney hood, 2 a tall pantry, 3 units on one side and shelves on the other.
 * @param {'b' | 'l' | 'r'} wall The back wall, or a side wall.
 */
export function kitchenSet(kind, wall) {
  /** @type {number[][]} */
  const out = [];
  // A box from x0 + f0 * width to x1 + f1 * width, d0 to d1 out from the wall.
  const box = (/** @type {number} */ x0, /** @type {number} */ f0, /** @type {number} */ x1, /** @type {number} */ f1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ d0, /** @type {number} */ d1, /** @type {number} */ m) =>
    out.push([x0, x1, y0, y1, wall === 'r' ? -d1 : d0, wall === 'r' ? -d0 : d1, m, wall === 'b' ? 1 : 0, f0, f1]);
  // A turned piece at x + f * width, d out from the wall.
  const piece = (/** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ f, /** @type {number} */ y, /** @type {number} */ d, k = 1) => {
    const b = turnedBox(name, x, y, wall === 'r' ? -d : d, k);
    out.push([...b, wall === 'b' ? 1 : 0, f, f]);
  };
  // The run starts after the pantry and ends at the fridge; the hob is at its middle.
  const from = kind === 2 ? 0.6 : 0, mid = (from - 0.75) / 2, left = (from + mid - 0.3) / 2, right = (mid + 0.3 - 0.75) / 2;
  box(from, -0.5, -0.75, 0.5, 0, 0.88, 0, 0.62, 31);
  box(from, -0.5, -0.75, 0.5, 0.88, 0.92, 0, 0.64, 32);
  // The fridge; the last layout has a short one.
  box(-0.72, 0.5, 0, 0.5, 0, kind === 3 ? 1.72 : 2, 0, 0.7, 34);
  // Tiles: up to the wall units, or up the whole wall behind shelves.
  box(from, -0.5, -0.75, 0.5, 0.92, kind === 1 ? 2.1 : kind === 3 ? 1.9 : 1.45, 0, 0.015, 32);
  if (kind === 0 || kind === 2) box(from, -0.5, -0.75, 0.5, 1.45, 2.1, 0, 0.35, 33);
  if (kind === 2) box(0, -0.5, 0.6, -0.5, 0, 2.1, 0, 0.58, 33);
  if (kind === 1 || kind === 3) {
    // A chimney hood over the hob: a canopy and a flue.
    box(mid - 0.3, 0, mid + 0.3, 0, 1.58, 1.68, 0, 0.5, 34);
    box(mid - 0.15, 0, mid + 0.15, 0, 1.68, 2.35, 0, 0.26, 34);
    if (kind === 3) box(from, -0.5, mid - 0.42, 0, 1.45, 2.1, 0, 0.35, 33);
    else {
      box(from, -0.5, mid - 0.42, 0, 1.45, 1.48, 0, 0.24, 32);
      box(from, -0.5, mid - 0.42, 0, 1.82, 1.85, 0, 0.24, 32);
      piece('crockery', left - 0.06, -0.25, 1.48, 0.12);
    }
    box(mid + 0.42, 0, -0.75, 0.5, 1.45, 1.48, 0, 0.24, 32);
    if (kind === 3) box(mid + 0.42, 0, -0.75, 0.5, 1.82, 1.85, 0, 0.24, 32);
    piece('crockery', right + 0.06, 0.25, 1.48, 0.12);
  }
  // The tap behind the sink, a pan on the hob, and something on the worktop.
  piece('tap', left, -0.25, 0.92, 0.17);
  piece('pan', mid + 0.13, 0, 0.92, 0.2);
  piece('worktop jar', right, 0.25, 0.92, 0.18);
  return out;
}

/** GLSL: goes after `rmNoise`, `rmPick` and `rmPx`. */
export const KITCHEN_GLSL = /* glsl */`
// The kitchen's own light: an oven clock, the lamp under a hood.
vec3 rmKitG;
// 1 inside a box of half size h round the origin.
float rmKi(vec2 p, vec2 h, float soft) { return smoothstep(-soft, soft, min(h.x - abs(p.x), h.y - abs(p.y))); }
// Ten fronts: white, cream, sage, forest, navy, charcoal, clay, grey blue, oak, walnut.
vec3 rmKitPaint(float h) {
  return h < 0.14 ? vec3(0.66, 0.64, 0.6) : h < 0.24 ? vec3(0.6, 0.54, 0.43) : h < 0.36 ? vec3(0.27, 0.33, 0.26) : h < 0.46 ? vec3(0.055, 0.13, 0.085) : h < 0.56 ? vec3(0.05, 0.08, 0.16)
    : h < 0.66 ? vec3(0.07, 0.07, 0.075) : h < 0.74 ? vec3(0.46, 0.25, 0.2) : h < 0.82 ? vec3(0.32, 0.41, 0.46) : h < 0.92 ? vec3(0.43, 0.28, 0.14) : vec3(0.16, 0.085, 0.045);
}
// Brushed steel: bright in a band, as a curved sheet shows a lamp.
vec3 rmKitSteel(vec2 p) { return vec3(0.36, 0.37, 0.39) * (0.72 + 0.4 * smoothstep(0.0, 1.0, abs(fract(p.x * 0.9 + p.y * 0.25) * 2.0 - 1.0)) + 0.06 * rmNoise(vec2(p.x * 9.0, p.y * 260.0))); }
// One door or drawer front. r: from its middle, with the handle to +x; size: its whole size.
// opt: the style, the pull, 1 for a drawer, and the handle's end: 1 high, -1 low.
vec3 rmKitDoor(vec3 col, vec2 r, vec2 size, vec4 opt, vec3 metal) {
  float soft = max(rmPx, 0.0012), fine = 1.0 - smoothstep(0.003, 0.009, rmPx);
  vec2 k = size * 0.5 - abs(r);
  float edge = min(k.x, k.y);
  // Slats run up a fluted front.
  if (opt.x > 1.5 && opt.x < 2.5) col *= 1.0 - 0.3 * fine * smoothstep(0.55, 1.0, abs(fract(r.x / 0.028) * 2.0 - 1.0));
  if (opt.x > 0.5 && opt.x < 1.5 && min(size.x, size.y) > 0.17) {
    // Shaker: a sunk panel in a 6 cm frame; its upper edge is in shade.
    float inn = edge - 0.058;
    col *= mix(1.0, 0.86, smoothstep(-soft, soft, inn));
    col *= 1.0 - 0.3 * fine * smoothstep(0.006, 0.0, abs(inn)) * step(0.0, r.y - r.x * 0.2);
  }
  // The gap round each front.
  col *= mix(0.16, 1.0, smoothstep(0.002, 0.002 + soft, edge));
  if (opt.y > 1.5) {
    // No handle: a dark finger groove along the top.
    return col * mix(0.3, 1.0, smoothstep(0.0, soft, abs(k.y - 0.012) - 0.007 + step(0.0, -r.y)));
  }
  vec2 at = opt.z > 0.5 || size.y < 0.3 ? vec2(0.0, min(0.05, size.y * 0.2)) : vec2(size.x * 0.5 - 0.045, opt.w * (size.y * 0.5 - 0.13));
  vec2 b = r - at, hs = opt.y > 0.5 ? vec2(0.013) : opt.z > 0.5 || size.y < 0.3 ? vec2(min(0.09, size.x * 0.3), 0.0055) : vec2(0.0055, 0.075);
  float d = opt.y > 0.5 ? length(b) - 0.014 : max(abs(b.x) - hs.x, abs(b.y) - hs.y);
  // The handle stands off the door, so a soft shade falls below it.
  col *= 1.0 - 0.4 * smoothstep(0.016, 0.0, max(abs(b.x - 0.004) - hs.x, abs(b.y + 0.012) - hs.y));
  return mix(col, metal * (0.8 + 14.0 * clamp(b.y, -0.02, 0.03)), smoothstep(soft, -soft, d));
}
// Marble, butcher block, black stone, terrazzo, concrete or steel. p in metres; a: gloss.
vec4 rmKitTop(vec2 p, float h, float s) {
  float fine = 1.0 - smoothstep(0.004, 0.012, rmPx);
  if (h < 0.26) {
    float v = rmNoise(p * 2.6 + s) + 0.5 * rmNoise(p * 6.5 + s * 3.0);
    return vec4(mix(vec3(0.68, 0.67, 0.65), vec3(0.3, 0.31, 0.33), 0.75 * smoothstep(0.07, 0.0, abs(v - 0.74)) + 0.3 * smoothstep(0.03, 0.0, abs(v - 0.42))), 0.5);
  }
  if (h < 0.48) {
    float strip = floor(p.y / 0.04), along = p.x / 0.32 + rmHash(vec2(strip, s)) * 5.0;
    return vec4(vec3(0.5, 0.33, 0.16) * mix(1.0, 0.72 + 0.5 * rmHash(vec2(strip, floor(along))), fine) * (0.93 + 0.14 * rmNoise(vec2(p.x * 9.0, p.y * 170.0))), 0.2);
  }
  if (h < 0.64) return vec4(vec3(0.028, 0.028, 0.032) + fine * 0.22 * step(0.94, rmHash(floor(p * 420.0))), 0.9);
  if (h < 0.78) {
    vec2 c = floor(p * 55.0);
    float chip = rmHash(c + s);
    return vec4(mix(vec3(0.63, 0.61, 0.56), chip > 0.93 ? vec3(0.5, 0.26, 0.18) : chip > 0.86 ? vec3(0.22, 0.27, 0.25) : vec3(0.78, 0.76, 0.7), fine * step(0.72, chip)), 0.45);
  }
  if (h < 0.9) return vec4(vec3(0.4, 0.4, 0.39) * (0.8 + 0.3 * rmNoise(p * 5.0 + s) + 0.1 * rmNoise(p * 31.0)), 0.25);
  return vec4(rmKitSteel(p.yx * 0.6), 1.1);
}
// Wall tiles: brick bond, tall stacked colour, hand-made squares, small mosaic, or a slab of the worktop.
vec4 rmKitTile(vec2 p, float h, float s, float top) {
  float soft = max(rmPx, 0.001), fine = 1.0 - smoothstep(0.004, 0.012, rmPx);
  vec3 tone = rmKitPaint(fract(h * 37.0) * 0.82);
  if (h < 0.3) {
    // White brick bond, 15 by 7.5 cm, with grey grout.
    float row = floor(p.y / 0.075);
    vec2 r = vec2(fract(p.x / 0.15 + 0.5 * mod(row, 2.0)), fract(p.y / 0.075)), k = (0.5 - abs(r - 0.5)) * vec2(0.15, 0.075);
    return vec4(mix(vec3(0.4, 0.4, 0.39), vec3(0.7, 0.69, 0.66) * (0.94 + 0.08 * rmHash(vec2(floor(p.x / 0.15 + 0.5 * mod(row, 2.0)), row))), mix(0.9, smoothstep(0.002, 0.002 + soft, min(k.x, k.y)), fine)), 0.6);
  }
  if (h < 0.5) {
    // Tall tiles stacked in a colour, 6 by 20 cm.
    vec2 c = floor(p / vec2(0.06, 0.2)), k = (0.5 - abs(fract(p / vec2(0.06, 0.2)) - 0.5)) * vec2(0.06, 0.2);
    return vec4(mix(tone * 0.5 + 0.1, mix(tone, vec3(0.66), 0.25) * (0.86 + 0.24 * rmHash(c + s)), mix(0.92, smoothstep(0.0015, 0.0015 + soft, min(k.x, k.y)), fine)), 0.8);
  }
  if (h < 0.7) {
    // Hand-made squares: every tile takes the glaze its own way.
    vec2 c = floor(p / 0.1), k = (0.5 - abs(fract(p / 0.1) - 0.5)) * 0.1;
    float g = rmHash(c + s * 3.0);
    return vec4(mix(vec3(0.5, 0.48, 0.44), mix(tone, vec3(0.7, 0.68, 0.62), 0.55) * (0.7 + 0.5 * g) * (0.92 + 0.16 * rmNoise(p * 40.0)), mix(0.9, smoothstep(0.002, 0.002 + soft, min(k.x, k.y)), fine)), 0.75);
  }
  if (h < 0.84) {
    // Penny rounds in two tones.
    vec2 g = vec2(p.x / 0.03, p.y / 0.026), c = floor(vec2(g.x + 0.5 * mod(floor(g.y), 2.0), g.y));
    float d = length((fract(vec2(g.x + 0.5 * mod(floor(g.y), 2.0), g.y)) - 0.5) * vec2(0.03, 0.026));
    return vec4(mix(vec3(0.5, 0.5, 0.48), rmHash(c + s) < 0.22 ? tone : vec3(0.68, 0.67, 0.63), mix(0.8, smoothstep(0.0125, 0.0125 - soft, d), fine)), 0.6);
  }
  return rmKitTop(p, top, s);
}
// Paints a kitchen box. q: the place; n: the face; c, e: the box; m: its material; midX: the room's middle.
// Gives the colour, and the gloss in a.
vec4 rmKitchen(vec3 q, vec3 n, vec3 c, vec3 e, float m, float s, float midX) {
  rmKitG = vec3(0.0);
  float flip = step(0.2, fract(m + 0.05)), kind = floor(m + 0.3), soft = max(rmPx, 0.0012), fine = 1.0 - smoothstep(0.003, 0.009, rmPx);
  bool onX = e.z > e.x;
  vec3 f = q - c;
  float w = onX ? e.z : e.x, dep = onX ? e.x : e.z, a = (onX ? f.z : f.x) * (flip > 0.5 ? -1.0 : 1.0);
  // How far out from the wall, from the box's middle.
  float outw = onX ? f.x * sign(midX - c.x) : f.z;
  bool front = (onX ? abs(n.x) : abs(n.z)) > 0.5, island = dep > 0.4;
  // What this kitchen is made of.
  float hf = rmPick(s, 60.0), style = floor(rmPick(s, 61.0) * 4.0), pull = style > 2.5 ? 2.0 : floor(rmPick(s, 62.0) * 2.0), wt = rmPick(s, 63.0);
  vec3 paint = rmKitPaint(hf), metal = rmPick(s, 64.0) < 0.5 ? vec3(0.6, 0.42, 0.17) : rmPick(s, 64.0) < 0.8 ? vec3(0.03) : vec3(0.45, 0.46, 0.48);
  bool dark = rmPick(s, 65.0) < 0.35;
  vec3 steel = dark ? vec3(0.035, 0.035, 0.04) : rmKitSteel(vec2(a, f.y));
  // Wall units sometimes take a second tone: white over colour, oak over white.
  vec3 upper = rmPick(s, 66.0) < 0.35 ? rmKitPaint(hf < 0.24 ? 0.87 : 0.05) : paint;
  if (kind > 32.5 && kind < 33.5) paint = upper;
  // Wood fronts show their grain.
  bool wood = (kind > 32.5 && kind < 33.5 ? (rmPick(s, 66.0) < 0.35 ? hf < 0.24 : hf > 0.82) : hf > 0.82);
  vec2 fp = vec2(a, f.y + e.y);
  if (wood) paint *= 0.84 + 0.3 * rmNoise(vec2(a * 4.0 + s, f.y * (style > 1.5 ? 6.0 : 70.0) + a * (style > 1.5 ? 90.0 : 0.0))) * fine + 0.02;
  if (kind < 31.5) {
    if (!front || e.y < 0.2) return vec4(paint, 0.15);
    // The plinth is set back, in shade.
    if (fp.y < 0.1) return vec4(vec3(0.018), 0.0);
    bool oven = w > 0.75 && !island;
    if (oven && abs(a) < 0.3) {
      // The oven: knobs and a clock, a handle, a dark window.
      vec2 o = vec2(a, fp.y - 0.1);
      float top = 2.0 * e.y - 0.1;
      vec3 col = steel;
      if (o.y > top - 0.1) {
        vec2 kn = vec2(mod(abs(a) + 0.045, 0.09) - 0.045, o.y - top + 0.05);
        col = mix(col, dark ? vec3(0.3) : vec3(0.05), smoothstep(soft, -soft, length(kn) - 0.015) * step(0.07, abs(a)) * step(abs(a), 0.25));
        float clock = rmKi(vec2(a, o.y - top + 0.05), vec2(0.04, 0.014), soft);
        col = mix(col, vec3(0.01), clock);
        rmKitG = vec3(0.3, 1.0, 0.5) * 0.9 * clock * step(0.35, rmHash(floor(vec2(a * 220.0, o.y * 90.0))));
      } else if (o.y > 0.14) {
        vec2 g = vec2(a, o.y - 0.14 - (top - 0.34) * 0.5);
        col = mix(col, vec3(0.012, 0.013, 0.016) + 0.05 * smoothstep(-0.2, 0.25, g.y + g.x * 0.6), rmKi(g, vec2(0.23, (top - 0.34) * 0.5 - 0.02), soft));
        float bar = rmKi(vec2(a, o.y - top + 0.145), vec2(0.24, 0.008), soft);
        col = mix(col * (1.0 - 0.35 * rmKi(vec2(a, o.y - top + 0.165), vec2(0.24, 0.012), 0.01)), vec3(0.5, 0.51, 0.53), bar);
      }
      col *= mix(0.2, 1.0, smoothstep(0.002, 0.002 + soft, min(0.3 - abs(a), abs(o.y - 0.14))));
      return vec4(col, 0.9);
    }
    float side = oven ? sign(a) : 0.0, x0 = oven ? abs(a) - 0.3 : a + w, len = oven ? w - 0.3 : 2.0 * w;
    float nc = max(1.0, floor(len / 0.5 + 0.5)), cw = len / nc, ci = floor(x0 / cw), hc = rmHash(vec2(ci + side * 7.0 + 3.0, s)), bh = 2.0 * e.y - 0.1;
    vec2 r = vec2((fract(x0 / cw) - 0.5) * cw, fp.y - 0.1 - bh * 0.5);
    if (oven && side < 0.0 && ci < 0.5 && rmPick(s, 67.0) < 0.6) {
      // A dishwasher beside the sink: a plain front with a long handle.
      vec3 col = steel * mix(0.2, 1.0, smoothstep(0.002, 0.002 + soft, min(cw * 0.5 - abs(r.x), bh * 0.5 - abs(r.y))));
      col *= mix(0.4, 1.0, smoothstep(0.0, soft, abs(r.y - bh * 0.5 + 0.1) - 0.002));
      return vec4(mix(col, vec3(0.5, 0.51, 0.53), rmKi(r - vec2(0.0, bh * 0.5 - 0.05), vec2(cw * 0.5 - 0.06, 0.007), soft)), 0.9);
    }
    if (hc < 0.32) {
      // A stack of drawers: a shallow one over two deep ones.
      float y = fp.y - 0.1, top = bh - 0.16, row = y > top ? 2.0 : floor(y / (top * 0.5));
      vec2 size = vec2(cw, row > 1.5 ? 0.16 : top * 0.5);
      return vec4(rmKitDoor(paint * (0.96 + 0.08 * rmHash(vec2(ci + row, s))), vec2(r.x, y - (row > 1.5 ? top + 0.08 : (row + 0.5) * top * 0.5)), size, vec4(style, pull, 1.0, 1.0), metal), 0.25);
    }
    // One door, or two when the unit is wide; their handles meet in the middle.
    float two = step(0.52, cw), leaf = two > 0.5 ? sign(r.x) : (hc < 0.66 ? 1.0 : -1.0);
    vec2 dr = two > 0.5 ? vec2(-leaf * (abs(r.x) - cw * 0.25), r.y) : vec2(r.x * leaf, r.y);
    return vec4(rmKitDoor(paint, dr, vec2(two > 0.5 ? cw * 0.5 : cw, bh), vec4(style, pull, 0.0, 1.0), metal), 0.25);
  }
  if (kind < 32.5) {
    if (e.y >= 0.03) return front ? rmKitTile(fp, rmPick(s, 68.0), s, wt) : vec4(0.5, 0.5, 0.48, 0.0);
    // A shelf is a plank: oak, white or black.
    if (dep < 0.2) { float sh = rmPick(s, 69.0); return vec4(sh < 0.5 ? vec3(0.44, 0.29, 0.15) * (0.85 + 0.3 * rmNoise(vec2(a * 5.0, outw * 90.0))) : sh < 0.8 ? vec3(0.64, 0.62, 0.58) : vec3(0.03), 0.2); }
    vec4 top = rmKitTop(vec2(a, outw), wt, s);
    if (n.y < 0.5 || island) return top;
    // The sink: a steel bowl sunk in the worktop, with its drain.
    float sx = -0.5 * w - 0.15, hw = min(0.24, w - abs(sx) - 0.04);
    vec2 sk = vec2(a - sx, outw - 0.03);
    if (hw > 0.1) {
      float rim = rmKi(sk, vec2(hw, 0.19), soft), bowl = rmKi(sk, vec2(hw - 0.018, 0.172), soft);
      vec3 in0 = vec3(0.2, 0.21, 0.22) * (0.25 + 1.5 * smoothstep(0.0, 0.2, min(hw - 0.018 - abs(sk.x), 0.172 - abs(sk.y))));
      in0 = mix(in0, vec3(0.02), smoothstep(soft, -soft, length(sk) - 0.022));
      top = mix(top, vec4(mix(vec3(0.5, 0.51, 0.53), in0, bowl), 1.0), rim);
    }
    if (w > 0.75) {
      // The hob: black glass with four rings, or steel with cast grates.
      vec2 hb = vec2(a, outw - 0.01), ring = vec2(abs(hb.x) - 0.13, abs(hb.y) - 0.105);
      float on = rmKi(hb, vec2(0.28, 0.24), soft), rr = length(ring);
      vec3 col = vec3(0.012, 0.012, 0.015);
      if (rmPick(s, 70.0) < 0.5) col += 0.2 * fine * smoothstep(0.004, 0.0, abs(rr - (hb.x * hb.y > 0.0 ? 0.085 : 0.065)));
      else {
        col = rmKitSteel(hb) * 0.8;
        col = mix(col, vec3(0.02), smoothstep(soft, -soft, rr - 0.04));
        col = mix(col, vec3(0.03), fine * max(smoothstep(0.007, 0.004, abs(ring.x)), smoothstep(0.007, 0.004, abs(ring.y))) * step(rr, 0.1));
      }
      top = mix(top, vec4(col, 1.0), on);
    }
    return top;
  }
  if (kind < 33.5) {
    if (!front) return vec4(paint * (n.y < -0.5 ? 0.7 : 1.0), 0.15);
    bool pantry = e.y > 0.6;
    if (!pantry && w > 0.75 && abs(a) < 0.3 && fp.y < 0.09) {
      // The extractor is built in under the middle unit.
      rmKitG = vec3(1.0, 0.8, 0.5) * 0.25 * rmKi(vec2(a, fp.y - 0.02), vec2(0.2, 0.008), soft);
      return vec4(steel, 0.9);
    }
    float nc = max(1.0, floor(2.0 * w / 0.5 + 0.5)), cw = 2.0 * w / nc, ci = floor((a + w) / cw), y0 = !pantry && abs(a) < 0.3 && w > 0.75 ? 0.09 : 0.0;
    vec2 r = vec2((fract((a + w) / cw) - 0.5) * cw, 0.0), size = vec2(cw, 2.0 * e.y - y0);
    float low = 1.0;
    if (pantry) {
      // A tall unit: a long door below a short one.
      low = step(fp.y, 1.38);
      size.y = low > 0.5 ? 1.38 : 2.0 * e.y - 1.38;
      r.y = fp.y - (low > 0.5 ? 0.69 : 1.38 + size.y * 0.5);
      if (fp.y < 0.1) return vec4(vec3(0.018), 0.0);
    } else r.y = fp.y - y0 - size.y * 0.5;
    float two = step(0.52, cw), leaf = two > 0.5 ? sign(r.x) : (rmHash(vec2(ci + 11.0, s)) < 0.5 ? 1.0 : -1.0);
    vec2 dr = two > 0.5 ? vec2(-leaf * (abs(r.x) - cw * 0.25), r.y) : vec2(r.x * leaf, r.y);
    size.x = two > 0.5 ? cw * 0.5 : cw;
    vec3 col = rmKitDoor(paint, dr, size, vec4(style, pull, 0.0, pantry && low < 0.5 ? -1.0 : pantry ? 1.0 : -1.0), metal);
    vec2 k = size * 0.5 - abs(dr);
    if (!pantry && rmPick(s, 71.0) < 0.3 && min(k.x, k.y) > 0.058) {
      // Glass doors: shelves and stacks of crockery show in the dark inside.
      vec2 g = vec2(fp.x, fp.y - y0);
      float stack = floor(g.x / 0.085), tall = 0.04 + 0.12 * rmHash(vec2(stack, floor(g.y / 0.2) + s)), up = mod(g.y, 0.2);
      col = vec3(0.03, 0.032, 0.036) + 0.03 * smoothstep(-0.2, 0.3, dr.x + dr.y);
      col = mix(col, mix(vec3(0.5, 0.49, 0.46), rmKitPaint(rmHash(vec2(stack, s))), 0.4) * 0.55, fine * step(0.02, up) * step(up, 0.02 + tall) * step(0.012, abs(fract(g.x / 0.085) - 0.5) * 0.085 - 0.004 + 0.02) * step(0.35, rmHash(vec2(stack + 5.0, floor(g.y / 0.2)))));
      col = mix(col, paint * 0.7, step(up, 0.016));
    }
    return vec4(col, 0.25);
  }
  if (e.y > 0.7) {
    // The fridge: steel with two doors over a drawer, steel with a top freezer, an old round one, or built in.
    float fk = floor(rmPick(s, 72.0) * 4.0), tall = 2.0 * e.y;
    if (tall < 1.9) fk = 2.0;
    vec3 body = fk < 1.5 ? steel : fk < 2.5 ? rmKitPaint(rmPick(s, 73.0) * 0.82) * 1.1 + 0.03 : paint;
    if (fk > 1.5 && fk < 2.5 && rmPick(s, 73.0) < 0.2) body = vec3(0.5, 0.06, 0.05);
    if (!front) return vec4(fk < 1.5 ? steel * 0.8 : body, fk < 2.5 ? 0.8 : 0.2);
    vec3 col = body, bright = vec3(0.55, 0.56, 0.58);
    if (fk < 0.5) {
      // Two doors down to a freezer drawer; long handles meet in the middle.
      float split = 0.72;
      col *= mix(0.2, 1.0, smoothstep(0.002, 0.002 + soft, min(abs(fp.y - split), fp.y > split ? abs(a) : 1.0)));
      col = mix(col, bright, max(rmKi(vec2(abs(a) - 0.035, fp.y - split - (tall - split) * 0.5), vec2(0.008, (tall - split) * 0.5 - 0.12), soft), rmKi(vec2(a, fp.y - split + 0.07), vec2(w - 0.08, 0.008), soft)));
      // A water and ice door in the left half.
      col = mix(col, vec3(0.02), rmKi(vec2(a + w * 0.5, fp.y - 1.25), vec2(0.07, 0.11), soft));
    } else if (fk < 1.5) {
      float split = tall - 0.52;
      col *= mix(0.2, 1.0, smoothstep(0.002, 0.002 + soft, abs(fp.y - split)));
      col = mix(col, bright, max(rmKi(vec2(a + w - 0.06, fp.y - split + 0.3), vec2(0.008, 0.22), soft), rmKi(vec2(a + w - 0.06, fp.y - split - 0.2), vec2(0.008, 0.13), soft)));
    } else if (fk < 2.5) {
      // Round shoulders, a chrome latch handle and a small badge.
      float split = tall - 0.42;
      vec2 k = vec2(w - abs(a), min(fp.y, tall - fp.y));
      col *= 0.7 + 0.3 * smoothstep(0.0, 0.09, min(k.x, k.y));
      col *= mix(0.25, 1.0, smoothstep(0.003, 0.003 + soft, abs(fp.y - split)));
      col = mix(col, bright, max(rmKi(vec2(a + w - 0.07, fp.y - split + 0.2), vec2(0.011, 0.11), soft), rmKi(vec2(a + w - 0.07, fp.y - split - 0.12), vec2(0.011, 0.06), soft)));
      col = mix(col, bright, rmKi(vec2(a - w + 0.13, fp.y - tall + 0.09), vec2(0.06, 0.012), soft));
    } else {
      float low = step(fp.y, 1.2);
      vec2 size = vec2(2.0 * w, low > 0.5 ? 1.1 : tall - 1.2);
      if (fp.y < 0.1) return vec4(vec3(0.018), 0.0);
      col = rmKitDoor(col, vec2(-a, fp.y - (low > 0.5 ? 0.65 : 1.2 + size.y * 0.5)), size, vec4(style, pull, 0.0, low > 0.5 ? 1.0 : -1.0), metal);
    }
    return vec4(col, fk < 2.5 ? 0.9 : 0.25);
  }
  // The hood: steel, black, copper or white, with a lamp underneath.
  float hk = rmPick(s, 74.0);
  vec3 col = hk < 0.45 ? rmKitSteel(vec2(a, f.y) * 1.4) : hk < 0.65 ? vec3(0.03) : hk < 0.82 ? vec3(0.5, 0.25, 0.12) * (0.75 + 0.5 * rmNoise(vec2(a, f.y) * 9.0)) : vec3(0.66, 0.64, 0.6);
  if (n.y < -0.5 && w > 0.2) { float lamp = rmKi(vec2(abs(a) - 0.15, outw), vec2(0.035, 0.035), soft); col = mix(col * 0.5, vec3(0.8), lamp); rmKitG = vec3(1.0, 0.82, 0.55) * 1.6 * lamp; }
  if (front && w > 0.2) col *= mix(0.55, 1.0, smoothstep(0.0, soft, abs(fp.y - 0.03) - 0.004));
  return vec4(col, hk < 0.82 ? 0.9 : 0.2);
}`;
