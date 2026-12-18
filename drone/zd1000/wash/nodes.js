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
  // Run-off hangs from the transom above in lanes of uneven width and length.
  const lw = 0.11, col = floor(p.x.div(lw)), cx = fract(p.x.div(lw));
  const len = gh(vec2(col, fk.add(3))).mul(1.9).add(0.3);
  const tear = gh(vec2(col, fk)).greaterThan(0.62).select(float(1), float(0))
    .mul(float(1).sub(ly).mul(F - SILL).lessThan(len).select(float(1).sub(float(1).sub(ly).mul(F - SILL).div(len)).pow(0.6), float(0)))
    .mul(smoothstep(0, 0.5, sin(cx.mul(3.1416))));
  // Dried drops: hard-edged spots.
  const spot = gn(p.mul(70)).sub(0.74).mul(14).clamp(0, 1).mul(gn(p.mul(9)).add(0.3));
  // Grime collects along the frame.
  const edge = float(1).sub(lx.min(float(1).sub(lx)).mul(BAY).div(0.07).clamp(0, 1)).add(float(1).sub(ly.mul(F - SILL).div(0.08).clamp(0, 1)));
  // Panes differ: some are nearly clean, some caked. Dirt gathers low in the pane, in its corners and along its ledge.
  // Rain lanes from the transom wash the film thinner.
  const low = float(1).sub(ly).pow(1.5);
  const glass = float(0.08).add(pane.mul(pane).mul(0.5)).add(low.mul(0.2)).add(float(1).sub(ly.mul(5).clamp(0, 1)).mul(0.14))
    .sub(tear.mul(0.2)).add(spot.mul(0.22)).add(edge.mul(0.22))
    .add(gn(p.mul(1.7)).sub(0.5).mul(0.3)).add(gn(p.mul(9)).sub(0.5).mul(0.12));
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
  const g = gn(p.mul(60)).sub(0.5).mul(0.08).add(gn(p.mul(180)).sub(0.5).mul(0.05)).mul(fine);
  return d.add(g).clamp(0, 1);
});
