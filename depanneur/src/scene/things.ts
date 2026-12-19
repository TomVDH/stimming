// Things on the street: stairs, houses, cars, people, lamps.
// Blockout: plain shapes at true size.
import { BoxGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Shape, SphereGeometry, SpotLight, TubeGeometry, Vector2, Vector3, type Material } from 'three/webgpu';
import { POSTS } from '../measures.ts';
import { ok } from '../color.ts';
import { M, PACKS, box, cornice, put, shade, win } from './kit.ts';

/** A straight iron stair along the front, down from a landing. dir is the way down. */
export function stair(g: Group, x: number, dir: 1 | -1) {
  const s = new Group(), N = 17, rise = 3.5 / N, run = 0.24, len = Math.hypot(N * run, 3.5);
  box(s, M.iron, [-2, 0], [3.44, 3.56], [0, 1.25]);
  box(s, M.snow, [-1.95, -0.05], [3.56, 3.66], [0.25, 1.2]);
  for (let i = 0; i < N; i++) {
    const y = 3.5 - (i + 1) * rise;
    box(s, M.iron, [i * run, (i + 1) * run + 0.03], [y - 0.04, y], [0.35, 1.2]);
    box(s, M.snow, [i * run, (i + 1) * run], [y, y + 0.07], [0.4, 1.15]);
  }
  for (const z of [0.35, 1.2]) {
    const bar = box(s, M.iron, [0, len], [0, 0.05], [z - 0.02, z + 0.02]);
    bar.position.set(N * run / 2, 2.7, z);
    bar.rotation.z = -Math.atan2(3.5, N * run);
    for (let i = 0; i <= N; i += 2) box(s, M.iron, [i * run, i * run + 0.03], [3.5 - i * rise, 4.45 - i * rise], [z - 0.015, z + 0.015]);
  }
  for (let k = -2; k < 0.05; k += 0.2) box(s, M.iron, [k, k + 0.025], [3.56, 4.5], [1.2, 1.225]);
  box(s, M.iron, [-2, 0], [4.45, 4.5], [1.18, 1.24]);
  s.position.x = x;
  // A turn, not a mirror: a mirror flips the faces.
  if (dir < 0) { s.rotation.y = Math.PI; s.position.z = 1.55; }
  g.add(s);
}

/** A stair that runs along the front, then curves out to the walk. */
export function curvedStair(g: Group, x: number, z: number, line = 2.5, top = 3.5) {
  const N = 18, R = 1.25, total = line + R * Math.PI / 2;
  const at = (t: number) => {
    const s = t * total;
    if (s < line) return { x: x + s, z, a: 0 };
    const a = (s - line) / R;
    return { x: x + line + R * Math.sin(a), z: z + R * (1 - Math.cos(a)), a };
  };
  for (let i = 0; i < N; i++) {
    const p = at((i + 0.5) / N), y = top * (1 - (i + 1) / N);
    for (const [mat, w, h, dy] of [[M.iron, 0.3, 0.04, -0.02], [M.snow, 0.26, 0.07, 0.035]] as const) put(g, new BoxGeometry(w, h, 0.95), mat, p.x, y + dy, p.z).rotation.y = -p.a;
  }
  for (const side of [-0.48, 0.48]) {
    const edge = (dy: number) => new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
      const p = at(i / 24);
      return new Vector3(p.x - Math.sin(p.a) * side, top * (1 - i / 24) + dy, p.z + Math.cos(p.a) * side);
    }));
    put(g, new TubeGeometry(edge(0.95), 48, 0.025, 6), M.iron);
    put(g, new TubeGeometry(edge(-0.1), 48, 0.07, 6), M.iron);
    const foot = edge(0);
    for (let i = 0; i <= N * 2; i++) {
      const v = foot.getPointAt(i / (N * 2));
      put(g, new CylinderGeometry(0.01, 0.01, 0.98, 5), M.iron, v.x, v.y + 0.46, v.z);
    }
  }
}

export interface HouseOptions { brick?: Material; h?: number; d?: number; lit?: Material[]; stair?: 1 | -1 }
/** A plain two-storey house on the front line, x0 to x1. */
export function house(g: Group, x0: number, x1: number, o: HouseOptions = {}) {
  const { brick = M.brickL, h = 6.9, d = 6, lit = [] } = o, n = Math.max(2, Math.round((x1 - x0) / 2.6));
  box(g, brick, [x0, x1], [0, h], [-d, 0]);
  cornice(g, x0 + 0.04, x1 - 0.04, h, d);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * (x1 - x0) / n;
    win(g, x, 4.2, 1, 1.7, lit[i] ?? M.dark);
    if (i || !o.stair) win(g, x, 0.95, 1, 1.7, lit[i + n] ?? M.dark);
    else box(g, M.black, [x - 0.5, x + 0.5], [0.1, 2.4], [0, 0.05]);
  }
  if (o.stair) stair(g, o.stair > 0 ? x0 + 2.3 : x1 - 2.3, o.stair);
}

/** A parked car under fresh snow. x and z give the middle. */
export function car(g: Group, x: number, z: number, turn = 0, y = -0.15) {
  const c = new Group();
  const solid = (pts: [number, number][], mat: Material, w: number) => {
    const s = new Shape(pts.map(p => new Vector2(p[0], p[1])));
    put(c, new ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 3 }), mat, -2.2, 0, -w / 2);
  };
  solid([[0, 0.32], [0, 0.6], [0.2, 0.85], [1.1, 0.95], [1.75, 1.36], [3, 1.38], [3.8, 0.98], [4.3, 0.88], [4.4, 0.55], [4.35, 0.3]], M.black, 1.5);
  solid([[0, 0.82], [0.04, 0.98], [0.2, 1.08], [0.6, 1.14], [1, 1.22], [1.35, 1.43], [1.65, 1.6], [2, 1.68], [2.4, 1.71], [2.8, 1.68], [3.1, 1.59], [3.5, 1.38], [3.85, 1.2], [4.15, 1.13], [4.33, 1.04], [4.38, 0.86], [3.8, 0.96], [3, 1.36], [1.75, 1.34], [1.1, 0.93]], M.snow, 1.54);
  for (const wx of [-1.4, 1.35]) for (const wz of [-0.78, 0.78]) put(c, new CylinderGeometry(0.32, 0.32, 0.2, 18), M.tyre, wx, 0.32, wz).rotation.x = Math.PI / 2;
  c.position.set(x, y, z);
  c.rotation.y = turn;
  g.add(c);
}

/** A grey stand-in for a person, 1.75 m. turn 0 faces +z. */
export function person(g: Group, x: number, y: number, z: number, turn: number, o: { coat?: Material; box?: boolean; still?: boolean } = {}) {
  const p = new Group(), coat = o.coat ?? M.coat;
  for (const s of [-1, 1]) {
    const leg = put(p, new CapsuleGeometry(0.075, 0.7, 4, 10), M.black, s * 0.09, 0.44, 0);
    const arm = put(p, new CapsuleGeometry(0.055, 0.5, 4, 8), coat, s * 0.25, 1.12, o.box ? 0.12 : 0);
    leg.rotation.x = o.still ? 0 : s * 0.32;
    arm.rotation.x = o.box ? -0.6 : o.still ? 0 : -s * 0.35;
  }
  put(p, new CylinderGeometry(0.19, 0.26, 0.74, 16), coat, 0, 1.1, 0).scale.z = 0.72;
  put(p, new SphereGeometry(0.19, 16, 8), coat, 0, 1.46, 0).scale.set(1, 0.5, 0.72);
  put(p, new SphereGeometry(0.11, 16, 12), M.skin, 0, 1.63, 0.01);
  put(p, new SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), M.toque, 0, 1.65, 0);
  if (o.box) put(p, new BoxGeometry(0.42, 0.28, 0.28), PACKS[3], 0, 1.0, 0.36);
  p.position.set(x, y, z);
  p.rotation.y = turn;
  g.add(p);
}

/** A street lamp on a pole. One lamp in the frame casts shadows. */
export function lamp(g: Group, x: number, z: number, o: { k?: number; shadow?: boolean; dx?: number } = {}) {
  const { k = 170, shadow = false, dx = 0 } = o, y = 6.4, hz = z + POSTS.arm;
  box(g, M.iron, [x - 0.07, x + 0.07], [-0.2, y + 0.1], [z - 0.07, z + 0.07]);
  box(g, M.iron, [x - 0.04, x + 0.04], [y + 0.04, y + 0.12], [z, z + 1]);
  box(g, M.lamp, [x - 0.12, x + 0.12], [y - 0.03, y + 0.03], [hz - 0.22, hz + 0.22]);
  const l = new SpotLight(ok(0.82, 0.12, 62), k, 22, 1.05, 0.7, 2);
  l.position.set(x, y - 0.1, hz);
  l.target.position.set(x + dx, 0, hz + 0.4);
  if (shadow) shade(l);
  g.add(l, l.target);
}
