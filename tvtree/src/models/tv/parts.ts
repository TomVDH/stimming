import { BoxGeometry, BufferGeometry, CapsuleGeometry, CircleGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Path, PlaneGeometry, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, type Vec3 } from '../../util.ts';

/* ---------- parts every TV set shares ---------- */
// Sizes are before scale.
// Screens are four by three.
export interface KindSpec { w: number; h: number; d: number; r: number; sw: number; sh: number; sx: number; sy: number }
export type PartKey = 'body' | 'bezel' | 'trim' | 'metal' | 'dark' | 'cloth';
export const PART_KEYS: PartKey[] = ['body', 'bezel', 'trim', 'metal', 'dark', 'cloth'];

// A rounded rectangle, traced into a shape or a hole.
export function rrPath<P extends Path>(w: number, h: number, r: number, p: P): P {
  const x = -w / 2, y = -h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}
// Parts merge by material, so each set is a handful of draws.
// `keep` names extra attributes to carry; only the cloth needs UVs.
export function merge(list: BufferGeometry[], keep: string[] = []) {
  const gs = list.map(g => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && !keep.includes(k)) n.deleteAttribute(k);
    return n;
  });
  return mergeGeometries(gs);
}

// A rabbit ear: its geometry and its base point on the set.
export interface Ear { geo: BufferGeometry; at: Vec3 }

// The build state of one set: its size, its parts and its anchor points.
export class SetBuild {
  readonly s: number;
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly K: KindSpec;
  readonly parts: Record<PartKey, BufferGeometry[]> = { body: [], bezel: [], trim: [], metal: [], dark: [], cloth: [] };
  // The front face; an orb presses it back.
  zf: number;
  // The lowest point; a stand or a seat moves it down.
  low: number;
  // The top of the case.
  readonly top: number;
  // The cord ties on here.
  attach: number;
  ears: Ear[] | null = null;
  // The screen: size, centre and the depth of its glass.
  sw = 0;
  sh = 0;
  sx = 0;
  sy = 0;
  sz = 0;
  constructor(K: KindSpec, scale: number) {
    this.K = K;
    this.s = scale * 1.36;
    this.w = K.w * this.s;
    this.h = K.h * this.s;
    this.d = K.d * this.s;
    this.zf = this.d / 2;
    this.low = -this.h / 2;
    this.attach = this.h / 2;
    this.top = this.h / 2;
  }
  add(k: PartKey, g: BufferGeometry, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    this.parts[k].push(g);
    return g;
  }
  // A bakelite knob: skirt, knurled grip and a chrome cap with a tick mark.
  knob(x: number, y: number, r = 0.026) {
    const s = this.s, R = r * s, z = this.zf + 0.012 * s;
    // Ridges widen the grip radius by angle, like a knurl.
    const N = 20, SEG = 3, K = 0.045, gR = R * 0.9, y0 = -0.0075 * s, y1 = 0.0115 * s;
    // The skirt flares to the old base radius and tucks under the grip.
    const skirt = new LatheGeometry([
      new Vector2(0.0001, -0.015 * s), new Vector2(R * 1.08, -0.015 * s), new Vector2(R * 1.08, -0.011 * s),
      new Vector2(R * 1.02, y0), new Vector2(gR * (1 - K), y0),
    ], 24);
    this.add('dark', skirt, x, y, z, Math.PI / 2);
    const grip = new CylinderGeometry(gR, gR, y1 - y0, N * SEG, 1, true).translate(0, (y0 + y1) / 2, 0);
    const gp = grip.attributes.position, gn = grip.attributes.normal;
    for (let i = 0; i < gp.count; i++) {
      const px = gp.getX(i), pz = gp.getZ(i), a = Math.atan2(pz, px), k = 1 + K * Math.cos(N * a);
      gp.setX(i, px * k); gp.setZ(i, pz * k);
      // The outline's normal follows from its slope in angle.
      const rr = gR * k, dr = -gR * K * N * Math.sin(N * a);
      const nx = dr * Math.sin(a) + rr * Math.cos(a), nz = rr * Math.sin(a) - dr * Math.cos(a), nl = Math.hypot(nx, nz);
      gn.setXYZ(i, nx / nl, 0, nz / nl);
    }
    this.add('dark', grip, x, y, z, Math.PI / 2);
    // A flat top closes the ridges.
    const top = new CircleGeometry(gR, N * SEG).rotateX(-Math.PI / 2).translate(0, y1, 0);
    const tp = top.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const px = tp.getX(i), pz = tp.getZ(i), k = 1 + K * Math.cos(N * Math.atan2(pz, px));
      tp.setX(i, px * k); tp.setZ(i, pz * k);
    }
    this.add('dark', top, x, y, z, Math.PI / 2);
    // The chrome cap tops it off, up to the old knob height.
    this.add('metal', new CylinderGeometry(R * 0.78, R * 0.78, 0.0035 * s, 24).translate(0, y1 + 0.00175 * s, 0), x, y, z, Math.PI / 2);
    this.add('dark', new BoxGeometry(0.006 * s, R * 1.3, 0.008 * s), x, y + R * 0.3, this.zf + 0.028 * s);
  }
  // A row of speaker slots, across or upright, over a woven cloth panel.
  slots(x: number, y: number, n: number, lw: number, vertical: boolean) {
    const s = this.s, step = 0.022 * s, bar = 0.012 * s, pad = 0.016 * s;
    for (let i = 0; i < n; i++) {
      const g = new CapsuleGeometry(0.006 * s, lw * s, 3, 8);
      if (!vertical) g.rotateZ(Math.PI / 2);
      this.add('dark', g, vertical ? x + (i - (n - 1) / 2) * step : x, vertical ? y : y - i * step, this.zf + 0.001);
    }
    // The panel sits just proud of the case face, behind the slot bars.
    const run = (n - 1) * step + bar + pad, len = lw * s + bar + pad;
    const pw = vertical ? run : len, ph = vertical ? len : run;
    const cloth = new PlaneGeometry(pw, ph), uv = cloth.attributes.uv, tile = 0.04 * s;
    // UVs follow world size, so the weave keeps one thread pitch on every panel.
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * pw / tile, uv.getY(i) * ph / tile);
    this.add('cloth', cloth, x, vertical ? y : y - (n - 1) * step / 2, this.zf + 0.003 * s);
  }
}
/* ---------- the body: a rounded box ---------- */
export function boxBody(b: SetBuild) {
  b.add('body', new RoundedBoxGeometry(b.w, b.h, b.d, 5, b.K.r * b.s));
}
// The tube's neck bulges out at the back.
export function tubeNeck(b: SetBuild) {
  const s = b.s;
  b.add('body', new RoundedBoxGeometry(b.w * 0.62, b.h * 0.7, b.d * 0.4, 4, 0.05 * s), 0, -0.01 * s, -b.d / 2 - b.d * 0.12);
}

/* ---------- the face: bezel and screen glass ---------- */
// It returns the screen glass; the bezel joins the parts.
export function face(b: SetBuild) {
  const K = b.K, s = b.s;
  const sw = K.sw * s * 1.06, sh = K.sh * s * 1.06, sx = K.sx * s, sy = K.sy * s, m = 0.02 * s;
  const ring = rrPath(sw + 2 * m, sh + 2 * m, 0.04 * s, new Shape());
  ring.holes.push(rrPath(sw, sh, 0.026 * s, new Path()));
  const dep = 0.02 * s, bev = 0.007 * s;
  b.add('bezel', new ExtrudeGeometry(ring, { depth: dep, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 3, curveSegments: 8 }), sx, sy, b.zf - dep * 0.5);
  // A thin chrome lip rings the bezel where it meets the case.
  const W = sw + 2 * m, H = sh + 2 * m, l = 0.007 * s;
  const lip = rrPath(W + 2 * l, H + 2 * l, 0.04 * s + l, new Shape());
  lip.holes.push(rrPath(W - 0.002 * s, H - 0.002 * s, 0.04 * s, new Path()));
  b.add('metal', new ExtrudeGeometry(lip, { depth: 0.006 * s, bevelEnabled: true, bevelThickness: 0.003 * s, bevelSize: 0.002 * s, bevelSegments: 2, curveSegments: 8 }), sx, sy, b.zf - 0.004 * s);
  const sz = b.zf + dep * 0.5;
  const scr = new PlaneGeometry(sw, sh, 14, 10), sp = scr.attributes.position;
  // The glass domes out a little, like a real tube.
  for (let i = 0; i < sp.count; i++) {
    const u = sp.getX(i) / (sw / 2), v = sp.getY(i) / (sh / 2);
    sp.setZ(i, 0.016 * s * (1 - 0.55 * u * u) * (1 - 0.55 * v * v));
  }
  scr.computeVertexNormals();
  scr.translate(sx, sy, sz);
  Object.assign(b, { sw, sh, sx, sy, sz });
  return scr;
}

/* ---------- toppers: what the cord ties on to ---------- */
// Rabbit ears on a dark dome; each ear wobbles on its base.
export function earsTop(b: SetBuild) {
  const s = b.s, top = b.top;
  const base = new SphereGeometry(0.04 * s, 20, 12, 0, TAU, 0, Math.PI / 2);
  b.add('dark', base, 0, top - 0.004, -0.02 * s);
  b.ears = [-1, 1].map((sgn): Ear => {
    const L = 0.36 * s, rod = new CylinderGeometry(0.0045 * s, 0.006 * s, L, 8).translate(0, L / 2, 0);
    const tip = new SphereGeometry(0.013 * s, 12, 8).translate(0, L, 0);
    const g = merge([rod, tip]).rotateX(-0.18).rotateZ(-sgn * 0.52);
    return { geo: g, at: [sgn * 0.012 * s, top + 0.02 * s, -0.02 * s] };
  });
  b.attach = top + 0.04 * s;
}
// A carry handle arches over the top.
export function handleTop(b: SetBuild) {
  const s = b.s;
  b.add('dark', new TorusGeometry(0.1 * s, 0.014 * s, 10, 28, Math.PI), 0, b.top - 0.01 * s, 0);
  b.attach = b.top + 0.1 * s;
}
// A short chrome stalk with a ball.
export function stalkTop(b: SetBuild) {
  const s = b.s;
  b.add('metal', new CylinderGeometry(0.006 * s, 0.008 * s, 0.07 * s, 8), 0, b.top + 0.03 * s);
  b.add('metal', new SphereGeometry(0.02 * s, 14, 10), 0, b.top + 0.07 * s);
  b.attach = b.top + 0.088 * s;
}
// A small hanging loop.
export function loopTop(b: SetBuild) {
  const s = b.s;
  b.add('dark', new TorusGeometry(0.024 * s, 0.006 * s, 8, 18), 0, b.top + 0.022 * s, 0);
  b.attach = b.top + 0.046 * s;
}

/* ---------- seats: what a set rests on in a fork ---------- */
// Two runners keep a seated set level.
export function skids(b: SetBuild) {
  const s = b.s, w = b.w, h = b.h, d = b.d;
  for (const lx of [-1, 1]) b.add('dark', new RoundedBoxGeometry(0.08 * s, 0.03 * s, d * 0.7, 2, 0.012 * s), lx * (w / 2 - 0.07 * s), -h / 2 - 0.012 * s, 0);
  b.low = -h / 2 - 0.027 * s;
}
// Splayed legs lift a cabinet off its fork.
export function legs(b: SetBuild) {
  const s = b.s, w = b.w, h = b.h, d = b.d;
  for (const [lx, lz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const L = 0.12 * s, g = new CylinderGeometry(0.012 * s, 0.008 * s, L, 10);
    g.translate(0, -L / 2, 0);
    g.rotateX(lz * 0.32);
    g.rotateZ(-lx * 0.32);
    b.add('dark', g, lx * (w / 2 - 0.06 * s), -h / 2 + 0.01, lz * (d / 2 - 0.06 * s));
  }
  b.low = -h / 2 - 0.115 * s;
}
