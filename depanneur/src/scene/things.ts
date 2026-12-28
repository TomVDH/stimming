// Things on the street: lamps, trees, a hydrant, signs.
import { CanvasTexture, CatmullRomCurve3, CylinderGeometry, Group, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, SphereGeometry, SpotLight, TubeGeometry, Vector3 } from 'three/webgpu';
import { BAGS, POSTS } from '../measures.ts';
import { SODIUM } from '../light.ts';
import { M, box, matte, put, shade } from './kit.ts';
import { paint, sticker } from './print.ts';
import { line, skin, snowCap, type Point } from './loft.ts';

/** Loose film gathers in folds where the knot pulls it tight. */
export function binBags(g: Group) {
  const plastic = matte(.21, .012, 252, .3);
  const width = line([[0, .73], [.14, .94], [.46, 1], [.68, .91], [.79, .76], [.94, .21], [1, .09]]);
  for (const { x, z, r, h, lean } of BAGS) {
    const rows = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return Array.from({ length: 65 }, (_, j): Point => {
        const a = Math.PI * (j / 32 - 1);
        const bulge = .09 * Math.sin(3 * a + x * 8 + t * 5) + .046 * Math.sin(6 * a - 9 * t);
        const fold = Math.sin(8 * a + 3 * t + 1.3 * Math.sin(3 * a + t * 7 + z * 31));
        const crease = (.02 + .16 * t ** 3) * (1 - Math.abs(fold)) ** 2;
        const radius = r * width(t) * (1 + bulge - crease + .017 * Math.sin(13 * a + t * 30));
        return [x + lean * t ** 3 + radius * Math.sin(a), h * t, z + radius * Math.cos(a)];
      });
    });
    skin(g, rows, () => plastic);
    put(g, new SphereGeometry(.042, 12, 7), plastic, x + lean, h, z).scale.set(1.2, .8, .88);
    // Two crumpled ends flare above the knot.
    for (const dir of [-1, 1]) {
      const end = new CylinderGeometry(.05, .014, dir > 0 ? .12 : .09, 9, 2);
      const p = end.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getY(i);
        p.setXYZ(i, u + v * .32, v + .014 * Math.sin(114 * u), p.getZ(i) * .33 + .01 * Math.sin(95 * u + 35 * v));
      }
      end.computeVertexNormals();
      put(g, end, plastic, x + lean + dir * .035, h + .036, z).rotation.set(dir * .35, z * 3, -dir * .9 + lean * 4);
    }
  }
}

/** Montréal's col de cygne. The long arm levels out before the glass bowl. live takes the bowl and the light, g the metal. */
export function lamp(live: Group, g: Group, x: number, z: number, o: { k?: number; shadow?: boolean; dx?: number } = {}): SpotLight {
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
  put(live, new SphereGeometry(.14, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.lamp, x, y - .018, hz).scale.set(.97, .92, 1.31);
  const l = new SpotLight(SODIUM, k, 22, 1.05, 0.7, 2);
  l.position.set(x, POSTS.height, hz);
  l.target.position.set(x + dx, 0, hz + 0.4);
  if (shadow) shade(l);
  live.add(l, l.target);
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
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    put(g, new CylinderGeometry(.014, .014, .025, 6), M.iron, x + .127 * Math.sin(a), .626, z + .127 * Math.cos(a));
  }
  for (const s of [-1, 1]) {
    put(g, new CylinderGeometry(.062, .062, .026, 12), M.hydrant, x + s * .19, .46, z).rotation.z = Math.PI / 2;
    const chain = new CatmullRomCurve3([new Vector3(x + s * .2, .45, z), new Vector3(x + s * .172, .303, z + .066), new Vector3(x + s * .06, .435, z + .158)]);
    put(g, new TubeGeometry(chain, 12, .006, 4), M.iron);
  }
  put(g, new CylinderGeometry(.039, .039, .036, 6), M.hydrant, x, .42, z + .2).rotation.x = Math.PI / 2;
  snowCap(g, (u, v, h) => [x + .071 * u, .485 + h, z + .149 + .058 * v], .04);
}

/** A no-parking sign on a steel post. turn 0 faces +z. live takes the printed faces, g the metal. */
export function noParking(live: Group, g: Group, x: number, z: number, turn: number) {
  const s = new Group(), face = new Group(), w = 0.3, h = 0.45;
  box(s, M.steel, [-0.025, 0.025], [-0.1, 2.75], [-0.05, 0]);
  box(s, M.steel, [-w / 2, w / 2], [2.25, 2.25 + h], [0, 0.006]);
  snowCap(s, (u, v, depth) => [.154 * u, 2.25 + h + depth, .027 * v], .048);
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
  put(face, new PlaneGeometry(w - 0.01, h - 0.01), new MeshStandardMaterial({ map, roughness: 0.6 }), 0, 2.25 + h / 2, 0.008);
  // A temporary orange snow-loading ban, wired below the permanent sign.
  const tow = paint(480, 264, d => {
    d.fillStyle = '#ff6714'; d.fillRect(0, 0, 480, 264);
    d.drawImage(c, 0, 0, c.width, c.width, 12, 12, 137, 137);
    d.fillStyle = '#171310'; d.textAlign = 'center';
    d.font = 'bold 92px Arial'; d.fillText('19 h - 7 h', 307, 109, 290);
    d.font = 'bold 56px Arial'; d.fillText('DÉNEIGEMENT  →', 240, 226, 447);
  });
  sticker(face, tow, .015, 1.92, .013, .47, .26, -.055);
  for (const y of [1.825, 2.01]) box(s, M.iron, [-.04, .04], [y, y + .008], [-.06, .02]);
  for (const [part, to] of [[s, g], [face, live]] as const) {
    part.position.set(x, 0, z);
    part.rotation.y = turn;
    to.add(part);
  }
}
