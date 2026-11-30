// Tarp wrap: procedural models for the far city, at full detail.
// The bench (lab.html) shows each one alone. Units are metres.
import {
  Group, Mesh, InstancedMesh, CylinderGeometry, BoxGeometry, SphereGeometry, TorusGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Matrix4, Quaternion, Vector3, Color,
} from 'three';

const UP = new Vector3(0, 1, 0);

// Collects round struts, then draws them as one instanced mesh.
function struts(keep) {
  const list = [];
  const add = (a, b, r) => list.push([a, b, r]);
  // A chord in straight pieces through a row of points.
  const run = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) add(pts[i], pts[i + 1], r); };
  function mesh(mat) {
    const im = new InstancedMesh(keep(new CylinderGeometry(1, 1, 1, 6, 1, false)), mat, list.length);
    const M = new Matrix4(), Q = new Quaternion(), A = new Vector3(), B = new Vector3(), D = new Vector3(), S = new Vector3();
    list.forEach(([a, b, r], i) => {
      A.set(...a); B.set(...b);
      D.subVectors(B, A);
      const len = D.length();
      Q.setFromUnitVectors(UP, D.normalize());
      M.compose(A.add(B).multiplyScalar(0.5), Q, S.set(r, len, r));
      im.setMatrixAt(i, M);
    });
    im.frustumCulled = false;
    return im;
  }
  return { add, run, mesh, get count() { return list.length; } };
}

/**
 * A saddle-jib tower crane.
 * `top` is the part that slews; turn it about y.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {{ mast?: number, jib?: number, paint?: number }} [o] Mast height, jib length, paint colour.
 */
export function makeCrane(keep, { mast: H = 42, jib: L = 56, paint = 0xc9c6bb } = {}) {
  const group = new Group(), top = new Group();
  const steel = keep(new MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.35 }));
  const dark = keep(new MeshStandardMaterial({ color: 0x23262a, roughness: 0.7, metalness: 0.4 }));
  const concrete = keep(new MeshStandardMaterial({ color: 0x6f6e68, roughness: 0.95 }));
  const glass = keep(new MeshBasicMaterial({ color: new Color(0.9, 0.62, 0.3).multiplyScalar(0.5) }));
  const red = keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(5) }));
  const flood = keep(new MeshBasicMaterial({ color: new Color(0.8, 0.9, 1).multiplyScalar(4) }));
  const box = (parent, mat, w, h, d, x, y, z) => {
    const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const lamp = (parent, mat, r, x, y, z) => {
    const m = new Mesh(keep(new SphereGeometry(r, 10, 8)), mat);
    m.position.set(x, y, z);
    parent.add(m);
  };

  /* ---------- the fixed part: base, mast, climbing frame ---------- */
  const fx = struts(keep), fd = struts(keep);
  // The base: two crossed beams on a pad, with ballast on each end.
  box(group, concrete, 8, 0.5, 8, 0, 0.25, 0);
  for (const r of [0, Math.PI / 2]) box(group, steel, 7.4, 0.5, 0.6, 0, 0.8, 0).rotation.y = r + Math.PI / 4;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    for (let k = 0; k < 3; k++) box(group, concrete, 1.9, 0.42, 1.3, Math.cos(a) * 2.9, 1.3 + k * 0.46, Math.sin(a) * 2.9).rotation.y = -a;
  }
  // The mast: four chords, with a rail and a brace on each face of each bay.
  const h = 1, bay = 3, bays = Math.round(H / bay);
  const C = [[-h, -h], [h, -h], [h, h], [-h, h]];
  for (const [x, z] of C) fx.add([x, 0.5, z], [x, H, z], 0.085);
  for (let i = 0; i < bays; i++) {
    const y0 = 0.5 + (H - 0.5) * i / bays, y1 = 0.5 + (H - 0.5) * (i + 1) / bays;
    for (let j = 0; j < 4; j++) {
      const a = C[j], b = C[(j + 1) % 4];
      fx.add([a[0], y1, a[1]], [b[0], y1, b[1]], 0.045);
      // The braces zigzag up each face.
      const [p, q] = (i + j) % 2 ? [a, b] : [b, a];
      fx.add([p[0], y0, p[1]], [q[0], y1, q[1]], 0.04);
    }
  }
  // The ladder climbs inside, with a rest deck every third bay.
  fd.add([-0.25, 0.8, 0.55], [-0.25, H, 0.55], 0.025);
  fd.add([0.25, 0.8, 0.55], [0.25, H, 0.55], 0.025);
  for (let y = 1.1; y < H; y += 0.6) fd.add([-0.25, y, 0.55], [0.25, y, 0.55], 0.018);
  for (let i = 3; i < bays; i += 3) box(group, dark, 1.7, 0.05, 1.0, 0, 0.5 + (H - 0.5) * i / bays, -0.4);
  // The climbing frame: a wider cage with a deck, under the slew ring.
  const cy0 = H - 9.5, cy1 = H - 3, cw = 1.55;
  for (const [x, z] of [[-cw, -cw], [cw, -cw], [cw, cw], [-cw, cw]]) fx.add([x, cy0, z], [x, cy1, z], 0.07);
  for (const y of [cy0, (cy0 + cy1) / 2, cy1]) for (let j = 0; j < 4; j++) {
    const a = [[-cw, -cw], [cw, -cw], [cw, cw], [-cw, cw]][j], b = [[cw, -cw], [cw, cw], [-cw, cw], [-cw, -cw]][j];
    fx.add([a[0], y, a[1]], [b[0], y, b[1]], 0.05);
  }
  box(group, dark, 4.4, 0.06, 4.4, 0, cy0, 0);
  for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]]) fd.add([x, cy0, z], [x, cy0 + 1.1, z], 0.02);
  fd.run([[-2.2, cy0 + 1.1, -2.2], [2.2, cy0 + 1.1, -2.2], [2.2, cy0 + 1.1, 2.2], [-2.2, cy0 + 1.1, 2.2], [-2.2, cy0 + 1.1, -2.2]], 0.02);
  // The hydraulic ram of the climbing frame.
  fd.add([0.6, cy0 + 0.2, -cw], [0.6, cy0 + 4.2, -cw], 0.11);
  group.add(fx.mesh(steel), fd.mesh(dark));

  /* ---------- the part that slews ---------- */
  top.position.y = H;
  group.add(top);
  const tx = struts(keep), td = struts(keep);
  // The slew ring and the turntable deck.
  const ring = new Mesh(keep(new CylinderGeometry(1.3, 1.3, 0.6, 20)), dark);
  ring.position.y = 0.3;
  top.add(ring);
  box(top, steel, 3.6, 0.3, 2.8, 0.2, 0.75, 0);
  const jy = 1.3;
  // The jib: two bottom chords and one top chord, laced as a Warren truss.
  const jw = 0.75, n = Math.round((L - 1.5) / 2.4), x0 = 1.5, dx = (L - x0) / n;
  const jh = x => 1.7 - 0.75 * (x - x0) / (L - x0);
  const topPts = [];
  for (const z of [-jw, jw]) tx.add([x0, jy, z], [L, jy, z], 0.07);
  for (let i = 0; i < n; i++) {
    const a = x0 + i * dx, m = a + dx / 2, b = a + dx;
    topPts.push([m, jy + jh(m), 0]);
    for (const z of [-jw, jw]) {
      tx.add([a, jy, z], [m, jy + jh(m), 0], 0.036);
      tx.add([m, jy + jh(m), 0], [b, jy, z], 0.036);
    }
    tx.add([a, jy, -jw], [a, jy, jw], 0.032);
    tx.add(i % 2 ? [a, jy, jw] : [a, jy, -jw], i % 2 ? [b, jy, -jw] : [b, jy, jw], 0.028);
  }
  tx.add([L, jy, -jw], [L, jy, jw], 0.032);
  tx.run(topPts, 0.06);
  tx.add([x0, jy, 0], topPts[0], 0.06);
  tx.add(topPts[topPts.length - 1], [L, jy, 0], 0.05);
  // The counter-jib: a flat deck with rails, a winch house and the weights.
  const CJ = L * 0.3, cz = 0.95;
  for (const z of [-cz, cz]) tx.add([-1.2, jy, z], [-CJ, jy, z], 0.08);
  for (let x = -1.2, i = 0; x > -CJ + 0.1; x -= 2, i++) {
    tx.add([x, jy, -cz], [x, jy, cz], 0.04);
    if (x - 2 > -CJ) tx.add(i % 2 ? [x, jy, cz] : [x, jy, -cz], i % 2 ? [x - 2, jy, -cz] : [x - 2, jy, cz], 0.03);
    for (const z of [-cz, cz]) td.add([x, jy, z], [x, jy + 1.1, z], 0.018);
  }
  tx.add([-CJ, jy, -cz], [-CJ, jy, cz], 0.05);
  for (const z of [-cz, cz]) { td.add([-1.2, jy + 1.1, z], [-CJ, jy + 1.1, z], 0.018); td.add([-1.2, jy + 0.55, z], [-CJ, jy + 0.55, z], 0.014); }
  box(top, dark, CJ - 1.2, 0.05, cz * 2, -(CJ + 1.2) / 2, jy + 0.06, 0);
  box(top, steel, 3.4, 1.9, 1.5, -CJ * 0.45, jy + 1.05, 0);
  const drum = new Mesh(keep(new CylinderGeometry(0.55, 0.55, 1.3, 14)), dark);
  drum.rotation.x = Math.PI / 2;
  drum.position.set(-CJ * 0.45 + 2.5, jy + 0.7, 0);
  top.add(drum);
  // Concrete slabs hang in a row at the counter-jib's end.
  for (let i = 0; i < 5; i++) box(top, concrete, 0.5, 2.9, 2.1, -CJ + 0.5 + i * 0.62, jy - 0.95, 0);
  // The tower head: four legs to a peak, and the tie bars that hang from it.
  const py = jy + 9.5, px = -0.7;
  for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]) tx.add([x, 0.9, z], [px, py, z * 0.2], 0.07);
  for (const t of [0.3, 0.6]) {
    const pts = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9], [-0.9, -0.9]].map(([x, z]) => [x + (px - x) * t, 0.9 + (py - 0.9) * t, z + (z * 0.2 - z) * t]);
    tx.run(pts, 0.035);
  }
  tx.add([px, py, -0.18], [px, py, 0.18], 0.07);
  const tieAt = k => topPts[Math.round((topPts.length - 1) * k)];
  for (const z of [-0.1, 0.1]) {
    td.add([px, py, z], [tieAt(0.4)[0], tieAt(0.4)[1], z], 0.035);
    td.add([px, py, z], [tieAt(0.76)[0], tieAt(0.76)[1], z], 0.035);
  }
  for (const z of [-cz, cz]) td.add([px, py, z * 0.2], [-CJ + 1.5, jy + 0.2, z], 0.04);
  // The cab hangs beside the mast, under the jib's root.
  box(top, steel, 1.7, 2.1, 1.9, 1.5, 0.15, 1.95);
  box(top, glass, 0.04, 1.2, 1.6, 2.37, 0.35, 1.95);
  box(top, glass, 1.3, 1.2, 0.04, 1.6, 0.35, 2.92);
  box(top, dark, 1.9, 0.1, 2.1, 1.5, 1.25, 1.95);
  // The trolley rides the bottom chords; two rope falls hold the hook block.
  const T = x0 + (L - x0) * 0.62, drop = 19;
  box(top, dark, 1.7, 0.3, jw * 2 + 0.3, T, jy - 0.2, 0);
  for (const s of [-0.35, 0.35]) td.add([T + s, jy - 0.3, 0], [T + s * 0.4, jy - drop, 0], 0.018);
  box(top, steel, 0.55, 0.95, 0.3, T, jy - drop - 0.45, 0);
  const hook = new Mesh(keep(new TorusGeometry(0.34, 0.07, 6, 14, Math.PI * 1.45)), dark);
  hook.position.set(T, jy - drop - 1.25, 0);
  hook.rotation.z = Math.PI * 0.8;
  top.add(hook);
  // Red lamps mark the peak and both ends; floods under the jib light the site.
  lamp(top, red, 0.2, px, py + 0.35, 0);
  lamp(top, red, 0.2, L, jy + 0.5, 0);
  lamp(top, red, 0.2, -CJ, jy + 1.4, 0);
  for (const k of [0.22, 0.5, 0.8]) box(top, flood, 0.5, 0.16, 0.34, x0 + (L - x0) * k, jy - 0.22, jw + 0.2);
  top.add(tx.mesh(steel), td.mesh(dark));

  return { group, top, steel, parts: fx.count + fd.count + tx.count + td.count, size: { mast: H, jib: L } };
}
