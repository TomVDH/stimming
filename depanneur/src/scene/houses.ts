// The row houses down the street: brick fronts with deep windows, stone, balconies and a tin cornice.
import { CylinderGeometry, ExtrudeGeometry, Group, MeshStandardNodeMaterial, Path, PlaneGeometry, Shape, SphereGeometry, type Material, type Node } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { M, box, icicles, matte, put } from './kit.ts';
import { balcony } from './stairs.ts';
import { snowCap } from './loft.ts';
import { paint } from './print.ts';

type N = any;
const { abs, float, floor, fract, fwidth, max, mix, mod, normalWorldGeometry, positionWorld, select, sin, smoothstep, vec2, vec3 } = TSL as unknown as Record<string, N>;

/** Brick in running bond, 21.5 by 7.5 cm. The joints fade where they get too fine to draw. */
export function brick(L: number, C: number, h: number): Material {
  const mat = new MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 }), base = matte(L, C, h).color;
  const across: N = select(abs(normalWorldGeometry.x).greaterThan(0.5), positionWorld.z, positionWorld.x), v: N = positionWorld.y.div(0.075), row: N = floor(v), u: N = across.div(0.215).add(mod(row, 2).mul(0.5));
  const gap = (f: N, w: number): N => { const e = fwidth(f).max(0.001), d = abs(fract(f).sub(0.5)).sub(0.5).abs(); return smoothstep(float(w), float(w).add(e), d).oneMinus().mul(smoothstep(0.25, 0.7, e).oneMinus()); };
  const joint: N = max(gap(v, 0.07), gap(u, 0.025)), tint: N = fract(sin(floor(u).mul(12.99).add(row.mul(78.23))).mul(43758.5));
  const fine: N = smoothstep(0.3, 0.9, fwidth(v)).oneMinus(), one: N = vec3(base.r, base.g, base.b);
  mat.colorNode = mix(one.mul(mix(float(1), tint.mul(0.5).add(0.72), fine)), vec3(0.27, 0.25, 0.23), joint.mul(0.55)) as unknown as Node;
  return mat;
}
export const BRICK = { tan: brick(0.5, 0.045, 62), red: brick(0.43, 0.075, 30), brown: brick(0.4, 0.035, 48) };
/** Cut grey stone, as on the older fronts. */
export const stone = matte(0.52, 0.01, 85);
const tin = { green: matte(0.38, 0.045, 165, 0.6), red: matte(0.36, 0.09, 28, 0.6), cream: matte(0.72, 0.03, 90, 0.6) };
export type Tin = keyof typeof tin;

/** The wall stands this deep in front of the glass, in metres. */
const REVEAL = 0.16;

export interface HouseOptions {
  brick?: Material; h?: number; d?: number; lit?: Material[]; stair?: 1 | -1; tin?: Tin;
  /** The windows upstairs that open on a balcony. */
  balcony?: number[];
}

// Four window dressings share a sheet and the street's pane colours.
const fabric = paint(768, 320, d => {
  for (let i = 0; i < 4; i++) {
    d.save();
    d.translate(i * 192, 0);
    d.beginPath(); d.rect(0, 0, 192, 320); d.clip();
    const cloth = d.createRadialGradient(76 + i * 16, 132, 24, 96, 155, 190);
    cloth.addColorStop(0, '#fff'); cloth.addColorStop(.7, '#e8ded7'); cloth.addColorStop(1, '#827575');
    d.fillStyle = cloth; d.fillRect(0, 0, 192, 320);
    if (i % 2) {
      const bottom = i === 1 ? 99 : 278;
      for (let y = 0; y < bottom; y += 10) {
        d.fillStyle = '#a19994'; d.fillRect(0, y, 192, 8);
        d.fillStyle = '#625955'; d.fillRect(0, y + 6, 192, 2);
      }
      d.fillStyle = '#534948'; d.fillRect(149, 0, 2, bottom + 35);
    } else {
      for (const side of [0, 1]) {
        d.save();
        if (side) { d.translate(192, 0); d.scale(-1, 1); }
        const width = 49 + i * 15 - side * 11;
        d.beginPath(); d.moveTo(0, 0); d.lineTo(width, 0);
        d.bezierCurveTo(width + 4, 97, width - 34, 181, width - 13, 320);
        d.lineTo(0, 320); d.closePath(); d.clip();
        for (let p = 0; p < width + 6; p++) {
          const k = 127 + 34 * Math.sin(p * .47) + 15 * Math.sin(p * .81);
          d.fillStyle = `rgb(${k},${k - 12},${k - 16})`; d.fillRect(p, 0, 1, 320);
        }
        d.restore();
      }
    }
    if (i === 1) {
      d.fillStyle = '#261f23'; d.fillRect(61, 273, 48, 47); d.fillRect(57, 269, 56, 9);
      for (let j = -4; j <= 4; j++) {
        d.save(); d.translate(86, 273); d.rotate(j * .32);
        const h = 58 + 19 * Math.cos(j * 4);
        d.fillRect(-1, -h, 2, h);
        d.translate(0, -h + 16);
        d.beginPath(); d.moveTo(0, 0);
        d.bezierCurveTo(-14, -13, -4, -33, 9, -42);
        d.bezierCurveTo(11, -28, 13, -9, 0, 0); d.fill();
        d.restore();
      }
    }
    d.restore();
  }
});
const panes = new Map<Material, Material>();
for (const pane of [M.dark, M.dim, M.warm]) {
  const dressed = pane.clone();
  dressed.map = fabric;
  panes.set(pane, dressed);
}

interface Opening { x: number; w: number; y0: number; y1: number; pane: Material; door: boolean }

function opening(g: Group, { x, w, y0, y1, pane, door }: Opening, trim: Material, close: boolean) {
  const a = x - w / 2, b = x + w / 2, back = -REVEAL;
  const glass = new PlaneGeometry(w, y1 - y0), uv = glass.attributes.uv;
  const fabricIndex = Math.floor(Math.abs(x * 7) + y0) % 3;
  const sheet = door ? (x > 0 ? 2 : 0) : pane === M.warm && y0 < 1 ? 1 : [0, 2, 3][fabricIndex];
  for (let i = 0; i < uv.count; i++) uv.setX(i, (sheet + .02 + uv.getX(i) * .96) / 4);
  put(g, glass, panes.get(pane) ?? pane, x, (y0 + y1) / 2, back - .015);
  box(g, stone, [a - 0.1, b + 0.1], [y1, y1 + 0.2], [-0.02, 0.035]);
  if (close) {
    box(g, stone, [a - .15, b + .15], [y1 + .2, y1 + .246], [0, .094]);
    box(g, M.frame, [x - .09, x + .09], [y1 - .025, y1 + .2], [.024, .068]);
    snowCap(g, (u, v, h) => [x + u * (w / 2 + .15), y1 + .246 + h, .048 + .056 * v], .045, x);
  }
  const bar = (p: [number, number], q: [number, number], z = 0.05) => box(g, door ? trim : M.frame, p, q, [back - 0.02, back + z]);
  bar([a, a + 0.07], [y0, y1]); bar([b - 0.07, b], [y0, y1]); bar([a, b], [y1 - 0.08, y1]);
  if (door) {
    bar([a + .07, b - .07], [y0, y0 + .95], .02);
    bar([a, b], [y1 - 0.5, y1 - 0.42]);
    bar([x - .016, x + .016], [y0 + .95, y1 - .5], .03);
    box(g, stone, [a - .05, b + .05], [y0 - .07, y0], [back, .13]);
    if (!close) return;
    for (const dx of [-.19, .19]) {
      bar([x + dx - .166, x + dx + .166], [y0 + .12, y0 + .84], .044);
      bar([x + dx - .136, x + dx + .136], [y0 + .16, y0 + .8], .057);
      bar([x + dx - .015, x + dx + .015], [y1 - .42, y1 - .08], .037);
    }
    box(g, M.trim, [b - .14, b - .066], [y0 + .84, y0 + 1.04], [back, back + .06]);
    put(g, new SphereGeometry(.042, 8, 6), M.steel, b - .104, y0 + .93, back + .086);
    if (y0 < 1) {
      const p = x + (x > 0 ? .78 : -.78);
      box(g, M.iron, [p - .166, p + .166], [1.12, 1.46], [0, .108]);
      box(g, trim, [p - .15, p + .15], [1.135, 1.423], [.108, .12]);
      box(g, M.frame, [p - .069, p + .069], [1.31, 1.352], [.12, .125]);
      box(g, M.steel, [p - .18, p + .18], [1.44, 1.49], [0, .15]);
      snowCap(g, (u, v, h) => [p + .19 * u, 1.49 + h, .074 + .084 * v], .08, p);
    }
    return;
  }
  bar([a, b], [y0, y0 + 0.07]); bar([a, b], [(y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03], 0.07);
  box(g, stone, [a - 0.1, b + 0.1], [y0 - 0.12, y0], [-REVEAL, 0.07]);
  if (close) {
    for (const p of [x - .15, x + .15]) bar([p - .013, p + .013], [(y0 + y1) / 2, y1 - .08], .035);
    snowCap(g, (u, v, h) => [x + u * (w / 2 + .09), y0 + h, -.014 + v * .102], .091, x + y0);
  } else box(g, M.snow, [a - .08, b + .08], [y0, y0 + .055], [-REVEAL + .05, .06]);
}

/** A pressed-tin cornice: a frieze, its brackets, a deep crown, then snow. */
function crown(g: Group, x0: number, x1: number, y: number, mat: Material, depth: number) {
  box(g, mat, [x0, x1], [y - 0.55, y], [-0.1, 0.06]);
  box(g, mat, [x0, x1], [y - 0.58, y - 0.52], [-0.1, 0.11]);
  for (let x = x0 + 0.2; x < x1 - 0.15; x += 0.62) {
    box(g, mat, [x, x + 0.12], [y - 0.4, y], [0, 0.26]);
    box(g, mat, [x + 0.015, x + 0.105], [y - 0.54, y - 0.4], [0, 0.15]);
  }
  box(g, mat, [x0, x1], [y, y + 0.1], [-0.2, 0.34]);
  box(g, mat, [x0, x1], [y + 0.1, y + 0.2], [-0.2, 0.41]);
  icicles(g, x0, x1, y + 0.18, 0.415);
  const s = new Shape(); s.moveTo(-0.2, 0); s.lineTo(0.4, 0); s.bezierCurveTo(0.45, 0.06, 0.38, 0.17, 0.2, 0.2); s.bezierCurveTo(0, 0.23, -0.2, 0.21, -0.2, 0.2);
  const cap = put(g, new ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 6 }), M.snow, x1, y + 0.2, 0);
  // The outline's x runs out from the wall.
  cap.rotation.y = -Math.PI / 2;
  box(g, M.snow, [x0, x1], [y, y + 0.22], [-depth, -0.2]);
}

/** A two-storey row house on the front line, x0 to x1. */
export function house(g: Group, x0: number, x1: number, o: HouseOptions = {}) {
  const { brick: wall = BRICK.tan, h = 6.9, d = 6, lit = [], balcony: out = [], tin: trim = 'green' } = o, n = Math.max(2, Math.round((x1 - x0) / 2.4)), bay = (x1 - x0) / n, flat = o.stair ? (o.stair > 0 ? 0 : n - 1) : -1;
  const holes: Opening[] = [], close = Math.min(Math.abs(x0), Math.abs(x1)) < 27;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * bay, up = out.includes(i) || i === flat, low = i === 0 || i === n - 1;
    holes.push({ x, w: up ? 0.95 : 1.05, y0: up ? 3.62 : 4.2, y1: 5.95, pane: lit[i] ?? M.dark, door: up });
    holes.push({ x, w: low ? 0.95 : 1.05, y0: low ? 0.2 : 0.95, y1: 2.72, pane: lit[i + n] ?? M.dark, door: low });
  }
  const face = new Shape();
  face.moveTo(x0, 0); face.lineTo(x1, 0); face.lineTo(x1, h); face.lineTo(x0, h); face.closePath();
  for (const q of holes) {
    const p = new Path(), a = q.x - q.w / 2, b = q.x + q.w / 2;
    p.moveTo(a, q.y0); p.lineTo(a, q.y1); p.lineTo(b, q.y1); p.lineTo(b, q.y0); p.closePath();
    face.holes.push(p);
    opening(g, q, trim === 'green' ? M.green : M.paint, close);
  }
  put(g, new ExtrudeGeometry(face, { depth: REVEAL, bevelEnabled: false }), wall, 0, 0, -REVEAL);
  box(g, wall, [x0, x1], [0, h], [-d, -REVEAL - 0.05]);
  // Stone at the foot, between the doors, and a course between the floors.
  for (let i = 0; i < n; i++) if (i && i < n - 1) box(g, stone, [x0 + i * bay, x0 + (i + 1) * bay], [0, 0.55], [-0.02, 0.05]);
  box(g, stone, [x0, x1], [3.3, 3.42], [-0.02, 0.05]);
  crown(g, x0 + 0.03, x1 - 0.03, h, tin[trim], d);
  const pipe = x1 - .104;
  put(g, new CylinderGeometry(.054, .054, h - .55, 8), tin[trim], pipe, (h - .55) / 2, .099);
  for (const y of [.76, 3, 4.48, 6]) {
    box(g, M.iron, [pipe - .098, pipe + .098], [y, y + .04], [0, .085]);
    put(g, new CylinderGeometry(.063, .063, .05, 8), M.steel, pipe, y + .02, .099);
  }
  for (const i of out) balcony(g, x0 + (i + .5) * bay, bay * .92);
  if (o.stair) balcony(g, x0 + (flat + .5) * bay, 2, o.stair);
}
