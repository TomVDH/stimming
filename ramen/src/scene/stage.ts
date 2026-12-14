// The stage: the bowl's measures and the camera fit.
// Units: the broth rests at y = 0; the bowl's axis is y.
// POT keeps the cauldron's field names, so the copied soup reads them unchanged.

export type Vec3 = [number, number, number];

export const POT = {
  // The inner ellipsoid's centre height, and its outer and inner radii.
  BCY: 0.17,
  RO: [0.87, 0.66, 0.87] as Vec3,
  RI: [0.82, 0.62, 0.82] as Vec3,
  // The rim: its height, its ring radius and its tube radius.
  RY: 0.14, RR: 0.845, RT: 0.025,
  // The table top.
  GROUND: -0.6,
};

const TAU = Math.PI * 2;
const DIST = 8;
const TGT: Vec3 = [0, -0.12, 0];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// An ellipsoid's radius at height y, round the bowl's axis.
const ellR = (r: Vec3, y: number) => r[0] * Math.sqrt(Math.max(0.01, 1 - ((y - POT.BCY) / r[1]) ** 2));
export const soupR = (y: number) => ellR(POT.RI, y);
export const bellyR = (y: number) => ellR(POT.RO, y);

export type Fit = { focal: number; ppx: number; ppy: number; pos: Vec3; fwd: Vec3; right: Vec3; up: Vec3 };

// The eye on its orbit: el in degrees above the broth, yaw and pitch in radians.
export function aim(el: number, yaw = 0, pitch = 0): Pick<Fit, 'pos' | 'fwd' | 'right' | 'up'> {
  const e = el * Math.PI / 180 + pitch;
  const pos: Vec3 = [TGT[0] + DIST * Math.cos(e) * Math.sin(yaw), TGT[1] + DIST * Math.sin(e), TGT[2] + DIST * Math.cos(e) * Math.cos(yaw)];
  const fwd = norm(sub(TGT, pos)), right = norm([-fwd[2], 0, fwd[0]]);
  const up: Vec3 = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
  return { pos, fwd, right, up };
}

// The lens fits the rim and the belly down to the foot.
export function fitCamera(w: number, h: number, el = 52): Fit {
  const eye = aim(el);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const P = (x: number, y: number, z: number) => {
    const v = sub([x, y, z], eye.pos), zc = dot(v, eye.fwd), px = dot(v, eye.right) / zc, py = dot(v, eye.up) / zc;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  };
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * TAU, c = Math.cos(a), s = Math.sin(a);
    P((POT.RR + POT.RT) * c, POT.RY, (POT.RR + POT.RT) * s);
    P(0.4 * c, POT.GROUND, 0.4 * s);
  }
  const top = Math.max(56, h * 0.1), bot = Math.max(60, h * 0.08), pad = 18;
  const aw = w - 2 * pad, ah = h - top - bot;
  const focal = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  const extra = ah - focal * (y1 - y0);
  return { focal, ppx: w / 2 - focal * (x0 + x1) / 2, ppy: top + extra * 0.5 + focal * y1, ...eye };
}

export const TARGET = TGT;
