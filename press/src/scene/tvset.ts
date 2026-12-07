// The CRT set: the TV tree classic set, copied in and sized for the bed.
// The case is a fine rounded box, so it can fold.
// No rabbit ears: they stand too tall for the ram.
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, ExtrudeGeometry, Path, PlaneGeometry, Shape } from 'three';
import type { BufferGeometry } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { CASE, CRT } from '../crt.ts';

const S = CRT.S;
// The case centre in z; the tube neck sits behind it.
export const ZO = 0.1;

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
// Parts merge by material, so the set is a handful of draws.
function merge(list: BufferGeometry[]) {
  const gs = list.map(g => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    return n;
  });
  return mergeGeometries(gs);
}
// A box with all edges rounded to radius r, with smooth normals.
function roundBox(w: number, h: number, d: number, r: number, nx: number, ny: number, nz: number) {
  const g = new BoxGeometry(w, h, d, nx, ny, nz);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const a = g.attributes.position.array as Float32Array, hx = w / 2, hy = h / 2, hz = d / 2;
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2];
    const cx = Math.max(-hx + r, Math.min(hx - r, x)), cy = Math.max(-hy + r, Math.min(hy - r, y)), cz = Math.max(-hz + r, Math.min(hz - r, z));
    const dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz);
    if (l > 1e-9) { a[i] = cx + dx / l * r; a[i + 1] = cy + dy / l * r; a[i + 2] = cz + dz / l * r; }
  }
  const m = mergeVertices(g);
  m.computeVertexNormals();
  return m;
}

export type PartKey = 'bezel' | 'metal' | 'trim' | 'dark';
// The screen opening: size, centre and the depth of its glass.
export interface Rect { sw: number; sh: number; sx: number; sy: number; sz: number }

// Build the set: the case, the front parts, the screen glass.
// The case stands on the bed at y 0.
export function buildSet() {
  const { w, h, d } = CASE, r = 0.05 * S;
  const body = roundBox(w, h, d, r, 30, 24, 20).translate(0, h / 2, ZO);
  const neck = roundBox(w * 0.62, h * 0.7, d * 0.4, r, 12, 12, 6).translate(0, h / 2 - 0.01 * S, ZO - d / 2 - d * 0.12);
  const caseGeo = mergeGeometries([body, neck]);

  // The parts are built round the case centre, then moved onto the bed.
  const parts: Record<PartKey, BufferGeometry[]> = { bezel: [], metal: [], trim: [], dark: [] };
  const add = (k: PartKey, g: BufferGeometry, x = 0, y = 0, z = 0, rx = 0) => {
    if (rx) g.rotateX(rx);
    parts[k].push(g.translate(x, y, z));
  };
  const zf = d / 2;
  // The bezel and the domed screen glass.
  const sw = 0.27 * S * 1.06, sh = 0.2 * S * 1.06, sx = -0.055 * S, sy = 0.01 * S, m = 0.02 * S;
  const ring = rrPath(sw + 2 * m, sh + 2 * m, 0.04 * S, new Shape());
  ring.holes.push(rrPath(sw, sh, 0.026 * S, new Path()));
  const dep = 0.02 * S, bev = 0.007 * S;
  add('bezel', new ExtrudeGeometry(ring, { depth: dep, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 3, curveSegments: 8 }), sx, sy, zf - dep * 0.5);
  // A thin chrome lip rings the bezel where it meets the case.
  const W = sw + 2 * m, H = sh + 2 * m, l = 0.007 * S;
  const lip = rrPath(W + 2 * l, H + 2 * l, 0.04 * S + l, new Shape());
  lip.holes.push(rrPath(W - 0.002 * S, H - 0.002 * S, 0.04 * S, new Path()));
  add('metal', new ExtrudeGeometry(lip, { depth: 0.006 * S, bevelEnabled: true, bevelThickness: 0.003 * S, bevelSize: 0.002 * S, bevelSegments: 2, curveSegments: 8 }), sx, sy, zf - 0.004 * S);
  const sz = zf + dep * 0.5;
  const screen = new PlaneGeometry(sw, sh, 14, 10), sp = screen.attributes.position;
  // The glass domes out a little, like a real tube.
  for (let i = 0; i < sp.count; i++) {
    const u = sp.getX(i) / (sw / 2), v = sp.getY(i) / (sh / 2);
    sp.setZ(i, 0.016 * S * (1 - 0.55 * u * u) * (1 - 0.55 * v * v));
  }
  screen.computeVertexNormals();
  screen.translate(sx, sy + h / 2, sz + ZO);

  // Two knobs and a speaker grille sit right of the screen.
  const knob = (x: number, y: number, kr = 0.026) => {
    add('trim', new CylinderGeometry(kr * S, kr * S * 1.08, 0.03 * S, 20), x, y, zf + 0.012 * S, Math.PI / 2);
    add('dark', new BoxGeometry(0.006 * S, kr * S * 1.3, 0.008 * S), x, y + kr * S * 0.3, zf + 0.028 * S);
  };
  const kx = w / 2 - 0.075 * S;
  knob(kx, sy + 0.05 * S);
  knob(kx, sy - 0.025 * S, 0.02);
  for (let i = 0; i < 3; i++) {
    const g = new CapsuleGeometry(0.006 * S, 0.05 * S, 3, 8);
    g.rotateZ(Math.PI / 2);
    add('dark', g, kx, sy - 0.085 * S - i * 0.022 * S, zf + 0.001);
  }

  const front = {} as Record<PartKey, BufferGeometry>;
  for (const k of Object.keys(parts) as PartKey[]) front[k] = merge(parts[k]).translate(0, h / 2, ZO);
  const rect: Rect = { sw, sh, sx, sy: sy + h / 2, sz: sz + ZO };
  return { caseGeo, front, screen, rect };
}
