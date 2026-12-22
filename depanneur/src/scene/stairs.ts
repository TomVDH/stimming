// Iron stairs on the shop and the two neighbouring houses.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, SphereGeometry, TubeGeometry, Vector3 } from 'three/webgpu';
import { HOUSE, STAIR } from '../measures.ts';
import { M, box, put } from './kit.ts';
import { snowCap } from './loft.ts';

/** The fraction down the stair and the offset across it. */
type Plan = (t: number, side: number) => [number, number];

function flight(g: Group, plan: Plan, count: number, top: number, half: number, near: boolean) {
  const rise = top / (count + 1);
  const point = (t: number, side: number, dy: number) => {
    const [x, z] = plan(t, side);
    return new Vector3(x, top - rise * count * t + dy, z);
  };
  for (let i = 0; i < count; i++) {
    const y = top - (i + 1) * rise;
    // Each pair of corners follows its own radius round the turn.
    const tread = new BoxGeometry(), pos = tread.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const t = (i + .54 + pos.getX(k) * 1.11) / count;
      const [x, z] = plan(t, pos.getZ(k) * 2 * half);
      pos.setXYZ(k, x, y + (pos.getY(k) - .5) * .047, z);
    }
    tread.computeVertexNormals();
    put(g, tread, M.iron);
    snowCap(g, (u, v, depth) => {
      const [x, z] = plan((i + .54 + v * .53) / count, -u * (half - .018));
      return [x, y + depth, z];
    }, .082 + .018 * Math.sin(i * 2.4), i * 2.31, true);
  }
  for (const side of [-half, half]) {
    const rail = (lift: number, radius: number, snow = false, from = 0, to = 1) => {
      const n = near ? Math.ceil(40 * (to - from)) : 2;
      const pts = Array.from({ length: n + 1 }, (_, i) => point(from + (to - from) * i / n, side, lift));
      put(g, new TubeGeometry(new CatmullRomCurve3(pts), n, radius, 8), snow ? M.snow : M.iron);
    };
    rail(-rise * .82, .068);
    rail(.78, .014);
    rail(.94, .031);
    rail(.976, .026, true, 0, .54);
    rail(.975, .021, true, .58, .89);
    const divisions = near ? count * 2 : count;
    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions, post = i === 0 || i === divisions || (near && i % 12 === 0);
      const foot = point(t, side, -rise), r = post ? .032 : .011;
      const h = .94 + rise + (post ? .078 : 0);
      put(g, new CylinderGeometry(r, r, h, post ? 8 : 5), M.iron, foot.x, foot.y + h / 2, foot.z);
      if (post) {
        for (const dy of [.09, h - .19, h - .045]) {
          put(g, new CylinderGeometry(.045, .052, .04, 8), M.iron, foot.x, foot.y + dy, foot.z);
        }
        put(g, new SphereGeometry(.062, 10, 7), M.iron, foot.x, foot.y + h, foot.z);
        put(g, new SphereGeometry(.059, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), M.snow, foot.x, foot.y + h + .024, foot.z);
      } else if (near && i % 2 === 0) {
        put(g, new SphereGeometry(.029, 6, 4), M.iron, foot.x, foot.y + .55, foot.z).scale.y = 2.7;
      }
    }
    // Wrought loops between the uprights follow the pitch of the rail.
    if (near) for (let i = 0; i < count; i++) {
      const pts = Array.from({ length: 12 }, (_, j) => {
        const a = j * Math.PI / 6;
        return point((i + .5 + .45 * Math.cos(a)) / count, side, .858 + .068 * Math.sin(a));
      });
      put(g, new TubeGeometry(new CatmullRomCurve3(pts, true), 12, .009, 4, true), M.iron);
    }
  }
}

export function curvedStair(g: Group) {
  const { x, z, run, radius, half, count } = STAIR;
  const total = run + radius * Math.PI / 2;
  flight(g, (t, side) => {
    const d = t * total;
    if (d < run) return [x + d, z + side];
    const a = (d - run) / radius;
    return [x + run + (radius - side) * Math.sin(a), z + radius - (radius - side) * Math.cos(a)];
  }, count, HOUSE.floor2 - .02, half, true);
}

export function stair(g: Group, x: number, dir: 1 | -1) {
  const s = new Group();
  box(s, M.iron, [-2, 0], [3.44, 3.56], [0, 1.25]);
  snowCap(s, (u, v, h) => [-1 + .99 * u, 3.56 + h, .63 + v * .6], .1);
  const face = dir > 0 ? 1.2 : .35;
  for (let i = 0; i <= 16; i++) {
    const at = -2 + i / 8;
    box(s, M.iron, [at, at + .022], [3.56, 4.5], [face - .012, face + .012]);
  }
  box(s, M.iron, [-2, 0], [4.45, 4.5], [face - .03, face + .03]);
  box(s, M.snow, [-2, 0], [4.5, 4.535], [face - .025, face + .025]);
  flight(s, (t, side) => [4.08 * t, .775 + side], 17, 3.56, .425, false);
  s.position.x = x;
  if (dir < 0) { s.rotation.y = Math.PI; s.position.z = 1.55; }
  g.add(s);
}
