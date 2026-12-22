// Iron stairs on the shop and the two neighbouring houses.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three/webgpu';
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

/** A landing opens on the side that takes the stair. */
export function balcony(g: Group, x: number, width: number, dir?: 1 | -1) {
  const s = new Group(), half = width / 2, depth = dir ? 1.2 : .95;
  s.position.set(x, HOUSE.floor2 - .04, 0);
  g.add(s);
  box(s, M.iron, [-half, half], [-.12, 0], [0, depth + .04]);
  box(s, M.steel, [-half, half], [-.052, -.023], [depth + .04, depth + .055]);
  snowCap(s, (u, v, h) => [half * u, h, depth * (.5 + v * .5)], .15, x, !!dir);
  for (const way of [-1, 1]) {
    const p = way * (half - .16);
    box(s, M.iron, [p - .05, p + .05], [-.82, -.12], [0, .055]);
    const span = depth - .08, rise = .6, len = Math.hypot(span, rise);
    put(s, new BoxGeometry(.058, .058, len), M.iron, p, -.42, span / 2).rotation.x = -Math.atan2(rise, span);
    put(s, new TorusGeometry(.16, .018, 5, 16), M.iron, p, -.28, .218).rotation.y = Math.PI / 2;
  }
  const rail = (cx: number, cz: number, angle: number, length: number) => {
    const r = new Group(), d = length / 2, n = Math.round(length / .15);
    r.position.set(cx, 0, cz);
    r.rotation.y = angle;
    s.add(r);
    for (const y of [.12, .76, .94]) {
      put(r, new BoxGeometry(length, y === .94 ? .05 : .024, .053), M.iron, 0, y, 0);
    }
    snowCap(r, (u, v, h) => [d * u, .965 + h, v * .041], .058, cx + cz + x);
    for (let i = 0; i < n; i++) {
      const px = (i + .5) * length / n - d;
      put(r, new BoxGeometry(.021, .76, .021), M.iron, px, .38, 0);
      put(r, new TorusGeometry(.072, .011, 4, 12), M.iron, px, .85, 0);
      if (i % 2) put(r, new BoxGeometry(.05, .05, .035), M.iron, px, .46, 0).rotation.z = Math.PI / 4;
    }
  };
  rail(0, depth, 0, width);
  for (const way of [-1, 1]) {
    const end = way === dir ? .35 : depth;
    rail(way * half, end / 2, Math.PI / 2, end);
    if (way === dir) continue;
    put(s, new BoxGeometry(.065, 1.02, .065), M.iron, way * half, .51, depth);
    put(s, new SphereGeometry(.063, 8, 6), M.iron, way * half, 1.025, depth);
    put(s, new SphereGeometry(.056, 8, 5), M.snow, way * half, 1.064, depth).scale.y = .65;
  }
  if (dir) {
    // Reverse both axes of the tread to keep its top up.
    flight(g, (t, side) => [x + dir * (half + 4.08 * t), .775 + dir * side], 17, s.position.y, .425, false);
  } else {
    const px = Math.sign(x) * .33;
    for (const p of [px - .31, px + .31]) {
      box(s, M.iron, [p - .024, p + .024], [.52, .78], [depth - .04, depth + .1]);
      box(s, M.iron, [p - .024, p + .024], [.5, .54], [depth, depth + .29]);
    }
    box(s, M.green, [px - .44, px + .44], [.54, .74], [depth + .055, depth + .28]);
    box(s, M.wood, [px - .46, px + .46], [.71, .76], [depth + .04, depth + .3]);
    snowCap(s, (u, v, h) => [px + .47 * u, .76 + h, depth + .17 + .14 * v], .135, x);
  }
}
