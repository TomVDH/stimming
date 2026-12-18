// @ts-check
// Megacity near kit: the room's own surfaces.
// Wall paints, feature walls, ceilings, skirting, architraves and doors, all painted on flat faces.
// The room's number picks each one; a flat's doors share one style.
// Goes after `FURNITURE_GLSL`: it uses `rmTimber`, `rmKitPaint` and `rmKi`.

/** The wall paints, in the order of their numbers. */
export const PAINTS = ['Sand', 'Sage', 'Grey blue', 'Off-white', 'Clay', 'Warm white', 'Greige', 'Dusty pink', 'Ochre', 'Ink blue', 'Forest green', 'Lilac grey'];
/** The feature walls, in the order of their numbers. */
export const FEATURES = ['Deep colour', 'Wood slats', 'Brick', 'Tile', 'Wallpaper', 'Wainscot', 'Full panelling', 'Board and batten', 'Concrete', 'Two tones and a rail', 'Limewash', 'Veneer panels'];
/** The wallpapers. */
export const PAPERS = ['Stripes', 'Dots', 'Diamonds', 'Check', 'Trellis', 'Leaves', 'Fans', 'Chevron'];
/** The ceilings. */
export const CEILINGS = ['Cornice', 'Deep cornice', 'Beams', 'Board-marked concrete', 'Ceiling rose', 'Coffers', 'Boards', 'Tray', 'Pressed tin', 'Plain'];
/** The door styles. */
export const DOORS = ['Two panels', 'Four panels', 'Six panels', 'One panel', 'Flush veneer', 'Flush', 'Glazed top', 'Louvres', 'Five panels', 'Ledged boards'];

export const SURFACES_GLSL = /* glsl */`
// The flat's door style and door colour, as numbers from 0 to 1.
vec2 rmDoorK;
// Twelve wall paints; five are near white.
vec3 rmWallPaint(float t) {
  return t < 1.0 ? vec3(0.62, 0.55, 0.45) : t < 2.0 ? vec3(0.5, 0.54, 0.47) : t < 3.0 ? vec3(0.47, 0.5, 0.55) : t < 4.0 ? vec3(0.72, 0.7, 0.66) : t < 5.0 ? vec3(0.58, 0.48, 0.46)
    : t < 6.0 ? vec3(0.74, 0.7, 0.62) : t < 7.0 ? vec3(0.58, 0.56, 0.52) : t < 8.0 ? vec3(0.66, 0.5, 0.48) : t < 9.0 ? vec3(0.64, 0.52, 0.3) : t < 10.0 ? vec3(0.13, 0.2, 0.36)
    : t < 11.0 ? vec3(0.22, 0.31, 0.25) : vec3(0.56, 0.54, 0.6);
}
// Eight deep colours for a feature wall, a dado or paper's print.
vec3 rmDeep(float h) {
  return h < 0.125 ? vec3(0.07, 0.11, 0.22) : h < 0.25 ? vec3(0.09, 0.2, 0.14) : h < 0.375 ? vec3(0.5, 0.23, 0.13) : h < 0.5 ? vec3(0.58, 0.41, 0.1)
    : h < 0.625 ? vec3(0.3, 0.11, 0.2) : h < 0.75 ? vec3(0.06, 0.25, 0.28) : h < 0.875 ? vec3(0.11, 0.11, 0.12) : vec3(0.58, 0.34, 0.33);
}
// The shade of a sunk panel. p: from its middle; h: half its size.
// Light falls from above: the top edge is dark, the bottom edge is light.
float rmSunk(vec2 p, vec2 h) {
  vec2 a = h - abs(p);
  float fine = 1.0 - smoothstep(0.004, 0.014, rmPx), m = min(a.x, a.y);
  if (m < 0.0) return 1.0;
  if (m > 0.02) return 0.94;
  return mix(0.93, a.y < a.x ? (p.y > 0.0 ? 0.7 : 1.08) : 0.84, fine);
}
// A white skirting board: a shadow at the floor, a bead near the top, a dark line over it.
// One flat in seven has timber boards.
vec3 rmSkirt(vec3 wall, float y) {
  if (y > 0.122) return wall;
  vec3 board = rmKey(47.3) < 0.86 ? vec3(0.76, 0.75, 0.72) : vec3(0.3, 0.2, 0.12);
  return y > 0.11 ? wall * 0.6 : board * (1.0 - 0.3 * step(y, 0.006) - 0.14 * step(abs(y - 0.092), 0.004));
}
// The frame round a doorway. o: how far outside the opening, sideways and upward.
vec3 rmArchitrave(vec2 o) {
  float t = max(o.x, o.y);
  return vec3(0.76, 0.75, 0.72) * (1.0 - 0.16 * step(0.066, t) - 0.14 * step(t, 0.01) + 0.05 * step(abs(t - 0.04), 0.012));
}
// A door leaf. dp: x from the opening's middle, y from the floor; w: the opening's width.
// ds: the style; dc: the colour. An opening over 1.1 m takes two leaves.
// Gives the colour, and the gloss in a.
vec4 rmDoor(vec2 dp, float w, float ds, float dc, float s) {
  float st = floor(ds * 10.0), soft = max(rmPx, 0.0015), fine = 1.0 - smoothstep(0.004, 0.014, rmPx);
  bool two = w > 1.1;
  float hwd = two ? w * 0.25 : w * 0.5, x = two ? abs(dp.x) - hwd : dp.x, y = dp.y;
  bool wood = st == 4.0 || dc >= 0.45 && dc < 0.7;
  vec3 col = wood ? rmTimber(fract(dc * 7.0) * 0.69, vec2(y, x), s) : dc < 0.45 ? vec3(0.74, 0.73, 0.7) : dc < 0.8 ? vec3(0.05, 0.05, 0.055) : rmKitPaint(fract(dc * 13.0));
  float gloss = wood ? 0.25 : 0.15;
  // Panels: one or two across, in rows that real doors use.
  float nc = st == 1.0 || st == 2.0 ? 2.0 : 1.0, cw = (2.0 * hwd - 0.2 - (nc - 1.0) * 0.09) / nc, ci = floor((x + hwd - 0.1) / (cw + 0.09));
  float px = x + hwd - 0.1 - ci * (cw + 0.09) - cw * 0.5;
  vec2 yr = vec2(-1.0);
  if (st < 1.5 || st == 6.0 || st == 7.0) yr = y < 0.97 ? vec2(0.2, 0.9) : vec2(1.05, 1.85);
  else if (st < 2.5) yr = y < 0.68 ? vec2(0.2, 0.62) : y < 1.34 ? vec2(0.74, 1.28) : vec2(1.4, 1.85);
  else if (st < 3.5) yr = vec2(0.18, 1.87);
  else if (st == 8.0) { float j = clamp(floor((y - 0.16) / 0.358), 0.0, 4.0); yr = vec2(0.16 + j * 0.358, 0.458 + j * 0.358); }
  if (yr.x > 0.0 && ci > -0.5 && ci < nc - 0.5) {
    vec2 pp = vec2(px, y - (yr.x + yr.y) * 0.5), ph = vec2(cw * 0.5, (yr.y - yr.x) * 0.5);
    if (abs(pp.x) < ph.x && abs(pp.y) < ph.y) {
      if (st == 6.0 && y > 0.97) {
        // Frosted glass behind thin bars: two panes across, three up.
        vec2 g = abs(fract((pp + ph) / (ph * vec2(1.0, 0.6667))) - 0.5) * ph * vec2(1.0, 0.6667);
        col = mix(col, vec3(0.5, 0.56, 0.56) * (0.75 + 0.3 * (pp.y + ph.y) / (2.0 * ph.y)), smoothstep(0.0, soft, min(ph.x * 0.5 - g.x, ph.y * 0.3333 - g.y) - 0.011));
        gloss = 0.7;
      } else if (st == 7.0) col *= mix(0.84, 0.5 + 0.62 * fract(y / 0.06), 1.0 - smoothstep(0.002, 0.006, rmPx));
      else col *= rmSunk(pp, ph);
    }
  }
  if (st == 9.0) {
    // Boards with a groove between them.
    float bu = (x + hwd) / 0.11;
    col *= (0.92 + 0.14 * rmHash(vec2(floor(bu), s))) * (1.0 - 0.35 * fine * step(0.455, abs(fract(bu) - 0.5)));
  }
  // The handle: a lever on a rose, or a knob; brass, black or steel.
  vec2 hq = vec2(x + hwd - 0.075, y - 1.0);
  float hm = fract(dc * 29.0), knob = step(fract(ds * 17.0), 0.35);
  vec3 metal = hm < 0.4 ? vec3(0.8, 0.6, 0.25) : hm < 0.7 ? vec3(0.035) : vec3(0.62, 0.63, 0.65);
  float handle = mix(max(smoothstep(0.024 + soft, 0.024 - soft, length(hq)), rmKi(hq - vec2(0.05, 0.0), vec2(0.06, 0.008), soft)), smoothstep(0.03 + soft, 0.03 - soft, length(hq)), knob);
  col = mix(col, metal * (0.75 + 0.5 * smoothstep(-0.02, 0.02, hq.y)), handle);
  // Two leaves meet in a dark line; a dark gap runs under the door.
  if (two) col *= 0.45 + 0.55 * smoothstep(0.0, 0.004 + soft, abs(dp.x));
  col *= mix(0.3, 1.0, smoothstep(0.004, 0.009 + soft, y));
  return vec4(col, gloss);
}
// A feature wall. fp: x from the wall's middle, y from the floor; fw: a pixel's size on the wall.
// fk: the finish, 0 to 11; fh: its own pick. Gives the colour, and the gloss in a.
vec4 rmFeature(vec3 paint, vec2 fp, vec2 fw, float fk, float fh, float seed) {
  float fine = 1.0 - smoothstep(0.004, 0.014, rmPx), gloss = 0.0, px = max(fw.x, fw.y);
  vec3 col = paint, white = vec3(0.76, 0.75, 0.72), deep = rmDeep(fh);
  if (fk < 1.0) col = deep * (0.9 + 0.2 * rmNoise(fp * 1.7 + seed));
  else if (fk < 2.0) {
    // Slats: each is rounded, with a dark gap beside it.
    float u = fp.x / 0.06;
    vec3 wood = rmTimber(fract(fh * 3.0) * 0.69, vec2(fp.y, floor(u) * 0.37), seed) * (0.85 + 0.2 * mix(rmHash(vec2(floor(u), seed)), 0.5, smoothstep(0.3, 1.0, fw.x / 0.06)));
    col = mix(wood * mix(1.0, 0.8 + 0.3 * sin(3.1416 * clamp((fract(u) - 0.2) / 0.8, 0.0, 1.0)), 1.0 - smoothstep(0.1, 0.3, fw.x / 0.06)), wood * 0.22, rmBars(u, 0.2, fw.x / 0.06));
  } else if (fk < 3.0) {
    // Brick: rows 7.5 cm high, every other row shifted half a brick; red, painted white or dark.
    float row = floor(fp.y / 0.075), bx = fp.x / 0.22 + 0.5 * mod(row, 2.0);
    float mortar = 1.0 - (1.0 - rmBars(fp.y / 0.075, 0.1, fw.y / 0.075)) * (1.0 - rmBars(bx, 0.04, fw.x / 0.22));
    float each = mix(rmHash(vec2(floor(bx), row + seed)), 0.5, smoothstep(0.3, 1.0, fw.y / 0.075));
    vec3 clay = fh < 0.5 ? vec3(0.6, 0.3, 0.22) : fh < 0.75 ? vec3(0.7, 0.69, 0.66) : vec3(0.2, 0.17, 0.16);
    col = mix(clay * (0.75 + 0.3 * each) * (0.92 + 0.16 * fine * rmNoise(fp * 90.0)), fh < 0.5 ? vec3(0.45, 0.43, 0.4) : clay * 0.72, mortar);
  } else if (fk < 4.0) {
    // Tile: squares, bricks laid half over half, or tall thin tiles; white or coloured.
    vec2 ts = fh < 0.34 ? vec2(0.15) : fh < 0.67 ? vec2(0.2, 0.1) : vec2(0.05, 0.2), tp = fp / ts;
    if (fh >= 0.34 && fh < 0.67) tp.x += 0.5 * mod(floor(tp.y), 2.0);
    vec2 tw = fw / ts;
    float grout = 1.0 - (1.0 - rmBars(tp.x, 0.06, tw.x)) * (1.0 - rmBars(tp.y, 0.06, tw.y));
    vec3 glaze = fract(fh * 7.0) < 0.4 ? vec3(0.74, 0.74, 0.72) : mix(rmDeep(fract(fh * 11.0)), vec3(0.6), 0.3);
    col = mix(glaze * (0.92 + 0.12 * rmHash(floor(tp) + seed)), vec3(0.55), grout);
    gloss = 0.6 * (1.0 - grout);
  } else if (fk < 5.0) {
    // Paper in eight patterns. Far off, each melts into its mean tone.
    float pt = floor(fh * 8.0), mk = 0.0, mean = 0.2, cs = pt < 4.0 ? 0.18 : 0.34, far = smoothstep(0.35, 1.0, px / cs);
    // The four newer prints are larger.
    vec2 g = fp / cs, pf = fract(g) - 0.5, pw = fw / cs;
    float e = max(pw.x, pw.y);
    if (pt < 1.0) { mk = rmBars(g.x - 0.38, 0.24, pw.x); far = 0.0; }
    else if (pt < 2.0) { mk = smoothstep(e * 0.5, -e * 0.5, length(pf) - 0.16); mean = 0.08; }
    else if (pt < 3.0) { mk = smoothstep(e * 0.7, -e * 0.7, abs(pf.x) + abs(pf.y) - 0.3); mean = 0.18; }
    else if (pt < 4.0) { float ca = rmBars(g.x - 0.5, 0.5, pw.x), cb = rmBars(g.y - 0.5, 0.5, pw.y); mk = ca * cb + (1.0 - ca) * (1.0 - cb); far = 0.0; }
    else if (pt < 5.0) {
      // A trellis: two sets of thin slanted lines.
      vec2 dg = abs(fract(vec2(g.x + g.y, g.x - g.y) * 0.5) - 0.5);
      mk = smoothstep(0.05 + e, 0.05 - e, min(dg.x, dg.y)); mean = 0.2;
    } else if (pt < 6.0) {
      // Leaves in pairs on a stem; every other column stands higher.
      vec2 c = vec2(g.x, g.y + 0.5 * mod(floor(g.x), 2.0)), lf = fract(c) - 0.5;
      float sgn = lf.x > 0.0 ? 1.0 : -1.0;
      vec2 lq = vec2(abs(lf.x) - 0.17, lf.y - 0.04 * sgn) * mat2(0.8, -0.6, 0.6, 0.8);
      mk = max(smoothstep(e, -e, length(lq * vec2(1.0, 2.3)) - 0.15), smoothstep(0.02 + e, 0.02 - e, abs(lf.x)) * 0.8); mean = 0.22;
    } else if (pt < 7.0) {
      // Fans: rings round a point at each cell's foot; every other row shifts half a cell.
      vec2 c = vec2(g.x + 0.5 * mod(floor(g.y * 2.0), 2.0), g.y * 2.0), lf = vec2(fract(c.x) - 0.5, fract(c.y) * 0.5);
      float r = length(lf);
      mk = smoothstep(0.3, 0.0, abs(fract(r * 7.0) - 0.5)) * step(r, 0.56) * 0.9; mean = 0.35;
    } else { mk = step(0.5, fract(g.y * 2.0 + abs(fract(g.x * 2.0) - 0.5) * 2.0)); mean = 0.5; far = smoothstep(0.2, 0.6, px / cs); }
    col = mix(paint * 0.9, mix(rmDeep(fract(fh * 8.0)), paint, 0.2), mix(mk, mean, far) * 0.8);
  } else if (fk < 6.0) {
    // A wainscot: sunk panels under a capped rail at 1 m, in white or a darker tone.
    vec3 pc = fh < 0.5 ? white : paint * 0.66;
    if (fp.y < 1.0) col = pc * rmSunk(vec2((fract(fp.x / 0.62) - 0.5) * 0.62, fp.y - 0.54), vec2(0.24, 0.34));
    col = mix(col, pc * (fp.y < 1.03 ? 1.08 : 0.6), step(1.0, fp.y) * step(fp.y, 1.04));
  } else if (fk < 7.0) {
    // Panelling to the ceiling in a deep colour: frames 62 cm wide in three rows.
    vec2 pq = vec2((fract(fp.x / 0.62) - 0.5) * 0.62, fp.y < 0.95 ? fp.y - 0.52 : fp.y < 1.95 ? fp.y - 1.45 : fp.y - 2.4);
    col = deep * 1.15 * rmSunk(pq, vec2(0.25, fp.y < 0.95 ? 0.34 : 0.41));
  } else if (fk < 8.0) {
    // Battens every 40 cm up to a rail at 1.5 m; plain paint above it.
    vec3 pc = fh < 0.4 ? white : deep * 1.1;
    float bt = abs(fract(fp.x / 0.4) - 0.5) * 0.4;
    if (fp.y < 1.5) col = pc * (bt < 0.025 ? 1.05 : 1.0 - 0.22 * fine * smoothstep(0.04, 0.025, bt));
    col = mix(col, pc * (fp.y < 1.545 ? 1.06 : 0.6), step(1.5, fp.y) * step(fp.y, 1.555));
  } else if (fk < 9.0) {
    // Concrete: board lines, tie holes, mottled grey.
    vec2 cf = fract(fp / vec2(1.2, 0.6)), tq = (abs(cf - 0.5) - vec2(0.3, 0.0)) * vec2(1.2, 0.6);
    col = vec3(0.47, 0.47, 0.45) * (0.84 + 0.2 * rmNoise(fp * 1.9 + seed) + 0.08 * rmNoise(fp * 9.0));
    col *= (1.0 - 0.22 * step(min(cf.x * 1.2, cf.y * 0.6), max(0.008, px))) * (1.0 - 0.45 * fine * step(length(tq), 0.016));
  } else if (fk < 10.0) {
    // A deep colour below a thin rail; the room's paint above.
    float at = fh < 0.5 ? 0.95 : 1.5;
    col = fp.y < at ? deep * 1.1 : fp.y < at + 0.035 ? white * (fp.y < at + 0.028 ? 1.0 : 0.62) : paint;
  } else if (fk < 11.0) col = mix(paint, vec3(0.7, 0.62, 0.5), 0.35) * (0.82 + 0.26 * rmNoise(fp * 1.3 + seed) + 0.1 * rmNoise(fp * 5.1 - seed));
  else {
    // Veneer sheets 80 cm wide; every other one is turned over.
    float u = fp.x / 0.8, pi = floor(u), lx = mod(pi, 2.0) < 0.5 ? fract(u) : 1.0 - fract(u);
    col = rmTimber(fract(fh * 3.0) * 0.51, vec2(fp.y, lx * 0.8 + sin(fp.y * 2.0 + pi) * 0.03), seed) * (1.0 - 0.4 * step(min(fract(u), 1.0 - fract(u)) * 0.8, max(0.004, px * 0.5)));
    gloss = 0.2;
  }
  return vec4(col, gloss);
}
// A ceiling. q: the point; cq: from the room's middle; cedge: how far the nearest wall is.
// cn: the kind, as a number from 0 to 1.
vec3 rmCeiling(vec3 q, vec2 cq, float cedge, float cn, float seed) {
  float k = floor(cn * 10.0), fine = 1.0 - smoothstep(0.004, 0.014, rmPx), ch = rmHash(vec2(seed, 44.4));
  vec3 col = vec3(0.78, 0.76, 0.72);
  // A cornice: a lit cove with three shadow lines.
  float wide = k == 1.0 ? 1.7 : 1.0, ce = cedge / wide;
  float corn = 1.0 + 0.05 * step(ce, 0.1) - 0.13 * step(abs(ce - 0.1), 0.007) - 0.08 * fine * step(abs(ce - 0.062), 0.005) - 0.1 * fine * step(abs(ce - 0.026), 0.005);
  if (k < 2.0) col *= corn;
  else if (k < 3.0) {
    // Beams every 1.1 m, in timber or painted; each shades the ceiling beside it.
    float bd = abs(fract(q.x / 1.1 + 0.5) - 0.5) * 1.1;
    col = bd < 0.07 ? (ch < 0.35 ? col * 0.93 : rmTimber(rmPick(seed, 108.0) * 0.5, vec2(q.z, q.x), seed) * 0.85) * (bd > 0.062 ? 0.7 : 1.0) : col * (1.0 - 0.24 * smoothstep(0.2, 0.07, bd));
  } else if (k < 4.0) {
    // Exposed concrete: a 1.2 by 2.4 m board grid, tie holes, mottled grey.
    vec2 cf = fract(q.xz / vec2(1.2, 2.4)), tq = (abs(cf - 0.5) - 0.25) * vec2(1.2, 2.4);
    col = vec3(0.5, 0.5, 0.48) * (0.82 + 0.2 * rmNoise(q.xz * 1.7) + 0.1 * rmHash(floor(q.xz * 6.0))) * (1.0 - 0.25 * step(min(cf.x * 1.2, cf.y * 2.4), 0.014)) * (1.0 - 0.4 * fine * step(length(tq), 0.018));
  } else if (k < 5.0) {
    // A plaster rose over the room's middle: rings, and petals between them.
    float rr = length(cq);
    col *= corn * (1.0 + 0.1 * step(rr, 0.3) - 0.14 * step(abs(rr - 0.3), 0.012) - 0.1 * step(abs(rr - 0.2), 0.008) - 0.12 * step(abs(rr - 0.07), 0.006)
      + 0.09 * fine * cos(atan(cq.y, cq.x) * 12.0) * step(rr, 0.2) * step(0.07, rr));
  } else if (k < 6.0) {
    // Coffers: a grid of beams 90 cm apart, each field sunk and shaded at its edge.
    vec2 gl = (0.5 - abs(fract(cq / 0.9) - 0.5)) * 0.9;
    float bm = min(gl.x, gl.y);
    col *= bm < 0.06 ? 1.03 : 0.9 * (1.0 - 0.22 * smoothstep(0.16, 0.06, bm)) * (1.0 - 0.1 * fine * step(abs(bm - 0.11), 0.006));
  } else if (k < 7.0) {
    // Boards 13 cm wide, painted or in pale timber, with a groove between them.
    float u = q.x / 0.13;
    col = (ch < 0.5 ? col : rmTimber(0.6, vec2(q.z, floor(u) * 0.31), seed)) * (0.94 + 0.1 * rmHash(vec2(floor(u), seed))) * (1.0 - 0.3 * fine * step(0.46, abs(fract(u) - 0.5)));
  } else if (k < 8.0) {
    // A tray: the middle is raised, with a shadow inside its step.
    col *= cedge < 0.5 ? 0.97 : cedge < 0.515 ? 0.7 : 1.05 - 0.2 * smoothstep(0.75, 0.515, cedge);
  } else if (k < 9.0) {
    // Pressed tin: square tiles with ridges and a small boss in each.
    vec2 t = fract(q.xz / 0.6) - 0.5;
    float sq = max(abs(t.x), abs(t.y)), r = length(t);
    col = vec3(0.74, 0.74, 0.72) * (1.0 + fine * (0.07 * sin(sq * 70.0) * step(0.2, sq) + 0.09 * cos(atan(t.y, t.x) * 8.0) * step(r, 0.17) * step(0.04, r)) - 0.2 * step(0.485, sq));
  }
  return col;
}`;
