// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Albedo's near foreground: a white roof terrace, a steel rail, a lamp and one red pipe.
// Metres; x right, y up, -z toward the city. The deck lies at y 0.
import { Color, CurvePath, CylinderGeometry, Group, InstancedMesh, LineCurve3, Matrix4, Mesh, MeshPhysicalNodeMaterial, MeshStandardNodeMaterial, QuadraticBezierCurve3, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { abs, clamp, exp, float, floor, fract, fwidth, hash, length, max, mix, mx_fractal_noise_float, mx_noise_float, normalWorld, positionWorld, smoothstep, vec2, vec3 } = TSL;

const PIPE = { x: 2.72, z: -5.25, r: 0.115 };
const V = (x, y, z) => new Vector3(x, y, z);

/** toLocal turns a world point into the terrace's own metres; glow is the lamp's level. */
export function makeTerrace({ toLocal, glow }) {
  const group = new Group(), kept = [], keep = o => { kept.push(o); return o; };
  const p = toLocal(positionWorld);
  const FRONT = -7.5, LEFT = -6.2, BLOCK = { x: 4.95, z: -5.5, w: 3.4, d: 2.6 };
  // Contact shade: the fill light fades where a wall meets the deck.
  const near = (d, reach) => exp(max(d, 0).div(-reach));
  const rect = (x, z, w, d) => length(vec2(max(abs(p.x.sub(x)).sub(w / 2), 0), max(abs(p.z.sub(z)).sub(d / 2), 0)));
  const foot = near(p.z.sub(FRONT + 0.17), 0.3).mul(0.42).oneMinus()
    .mul(near(p.x.sub(LEFT + 0.17), 0.3).mul(0.42).oneMinus())
    .mul(near(rect(-5.05, FRONT + 0.1, 2.5, 0.5), 0.4).mul(0.45).oneMinus())
    .mul(near(rect(BLOCK.x, BLOCK.z, BLOCK.w, BLOCK.d), 0.5).mul(0.5).oneMinus())
    .mul(near(length(vec2(p.x.sub(PIPE.x), p.z.sub(PIPE.z))).sub(PIPE.r), 0.12).mul(0.5).oneMinus());

  /* ---------- materials ---------- */
  // Painted concrete: a faint cloud of dirt, fine pores, and rain streaks under each edge.
  const cloud = mx_fractal_noise_float(p.mul(0.9), 3).mul(0.5).add(0.5);
  const pores = mx_noise_float(p.mul(46));
  const streak = mx_noise_float(vec3(p.x.mul(9), p.y.mul(0.7), p.z.mul(9))).mul(0.5).add(0.5);
  const paint = keep(new MeshStandardNodeMaterial());
  const upright = float(1).sub(smoothstep(0.3, 0.7, abs(normalWorld.y)));
  paint.colorNode = vec3(0.8, 0.79, 0.77).mul(float(0.93).add(cloud.mul(0.08)).sub(streak.mul(upright).mul(0.07)).add(pores.mul(0.012)));
  paint.roughnessNode = float(0.72).add(cloud.mul(0.15));

  paint.aoNode = near(p.y, 0.3).mul(0.4).oneMinus();

  // Pavers 1.2 m square; each one has its own tone, and the joints are dark and low.
  const cell = p.xz.div(1.2), f = abs(fract(cell).sub(0.5)), edge = max(f.x, f.y), w = max(fwidth(cell.x), fwidth(cell.y));
  const joint = smoothstep(float(0.4955).sub(w), float(0.4955).add(w), edge).mul(clamp(float(0.02).div(w), 0, 1));
  const id = floor(cell), own = hash(id.x.add(id.y.mul(57)).add(400));
  const deck = keep(new MeshStandardNodeMaterial());
  deck.colorNode = vec3(0.7, 0.69, 0.67).mul(own.mul(0.1).add(0.9)).mul(float(0.9).add(cloud.mul(0.12)).add(pores.mul(0.03))).mul(mix(1, 0.35, joint));
  deck.roughnessNode = float(0.62).add(cloud.mul(0.22)).add(own.mul(0.06));

  deck.aoNode = foot;

  const steel = keep(new MeshStandardNodeMaterial({ color: new Color(0.62, 0.62, 0.61), metalness: 1 }));
  // Satin tube: the brush runs round it, so the grain follows its length in small bands.
  steel.roughnessNode = float(0.3).add(mx_noise_float(p.mul(vec3(40, 220, 40))).mul(0.07));

  const red = keep(new MeshPhysicalNodeMaterial({ clearcoat: 0.6, clearcoatRoughness: 0.22 }));
  red.colorNode = vec3(0.56, 0.018, 0.012).mul(float(0.88).add(cloud.mul(0.2)));
  red.roughnessNode = float(0.42).add(pores.mul(0.06));

  const opal = keep(new MeshStandardNodeMaterial({ color: 0xf4f1ea, roughness: 0.25 }));
  opal.emissiveNode = vec3(1, 0.72, 0.42).mul(glow).mul(7);

  /* ---------- parts ---------- */
  const add = (g, m, x = 0, y = 0, z = 0) => {
    const o = new Mesh(keep(g), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const box = (m, x, y, z, w, h, d, r = 0.012) => add(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y + h / 2, z);
  const tube = (m, pts, r, seg = 2, round = 16) => {
    const path = new CurvePath();
    for (let i = 1; i < pts.length; i++) path.add(new LineCurve3(pts[i - 1], pts[i]));
    return add(new TubeGeometry(path, seg * (pts.length - 1), r, round, false), m);
  };

  // The deck and its low parapet; the coping stands 4 cm proud.
  box(deck, 1.4, -0.4, -1, 15.6, 0.4, 14);
  box(paint, 1.4, -1.6, FRONT, 15.6, 2.02, 0.34);
  box(paint, 1.4, 0.42, FRONT, 15.68, 0.07, 0.42);
  box(paint, LEFT, -1.6, -1, 0.34, 2.02, 13.2);
  box(paint, LEFT, 0.42, -1, 0.42, 0.07, 13.4);
  // The left corner stands higher: one clean edge against the bay.
  box(paint, -5.05, 0, FRONT + 0.1, 2.5, 1.32, 0.5, 0.016);
  box(paint, -5.05, 1.32, FRONT + 0.1, 2.58, 0.06, 0.58, 0.016);
  // The plain block on the right, with its own coping.
  box(paint, BLOCK.x, 0, BLOCK.z, BLOCK.w, 2.62, BLOCK.d, 0.016);
  box(paint, BLOCK.x, 2.62, BLOCK.z, BLOCK.w + 0.1, 0.07, BLOCK.d + 0.1, 0.016);

  // The rail: posts on plates, a top tube and two thin ones.
  const z0 = FRONT + 0.02, x0 = -3.6, x1 = 4.55, top = 1.08;
  tube(steel, [V(x0, top, z0), V(x1, top, z0)], 0.026);
  for (const y of [0.68, 0.88]) tube(steel, [V(x0, y, z0), V(x1, y, z0)], 0.009, 2, 10);
  const posts = 7, many = (g, m, at) => {
    const o = new InstancedMesh(keep(g), m, at.length);
    at.forEach((q, i) => o.setMatrixAt(i, q.isMatrix4 ? q : new Matrix4().makeTranslation(...q)));
    o.castShadow = o.receiveShadow = true;
    group.add(o);
    kept.push(o);
  };
  const xs = Array.from({ length: posts }, (_, i) => x0 + 0.08 + (x1 - x0 - 0.16) * i / (posts - 1));
  many(new CylinderGeometry(0.021, 0.021, top - 0.49, 16), steel, xs.map(x => [x, (top + 0.49) / 2, z0]));
  many(new CylinderGeometry(0.06, 0.06, 0.012, 28), steel, xs.map(x => [x, 0.496, z0]));
  many(new CylinderGeometry(0.008, 0.008, 0.01, 6), steel, xs.flatMap(x => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * 0.03, 0.507, z0 + b * 0.03])));

  // The lamp: a plate, a slim post, a collar and an opal globe.
  const LAMP = V(-2.55, 2.42, -6.55);
  add(new CylinderGeometry(0.11, 0.11, 0.016, 36), steel, LAMP.x, 0.008, LAMP.z);
  add(new CylinderGeometry(0.03, 0.036, 2.2, 20), steel, LAMP.x, 1.11, LAMP.z);
  add(new CylinderGeometry(0.06, 0.045, 0.07, 28), steel, LAMP.x, 2.235, LAMP.z);
  add(new SphereGeometry(0.17, 48, 32), opal, LAMP.x, LAMP.y, LAMP.z);

  // The red pipe leaves the deck, climbs and turns over the block.
  const { x: px, z: pz, r } = PIPE, bend = 0.34, py = 2.2;
  const path = new CurvePath();
  path.add(new LineCurve3(V(px, 0, pz), V(px, py - bend, pz)));
  path.add(new QuadraticBezierCurve3(V(px, py - bend, pz), V(px, py, pz), V(px + bend, py, pz)));
  path.add(new LineCurve3(V(px + bend, py, pz), V(px + 1.2, py, pz)));
  add(new TubeGeometry(path, 64, r, 40, false), red);
  const PX = new Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), one = V(1, 1, 1), still = new Quaternion();
  // Flanges in pairs, a gasket's gap between them, with eight bolts each.
  const ring = new CylinderGeometry(r * 1.62, r * 1.62, 0.028, 48), disc = [], bolts = [];
  const flange = (c, flat) => {
    for (const s of [-1, 1]) disc.push(new Matrix4().compose(flat ? V(c.x + s * 0.018, c.y, c.z) : V(c.x, c.y + s * 0.018, c.z), flat ? PX : still, one));
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * Math.PI * 2, u = Math.cos(a) * r * 1.36, v = Math.sin(a) * r * 1.36;
      bolts.push(new Matrix4().compose(flat ? V(c.x, c.y + u, c.z + v) : V(c.x + u, c.y, c.z + v), flat ? PX : still, one));
    }
  };
  flange(V(px, 0.62, pz), false);
  flange(V(px, py - bend - 0.1, pz), false);
  flange(V(px + bend + 0.1, py, pz), true);
  many(ring, red, disc);
  many(new CylinderGeometry(0.013, 0.013, 0.1, 6), steel, bolts);
  add(new CylinderGeometry(r * 1.75, r * 1.75, 0.02, 48), red, px, 0.01, pz);

  return { group, lamp: LAMP, pipe: V(px, 0.62, pz), dispose: () => kept.splice(0).forEach(o => o.dispose()) };
}
