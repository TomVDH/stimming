// The stage: the pot's measures and the camera fit, the same as in index.html.
// Units: the soup rests at y = 0; the pot's axis is y.

export type Vec3 = [number, number, number];

export const POT = {
  // The belly's centre height, and its outer and inner radii.
  BCY: -0.48,
  RO: [1.154, 1.181, 1.154] as Vec3,
  RI: [1.104, 1.131, 1.104] as Vec3,
  // The rim: its height, its ring radius and its tube radius.
  RY: 0.13, RR: 1.01, RT: 0.08,
  // The coals lie at GROUND.
  GROUND: -2.36,
  LEG_R: 0.075,
};

const TAU = Math.PI * 2;
const DIST = 9;
const TGT: Vec3 = [0, -0.62, 0];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// An ellipsoid's radius at height y, round the pot's axis.
const ellR = (r: Vec3, y: number) => r[0] * Math.sqrt(Math.max(0.01, 1 - ((y - POT.BCY) / r[1]) ** 2));
export const soupR = (y: number) => ellR(POT.RI, y);
export const bellyR = (y: number) => ellR(POT.RO, y);

// A leg runs from under the belly down to the coals.
export function legEnds(i: 0 | 1 | 2): { a: Vec3; b: Vec3 } {
  const t = 0.5236 + i * 2.0944, c = Math.cos(t), s = Math.sin(t);
  return { a: [c * 0.72, -1.3, s * 0.72], b: [c * 0.97, POT.GROUND + 0.04, s * 0.97] };
}

export type Fit = { focal: number; ppx: number; ppy: number; pos: Vec3; fwd: Vec3; right: Vec3; up: Vec3 };

// The eye on its orbit: el in degrees above the soup, yaw and pitch in radians.
export function aim(el: number, yaw = 0, pitch = 0): Pick<Fit, 'pos' | 'fwd' | 'right' | 'up'> {
  const e = el * Math.PI / 180 + pitch;
  const pos: Vec3 = [TGT[0] + DIST * Math.cos(e) * Math.sin(yaw), TGT[1] + DIST * Math.sin(e), TGT[2] + DIST * Math.cos(e) * Math.cos(yaw)];
  const fwd = norm(sub(TGT, pos)), right = norm([-fwd[2], 0, fwd[0]]);
  const up: Vec3 = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
  return { pos, fwd, right, up };
}

// The lens fits the rim and the belly; spare height splits between the steam and the fire.
export function fitCamera(w: number, h: number, el = 50): Fit {
  const eye = aim(el);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const P = (x: number, y: number, z: number) => {
    const v = sub([x, y, z], eye.pos), zc = dot(v, eye.fwd), px = dot(v, eye.right) / zc, py = dot(v, eye.up) / zc;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  };
  // A low eye takes the fire and the ground in too.
  if (el < 35) for (const x of [-1.6, 0, 1.6]) { P(x, POT.GROUND, 0); P(0, POT.GROUND, x); }
  // Tall stages show the whole pot; wide ones let the lower belly run off the edge.
  const low = h / w > 1.2 ? -1.45 : w / h > 1.25 ? -0.8 : -1.2;
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * TAU, c = Math.cos(a), s = Math.sin(a);
    P((POT.RR + POT.RT) * c, POT.RY, (POT.RR + POT.RT) * s);
    P(POT.RR * c, POT.RY + POT.RT, POT.RR * s);
    for (const y of [-0.2, POT.BCY, low]) { const r = POT.RO[0] * Math.sqrt(1 - ((y - POT.BCY) / POT.RO[1]) ** 2); P(r * c, y, r * s); }
  }
  // A wide stage keeps the pot clear of the corners, so its margins shrink.
  const wide = w / h > 1.6;
  const top = wide ? Math.max(16, h * 0.07) : Math.max(52, h * 0.1), bot = wide ? Math.max(12, h * 0.03) : Math.max(54, h * 0.06), pad = 14;
  const aw = w - 2 * pad, ah = h - top - bot;
  const focal = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  const extra = ah - focal * (y1 - y0);
  return { focal, ppx: w / 2 - focal * (x0 + x1) / 2, ppy: top + extra * 0.5 + focal * y1, ...eye };
}

export const TARGET = TGT;

// The tip turns the pot about the line through its two front feet.
export const PIVOT: Vec3 = [0, POT.GROUND + 0.04 - POT.LEG_R, 0.97 * Math.sin(0.5236)];
// A pot point tipped by angle a toward the viewer (+z).
export function tipPoint(p: Vec3, a: number): Vec3 {
  const y = p[1] - PIVOT[1], z = p[2] - PIVOT[2], c = Math.cos(a), s = Math.sin(a);
  return [p[0], PIVOT[1] + y * c - z * s, PIVOT[2] + y * s + z * c];
}
// The tipped pot: how far the belly's centre moved, and the front lip, where the soup leaves.
export function tipFrame(a: number) {
  const c = tipPoint([0, POT.BCY, 0], a);
  const shift: Vec3 = [c[0], c[1] - POT.BCY, c[2]], r = tipPoint([0, POT.RY, 0], a);
  // The rim's centre in the soup's frame, and the pot's tipped up.
  const rimC: Vec3 = [r[0] - shift[0], r[1] - shift[1], r[2] - shift[2]], up: Vec3 = [0, Math.cos(a), Math.sin(a)];
  return { shift, lip: tipPoint([0, POT.RY + POT.RT * 0.6, POT.RR], a), rimC, up };
}
