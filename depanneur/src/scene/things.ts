// Things on the street: stairs, people, lamps, trees, a hydrant, signs.
import { BoxGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, Group, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, SphereGeometry, SpotLight, TubeGeometry, Vector3, type Material } from 'three/webgpu';
import { POSTS } from '../measures.ts';
import { MERCURY } from '../light.ts';
import { M, PACKS, box, put, shade } from './kit.ts';
import { paint, sticker } from './print.ts';
import { line, skin, type Point } from './loft.ts';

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

/** Montréal's col de cygne. The long arm levels out before the mercury bowl. */
export function lamp(g: Group, x: number, z: number, o: { k?: number; shadow?: boolean; dx?: number } = {}): SpotLight {
  const { k = 170, shadow = false, dx = 0 } = o, y = POSTS.height + .14, hz = z + POSTS.arm;
  const join = y - 1.84;
  put(g, new CylinderGeometry(.06, .116, join, 16), M.steel, x, join / 2, z);
  put(g, new CylinderGeometry(.125, POSTS.radius, .56, 12), M.steel, x, .28, z);
  for (const [at, r, h] of [[.54, .136, .05], [join - .06, .068, .17], [join + .04, .062, .04]]) {
    put(g, new CylinderGeometry(r, r, h, 16), M.trim, x, at, z);
  }
  box(g, M.iron, [x - .052, x + .052], [.74, 1.06], [z + .09, z + .111]);
  box(g, M.steel, [x - .044, x + .044], [.75, 1.05], [z + .11, z + .115]);
  const arm = new CatmullRomCurve3([
    new Vector3(x, join, z), new Vector3(x, join + .55, z + .08),
    new Vector3(x, y - .67, z + .47), new Vector3(x, y - .16, z + 1.15),
    new Vector3(x, y + .055, hz - .96), new Vector3(x, y + .075, hz - .34),
  ]);
  put(g, new TubeGeometry(arm, 28, .042, 10), M.steel);
  const ridge = arm.getPoints(28).slice(12).map(p => p.add(new Vector3(0, .045, 0)));
  put(g, new TubeGeometry(new CatmullRomCurve3(ridge), 16, .036, 8), M.snow);
  // Seen from above, the head is a long drop: narrow at the arm, round at the end.
  const head = line([[0, 0.045], [0.14, 0.075], [0.3, 0.135], [0.5, 0.145], [0.62, 0.09], [0.66, 0.02]]), crown = line([[0, 0.05], [0.2, 0.09], [0.42, 0.1], [0.6, 0.06], [0.66, 0.015]]);
  const shell = (over: number, lift: number, from: number): Point[][] => Array.from({ length: 19 }, (_, i) => {
    const u = 0.66 * i / 18, w = head(u) * over, c = crown(u) + lift * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, (u + 0.02) / 0.7))));
    return Array.from({ length: 17 }, (_, j): Point => { const a = from + (Math.PI - from * 2) * j / 16; return [x + Math.cos(a) * w * 1.18, y + .03 + Math.sin(a) * c, hz - .5 + u * 1.16]; });
  });
  skin(g, shell(1, 0, 0), () => M.steel);
  skin(g, shell(.97, .055, .32), () => M.snow);
  // A dark gasket separates the pressed glass from the aluminium reflector.
  put(g, new CylinderGeometry(.164, .151, .04, 24), M.steel, x, y + .016, hz).scale.z = 1.38;
  put(g, new CylinderGeometry(.148, .142, .017, 24), M.iron, x, y - .011, hz).scale.z = 1.34;
  box(g, M.steel, [x - .058, x + .058], [y, y + .036], [hz - .425, hz - .14]);
  put(g, new SphereGeometry(.14, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.lamp, x, y - .018, hz).scale.set(.97, .92, 1.31);
  const l = new SpotLight(MERCURY, k, 22, 1.05, 0.7, 2);
  l.position.set(x, POSTS.height, hz);
  l.target.position.set(x + dx, 0, hz + 0.4);
  if (shadow) shade(l);
  g.add(l, l.target);
  return l;
}

/** A bare maple by the kerb, with snow along its limbs. */
export function tree(g: Group, x: number, z: number, seed: number, tall = 7.5) {
  let n = seed * 97.3;
  const rnd = () => { n += 1; const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const grow = (from: Vector3, way: Vector3, long: number, thick: number, level: number) => {
    const side = new Vector3(rnd() - 0.5, 0, rnd() - 0.5).multiplyScalar(long * 0.22), tip = from.clone().addScaledVector(way, long).add(new Vector3(0, level ? long * 0.1 : 0, 0));
    const curve = new CatmullRomCurve3([from, from.clone().lerp(tip, 0.5).add(side), tip]), seg = level > 2 ? 3 : 6;
    const geo = new TubeGeometry(curve, seg, thick, level > 1 ? 4 : 8), p = geo.attributes.position, ring = level > 1 ? 5 : 9;
    // The limb thins to its tip.
    for (let i = 0; i <= seg; i++) { const c = curve.getPointAt(i / seg), w = 1 - 0.45 * i / seg; for (let j = 0; j < ring; j++) { const q = i * ring + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * w, c.y + (p.getY(q) - c.y) * w, c.z + (p.getZ(q) - c.z) * w); } }
    geo.computeVertexNormals();
    put(g, geo, M.bark);
    // Snow holds on a limb that lies over.
    if (level && way.y < 0.86) put(g, new TubeGeometry(new CatmullRomCurve3(curve.getPoints(4).map(v => v.add(new Vector3(0, thick * 0.75, 0)))), 4, Math.max(0.011, thick * 0.62), 4), M.snow);
    if (level === 4) return;
    const kids = level ? 3 : 5, turn = rnd() * 6.3;
    for (let i = 0; i < kids; i++) {
      const a = turn + i * 6.283 / kids + rnd() * 0.7, lean = level ? 0.5 + rnd() * 0.45 : 0.4 + rnd() * 0.35;
      const out = new Vector3(Math.cos(a), 0, Math.sin(a)), next = way.clone().multiplyScalar(Math.cos(lean)).addScaledVector(out, Math.sin(lean)).normalize();
      grow(curve.getPointAt(level ? 0.55 + 0.45 * (i + 1) / kids : 0.78 + 0.22 * (i + 1) / kids), next, long * (level ? 0.62 + rnd() * 0.16 : 0.5 + rnd() * 0.14), thick * 0.52, level + 1);
    }
  };
  grow(new Vector3(x, -0.1, z), new Vector3(rnd() * 0.08 - 0.04, 1, rnd() * 0.08 - 0.04).normalize(), tall * 0.4, 0.14, 0);
}

/** A fire hydrant, with the rod that marks it under snow. */
export function hydrant(g: Group, x: number, z: number) {
  const part = (r0: number, r1: number, h: number, y: number) => put(g, new CylinderGeometry(r0, r1, h, 18), M.hydrant, x, y, z);
  part(0.15, 0.15, 0.05, 0.1); part(0.105, 0.115, 0.5, 0.35); part(0.145, 0.145, 0.05, 0.6); part(0.07, 0.125, 0.1, 0.675); part(0.03, 0.035, 0.06, 0.75);
  for (const way of [-1, 1]) put(g, new CylinderGeometry(0.052, 0.052, 0.1, 12), M.hydrant, x + way * 0.14, 0.46, z).rotation.z = Math.PI / 2;
  put(g, new CylinderGeometry(0.07, 0.07, 0.1, 14), M.hydrant, x, 0.42, z + 0.14).rotation.x = Math.PI / 2;
  put(g, new SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.snow, x, 0.67, z).scale.y = 1.15;
  put(g, new CylinderGeometry(0.009, 0.009, 1.25, 6), M.flag, x - 0.13, 1.1, z - 0.05);
  box(g, M.flag, [x - 0.13, x + 0.03], [1.58, 1.72], [z - 0.053, z - 0.047]);
}

/** A no-parking sign on a steel post. turn 0 faces +z. */
export function noParking(g: Group, x: number, z: number, turn: number) {
  const s = new Group(), w = 0.3, h = 0.45;
  box(s, M.steel, [-0.025, 0.025], [-0.1, 2.75], [-0.05, 0]);
  box(s, M.steel, [-w / 2, w / 2], [2.25, 2.25 + h], [0, 0.006]);
  box(s, M.snow, [-w / 2, w / 2], [2.25 + h, 2.29 + h], [-0.03, 0.02]);
  const c = document.createElement('canvas'), px = 512;
  c.width = w * px; c.height = h * px;
  const d = c.getContext('2d')!, mid = c.width / 2;
  d.fillStyle = '#e9e8e2'; d.fillRect(0, 0, c.width, c.height);
  d.fillStyle = '#191919'; d.font = `700 ${c.width * 0.5}px Arial, sans-serif`; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText('P', mid, mid * 1.06);
  d.strokeStyle = '#b3262b'; d.lineWidth = c.width * 0.075;
  d.beginPath(); d.arc(mid, mid, mid * 0.76, 0, Math.PI * 2); d.moveTo(mid * 0.46, mid * 0.46); d.lineTo(mid * 1.54, mid * 1.54); d.stroke();
  // The arrow shows which way the rule runs.
  d.lineWidth = c.width * 0.05; d.beginPath(); d.moveTo(mid * 0.4, c.height * 0.83); d.lineTo(mid * 1.6, c.height * 0.83); d.moveTo(mid * 1.3, c.height * 0.77); d.lineTo(mid * 1.6, c.height * 0.83); d.lineTo(mid * 1.3, c.height * 0.89); d.stroke();
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  put(s, new PlaneGeometry(w - 0.01, h - 0.01), new MeshStandardMaterial({ map, roughness: 0.6 }), 0, 2.25 + h / 2, 0.008);
  // A temporary orange snow-loading ban, wired below the permanent sign.
  const tow = paint(480, 264, d => {
    d.fillStyle = '#ff6714'; d.fillRect(0, 0, 480, 264);
    d.drawImage(c, 0, 0, c.width, c.width, 12, 12, 137, 137);
    d.fillStyle = '#171310'; d.textAlign = 'center';
    d.font = 'bold 92px Arial'; d.fillText('19 h - 7 h', 307, 109, 290);
    d.font = 'bold 56px Arial'; d.fillText('DÉNEIGEMENT  →', 240, 226, 447);
  });
  sticker(s, tow, .015, 1.92, .013, .47, .26, -.055);
  for (const y of [1.825, 2.01]) box(s, M.iron, [-.04, .04], [y, y + .008], [-.06, .02]);
  s.position.set(x, 0, z);
  s.rotation.y = turn;
  g.add(s);
}
