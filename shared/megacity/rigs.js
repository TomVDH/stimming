// @ts-check
// Megacity: site machines for the far city, at full detail.
// The bench (lab.html) lists them under Cranes. Units are metres.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, MeshStandardMaterial, MeshBasicMaterial, Vector3, Quaternion, Color } from 'three';
import { struts, makeCrane } from './models.js';

/** Machine variants. Entries with no `rig` build with makeCrane. */
export const RIGS = {
  flattop: { label: 'Flat-top', type: 'flattop', jib: 60 },
  climbing: { label: 'Climbing', climbing: true, mast: 48 },
  hammerhead: { label: 'Hammerhead', rig: 'hammerhead' },
  derrick: { label: 'Derrick', rig: 'derrick' },
  crawler: { label: 'Crawler', rig: 'crawler' },
  mobile: { label: 'Mobile', rig: 'mobile' },
  gantry: { label: 'Gantry', rig: 'gantry' },
  piling: { label: 'Piling rig', rig: 'piling' },
  pump: { label: 'Concrete pump', rig: 'pump' },
  hoist: { label: 'Hoist mast', rig: 'hoist' },
  dismantle: { label: 'Dismantling', rig: 'dismantle' },
};

const RAD = Math.PI / 180;
// A point at a distance and an angle from a start, in the x-y plane.
const polar = (p, len, deg) => [p[0] + Math.cos(deg * RAD) * len, p[1] + Math.sin(deg * RAD) * len, p[2] || 0];

// Materials and small builders that every machine shares.
function kit(keep, paint) {
  const M = (color, roughness, metalness) => keep(new MeshStandardMaterial({ color, roughness, metalness }));
  const k = {
    n: 0,
    steel: M(paint, 0.55, 0.35), dark: M(0x23262a, 0.7, 0.4), concrete: M(0x6f6e68, 0.95, 0), tyre: M(0x101113, 0.9, 0),
    glass: keep(new MeshBasicMaterial({ color: new Color(0.9, 0.62, 0.3).multiplyScalar(0.5) })),
    red: keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(5) })),
    flood: keep(new MeshBasicMaterial({ color: new Color(0.8, 0.9, 1).multiplyScalar(4) })),
  };
  const X = new Vector3(1, 0, 0), D = new Vector3();
  k.box = (parent, mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); parent.add(m); k.n++; return m; };
  // A square beam from a to b.
  k.beam = (parent, mat, a, b, h, w = h) => {
    D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const m = new Mesh(keep(new BoxGeometry(D.length(), h, w)), mat);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.copy(new Quaternion().setFromUnitVectors(X, D.normalize()));
    parent.add(m); k.n++;
    return m;
  };
  // A cylinder; axis 'z' lays it across, as a wheel or a drum.
  k.cyl = (parent, mat, r, h, x, y, z, axis = 'y') => {
    const m = new Mesh(keep(new CylinderGeometry(r, r, h, 16)), mat);
    m.position.set(x, y, z);
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    parent.add(m); k.n++;
    return m;
  };
  k.lamp = (parent, mat, r, x, y, z) => { const m = new Mesh(keep(new SphereGeometry(r, 10, 8)), mat); m.position.set(x, y, z); parent.add(m); k.n++; };
  // A hook block on two rope falls under a point.
  k.hook = (parent, st, p, drop) => {
    for (const z of [-0.2, 0.2]) st.add([p[0], p[1], p[2] + z], [p[0], p[1] - drop, p[2] + z * 0.4], 0.018);
    k.box(parent, k.steel, 0.55, 0.95, 0.3, p[0], p[1] - drop - 0.45, p[2]);
  };
  // Crawler tracks: two belts with round ends.
  k.tracks = (parent, len, gauge, h = 1.1) => {
    for (const s of [-1, 1]) {
      k.box(parent, k.tyre, len - h, h, 0.9, 0, h / 2, s * gauge / 2);
      for (const e of [-1, 1]) k.cyl(parent, k.tyre, h / 2, 0.9, e * (len - h) / 2, h / 2, s * gauge / 2, 'z');
    }
    k.box(parent, k.dark, len * 0.55, 0.7, gauge - 0.9, 0, h * 0.75, 0);
  };
  // A truck carrier: a deck, axles, a driver's cab, four outriggers on pads.
  k.truck = (parent, len, axles, reach) => {
    k.box(parent, k.steel, len, 0.9, 2.7, 0, 1.55, 0);
    for (let i = 0; i < axles; i++) for (const s of [-1, 1]) k.cyl(parent, k.tyre, 0.7, 0.55, len / 2 - 1.6 - i * (len - 3.2) / Math.max(1, axles - 1), 0.7, s * 1.25, 'z');
    k.box(parent, k.steel, 2.3, 1.7, 2.7, len / 2 - 1.2, 2.7, 0);
    k.box(parent, k.glass, 0.05, 0.8, 2.3, len / 2 - 0.02, 2.95, 0);
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const x = e * (len / 2 - 3);
      k.beam(parent, k.steel, [x, 1.5, s * 1.3], [x, 1.5, s * reach], 0.4);
      k.cyl(parent, k.dark, 0.14, 1.4, x, 0.8, s * reach);
      k.box(parent, k.dark, 1.1, 0.12, 1.1, x, 0.06, s * reach);
    }
  };
  return k;
}

// A lattice box boom from a to b: four chords, rails and zigzag braces.
function lattice(st, a, b, hw, n, rad, taper = true) {
  const A = new Vector3(...a), B = new Vector3(...b), u = B.clone().sub(A), len = u.length();
  u.normalize();
  const side = Math.abs(u.z) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1), up = new Vector3().crossVectors(side, u).normalize();
  // The boom narrows to a point at each end.
  const k = t => taper ? Math.min(1, 0.25 + t * n / 1.6, 0.25 + (1 - t) * n / 1.6) : 1;
  const at = (i, j) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j], t = i / n; return A.clone().addScaledVector(u, len * t).addScaledVector(side, q[0] * hw * k(t)).addScaledVector(up, q[1] * hw * k(t)).toArray(); };
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
    st.add(at(i, j), at(i + 1, j), rad);
    st.add(at(i + 1, j), at(i + 1, (j + 1) % 4), rad * 0.5);
    st.add(at(i, (i + j) % 2 ? j : (j + 1) % 4), at(i + 1, (i + j) % 2 ? (j + 1) % 4 : j), rad * 0.45);
  }
}

/**
 * A site machine. `top` is the part that slews, when the machine has one.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {{ rig?: string, paint?: number }} o
 */
export function makeRig(keep, o = {}) {
  if (!o.rig) return makeCrane(keep, o);
  const { rig, paint = 0xc9c6bb } = o;
  const k = kit(keep, paint), group = new Group(), top = new Group();
  const fx = struts(keep), fd = struts(keep), tx = struts(keep), td = struts(keep);
  group.add(top);
  // wide is the model's reach from its centre, for the bench camera.
  let h = 30, note = '', slews = true, wide = 0;

  if (rig === 'crawler') {
    // A crawler crane: a long lattice boom with a fly jib on top.
    k.tracks(group, 9, 5.6);
    top.position.y = 1.6;
    k.box(top, k.steel, 7.4, 2.4, 3.4, -1.4, 1.6, 0);
    k.box(top, k.steel, 1.6, 1.9, 1.4, 2.7, 1.3, 2.2);
    k.box(top, k.glass, 0.05, 1, 1.2, 3.52, 1.5, 2.2);
    for (let i = 0; i < 5; i++) k.box(top, k.concrete, 0.6, 2.2, 3.6, -5.6 - i * 0.66, 1.5, 0);
    const foot = [2.4, 0.9, 0], tip = polar(foot, 52, 74), fly = polar(tip, 20, 48);
    lattice(tx, foot, tip, 0.85, 20, 0.07);
    lattice(tx, tip, fly, 0.5, 8, 0.045);
    // The gantry behind the boom carries the ropes that hold it up.
    const head = [-4.6, 10.5, 0];
    for (const z of [-1.2, 1.2]) { tx.add([-1, 2.8, z], [head[0], head[1], z * 0.3], 0.08); tx.add([-5.2, 2.8, z], [head[0], head[1], z * 0.3], 0.06); td.add([head[0], head[1], z * 0.2], [tip[0], tip[1], z * 0.2], 0.03); }
    const strut = polar(tip, 9, 150);
    tx.add(tip, strut, 0.07); td.add(strut, fly, 0.025); td.add(strut, polar(foot, 30, 74), 0.025);
    k.hook(top, td, fly, 38);
    k.lamp(top, k.red, 0.2, fly[0], fly[1] + 0.4, 0);
    k.lamp(top, k.red, 0.2, tip[0], tip[1] + 0.6, 0);
    k.box(top, k.flood, 0.5, 0.2, 0.4, ...polar(foot, 26, 74).map((v, i) => i === 1 ? v - 1.3 : v));
    h = fly[1] + 6; note = 'crawler crane · boom 52 m · fly jib 20 m';
  } else if (rig === 'mobile' || rig === 'dismantle') {
    // An all-terrain crane: a truck on outriggers, a telescopic boom.
    const car = new Group();
    group.add(car);
    k.truck(car, 14, 5, 4.2);
    car.add(top);
    top.position.set(-2.4, 2, 0);
    k.box(top, k.steel, 4.6, 1.5, 2.6, -0.4, 0.75, 0);
    k.box(top, k.steel, 1.4, 1.6, 1.1, 1.2, 1.3, 1.9);
    k.box(top, k.glass, 0.05, 0.9, 0.9, 1.92, 1.45, 1.9);
    for (let i = 0; i < 3; i++) k.box(top, k.concrete, 0.55, 1.3, 2.8, -2.4 - i * 0.6, 0.9, 0);
    // Five boom sections, each slimmer than the one it slides out of.
    const ang = rig === 'dismantle' ? 62 : 68;
    let p = [-1.6, 1.8, 0];
    for (let i = 0; i < 5; i++) { const q = polar(p, 9.4, ang); k.beam(top, i % 2 ? k.dark : k.steel, polar(p, -1.2, ang), q, 1.25 - i * 0.16); p = q; }
    k.beam(top, k.dark, [0.6, 1.2, 0], polar([-1.6, 1.8, 0], 11, ang), 0.3);
    k.lamp(top, k.red, 0.2, p[0], p[1] + 0.5, 0);
    h = p[1] + 6; note = 'mobile crane · five axles · boom 47 m';
    if (rig === 'dismantle') {
      // A tower crane comes down: the mobile crane lowers a piece of its jib.
      const tc = makeCrane(keep, { mast: 30, jib: 22, paint });
      tc.group.position.set(-34, 0, 0);
      group.add(tc.group);
      car.position.set(8, 0, 0);
      car.rotation.y = Math.PI;
      const hang = [8 + 2.4 - p[0], p[1] + 2 - 9, 0];
      for (const q of [-6, 6]) fd.add([hang[0], p[1] + 2, 0], [hang[0] + q, hang[1] + 1.6, 0], 0.02);
      lattice(fx, [hang[0] - 8, hang[1], 0], [hang[0] + 8, hang[1], 0], 0.8, 7, 0.06, false);
      // More jib pieces wait on the ground.
      for (const z of [10, 13]) lattice(fx, [-14, 1, z], [2, 1, z], 0.8, 7, 0.06, false);
      slews = false; wide = 44; h = Math.max(h, 46); note = 'a tower crane comes down · the jib leaves in pieces';
    } else k.hook(top, td, p, 30);
  } else if (rig === 'derrick') {
    // A guy derrick: a mast held by six guys, a boom hinged at its foot.
    const MH = 34;
    k.box(group, k.concrete, 5, 0.5, 5, 0, 0.25, 0);
    k.cyl(top, k.dark, 2.6, 0.3, 0, 0.9, 0);
    lattice(tx, [0, 1, 0], [0, MH, 0], 0.7, 12, 0.06);
    const tip = polar([0.8, 1.4, 0], 38, 52);
    lattice(tx, [0.8, 1.4, 0], tip, 0.6, 14, 0.055);
    for (const z of [-0.2, 0.2]) td.add([0, MH, z], [tip[0], tip[1], z], 0.025);
    k.hook(top, td, tip, 22);
    k.lamp(top, k.red, 0.2, 0, MH + 0.5, 0);
    k.lamp(top, k.red, 0.2, tip[0], tip[1] + 0.5, 0);
    // The guys run from the mast's head to anchors in a ring.
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, x = Math.cos(a) * 40, z = Math.sin(a) * 40; fd.add([0, MH + 0.3, 0], [x, 0.6, z], 0.02); k.box(group, k.concrete, 1.6, 1.2, 1.6, x, 0.6, z); }
    k.box(group, k.steel, 3.4, 2.2, 2.4, -9, 1.1, 5);
    k.cyl(group, k.dark, 0.6, 1.6, -7, 1, 5, 'z');
    fd.add([-7, 1.2, 5], [0, 1.2, 0], 0.02);
    wide = 42; h = MH + 14; note = 'guy derrick · mast 34 m · boom 38 m · six guys';
  } else if (rig === 'hammerhead') {
    // A hammerhead giant: a heavy tower, a girder jib, a machine house behind.
    const TH = 58;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      lattice(fx, [sx * 9, 0.6, sz * 9], [sx * 4, TH, sz * 4], 0.9, 12, 0.11, false);
      k.box(group, k.concrete, 5, 1.2, 5, sx * 9, 0.6, sz * 9);
    }
    for (let i = 1; i <= 4; i++) { const y = TH * i / 4.6, w = 9 - 5 * y / TH; fx.run([[-w, y, -w], [w, y, -w], [w, y, w], [-w, y, w], [-w, y, -w]], 0.14); fx.add([-w, y, -w], [w, y, w], 0.09); }
    top.position.y = TH;
    k.cyl(top, k.dark, 5.2, 1, 0, 0.5, 0);
    // The jib: a deep lattice girder, long in front and short behind.
    lattice(tx, [-32, 5, 0], [64, 5, 0], 3.6, 16, 0.16, false);
    k.box(top, k.steel, 14, 6, 8.4, -24, 12, 0);
    k.box(top, k.concrete, 6, 5, 8, -34, 4.4, 0);
    k.box(top, k.steel, 3, 2.4, 2.4, 6, 0.2, 5.2);
    k.box(top, k.glass, 0.05, 1.3, 2, 7.52, 0.4, 5.2);
    for (const [x, d] of [[34, 30], [58, 18]]) { k.box(top, k.dark, 4.4, 1.2, 8, x, 9.2, 0); k.hook(top, td, [x, 1.4, 0], d); }
    for (const x of [-34, 64]) k.lamp(top, k.red, 0.35, x, 9.6, 0);
    for (const x of [14, 30, 46]) k.box(top, k.flood, 0.9, 0.3, 0.7, x, 1.2, 3.9);
    wide = 60; h = TH + 26; note = 'hammerhead · tower 58 m · girder jib 96 m';
  } else if (rig === 'gantry') {
    // A goliath gantry on rails, with a beam on its hooks.
    const S = 22, GH = 21;
    for (const sx of [-1, 1]) {
      k.box(group, k.dark, 0.3, 0.25, 70, sx * S, 0.12, 0);
      for (const sz of [-1, 1]) { k.box(group, k.steel, 1.2, 1.1, 3, sx * S, 0.8, sz * 6); k.beam(group, k.steel, [sx * S, 1.3, sz * 6], [sx * S, GH - 1.4, sz * 1.2], 0.9); }
      k.beam(group, k.steel, [sx * S, 1.6, -6], [sx * S, 1.6, 6], 0.6);
      k.beam(group, k.steel, [sx * S, GH * 0.55, -3.3], [sx * S, GH * 0.55, 3.3], 0.4);
    }
    lattice(fx, [-S - 4, GH, 0], [S + 4, GH, 0], 1.7, 16, 0.12, false);
    k.box(group, k.steel, 4, 1.4, 4.6, 6, GH + 2.2, 0);
    k.box(group, k.steel, 2.2, 2, 2.2, -S + 3, GH - 3.4, 2.6);
    k.box(group, k.glass, 1.8, 1, 0.05, -S + 3, GH - 3.2, 3.72);
    // A concrete girder hangs level on two pairs of falls.
    k.box(group, k.concrete, 26, 1.5, 0.9, 6, 9, 0);
    for (const x of [-4, 16]) for (const z of [-0.3, 0.3]) fd.add([x, GH - 1.6, z], [x, 9.8, z], 0.025);
    for (let i = 0; i < 4; i++) k.box(group, k.concrete, 26, 1.5, 0.9, -10, 0.9 + (i > 1 ? 1.7 : 0), -10 - (i % 2) * 1.6);
    for (const x of [-S, S]) k.lamp(group, k.red, 0.25, x, GH + 2.2, 0);
    for (const x of [-12, 0, 12]) k.box(group, k.flood, 0.7, 0.25, 0.5, x, GH - 1.9, 1.9);
    slews = false; wide = 34; h = GH + 8; note = 'gantry on rails · span 44 m · a girder on the hooks';
  } else if (rig === 'piling') {
    // A piling rig: a tall leader, a rotary head, an auger in the ground.
    k.tracks(group, 6.4, 4.2, 1);
    top.position.y = 1.4;
    k.box(top, k.steel, 5.4, 2.2, 3, -1.4, 1.4, 0);
    k.box(top, k.steel, 1.4, 1.8, 1.2, 1.9, 1.2, 1.8);
    k.box(top, k.glass, 0.05, 1, 1, 2.62, 1.4, 1.8);
    k.box(top, k.concrete, 1.2, 1.6, 3.2, -4.4, 1.2, 0);
    const LX = 4.6, LH = 29;
    lattice(tx, [LX, -1, 0], [LX, LH, 0], 0.55, 12, 0.07, false);
    for (const z of [-1, 1]) { tx.add([-0.6, 2.5, z], [LX - 0.5, LH * 0.62, z * 0.4], 0.09); tx.add([1.6, 0.6, z], [LX - 0.5, 4, z * 0.4], 0.11); }
    k.box(top, k.dark, 1.6, 1.8, 1.6, LX + 1.2, 13, 0);
    td.add([LX + 1.2, 13.9, 0], [LX + 1.2, LH - 0.5, 0], 0.16);
    td.add([LX + 1.2, LH - 0.5, 0], [LX, LH, 0], 0.03);
    // The auger: a stem with flights, down into the bore.
    k.cyl(top, k.dark, 0.2, 13.4, LX + 1.2, 5.4, 0);
    for (let y = -1; y < 11.6; y += 0.9) k.cyl(top, k.dark, 0.62, 0.07, LX + 1.2, y, 0).rotation.z = 0.16;
    k.lamp(top, k.red, 0.2, LX, LH + 0.4, 0);
    k.box(top, k.flood, 0.4, 0.2, 0.3, LX - 0.4, 18, 0.7);
    // Casings and a spoil heap wait beside the rig.
    for (let i = 0; i < 3; i++) k.cyl(group, k.steel, 0.55, 9, -3 + i * 0.1, 0.6 + (i === 2 ? 0.95 : 0), 6 + (i % 2) * 1.2 + (i === 2 ? 0.6 : 0), 'x');
    h = LH + 6; note = 'piling rig · leader 30 m · rotary auger';
  } else if (rig === 'pump') {
    // A concrete pump: a four-part boom folds out over a deck on props.
    k.truck(group, 11, 4, 5);
    k.box(group, k.dark, 1.6, 1.2, 2.2, -5.4, 1.7, 0);
    top.position.set(1.2, 2, 0);
    k.cyl(top, k.dark, 1, 1.2, 0, 0.6, 0);
    let p = [0, 1.2, 0];
    const parts = [[15, 84], [13, 28], [11.5, -12], [9, -66]];
    parts.forEach(([len, deg], i) => {
      const q = polar(p, len, deg);
      k.beam(top, i % 2 ? k.dark : k.steel, p, q, 0.62 - i * 0.1);
      // The delivery pipe runs along each part.
      td.add([p[0], p[1], 0.4], [q[0], q[1], 0.4], 0.07);
      k.cyl(top, k.dark, 0.34, 0.9, q[0], q[1], 0, 'z');
      p = q;
    });
    td.add(p, [p[0] + 0.3, p[1] - 4.4, 0], 0.09);
    k.lamp(top, k.red, 0.18, ...polar([0, 1.2, 0], 15, 84));
    k.box(top, k.flood, 0.4, 0.2, 0.3, p[0], p[1] + 0.5, 0);
    // The deck it pours: formwork on props, a mat of bars on top.
    const dx = 1.2 + p[0], dy = 2 + p[1] - 5.2;
    k.box(group, k.dark, 18, 0.18, 12, dx, dy, 0);
    k.box(group, k.concrete, 8, 0.2, 12, dx - 5, dy + 0.2, 0);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) fd.add([dx - 8.5 + i * 1.9, 0, -5.5 + j * 1.83], [dx - 8.5 + i * 1.9, dy - 0.1, -5.5 + j * 1.83], 0.04);
    for (let j = 0; j < 14; j++) fd.add([dx - 1, dy + 0.3, -5.8 + j * 0.9], [dx + 9, dy + 0.3, -5.8 + j * 0.9], 0.02);
    wide = 40; h = 2 + polar([0, 1.2, 0], 15, 84)[1] + 12; note = 'concrete pump · four-part boom, 48 m · a deck under the pour';
  } else {
    // A hoist: twin masts, two cars, tied to a scaffold stair tower.
    const HH = 56;
    k.box(group, k.dark, 6.4, 2.6, 5, 0, 1.3, 1.2);
    for (const x of [-1.7, 1.7]) lattice(fx, [x, 0.2, 0], [x, HH, 0], 0.36, 22, 0.04, false);
    for (const [x, y] of [[-1.7, 17], [1.7, 41]]) { k.box(group, k.steel, 1.9, 2.8, 3.2, x, y, 2); k.box(group, k.glass, 1.3, 0.6, 0.05, x, y + 0.5, 3.62); }
    k.beam(group, k.steel, [-2.6, HH + 0.4, 0], [2.6, HH + 0.4, 0], 0.4);
    // The stair tower behind: decks every lift, a zigzag of flights.
    const T = [[-2.4, -1.4], [2.4, -1.4], [2.4, -5], [-2.4, -5]];
    for (const [x, z] of T) fx.add([x, 0, z], [x, HH - 1, z], 0.05);
    for (let y = 2, i = 0; y < HH - 1; y += 2, i++) {
      fd.run([...T, T[0]].map(([x, z]) => [x, y, z]), 0.03);
      fd.add([-2.2, y - 2, i % 2 ? -1.8 : -4.6], [2.2, y, i % 2 ? -1.8 : -4.6], 0.05);
      if (i % 2 === 0) k.box(group, k.dark, 4.6, 0.05, 3.4, 0, y + 0.03, -3.2);
      // A tie and a landing gate at every other lift.
      if (i % 2) for (const x of [-1.7, 1.7]) { fd.add([x, y, -0.36], [x, y, -1.4], 0.035); k.box(group, k.steel, 1.6, 1.1, 0.05, x, y + 0.6, -1.3); }
    }
    k.lamp(group, k.red, 0.2, 0, HH + 1, 0);
    for (const y of [12, 30, 48]) k.box(group, k.flood, 0.4, 0.2, 0.3, 0, y, -1.2);
    slews = false; h = HH + 6; note = 'hoist · twin masts 56 m · two cars · a stair tower';
  }
  group.add(fx.mesh(k.steel), fd.mesh(k.dark));
  top.add(tx.mesh(k.steel), td.mesh(k.dark));
  const out = slews ? top : { rotation: { y: 0 } };
  return { group, top: out, steel: k.steel, parts: k.n + fx.count + fd.count + tx.count + td.count, h, r: wide, note };
}
