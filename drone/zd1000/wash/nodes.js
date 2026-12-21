// TSL helpers for the wall: hash, value noise, the wall's parts and ledges.
import { Fn, float, vec2, floor, fract, abs, mix, select, sin, dot, smoothstep } from 'three/tsl';
import { WALL } from './layout.js';

// A mullion is this wide on each side of a bay line; as layout.js.
const MUL = 0.04;
const F = WALL.floor, BAY = WALL.bay, SILL = WALL.sill, BLANK = WALL.blank;

/** Hash of a 2D cell, 0 to 1. */
export const gh = Fn(([p0]) => {
  const p = fract(p0.mul(vec2(123.34, 456.21))).toVar();
  p.addAssign(dot(p, p.add(45.32)));
  return fract(p.x.mul(p.y));
});
/** Value noise, 0 to 1. */
export const gn = Fn(([p]) => {
  const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
  return mix(mix(gh(i), gh(i.add(vec2(1, 0))), u.x), mix(gh(i.add(vec2(0, 1))), gh(i.add(vec2(1, 1))), u.x), u.y);
});

/** 0 glass, 1 mullion, 2 spandrel, 3 blank bay; p in wall metres. */
export const wallPart = Fn(([p]) => {
  const fy = p.y.sub(floor(p.y.div(F)).mul(F));
  const bx = p.x.sub(floor(p.x.div(BAY).add(0.5)).mul(BAY));
  const inBay = select(abs(bx).lessThan(MUL), float(1), float(0));
  return select(p.x.greaterThanEqual(BLANK), float(3), select(fy.lessThan(SILL), float(2), inBay));
});
/** Height above the ledge below, in metres; 99 off the glazed bays. */
export const ledgeDist = Fn(([p]) => {
  const k = floor(p.y.sub(SILL).div(F));
  return select(p.x.greaterThanEqual(BLANK), float(99), p.y.sub(k.mul(F).add(SILL)));
});
/** The ledge row a height falls in; a row change means a ledge between. */
export const row = y => floor(y.sub(SILL).div(F));
/** True near a mullion, where a ledge pours. */
export const dripAt = x => abs(floor(x.div(BAY).add(0.5)).mul(BAY).sub(x)).lessThan(0.06);

// Dry mineral rings above, moss along the damp sill.
export const deposits = Fn(([p]) => {
  const pane = floor(p.div(vec2(BAY, F)));
  const h = p.y.sub(pane.y.mul(F)).sub(SILL);
  const grain = gn(p.mul(34));
  const cell = p.mul(1.8);
  const seed = floor(cell);
  const center = vec2(gh(seed), gh(seed.add(8.1))).mul(0.28).add(0.36);
  const size = gh(seed.add(6.2)).mul(1.1).add(0.85);
  const radius = fract(cell).sub(center).mul(vec2(1.2, 1)).length().mul(size).add(grain.mul(0.12));
  const rim = smoothstep(0.17, 0.26, radius).mul(0.7).add(0.3);
  const scale = smoothstep(0.28, 0.35, radius).oneMinus().mul(rim)
    .mul(smoothstep(0.86, 0.97, gh(seed.add(3.2))));
  const growth = gn(p.mul(vec2(2.5, 5))).add(grain.mul(0.32)).sub(h.mul(1.65));
  const moss = smoothstep(0.34, 0.62, growth).mul(smoothstep(0.2, 0.6, gh(pane.add(12))));
  return select(wallPart(p).equal(0), vec2(scale, moss), vec2(0));
});

/**
 * The dirt a long-neglected tower carries, 0 clean to 1 caked; p in wall metres.
 * Glass: a milky traffic film per pane, run-off from the transom, water spots, more low down.
 * Concrete: soot streaks under each sill and a grimy band near the street.
 */
export const dirtAt = Fn(([p, fine]) => {
  const part = wallPart(p);
  const fk = floor(p.y.div(F)), fy = p.y.sub(fk.mul(F));
  const ly = fy.sub(SILL).div(F - SILL).clamp(0, 1);
  const bx = floor(p.x.div(BAY)), lx = fract(p.x.div(BAY));
  const pane = gh(vec2(bx, fk));
  // Run-off: streaks hang from the ledge above and fade down the pane.
  // Narrow in x, long in y; two scales so they do not repeat.
  const st = gn(vec2(p.x.mul(26), p.y.mul(0.8).add(fk.mul(7.3)))).mul(0.65).add(gn(vec2(p.x.mul(71), p.y.mul(2.1))).mul(0.35));
  const streak = smoothstep(0.5, 0.82, st).mul(ly.mul(0.7).add(0.3));
  // Rain lanes wash some streaks clean.
  const lane = smoothstep(0.62, 0.8, gn(vec2(p.x.mul(9), fk.mul(3.1))));
  // Dried drops: a few soft spots, not a grain.
  const spot = smoothstep(0.72, 0.86, gn(p.mul(16).add(fk.mul(1.7)))).mul(0.6);
  // Grime collects along the frame and on the pane's foot.
  const edge = float(1).sub(lx.min(float(1).sub(lx)).mul(BAY).div(0.12).clamp(0, 1)).add(float(1).sub(ly.mul(F - SILL).div(0.25).clamp(0, 1)).mul(1.4));
  // Panes differ: some are nearly clean, some caked. Dirt gathers low in the pane.
  const low = float(1).sub(ly).pow(1.6);
  const glass = float(0.36).add(pane.mul(0.34)).add(low.mul(0.22))
    .add(streak.mul(0.24)).sub(lane.mul(0.14)).add(spot.mul(0.14)).add(edge.mul(0.12))
    .add(gn(p.mul(0.9)).sub(0.5).mul(0.22));
  // Concrete: streaks under the sill above, and street grime low down.
  const k = p.y.sub(SILL).div(F).ceil();
  const below = k.mul(F).add(SILL).sub(p.y);
  const c2 = floor(p.x.div(0.22)), f2 = fract(p.x.div(0.22));
  const on = gh(vec2(c2, k)).greaterThan(0.5).select(float(1), float(0));
  const l2 = gh(vec2(c2, k.add(7))).mul(1.6).add(0.8);
  const soot = on.mul(float(1).sub(below.div(l2).clamp(0, 1))).mul(f2.sub(0).div(0.35).clamp(0, 1)).mul(float(1).sub(f2.sub(0.65).div(0.35).clamp(0, 1)));
  const conc = float(0.32).add(soot.mul(0.38)).add(float(1).sub(p.y.div(4).clamp(0, 1)).mul(0.3))
    .add(gn(p.mul(1.3)).sub(0.5).mul(0.16)).add(gn(p.mul(7)).sub(0.5).mul(0.08));
  const frame = float(0.3).add(gn(p.mul(4)).sub(0.5).mul(0.2)).add(float(1).sub(p.y.div(4).clamp(0, 1)).mul(0.2));
  // The spandrel is back-painted glass: it dirties as glass does, and a little less.
  const d = select(part.lessThan(0.5), glass, select(part.lessThan(1.5), frame, select(part.lessThan(2.5), glass.mul(0.6), conc)));
  // The patch adds grain the full map cannot hold.
  const g = gn(vec2(p.x.mul(90), p.y.mul(14))).sub(0.5).mul(0.06).mul(fine);
  return d.add(g).clamp(0, 1);
});
