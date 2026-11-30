// Tarp wrap: procedural models for the far city, at full detail.
// The bench (lab.html) shows each one alone. Units are metres.
import {
  Group, Mesh, InstancedMesh, CylinderGeometry, BoxGeometry, SphereGeometry, TorusGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Matrix4, Quaternion, Vector3, Color, CanvasTexture, SRGBColorSpace,
} from 'three';

const UP = new Vector3(0, 1, 0);

// Collects round struts, then draws them as one instanced mesh.
export function struts(keep) {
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
 * @param {{ mast?: number, jib?: number, paint?: number, type?: string }} [o] Mast height, jib length, paint colour, and 'saddle' or 'luffing'.
 */
export function makeCrane(keep, { mast: H = 42, jib: L = 56, paint = 0xc9c6bb, type = 'saddle', climbing = false } = {}) {
  // A flat-top crane has no tower head: a deeper jib carries itself.
  const flat = type === 'flattop';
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
  if (type === 'luffing') {
    // A luffing crane: the boom stands steep, held by ropes from an A-frame.
    const ang = 1.08, ux = Math.cos(ang), uy = Math.sin(ang), px = 1.7, hw = 0.62, n = Math.round(L / 2.6);
    const at = (t, a, b) => [px + ux * L * t - uy * a * hw, jy + uy * L * t + ux * a * hw, b * hw];
    const Cn = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
      // The boom tapers to a point at its foot and at its tip.
      const k = t => Math.min(1, t * n / 1.5, (1 - t) * n / 1.5 + 0.25);
      const t0 = i / n, t1 = (i + 1) / n, a = Cn[j], b = Cn[(j + 1) % 4];
      tx.add(at(t0, a[0] * k(t0), a[1] * k(t0)), at(t1, a[0] * k(t1), a[1] * k(t1)), 0.065);
      tx.add(at(t1, a[0] * k(t1), a[1] * k(t1)), at(t1, b[0] * k(t1), b[1] * k(t1)), 0.03);
      const [p, q] = (i + j) % 2 ? [a, b] : [b, a];
      tx.add(at(t0, p[0] * k(t0), p[1] * k(t0)), at(t1, q[0] * k(t1), q[1] * k(t1)), 0.028);
    }
    // The machinery deck behind the mast: winch house, weights, the A-frame.
    const CJ = 10, cz = 1.1;
    box(top, dark, CJ + 2.4, 0.3, cz * 2 + 0.4, -CJ / 2 + 1.2, jy - 0.1, 0);
    box(top, steel, 4.2, 2.2, 2, -3.6, jy + 1.2, 0);
    for (let i = 0; i < 4; i++) box(top, concrete, 0.55, 2.6, 2.3, -CJ + 0.4 + i * 0.66, jy + 1.3, 0);
    for (const z of [-cz, cz]) { td.add([-0.6, jy, z], [-CJ, jy + 1.1, z], 0.02); td.add([-CJ, jy, z], [-CJ, jy + 1.1, z], 0.02); }
    const ax = -5.2, ay = jy + 11.5;
    for (const z of [-cz, cz]) { tx.add([-CJ + 0.6, jy, z], [ax, ay, z * 0.25], 0.075); tx.add([0.4, jy, z], [ax, ay, z * 0.25], 0.06); }
    tx.add([ax, ay, -0.3], [ax, ay, 0.3], 0.07);
    const tip = at(1, 0, 0);
    for (const z of [-0.14, 0.14]) { td.add([ax, ay, z], [tip[0], tip[1], z], 0.03); td.add([ax, ay, z], at(0.55, 1.1, 0).map((v, i) => i === 2 ? z : v), 0.022); }
    // The cab sits beside the boom's foot.
    box(top, steel, 1.7, 2.1, 1.9, 2.1, jy + 0.9, 1.9);
    box(top, glass, 0.04, 1.2, 1.6, 2.97, jy + 1.1, 1.9);
    box(top, glass, 1.3, 1.2, 0.04, 2.2, jy + 1.1, 2.87);
    // The hook hangs from the tip on two rope falls.
    const drop = L * 0.5;
    for (const z of [-0.2, 0.2]) td.add([tip[0], tip[1], z], [tip[0], tip[1] - drop, z * 0.4], 0.018);
    box(top, steel, 0.55, 0.95, 0.3, tip[0], tip[1] - drop - 0.45, 0);
    const hook = new Mesh(keep(new TorusGeometry(0.34, 0.07, 6, 14, Math.PI * 1.45)), dark);
    hook.position.set(tip[0], tip[1] - drop - 1.25, 0);
    hook.rotation.z = Math.PI * 0.8;
    top.add(hook);
    lamp(top, red, 0.2, tip[0], tip[1] + 0.5, 0);
    lamp(top, red, 0.2, ax, ay + 0.4, 0);
    const mid = at(0.5, -1.3, 0);
    box(top, flood, 0.5, 0.2, 0.4, mid[0], mid[1], 0);
  } else {
  // The jib: two bottom chords and one top chord, laced as a Warren truss.
  const jw = 0.75, n = Math.round((L - 1.5) / 2.4), x0 = 1.5, dx = (L - x0) / n;
  const jh = x => (flat ? 2.9 : 1.7) - (flat ? 2 : 0.75) * (x - x0) / (L - x0);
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
  const py = flat ? jy + 3 : jy + 9.5, px = flat ? 0 : -0.7;
  if (flat) { for (const z of [-cz, cz]) tx.add([x0, jy + jh(x0), 0], [-CJ * 0.55, jy + 0.1, z], 0.06); }
  else {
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
  }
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
  // Mid-climb: the hook holds the next mast section; one more waits on the frame.
  if (climbing) for (const [sx, sy] of [[T, jy - drop - 7.6], [3.4, cy0 - H + 0.2]]) {
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let j = 0; j < 4; j++) {
      const a = q[j], b = q[(j + 1) % 4];
      tx.add([sx + a[0], sy, a[1]], [sx + a[0], sy + 6, a[1]], 0.085);
      for (const y of [0, 3, 6]) tx.add([sx + a[0], sy + y, a[1]], [sx + b[0], sy + y, b[1]], 0.045);
      for (const y of [0, 3]) tx.add([sx + a[0], sy + y, a[1]], [sx + b[0], sy + y + 3, b[1]], 0.04);
    }
  }
  }
  top.add(tx.mesh(steel), td.mesh(dark));

  return { group, top, steel, parts: fx.count + fd.count + tx.count + td.count, h: H + (type === 'luffing' ? L * 0.9 : 12), note: `${type === 'luffing' ? 'luffing' : flat ? 'flat-top' : climbing ? 'climbing' : 'saddle jib'} · mast ${H} m · ${type === 'luffing' ? 'boom' : 'jib'} ${L} m` };
}

/** Crane variants. */
export const CRANES = {
  saddle: { label: 'Saddle jib' },
  luffing: { label: 'Luffing', type: 'luffing', jib: 48 },
  tall: { label: 'Tall', mast: 76, jib: 64 },
  short: { label: 'Short', mast: 24, jib: 40 },
};

// Cranes round a block: up to three, each on its own side.
// It returns the cranes; tie(c, f) gives a tie's two ends.
function siteCranes(keep, group, n, W, D, H, { paint, luff = false, jib = 62, clear = 24 } = {}) {
  const spots = [[-1, 0, -(W / 2 + 4), D / 2 - 7], [1, 0, W / 2 + 4, -(D / 2 - 7)], [0, -1, W * 0.18, -(D / 2 + 4)]];
  const out = [];
  for (let i = 0; i < Math.min(3, Math.max(0, n)); i++) {
    const [nx, nz, x, z] = spots[i];
    const lf = luff === true || (Array.isArray(luff) && luff.includes(i));
    const c = makeCrane(keep, { mast: Math.round(H + clear + i * 13), jib: lf ? 46 : jib - i * 7, paint, type: lf ? 'luffing' : 'saddle' });
    c.group.position.set(x, 0.3, z);
    c.group.rotation.y = i * 2.2;
    group.add(c.group);
    out.push(Object.assign(c, { nx, nz, x, z }));
  }
  return out;
}
// One value turns every crane, each by its own share.
const turnAll = cranes => ({ rotation: { set y(v) { cranes.forEach((c, i) => { c.top.rotation.y = v * (1 - i * 0.2) + i * 1.3; }); } } });

// Collects boxes by centre and size, then draws them as one instanced mesh.
export function boxes(keep) {
  const list = [];
  const add = (x, y, z, w, h, d) => list.push([x, y, z, w, h, d]);
  function mesh(mat) {
    const im = new InstancedMesh(keep(new BoxGeometry(1, 1, 1)), mat, list.length);
    const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3();
    list.forEach(([x, y, z, w, h, d], i) => im.setMatrixAt(i, M.compose(P.set(x, y, z), Q, S.set(w, h, d))));
    im.frustumCulled = false;
    return im;
  }
  return { add, mesh, get count() { return list.length; } };
}

// A seeded generator keeps a model the same on each load.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A curtain wall as two canvases: the glass, and the light in it.
function curtainWall(keep, cols, rows, r, { lit = 0.07, busyFloors = 2 } = {}) {
  const cw = 20, ch = 30, cv = document.createElement('canvas'), em = document.createElement('canvas');
  cv.width = em.width = cols * cw; cv.height = em.height = rows * ch;
  const g = cv.getContext('2d'), e = em.getContext('2d');
  g.fillStyle = '#0d1218';
  g.fillRect(0, 0, cv.width, cv.height);
  e.fillStyle = '#000';
  e.fillRect(0, 0, em.width, em.height);
  // Two floors are at fit-out: most of their bays are lit cold white.
  const busy = [];
  for (let i = 0; i < busyFloors; i++) busy.push(Math.floor(r() * rows));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cw, y = j * ch, work = busy.includes(j);
    if (r() < (work ? 0.7 : lit)) {
      const k = 0.35 + r() * 0.65, c = work ? [200, 225, 255] : r() < 0.8 ? [255, 176, 96] : [150, 190, 255];
      const fill = `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
      for (const q of [g, e]) { q.fillStyle = fill; q.fillRect(x + 2, y + 3, cw - 4, ch - 12); }
    }
    g.fillStyle = '#1a1e23';
    g.fillRect(x, y + ch - 8, cw, 8);
    g.fillStyle = '#2b3138';
    g.fillRect(x, y, 2, ch);
  }
  const map = keep(new CanvasTexture(cv)), glow = keep(new CanvasTexture(em));
  map.colorSpace = glow.colorSpace = SRGBColorSpace;
  map.anisotropy = glow.anisotropy = 8;
  return keep(new MeshStandardMaterial({ map, emissiveMap: glow, emissive: new Color(1, 1, 1), emissiveIntensity: 1.2, roughness: 0.25, metalness: 0.6 }));
}

/** Tower variants: the bench lists them; the city will pick from them. */
export const TOWERS = {
  slab: { label: 'Slab', floors: 42, wide: 30, deep: 26, done: 0.56 },
  stepped: { label: 'Stepped', floors: 58, wide: 38, deep: 32, done: 0.5, steps: [[0.34, 0.8], [0.68, 0.62]], cranes: 2, luff: [1], seed: 9 },
  needle: { label: 'Needle', floors: 74, wide: 21, deep: 21, done: 0.82, wraps: 1, luff: true, seed: 23 },
  early: { label: 'Early', floors: 34, wide: 34, deep: 28, done: 0.14, wraps: 4, cranes: 2, seed: 51 },
  glazed: { label: 'Glazed', floors: 50, wide: 28, deep: 28, done: 0.93, wraps: 0, screens: false, seed: 77 },
  tapered: { label: 'Tapered', floors: 66, wide: 40, deep: 36, done: 0.45, steps: [[0.2, 0.92], [0.4, 0.82], [0.6, 0.7], [0.8, 0.56]], cranes: 3, luff: [1], seed: 88 },
  core: { label: 'Core first', floors: 26, wide: 32, deep: 30, done: 0.1, lead: 20, wraps: 1, cranes: 1, luff: true, seed: 14 },
  twin: { label: 'Twin', twin: true, floors: 46, wide: 24, deep: 24, cranes: 2, seed: 606 },
  fitout: { label: 'Fit-out', floors: 54, wide: 27, deep: 27, done: 1, finished: true, fitout: true, lit: 0.05, busy: 7, cranes: 1, steps: [[0.86, 0.8]], seed: 31 },
  megatall: { label: 'Megatall', floors: 118, wide: 36, deep: 34, done: 0.68, steps: [[0.5, 0.88], [0.8, 0.7]], belts: [0.33, 0.66], cranes: 2, luff: true, wraps: 3, seed: 121 },
  diagrid: { label: 'Diagrid', floors: 62, wide: 34, deep: 34, done: 0.4, diagrid: true, cranes: 2, luff: [0], seed: 67 },
  overhang: { label: 'Overhang', floors: 40, wide: 28, deep: 26, done: 0.5, overhang: [0.55, 0.85, 13], cranes: 1, seed: 43 },
  stalled: { label: 'Stalled', floors: 38, wide: 30, deep: 28, done: 0.2, stalled: true, wraps: 0, cranes: 1, luff: true, seed: 97 },
  trio: { label: 'Trio', twin: 3, floors: 52, wide: 22, deep: 22, cranes: 3, seed: 808 },
  reclad: { label: 'Re-clad', floors: 44, wide: 30, deep: 24, done: 1, finished: true, fitout: true, lit: 0.04, busy: 2, sheeted: [0.3, 0.72], stages: 5, cranes: 1, luff: true, seed: 59 },
};

/**
 * A tower under construction, with its cranes.
 * `top` turns every crane.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {object} [o]
 * @param {number} [o.floors] @param {number} [o.wide] @param {number} [o.deep]
 * @param {number} [o.done] The share of floors behind glass, 0 to 1.
 * @param {number[][]} [o.steps] Setbacks, each [share of height, scale of plan].
 * @param {number} [o.wraps] Bands of sheeted floors.
 * @param {number} [o.cranes] 1 or 2.
 * @param {boolean} [o.screens] @param {boolean} [o.hoist] @param {boolean} [o.podium]
 * @param {number} [o.paint] @param {number} [o.seed]
 */
export function makeTower(keep, o = {}) {
  if (o.twin) return twinTower(keep, o);
  const { floors: N = 42, wide: W = 30, deep: D = 26, done: share = 0.56, steps = [], wraps: wrapN = 2, cranes: craneN = 1, luff = false, lead = 3, finished = false, fitout = false, stalled = false, diagrid = false, belts = [], overhang = null, sheeted = null, stages = 0, hoist = true, podium = true, paint = 0xc9c6bb, seed = 4117 } = o;
  const screens = o.screens ?? !finished, lit = o.lit ?? (stalled ? 0 : 0.07), busy = o.busy ?? (finished || stalled ? 0 : 2), site = !finished || fitout;
  const r = rng(seed), group = new Group(), F = 3.6, H = N * F;
  const done = Math.min(N, Math.max(2, Math.round(N * share))), part = 3, doneY = done * F;
  // The plan at a floor: each setback below it shrinks the plan.
  const cuts = steps.map(([at, k]) => [Math.round(at * N), k]);
  const dims = f => { let k = 1; for (const [at, sc] of cuts) if (f >= at) k = sc; return [W * k, D * k]; };
  const concrete = keep(new MeshStandardMaterial({ color: 0x77756e, roughness: 0.95 }));
  const steel = keep(new MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.35 }));
  const dark = keep(new MeshStandardMaterial({ color: 0x23262a, roughness: 0.7, metalness: 0.4 }));
  const rust = keep(new MeshStandardMaterial({ color: 0x4a2c1e, roughness: 0.9 }));
  const glassMat = keep(new MeshStandardMaterial({ color: 0x10161d, roughness: 0.15, metalness: 0.7 }));
  const screenMat = keep(new MeshStandardMaterial({ color: 0x2c3d4a, roughness: 0.8, transparent: true, opacity: 0.88 }));
  const wrapMat = keep(new MeshStandardMaterial({ color: 0x9d978a, roughness: 0.9, emissive: new Color(1, 0.62, 0.3), emissiveIntensity: 0.09 }));
  const warm = keep(new MeshBasicMaterial({ color: new Color(1, 0.66, 0.34).multiplyScalar(3.2) }));
  const cold = keep(new MeshBasicMaterial({ color: new Color(0.8, 0.9, 1).multiplyScalar(4) }));
  const red = keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(5) }));
  const one = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); return m; };
  const wrap = boxes(keep), slab = boxes(keep), col = boxes(keep), pane = boxes(keep), screen = boxes(keep), lampW = boxes(keep), lampC = boxes(keep), drk = boxes(keep), stl = boxes(keep);
  const bars = struts(keep), frame = struts(keep);
  // The columns of a plan: the outer ring of a 6 by 5 grid.
  const postsOf = (w, d) => {
    const out = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (i === 0 || i === 5 || j === 0 || j === 4) out.push([-w / 2 + 0.7 + i * (w - 1.4) / 5, -d / 2 + 0.7 + j * (d - 1.4) / 4]);
    return out;
  };

  /* ---------- the site ---------- */
  one(concrete, W + 30, 0.3, D + 30, 0, 0.15, 0);
  // A hoarding fence stands round the site.
  if (site) for (const s of [-1, 1]) { drk.add(0, 1.5, s * (D / 2 + 13), W + 26, 2.4, 0.12); drk.add(s * (W / 2 + 13), 1.5, 0, 0.12, 2.4, D + 26); }
  // Site cabins, stacked two high; one window is lit.
  if (site) {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) stl.add(W / 2 + 9, 1.6 + j * 2.65, -6 + i * 6.3, 2.5, 2.6, 6);
    lampW.add(W / 2 + 7.72, 4.6, -5, 0.06, 0.9, 1.6);
  }

  /* ---------- the closed part ---------- */
  // A wider podium, then the shaft behind its curtain wall, tier by tier.
  if (podium) one(curtainWall(keep, 16, 4, r, { lit: stalled ? 0 : Math.max(lit, 0.2), busyFloors: stalled ? 0 : 2 }), W + 12, F * 4, D + 8, 0, F * 2, 0);
  const marks = [0, ...cuts.map(c => c[0]).filter(f => f > 0 && f < done), done];
  for (let i = 0; i < marks.length - 1; i++) {
    const [w, d] = dims(marks[i]), n = marks[i + 1] - marks[i];
    one(curtainWall(keep, 12, n, r, { lit, busyFloors: busy }), w, n * F, d, 0, (marks[i] + n / 2) * F, 0);
  }

  /* ---------- the frame ---------- */
  for (let f = done; f <= N; f++) {
    const y = f * F, [w, d] = dims(Math.min(f, N - 1)), bw = w / 10, bd = d / 9;
    slab.add(0, y - 0.15, 0, w + 0.7, 0.3, d + 0.7);
    // A setback leaves the wider floor below as a terrace.
    const [pw, pd] = dims(Math.max(f - 1, 0));
    if (pw > w) slab.add(0, y - 0.15, 0, pw + 0.7, 0.3, pd + 0.7);
    if (f < N) for (const [x, z] of postsOf(w, d)) col.add(x, y + F / 2 - 0.15, z, 0.8, F - 0.3, 0.8);
    // Above the glass line the panels go on bay by bay.
    if (f < done + part && f < N) {
      const p = 0.75 - (f - done) * 0.25;
      for (let i = 0; i < 10; i++) for (const s of [-1, 1]) if (r() < p) pane.add(-w / 2 + (i + 0.5) * bw, y + F / 2 - 0.15, s * (d / 2 + 0.05), bw - 0.12, F - 0.4, 0.08);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (r() < p) pane.add(s * (w / 2 + 0.05), y + F / 2 - 0.15, -d / 2 + (i + 0.5) * bd, 0.08, F - 0.4, bd - 0.12);
    }
    // Work lamps hang under the open slabs, a few on each floor.
    if (f < N) for (let i = 0, m = 2 + Math.floor(r() * 5); i < m; i++) {
      const onX = r() < 0.55, t = r() - 0.5, s = r() < 0.5 ? -1 : 1;
      (r() < 0.8 ? lampW : lampC).add(onX ? t * (w - 3) : s * (w / 2 - 1.4), y + F - 0.75, onX ? s * (d / 2 - 1.4) : t * (d - 3), 0.45, 0.2, 0.45);
    }
  }
  // Bands of floors are wrapped in sheeting and lit inside.
  // Each floor's sheet stops at the slab edge, so the slab lines show.
  const open0 = done + part + 1, openN = N - 4 - open0;
  for (let i = 0; i < wrapN && openN > 3; i++) {
    const f0 = open0 + Math.floor(openN * (i + r() * 0.6) / wrapN), k = 2 + (i % 2);
    for (let f = f0; f < f0 + k && f < N - 3; f++) { const [w, d] = dims(f); wrap.add(0, (f + 0.5) * F - 0.15, 0, w + 1.1, F - 0.55, d + 1.1); }
  }
  const [tw, td] = dims(N - 1);
  // Climbing screens close the top three floors, panel by panel.
  if (screens) {
    const sy = (N - 1.5) * F, bw = tw / 10, bd = td / 9;
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) if (!stalled || r() < 0.55) screen.add(-tw / 2 + (i + 0.5) * bw, sy + (r() - 0.5) * 0.7, s * (td / 2 + 0.75), bw - 0.08, F * 3.3, 0.1);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (!stalled || r() < 0.55) screen.add(s * (tw / 2 + 0.75), sy + (r() - 0.5) * 0.7, -td / 2 + (i + 0.5) * bd, 0.1, F * 3.3, bd - 0.08);
  }

  /* ---------- the core and the top deck ---------- */
  if (finished) {
    // A closed tower: a plant floor, a crown still in sheeting, a spire.
    one(dark, tw * 0.78, 7, td * 0.78, 0, H + 3.5, 0);
    if (fitout) wrap.add(0, H + 9.5, 0, tw * 0.5, 13, td * 0.5);
    else lampC.add(0, H + 7.3, 0, tw * 0.8, 0.5, td * 0.8);
    one(dark, tw * 0.4, 9, td * 0.4, 0, H + 12, 0);
    frame.add([0, H + 16, 0], [0, H + 16 + H * 0.16, 0], 0.45);
    const tipLamp = new Mesh(keep(new SphereGeometry(0.5, 10, 8)), red);
    tipLamp.position.set(0, H + 16.5 + H * 0.16, 0);
    group.add(tipLamp);
  } else {
  const cw = Math.min(9, tw * 0.36), cd = Math.min(11, td * 0.45), cx = -tw * 0.07, coreTop = H + F * lead;
  one(concrete, cw, coreTop - doneY + F, cd, cx, (coreTop + doneY - F) / 2, 0);
  // The jump form: steel panels round the core's top, on two railed decks.
  for (const s of [-1, 1]) { stl.add(cx + s * (cw / 2 + 0.3), coreTop - 1.6, 0, 0.14, 3.8, cd + 0.8); stl.add(cx, coreTop - 1.6, s * (cd / 2 + 0.3), cw + 0.8, 3.8, 0.14); }
  for (const y of [coreTop - 3.8, coreTop + 0.2]) {
    for (const s of [-1, 1]) { drk.add(cx + s * (cw / 2 + 1.3), y, 0, 1.6, 0.08, cd + 4.2); drk.add(cx, y, s * (cd / 2 + 1.3), cw + 1, 0.08, 1.6); }
    const a = cw / 2 + 2.1, b = cd / 2 + 2.1;
    frame.run([[cx - a, y + 1.1, -b], [cx + a, y + 1.1, -b], [cx + a, y + 1.1, b], [cx - a, y + 1.1, b], [cx - a, y + 1.1, -b]], 0.025);
    for (const [px, pz] of [[-a, -b], [a, -b], [a, b], [-a, b], [0, -b], [0, b], [-a, 0], [a, 0]]) frame.add([cx + px, y, pz], [cx + px, y + 1.1, pz], 0.025);
  }
  // Starter bars stand up from the core walls and from each column.
  for (let t = -cw / 2; t <= cw / 2; t += 0.6) for (const s of [-1, 1]) bars.add([cx + t, coreTop, s * (cd / 2 - 0.15)], [cx + t, coreTop + 1.9, s * (cd / 2 - 0.15)], 0.022);
  for (let t = -cd / 2; t <= cd / 2; t += 0.6) for (const s of [-1, 1]) bars.add([cx + s * (cw / 2 - 0.15), coreTop, t], [cx + s * (cw / 2 - 0.15), coreTop + 1.9, t], 0.022);
  for (const [x, z] of postsOf(tw, td)) for (const [ax, az] of [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]]) bars.add([x + ax, H, z + az], [x + ax, H + 1.7, z + az], 0.02);
  // The top deck: stacked material, and floods on poles.
  for (let i = 0; i < 5; i++) stl.add(tw * 0.2 + (r() - 0.5) * tw * 0.4, H + 0.5, (r() < 0.5 ? -1 : 1) * td * (0.2 + r() * 0.2), 3 + r() * 3, 0.9, 1.3);
  for (const [x, z] of [[tw / 2 - 2, td / 2 - 2], [-tw / 2 + 2, -td / 2 + 2], [tw / 2 - 2, -td / 2 + 2]]) { frame.add([x, H, z], [x, H + 5, z], 0.05); lampC.add(x, H + 5.1, z, 0.7, 0.3, 0.5); }
  const beacon = new Mesh(keep(new SphereGeometry(0.3, 10, 8)), red);
  beacon.position.set(cx, coreTop + 2.4, 0);
  group.add(beacon);
  }

  /* ---------- the hoist ---------- */
  // Two lattice masts on one face; a car rides each.
  if (hoist && site) {
    const h0 = tw * 0.16;
    for (const hx of [h0, h0 + 3.2]) {
      const z0 = D / 2 + 1.2, hw = 0.38, top = H + 5;
      for (const [ax, az] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) frame.add([hx + ax, 0.3, z0 + az], [hx + ax, top, z0 + az], 0.04);
      for (let y = 0.3, i = 0; y < top - 3; y += 3, i++) {
        frame.add([hx - hw, y, z0 + (i % 2 ? hw : -hw)], [hx + hw, y + 3, z0 + (i % 2 ? hw : -hw)], 0.025);
        frame.add([hx + (i % 2 ? hw : -hw), y, z0 - hw], [hx + (i % 2 ? hw : -hw), y + 3, z0 + hw], 0.025);
        // A tie to the slab edge at every fourth bay.
        if (i % 4 === 3) frame.add([hx, y, z0 - hw], [hx, y, dims(Math.min(N - 1, Math.floor(y / F)))[1] / 2], 0.035);
      }
    }
    for (const [hx, y] of [[h0, H * 0.34], [h0 + 3.2, H * 0.81]]) { stl.add(hx, y, D / 2 + 2.6, 1.7, 2.7, 1.6); lampW.add(hx, y + 0.4, D / 2 + 3.42, 1.1, 0.5, 0.05); }
  }

  /* ---------- the extras ---------- */
  // A diagrid: steel diagonals cross each face, six floors to a module.
  if (diagrid) for (let f = 0; f < N; f += 6) {
    const [w, d] = dims(f), [w1, d1] = dims(Math.min(N - 1, f + 6)), y0 = f * F, y1 = Math.min(N, f + 6) * F, o2 = 0.7;
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
      const a = k ? -1 : 0, b = k ? 0 : 1;
      frame.add([a * w / 2, y0, s * (d / 2 + o2)], [(a + 0.5) * w1, y1, s * (d1 / 2 + o2)], 0.4); frame.add([b * w / 2, y0, s * (d / 2 + o2)], [(b - 0.5) * w1, y1, s * (d1 / 2 + o2)], 0.4);
      frame.add([s * (w / 2 + o2), y0, a * d / 2], [s * (w1 / 2 + o2), y1, (a + 0.5) * d1], 0.4); frame.add([s * (w / 2 + o2), y0, b * d / 2], [s * (w1 / 2 + o2), y1, (b - 0.5) * d1], 0.4);
    }
  }
  // Belt trusses: a storey of crossed steel round the tower.
  for (const at of belts) {
    const f = Math.round(at * N), [w, d] = dims(f), y = f * F;
    for (const s of [-1, 1]) {
      drk.add(0, y + F * 0.8, s * (d / 2 + 0.5), w + 1.4, F * 1.6, 0.3); drk.add(s * (w / 2 + 0.5), y + F * 0.8, 0, 0.3, F * 1.6, d + 1.4);
      for (let k = 0; k < 6; k++) { const x0 = -w / 2 + k * w / 6, x1 = x0 + w / 6; frame.add([x0, y, s * (d / 2 + 0.75)], [x1, y + F * 1.6, s * (d / 2 + 0.75)], 0.16); frame.add([x1, y, s * (d / 2 + 0.75)], [x0, y + F * 1.6, s * (d / 2 + 0.75)], 0.16); }
    }
  }
  // An overhang: floors that hang out past one face, on raking struts.
  if (overhang) {
    const f0 = Math.round(overhang[0] * N), f1 = Math.round(overhang[1] * N), out = overhang[2], [w, d] = dims(f0);
    for (let f = f0; f <= f1; f++) {
      slab.add(w / 2 + out / 2, f * F - 0.15, 0, out, 0.3, d * 0.8);
      if (f < f1) for (const z of [-0.36, 0, 0.36]) col.add(w / 2 + out - 0.6, f * F + F / 2 - 0.15, z * d, 0.6, F - 0.3, 0.6);
    }
    for (const z of [-0.36, 0.36]) frame.add([w / 2, (f0 - 5) * F, z * d], [w / 2 + out - 0.6, f0 * F - 0.3, z * d], 0.45);
    if (f0 < done) one(curtainWall(keep, 5, Math.min(done, f1) - f0, r, { lit }), out + 0.1, (Math.min(done, f1) - f0) * F, d * 0.8 + 0.1, w / 2 + out / 2, (f0 + Math.min(done, f1)) / 2 * F, 0);
  }
  // Sheeting on a closed tower: floors wrapped while the wall is changed.
  if (sheeted) for (let f = Math.round(sheeted[0] * N); f < Math.round(sheeted[1] * N); f++) { const [w, d] = dims(f); if (r() < 0.9) wrap.add(0, (f + 0.5) * F, 0, w + 1.6, F - 0.4, d + 1.6); }
  // Swing stages hang on ropes from the roof.
  for (let i = 0; i < stages; i++) {
    const s = i % 2 ? 1 : -1, x = (r() - 0.5) * (tw - 8), y = H * (0.15 + r() * 0.75), z = s * (dims(Math.floor(y / F))[1] / 2 + 1.5);
    drk.add(x, y, z, 7, 0.25, 1.1); drk.add(x, y + 0.6, z + s * 0.5, 7, 1, 0.05);
    for (const q of [-3.2, 3.2]) frame.add([x + q, y, z], [x + q, H + 1, z], 0.02);
    lampC.add(x, y + 1.6, z, 0.5, 0.2, 0.3);
  }

  /* ---------- the cranes ---------- */
  // None, or up to three; tie frames hold each mast to the slabs.
  const cranes = siteCranes(keep, group, craneN, W, D, H, { paint, luff });
  for (const c of cranes) for (let f = 6; f < N; f += 6) for (const q of [-0.9, 0.9]) {
    const [w, d] = dims(f);
    if (c.nx) frame.add([c.x - c.nx, f * F, c.z + q], [c.nx * w / 2, f * F, c.z + q * 2.2], 0.06);
    else frame.add([c.x + q, f * F, c.z - c.nz], [c.x + q * 2.2, f * F, c.nz * d / 2], 0.06);
  }

  group.add(wrap.mesh(wrapMat), slab.mesh(concrete), col.mesh(concrete), pane.mesh(glassMat), screen.mesh(screenMat), drk.mesh(dark), stl.mesh(steel), bars.mesh(rust), frame.mesh(steel));
  // A stalled site is dark: no lamp burns on it.
  if (!stalled) group.add(lampW.mesh(warm), lampC.mesh(cold));
  const parts = wrap.count + slab.count + col.count + pane.count + screen.count + lampW.count + lampC.count + drk.count + stl.count + bars.count + frame.count + cranes.reduce((n, c) => n + c.parts, 0);
  const paints = { set: c => { steel.color.set(c); cranes.forEach(k => k.steel.color.set(c)); } };
  return { group, top: turnAll(cranes), steel: { color: paints }, parts, h: H + (cranes.length ? 46 + cranes.length * 12 : finished ? H * 0.2 + 20 : 16), note: `${N} floors · ${Math.round(H)} m · ${stalled ? 'stalled' : sheeted ? 're-clad' : fitout ? 'fit-out' : `glass to floor ${done}`} · ${cranes.length} crane${cranes.length === 1 ? '' : 's'}` };
}

// Two or three towers on one podium, joined by bridges.
function twinTower(keep, o) {
  const { floors: N = 46, wide: W = 24, deep: D = 24, paint = 0xc9c6bb, seed = 606, cranes: n = 2 } = o;
  const count = o.twin === 3 ? 3 : 2, group = new Group(), gap = W + 14, F = 3.6;
  const SH = [[1, 0.62, false], [0.76, 0.38, true], [0.55, 0.16, false]];
  const shafts = [];
  for (let i = 0; i < count; i++) {
    const t = makeTower(keep, { ...o, twin: false, floors: Math.round(N * SH[i][0]), wide: W, deep: D, seed: seed + i, podium: false, cranes: i < n ? 1 : 0, done: SH[i][1], luff: SH[i][2] });
    t.group.position.x = (i - (count - 1) / 2) * gap;
    group.add(t.group);
    shafts.push(t);
  }
  const dark = keep(new MeshStandardMaterial({ color: 0x23262a, roughness: 0.7, metalness: 0.4 }));
  const pod = new Mesh(keep(new BoxGeometry(gap * (count - 1) + W + 10, F * 4, D + 8)), curtainWall(keep, 22, 4, rng(seed + 9), { lit: 0.2 }));
  pod.position.y = F * 2;
  group.add(pod);
  // A bridge is in place between each pair of closed parts.
  for (let i = 0; i < count - 1; i++) {
    const bridge = new Mesh(keep(new BoxGeometry(gap - W, F * 2, D * 0.4)), dark);
    bridge.position.set((i - (count - 2) / 2) * gap, F * Math.round(N * SH[i + 1][0] * SH[i + 1][1] * 0.8), 0);
    group.add(bridge);
  }
  const top = { rotation: { set y(v) { shafts.forEach((t, i) => { t.top.rotation.y = (i % 2 ? -0.8 : 1) * v + i; }); } } };
  const paints = { set: c => shafts.forEach(t => t.steel.color.set(c)) };
  return { group, top, steel: { color: paints }, parts: shafts.reduce((k, t) => k + t.parts, 0) + count, h: shafts[0].h, note: `${count} shafts · ${shafts.map((t, i) => Math.round(N * SH[i][0])).join(', ')} floors · ${Math.round(N * F)} m` };
}

/** Mid-rise variants. `tower` entries build with makeTower. */
export const MIDRISES = {
  frame: { label: 'Frame', tower: { floors: 12, wide: 46, deep: 18, done: 0.34, wraps: 1, podium: false, seed: 5 } },
  scaffold: { label: 'Scaffold', kind: 'scaffold' },
  steel: { label: 'Steel', kind: 'steel' },
  lived: { label: 'Lived-in', kind: 'lived' },
  carpark: { label: 'Car park', kind: 'carpark' },
  precast: { label: 'Precast', kind: 'precast' },
};

/**
 * A mid-rise block.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ kind?: string, tower?: object, paint?: number, seed?: number }} [o]
 */
export function makeMidrise(keep, { kind = 'scaffold', tower = null, paint = 0xc9c6bb, seed = 311, cranes: craneN = null } = {}) {
  if (tower) return makeTower(keep, { ...tower, paint, ...(craneN == null ? {} : { cranes: craneN }) });
  const r = rng(seed), group = new Group();
  const concrete = keep(new MeshStandardMaterial({ color: 0x77756e, roughness: 0.95 }));
  const steel = keep(new MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.35 }));
  const dark = keep(new MeshStandardMaterial({ color: 0x23262a, roughness: 0.7, metalness: 0.4 }));
  const sheetMat = keep(new MeshStandardMaterial({ color: 0xa9a59a, roughness: 0.9, emissive: new Color(1, 0.62, 0.3), emissiveIntensity: 0.07 }));
  const warm = keep(new MeshBasicMaterial({ color: new Color(1, 0.66, 0.34).multiplyScalar(3.2) }));
  const cold = keep(new MeshBasicMaterial({ color: new Color(0.8, 0.9, 1).multiplyScalar(4) }));
  const red = keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(5) }));
  const one = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); return m; };
  const con = boxes(keep), drk = boxes(keep), stl = boxes(keep), sheet = boxes(keep), lampW = boxes(keep), lampC = boxes(keep), lampR = boxes(keep);
  const tube = struts(keep);
  let cranes = [], note = '', H = 0, plan = [0, 0];
  const want = d => craneN ?? d;

  if (kind === 'scaffold') {
    // A lived-in block, wrapped in scaffold and sheeting for repair.
    const N = 10, F = 3.2, W = 38, D = 16, o = 1.3, lift = 2, bay = 2.4;
    H = N * F;
    one(curtainWall(keep, 14, N, r, { lit: 0.14, busyFloors: 0 }), W, H, D, 0, H / 2, 0);
    con.add(0, H + 0.4, 0, W + 0.4, 0.8, D + 0.4);
    drk.add(-W * 0.2, H + 1.9, 0, 6, 2.2, 4);
    const hw = W / 2 + o, hd = D / 2 + o, lifts = Math.ceil((H + 1) / lift);
    // Each face: standards, ledgers, a deck on each lift, and sheets bay by bay.
    const face = (ax, az, bx, bz, nx, nz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / bay);
      for (let i = 0; i <= n; i++) {
        const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
        tube.add([x, 0, z], [x, lifts * lift + 1, z], 0.035);
        tube.add([x - nx * (o - 0.2), 0, z - nz * (o - 0.2)], [x - nx * (o - 0.2), lifts * lift, z - nz * (o - 0.2)], 0.035);
      }
      for (let l = 1; l <= lifts; l++) {
        const y = l * lift;
        tube.add([ax, y, az], [bx, y, bz], 0.03);
        tube.add([ax, y + 1, az], [bx, y + 1, bz], 0.022);
        drk.add((ax + bx) / 2 - nx * o / 2, y + 0.04, (az + bz) / 2 - nz * o / 2, nx ? o - 0.3 : len, 0.05, nz ? o - 0.3 : len);
        // Sheets come in runs; a run of open bays shows the tubes.
        let on = r() < 0.8;
        for (let i = 0; i < n; i++) {
          if (r() < 0.14) on = !on;
          if (!on || l === 1) continue;
          const t = (i + 0.5) / n;
          sheet.add(ax + (bx - ax) * t + nx * 0.06, y - lift / 2, az + (bz - az) * t + nz * 0.06, nx ? 0.05 : len / n - 0.05, lift - 0.06, nz ? 0.05 : len / n - 0.05);
        }
        if (r() < 0.3) { const t = r(); lampW.add(ax + (bx - ax) * t - nx * 0.7, y + 1.5, az + (bz - az) * t - nz * 0.7, 0.4, 0.3, 0.4); }
      }
    };
    face(-hw, hd, hw, hd, 0, 1); face(hw, -hd, -hw, -hd, 0, -1); face(hw, hd, hw, -hd, 1, 0); face(-hw, -hd, -hw, hd, -1, 0);
    // A stair tower stands at one end.
    for (let l = 0; l < lifts; l++) tube.add([hw + 0.2, l * lift, l % 2 ? -1.5 : 1.5], [hw + 0.2, (l + 1) * lift, l % 2 ? 1.5 : -1.5], 0.04);
    for (const z of [-1.7, 1.7]) tube.add([hw + 1.6, 0, z], [hw + 1.6, lifts * lift + 1, z], 0.035);
    note = `${N} floors · ${Math.round(H)} m · scaffold and sheeting`;
  } else if (kind === 'steel') {
    // A steel frame going up: decks on the low floors, bare beams above.
    const N = 9, F = 4, W = 40, D = 22, nx = 6, nz = 4, decked = 5;
    H = N * F;
    one(concrete, W + 16, 0.4, D + 16, 0, 0.2, 0);
    con.add(-W / 2 + 5, (H + 5) / 2, 0, 8, H + 5, 6);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = -W / 2 + i * W / (nx - 1), z = -D / 2 + j * D / (nz - 1);
      // The last columns stand a storey short, or a storey proud.
      const top = H - (r() < 0.25 ? F : 0) + (r() < 0.2 ? F * 0.6 : 0);
      stl.add(x, top / 2, z, 0.42, top, 0.42);
    }
    for (let f = 1; f <= N; f++) {
      const y = f * F;
      for (let j = 0; j < nz; j++) if (f < N || r() < 0.6) stl.add(0, y - 0.3, -D / 2 + j * D / (nz - 1), W, 0.55, 0.26);
      for (let i = 0; i < nx; i++) if (f < N || r() < 0.6) stl.add(-W / 2 + i * W / (nx - 1), y - 0.3, 0, 0.26, 0.55, D);
      if (f <= decked) drk.add(0, y, 0, W + 0.3, 0.14, D + 0.3);
      else if (f < N) for (let k = 0; k < 6; k++) stl.add(-W / 2 + (k + 0.5) * W / 6, y - 0.2, 0, 0.16, 0.3, D);
      for (let k = 0, m = 1 + Math.floor(r() * 3); k < m; k++) (r() < 0.5 ? lampC : lampW).add((r() - 0.5) * (W - 3), y - 0.9, (r() < 0.5 ? -1 : 1) * (D / 2 - 1), 0.45, 0.2, 0.45);
    }
    // Steel waits in stacks on the ground.
    for (let k = 0; k < 4; k++) stl.add(W / 2 + 5, 0.8 + k * 0.5, -6 + k * 0.6, 1.2, 0.45, 11);
    plan = [W, D];
    cranes = siteCranes(keep, group, want(1), W, D, H, { paint, jib: 46, clear: 16 });
    note = `${N} floors · ${Math.round(H)} m · steel frame, decks to floor ${decked}`;
  } else if (kind === 'carpark') {
    // A car park going up: open decks, edge walls, cold strip lights.
    const N = 7, F = 3, W = 52, D = 32, nx = 8, nz = 4, poured = 5;
    H = N * F;
    one(concrete, W + 14, 0.4, D + 14, 0, 0.2, 0);
    for (let f = 1; f <= N; f++) {
      const y = f * F, bare = f > poured;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) con.add(-W / 2 + 1 + i * (W - 2) / (nx - 1), y - F / 2, -D / 2 + 1 + j * (D - 2) / (nz - 1), 0.6, F, 0.6);
      if (bare) {
        // Above the pour line: formwork on a forest of props.
        if (f === poured + 1) { drk.add(0, y - 0.1, 0, W, 0.16, D); for (let i = 0; i < 22; i++) for (let j = 0; j < 12; j++) tube.add([-W / 2 + 1.2 + i * (W - 2.4) / 21, y - F + 0.2, -D / 2 + 1.3 + j * (D - 2.6) / 11], [-W / 2 + 1.2 + i * (W - 2.4) / 21, y - 0.2, -D / 2 + 1.3 + j * (D - 2.6) / 11], 0.04); }
        continue;
      }
      con.add(0, y - 0.22, 0, W, 0.44, D);
      for (const s of [-1, 1]) { con.add(0, y + 0.55, s * (D / 2 - 0.1), W, 1.1, 0.2); con.add(s * (W / 2 - 0.1), y + 0.55, 0, 0.2, 1.1, D); }
      for (let k = 0; k < 5; k++) lampC.add(-W / 2 + (k + 0.5) * W / 5, y - 0.52, 0, 0.18, 0.08, D * 0.72);
    }
    // Ramps climb one long side, floor to floor.
    for (let f = 0; f < poured; f++) { const m = one(concrete, 15, 0.36, 4.2, (f % 2 ? 1 : -1) * 8, f * F + F / 2 + 0.2, D / 2 + 2.3); m.rotation.z = (f % 2 ? -1 : 1) * Math.atan2(F, 15); }
    con.add(W / 2 - 4, (H + 3) / 2, -D / 2 - 2.6, 6, H + 3, 5);
    plan = [W, D];
    cranes = siteCranes(keep, group, want(1), W, D, H, { paint, jib: 50, clear: 16 });
    note = `${N} decks · ${Math.round(H)} m · car park, poured to deck ${poured}`;
  } else if (kind === 'precast') {
    // A precast block: wall panels stand up bay by bay, held by props.
    const N = 11, F = 3, W = 34, D = 15, bays = 10, bw = W / bays;
    H = N * F;
    one(concrete, W + 14, 0.4, D + 14, 0, 0.2, 0);
    // The panel line steps down from one end to the other.
    const upTo = i => Math.round(N - 1 - i * 0.55);
    for (let f = 0; f <= N; f++) if (f <= upTo(0) + 1) con.add(-W / 2 + (W * Math.min(1, (upTo(0) + 2 - f) / (0.55 * bays) + 0.1)) / 2, f * F + 0.12, 0, W * Math.min(1, (upTo(0) + 2 - f) / (0.55 * bays) + 0.1), 0.24, D);
    for (let i = 0; i < bays; i++) for (let f = 0; f < upTo(i); f++) for (const s of [-1, 1]) {
      const x = -W / 2 + (i + 0.5) * bw, y = f * F + F / 2 + 0.2;
      con.add(x, y, s * (D / 2), bw - 0.06, F - 0.06, 0.22);
      drk.add(x, y + 0.2, s * (D / 2 + 0.03), bw * 0.5, F * 0.42, 0.22);
      if (r() < 0.1) lampW.add(x, y + 0.2, s * (D / 2 + 0.15), bw * 0.46, F * 0.38, 0.04);
      // The newest panels still lean on their props.
      if (f === upTo(i) - 1) tube.add([x, y + 0.9, s * (D / 2 - 0.2)], [x, y - F / 2, s * (D / 2 - 2.6)], 0.045);
    }
    for (const s of [-1, 1]) for (let f = 0; f < upTo(0); f++) con.add(s * W / 2 * (s < 0 ? 1 : 0.999), f * F + F / 2 + 0.2, 0, 0.22, F - 0.06, s < 0 || f < upTo(bays - 1) ? D : 0.01);
    // Panels wait on racks; one hangs from the hook.
    for (let k = 0; k < 6; k++) { const m = one(concrete, bw - 0.06, F - 0.06, 0.22, W / 2 + 6 + k * 0.5, 1.9, -3); m.rotation.y = Math.PI / 2; m.rotation.x = 0.12; }
    con.add(W * 0.28, H + 7, -D / 2 - 9, bw - 0.06, F - 0.06, 0.22);
    for (const q of [-1.2, 1.2]) tube.add([W * 0.28 + q, H + 8.4, -D / 2 - 9], [W * 0.28, H + 12, -D / 2 - 9], 0.02);
    plan = [W, D];
    cranes = siteCranes(keep, group, want(1), W, D, H, { paint, luff: true, clear: 20 });
    note = `${N} floors · ${Math.round(H)} m · precast panels`;
  } else {
    // A lived-in block: lit rooms, balconies, a roof full of plant.
    const N = 14, F = 3.1, W = 30, D = 17;
    H = N * F;
    one(curtainWall(keep, 12, N, r, { lit: 0.32, busyFloors: 0 }), W, H, D, 0, H / 2, 0);
    con.add(0, H + 0.45, 0, W + 0.5, 0.9, D + 0.5);
    for (let f = 1; f < N; f++) for (let k = 0; k < 5; k++) {
      const x = -W / 2 + (k + 0.5) * W / 5;
      con.add(x, f * F, D / 2 + 0.65, 3.2, 0.14, 1.3);
      drk.add(x, f * F + 0.55, D / 2 + 1.28, 3.2, 1, 0.04);
    }
    drk.add(-5, H + 2.2, 1, 7, 2.6, 5); drk.add(7, H + 1.7, -3, 4, 1.6, 3);
    // A water tank on legs, and a mast with a red lamp.
    const tank = new Mesh(keep(new CylinderGeometry(1.7, 1.7, 3, 16)), dark);
    tank.position.set(9, H + 5, 3);
    group.add(tank);
    for (const [ax, az] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) tube.add([9 + ax, H + 0.9, 3 + az], [9 + ax, H + 3.6, 3 + az], 0.07);
    tube.add([-11, H + 0.9, -4], [-11, H + 13, -4], 0.07);
    for (const y of [4, 8]) tube.add([-12.4, H + y, -4], [-9.6, H + y, -4], 0.03);
    lampR.add(-11, H + 13.2, -4, 0.4, 0.4, 0.4);
    // A lit canopy marks the door.
    con.add(0, 3.2, D / 2 + 1.4, 6, 0.2, 2.8); lampW.add(0, 3.05, D / 2 + 1.4, 4.4, 0.06, 0.5);
    note = `${N} floors · ${Math.round(H)} m · lived-in`;
  }
  group.add(con.mesh(concrete), drk.mesh(dark), stl.mesh(steel), sheet.mesh(sheetMat), lampW.mesh(warm), lampC.mesh(cold), lampR.mesh(red), tube.mesh(steel));
  // A block with no crane of its own takes them here, when asked.
  if (!cranes.length && craneN && plan[0] === 0) cranes = siteCranes(keep, group, craneN, kind === 'scaffold' ? 42 : 30, kind === 'scaffold' ? 20 : 19, H, { paint, jib: 44, clear: 16 });
  const parts = con.count + drk.count + stl.count + sheet.count + lampW.count + lampC.count + lampR.count + tube.count + cranes.reduce((n, c) => n + c.parts, 0);
  const paints = { set: c => { steel.color.set(c); cranes.forEach(k => k.steel.color.set(c)); } };
  return { group, top: turnAll(cranes), steel: { color: paints }, parts, h: H + (cranes.length ? 34 + cranes.length * 12 : 22), note: `${note} · ${cranes.length} crane${cranes.length === 1 ? '' : 's'}` };
}

/**
 * A giant: a shaft on four lattice legs, ringed with crane decks, unfinished at the top.
 * `top` turns every crane at once.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ paint?: number, seed?: number }} [o]
 */
export function makeGiant(keep, { kind = 'legged', paint = 0xc9c6bb, seed = 7723 } = {}) {
  if (kind !== 'legged') return otherGiant(keep, { kind, paint, seed });
  const r = rng(seed), group = new Group();
  // The shaft is closed to SET; an open megaframe goes on to H.
  const A = 35, SET = 800, B = 22, H = 1200, JOIN = 420, FOOT = 260;
  const concrete = keep(new MeshStandardMaterial({ color: 0x5f5e59, roughness: 0.95 }));
  const steel = keep(new MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.35 }));
  const dark = keep(new MeshStandardMaterial({ color: 0x1d2024, roughness: 0.7, metalness: 0.4 }));
  const wrapMat = keep(new MeshStandardMaterial({ color: 0x8d877b, roughness: 0.9, emissive: new Color(1, 0.62, 0.3), emissiveIntensity: 0.08 }));
  const warm = keep(new MeshBasicMaterial({ color: new Color(1, 0.66, 0.34).multiplyScalar(3.2) }));
  const cold = keep(new MeshBasicMaterial({ color: new Color(0.8, 0.9, 1).multiplyScalar(4) }));
  const red = keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(5) }));
  const one = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); return m; };
  const mass = boxes(keep), deck = boxes(keep), stl = boxes(keep), wrap = boxes(keep), lampW = boxes(keep), lampC = boxes(keep), lampR = boxes(keep);
  const frame = struts(keep), fine = struts(keep), bars = struts(keep);
  const cranes = [];
  const craneAt = (x, y, z, k, mast) => {
    const c = makeCrane(keep, { mast, jib: 70, paint });
    c.group.position.set(x, y, z);
    c.group.scale.setScalar(k);
    c.group.rotation.y = r() * 6.283;
    group.add(c.group);
    cranes.push(c);
  };

  /* ---------- the ground ---------- */
  mass.add(0, 6, 0, A * 2 + 70, 12, A * 2 + 70);
  one(concrete, FOOT * 2 + 120, 1, FOOT * 2 + 120, 0, 0.5, 0);

  /* ---------- the closed shaft ---------- */
  one(curtainWall(keep, 14, 100, r), A * 2, SET, A * 2, 0, SET / 2, 0);
  // A megacolumn stands proud of each corner, with a red lamp string.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mass.add(sx * A, SET / 2, sz * A, 13, SET, 13);
    for (let y = 45; y < SET; y += 45) lampR.add(sx * (A + 7.5), y, sz * (A + 7.5), 2.6, 2.6, 2.6);
  }
  // Megabraces cross each face between the decks.
  const LEVELS = [150, 300, JOIN, 570, 720, SET];
  for (let i = 0; i < LEVELS.length; i++) {
    const y0 = i ? LEVELS[i - 1] + 4 : 14, y1 = LEVELS[i] - 4, o = A + 2.2;
    for (const s of [-1, 1]) {
      frame.add([-A, y0, s * o], [A, y1, s * o], 2.1); frame.add([A, y0, s * o], [-A, y1, s * o], 2.1);
      frame.add([s * o, y0, -A], [s * o, y1, A], 2.1); frame.add([s * o, y0, A], [s * o, y1, -A], 2.1);
    }
  }

  /* ---------- the crane decks ---------- */
  LEVELS.forEach((y, i) => {
    const e = y === JOIN ? 48 : 26 + (i % 2) * 6, w = A * 2 + e * 2, h = w / 2;
    deck.add(0, y, 0, w, 3, w);
    // A rim beam, and brackets from the shaft down under the deck.
    for (const s of [-1, 1]) { stl.add(0, y + 2.6, s * h, w, 2.2, 0.6); stl.add(s * h, y + 2.6, 0, 0.6, 2.2, w); }
    for (let t = -A; t <= A; t += A / 2) for (const s of [-1, 1]) {
      frame.add([t, y - 30, s * (A + 1)], [t * (h / A) * 0.9, y - 1.5, s * (h - 3)], 0.9);
      frame.add([s * (A + 1), y - 30, t], [s * (h - 3), y - 1.5, t * (h / A) * 0.9], 0.9);
    }
    // Floods along the rim; cabins and stacked steel on the deck.
    for (let k = 0; k < 14; k++) {
      const t = (r() - 0.5) * w * 0.94, s = r() < 0.5 ? -1 : 1, onX = r() < 0.5;
      (r() < 0.6 ? lampC : lampW).add(onX ? t : s * (h - 1), y + 4.6, onX ? s * (h - 1) : t, 2, 0.9, 2);
    }
    for (let k = 0; k < 6; k++) {
      const a = r() * 6.283, d = A + 8 + r() * (e - 14);
      stl.add(Math.cos(a) * d, y + 3.2, Math.sin(a) * d, 6 + r() * 8, 3.2, 3);
    }
    const n = y === JOIN ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const sx = k % 2 ? 1 : -1, sz = (k < 2 ? 1 : -1) * (n === 2 ? -sx : 1);
      craneAt(sx * (h - 9), y + 1.5, sz * (h - 9), 1.7, 26);
    }
  });

  /* ---------- the legs ---------- */
  // Each leg is a lattice box that leans in to the shaft's corner.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const dx = sx * Math.SQRT1_2, dz = sz * Math.SQRT1_2;
    const F = new Vector3(dx * FOOT, 10, dz * FOOT), T = new Vector3(dx * A * 1.5, JOIN, dz * A * 1.5);
    const u = T.clone().sub(F), len = u.length();
    u.normalize();
    const p1 = new Vector3(-dz, 0, dx), p2 = new Vector3().crossVectors(u, p1).normalize();
    const corner = (k, j) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j], hw = 11 - 3 * (k / 14); return F.clone().addScaledVector(u, len * k / 14).addScaledVector(p1, q[0] * hw).addScaledVector(p2, q[1] * hw).toArray(); };
    for (let j = 0; j < 4; j++) for (let k = 0; k < 14; k++) {
      frame.add(corner(k, j), corner(k + 1, j), 1.7);
      frame.add(corner(k + 1, j), corner(k + 1, (j + 1) % 4), 0.75);
      frame.add(corner(k, (k + j) % 2 ? j : (j + 1) % 4), corner(k + 1, (k + j) % 2 ? (j + 1) % 4 : j), 0.65);
    }
    mass.add(F.x, 6, F.z, 46, 12, 46);
    for (let k = 2; k < 14; k += 2) { const c = F.clone().addScaledVector(u, len * k / 14); lampR.add(c.x, c.y + 13, c.z, 2.6, 2.6, 2.6); }
    // A tie beam runs from the leg's middle back to the shaft.
    const mid = F.clone().addScaledVector(u, len * 0.5);
    for (const o of [-5, 5]) frame.add([mid.x + p1.x * o, mid.y, mid.z + p1.z * o], [sx * A + p1.x * o, mid.y, sz * A + p1.z * o], 1.3);
  }

  /* ---------- the open megaframe ---------- */
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mass.add(sx * B, (SET + H) / 2, sz * B, 8, H - SET, 8);
    for (let y = SET + 45; y <= H; y += 45) lampR.add(sx * (B + 5), y, sz * (B + 5), 2.4, 2.4, 2.4);
    // Starter bars stand up from each megacolumn.
    for (const [ax, az] of [[-3, -3], [3, -3], [3, 3], [-3, 3], [0, -3], [0, 3], [-3, 0], [3, 0]]) bars.add([sx * B + ax, H, sz * B + az], [sx * B + ax, H + 9, sz * B + az], 0.22);
  }
  for (let y = SET + 30, i = 0; y <= H; y += 30, i++) {
    frame.run([[-B, y, -B], [B, y, -B], [B, y, B], [-B, y, B], [-B, y, -B]], 1.4);
    if (i % 2 === 0 && y + 30 <= H) for (const s of [-1, 1]) {
      frame.add([-B, y, s * B], [B, y + 30, s * B], 0.9);
      frame.add([s * B, y, B], [s * B, y + 30, -B], 0.9);
    }
    // Floors go in from the bottom; the top bays are still bare.
    if (y < SET + 240) deck.add(0, y, 0, B * 2 + 2, 1.2, B * 2 + 2);
    for (let k = 0; k < 3; k++) (r() < 0.7 ? lampW : lampC).add((r() - 0.5) * B * 1.8, y - 2, (r() < 0.5 ? -1 : 1) * (B - 1), 1.8, 0.8, 1.8);
  }
  wrap.add(0, SET + 75, 0, B * 2 + 3, 56, B * 2 + 3);
  wrap.add(0, SET + 195, 0, B * 2 + 3, 26, B * 2 + 3);
  // The core leads the frame; a jump form crowns it.
  const cw = 20, coreTop = H + 34;
  mass.add(0, (SET + coreTop) / 2, 0, cw, coreTop - SET, cw);
  for (const s of [-1, 1]) { stl.add(s * (cw / 2 + 0.8), coreTop - 5, 0, 0.5, 12, cw + 2.4); stl.add(0, coreTop - 5, s * (cw / 2 + 0.8), cw + 2.4, 12, 0.5); }
  deck.add(0, coreTop - 11.5, 0, cw + 12, 0.6, cw + 12);
  for (let t = -cw / 2; t <= cw / 2; t += 2) for (const s of [-1, 1]) { bars.add([t, coreTop, s * (cw / 2 - 0.5)], [t, coreTop + 7, s * (cw / 2 - 0.5)], 0.16); bars.add([s * (cw / 2 - 0.5), coreTop, t], [s * (cw / 2 - 0.5), coreTop + 7, t], 0.16); }
  lampR.add(0, coreTop + 9, 0, 3, 3, 3);
  // The top deck sits on the frame's last ring, with two big cranes.
  deck.add(0, H, 0, B * 2 + 30, 2, B * 2 + 30);
  craneAt(B + 9, H + 1, B + 9, 2.1, 24);
  craneAt(-B - 9, H + 1, -B - 9, 2.1, 24);

  /* ---------- the hoists ---------- */
  // Two lattice masts climb one face of the shaft; a lit car rides each.
  for (const hx of [-12, 12]) {
    const z0 = A + 9, hw = 2.4;
    for (const [ax, az] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) fine.add([hx + ax, 12, z0 + az], [hx + ax, SET + 20, z0 + az], 0.35);
    for (let y = 12, i = 0; y < SET; y += 16, i++) {
      fine.add([hx - hw, y, z0 + (i % 2 ? hw : -hw)], [hx + hw, y + 16, z0 + (i % 2 ? hw : -hw)], 0.2);
      fine.add([hx + (i % 2 ? hw : -hw), y, z0 - hw], [hx + (i % 2 ? hw : -hw), y + 16, z0 + hw], 0.2);
      if (i % 3 === 2) fine.add([hx, y, z0 - hw], [hx, y, A], 0.3);
    }
  }
  for (const [hx, y] of [[-12, 236], [12, 655]]) { stl.add(hx, y, A + 15, 8, 10, 7); lampW.add(hx, y + 1.5, A + 18.6, 5.5, 2, 0.2); }

  group.add(mass.mesh(concrete), deck.mesh(dark), stl.mesh(steel), wrap.mesh(wrapMat), lampW.mesh(warm), lampC.mesh(cold), lampR.mesh(red), frame.mesh(steel), fine.mesh(steel), bars.mesh(keep(new MeshStandardMaterial({ color: 0x4a2c1e, roughness: 0.9 }))));
  const parts = mass.count + deck.count + stl.count + wrap.count + lampW.count + lampC.count + lampR.count + frame.count + fine.count + bars.count + cranes.reduce((n, c) => n + c.parts, 0);
  // One value turns every crane, each by its own share.
  const top = { rotation: { set y(v) { cranes.forEach((c, i) => { c.top.rotation.y = v * (0.6 + 0.4 * ((i * 0.37) % 1)) + i; }); } } };
  const paints = { set: c => { steel.color.set(c); cranes.forEach(k => k.steel.color.set(c)); } };
  return { group, top, steel: { color: paints }, parts, h: H + 60, r: 320, note: `${H} m frame · shaft closed to ${SET} m · ${cranes.length} cranes` };
}

/** Giant variants. */
export const GIANTS = {
  legged: { label: 'Legged' },
  gate: { label: 'Gate', kind: 'gate' },
  bundle: { label: 'Bundle', kind: 'bundle' },
  ziggurat: { label: 'Ziggurat', kind: 'ziggurat' },
};

// The other giants: a gate of two pylons, a bundle of tubes, a stepped mountain.
function otherGiant(keep, { kind, paint, seed }) {
  const r = rng(seed + kind.length), group = new Group();
  const concrete = keep(new MeshStandardMaterial({ color: 0x5f5e59, roughness: 0.95 }));
  const steel = keep(new MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.35 }));
  const dark = keep(new MeshStandardMaterial({ color: 0x1d2024, roughness: 0.7, metalness: 0.4 }));
  const warm = keep(new MeshBasicMaterial({ color: new Color(1, 0.66, 0.34).multiplyScalar(3.2) }));
  const cold = keep(new MeshBasicMaterial({ color: new Color(0.8, 0.9, 1).multiplyScalar(4) }));
  const red = keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(5) }));
  const one = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); return m; };
  const mass = boxes(keep), deck = boxes(keep), stl = boxes(keep), lampW = boxes(keep), lampC = boxes(keep), lampR = boxes(keep);
  const frame = struts(keep);
  const cranes = [];
  const craneAt = (x, y, z, k, mast = 26, type = 'saddle') => {
    const c = makeCrane(keep, { mast, jib: type === 'luffing' ? 52 : 70, paint, type });
    c.group.position.set(x, y, z);
    c.group.scale.setScalar(k);
    c.group.rotation.y = r() * 6.283;
    group.add(c.group);
    cranes.push(c);
  };
  // A lattice box girder from a to b, hw wide and hh deep.
  const girder = (a, b, hw, hh, n, rad) => {
    const A = new Vector3(...a), B = new Vector3(...b), u = B.clone().sub(A), len = u.length();
    u.normalize();
    const side = new Vector3(0, 0, 1), up = new Vector3().crossVectors(side, u).normalize();
    const at = (k, j) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j]; return A.clone().addScaledVector(u, len * k / n).addScaledVector(side, q[0] * hw).addScaledVector(up, q[1] * hh).toArray(); };
    for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) {
      frame.add(at(k, j), at(k + 1, j), rad);
      frame.add(at(k + 1, j), at(k + 1, (j + 1) % 4), rad * 0.5);
      frame.add(at(k, (k + j) % 2 ? j : (j + 1) % 4), at(k + 1, (k + j) % 2 ? (j + 1) % 4 : j), rad * 0.45);
    }
  };
  let h = 0, rad = 0, note = '';

  if (kind === 'gate') {
    // Two pylons, and a span that has not met in the middle.
    const PX = 300, PH = 920, SPAN = 600;
    one(concrete, PX * 2 + 520, 1, 420, 0, 0.5, 0);
    for (const s of [-1, 1]) {
      const x = s * PX;
      one(curtainWall(keep, 12, 115, r, { lit: 0.05 }), 70, PH, 96, x, PH / 2, 0);
      for (const ax of [-1, 1]) for (const az of [-1, 1]) {
        mass.add(x + ax * 35, PH / 2, az * 48, 12, PH, 12);
        for (let y = 45; y < PH; y += 45) lampR.add(x + ax * 42, y, az * 55, 2.6, 2.6, 2.6);
      }
      for (const y of [150, 300, 450, SPAN, 760, PH]) {
        deck.add(x, y, 0, 120, 3, 146);
        for (let k = 0; k < 8; k++) (r() < 0.6 ? lampC : lampW).add(x + (r() - 0.5) * 112, y + 4.4, (r() < 0.5 ? -1 : 1) * 72, 2, 0.9, 2);
      }
      // Megabraces cross the pylon's long faces.
      for (let y = 20; y < PH - 150; y += 150) for (const az of [-1, 1]) { frame.add([x - 35, y, az * 50.5], [x + 35, y + 146, az * 50.5], 2); frame.add([x + 35, y, az * 50.5], [x - 35, y + 146, az * 50.5], 2); }
      // The arm reaches for the middle; the far one is shorter.
      const reach = s < 0 ? 250 : 170, tip = x - s * (35 + reach);
      girder([x - s * 35, SPAN, 0], [tip, SPAN, 0], 26, 20, Math.round(reach / 28), 1.5);
      deck.add((x - s * 35 + tip) / 2, SPAN + 21, 0, reach, 1.5, 50);
      // Stays from the pylon's head hold the arm; back-stays go to an anchor.
      for (const az of [-22, 22]) {
        for (const t of [0.5, 0.95]) frame.add([x, PH - 6, az], [x - s * (35 + reach * t), SPAN + 22, az], 1.1);
        frame.add([x, PH - 6, az], [x + s * 250, 14, az], 1.1);
      }
      mass.add(x + s * 250, 8, 0, 60, 16, 90);
      for (let t = 0.15; t < 1; t += 0.2) lampR.add(x - s * (35 + reach * t), SPAN + 25, 27, 2.6, 2.6, 2.6);
      craneAt(tip + s * 12, SPAN + 22, 12, 1.8, 22, 'luffing');
      craneAt(x + 30, PH + 1.5, 50, 2, 24);
      craneAt(x - 30, PH + 1.5, -50, 2, 24, 'luffing');
    }
    h = PH + 110; rad = PX + 280; note = `two ${PH} m pylons · a ${PX * 2 - 70} m span, open in the middle`;
  } else if (kind === 'bundle') {
    // Five concrete tubes of unequal height, bound by ring decks and bridges.
    const T = [[0, 0, 36, 1080], [78, 20, 27, 820], [-60, 55, 30, 660], [-40, -70, 24, 940], [55, -62, 29, 520]];
    one(concrete, 520, 1, 520, 0, 0.5, 0);
    mass.add(0, 7, 0, 260, 14, 260);
    T.forEach(([x, z, R, H], i) => {
      const tube = new Mesh(keep(new CylinderGeometry(R * 0.94, R, H, 28)), concrete);
      tube.position.set(x, H / 2, z);
      group.add(tube);
      for (let y = 70; y < H; y += 70) {
        const ring = new Mesh(keep(new CylinderGeometry(R + 5, R + 5, 3, 28)), dark);
        ring.position.set(x, y, z);
        group.add(ring);
      }
      for (let k = 0; k < 4; k++) { const a = k * 1.571 + i; for (let y = 45; y < H; y += 45) lampR.add(x + Math.cos(a) * (R + 1.5), y, z + Math.sin(a) * (R + 1.5), 2.4, 2.4, 2.4); }
      // Slot windows: a few are lit.
      for (let k = 0; k < 46; k++) { const a = r() * 6.283, y = 30 + r() * (H - 60); (r() < 0.8 ? lampW : lampC).add(x + Math.cos(a) * R * 0.99, y, z + Math.sin(a) * R * 0.99, 1.6, 3.4, 1.6); }
      // A lattice crown stands on the rim, taller where the tube is unfinished.
      const ch = 30 + r() * 50;
      for (let k = 0; k < 12; k++) {
        const a0 = k / 12 * 6.283, a1 = (k + 1) / 12 * 6.283, p = a => [x + Math.cos(a) * R * 0.9, z + Math.sin(a) * R * 0.9];
        frame.add([p(a0)[0], H, p(a0)[1]], [p(a0)[0], H + ch, p(a0)[1]], 0.9);
        frame.add([p(a0)[0], H + ch, p(a0)[1]], [p(a1)[0], H + ch, p(a1)[1]], 0.6);
        frame.add([p(a0)[0], H, p(a0)[1]], [p(a1)[0], H + ch, p(a1)[1]], 0.45);
      }
      craneAt(x, H + ch + 1, z, 1.9, 22, i % 2 ? 'luffing' : 'saddle');
      lampR.add(x, H + ch + 4, z, 3, 3, 3);
    });
    // Bridges tie each tube to the tall one.
    for (let i = 1; i < T.length; i++) for (let y = 140; y < T[i][3] - 40; y += 210) girder([T[0][0], y, T[0][1]], [T[i][0], y, T[i][1]], 5, 6, 4, 0.9);
    h = 1200; rad = 180; note = 'five tubes · 520 to 1,080 m · ring decks and bridges';
  } else {
    // A stepped mountain: closed tiers below, open frames above, a mast on top.
    const TIERS = [[680, 95], [560, 95], [450, 95], [340, 95], [240, 95], [150, 95]], OPEN = 4;
    one(concrete, 900, 1, 900, 0, 0.5, 0);
    let y = 0;
    TIERS.forEach(([w, th], i) => {
      if (i < OPEN) one(curtainWall(keep, Math.round(w / 14), 12, r, { lit: 0.05, busyFloors: 1 }), w, th, w, 0, y + th / 2, 0);
      else {
        // An open tier: megacolumns and three floor plates.
        for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (a % 4 === 0 || b % 4 === 0) mass.add(-w / 2 + 5 + a * (w - 10) / 4, y + th / 2, -w / 2 + 5 + b * (w - 10) / 4, 9, th, 9);
        for (const fy of [th / 3, th * 2 / 3]) deck.add(0, y + fy, 0, w, 1.6, w);
        for (let k = 0; k < 16; k++) (r() < 0.7 ? lampW : lampC).add((r() - 0.5) * w * 0.9, y + th / 3 - 3, (r() < 0.5 ? -1 : 1) * (w / 2 - 3), 2, 0.9, 2);
      }
      deck.add(0, y + th, 0, w + 14, 3, w + 14);
      const next = TIERS[i + 1];
      // A megatruss rib runs up each corner to the next tier.
      if (next) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        frame.add([sx * w / 2, y, sz * w / 2], [sx * next[0] / 2, y + th, sz * next[0] / 2], 3.2);
        lampR.add(sx * (w / 2 + 6), y + th + 4, sz * (w / 2 + 6), 3, 3, 3);
      }
      // Cranes and floods stand on each terrace.
      for (let k = 0; k < 2; k++) { const sx = (i + k) % 2 ? 1 : -1, sz = k ? 1 : -1; craneAt(sx * (w / 2 - 14), y + th + 1.5, sz * (w / 2 - 14), 1.8, 24, (i + k) % 3 === 0 ? 'luffing' : 'saddle'); }
      for (let k = 0; k < 14; k++) lampC.add((r() - 0.5) * w, y + th + 4.4, (r() < 0.5 ? -1 : 1) * (w / 2 + 5), 2, 0.9, 2);
      y += th;
    });
    // The mast: a lattice spire with red lamps, 430 m more.
    const top = y + 430;
    girder([0, y, 0], [0, top, 0], 16, 16, 16, 1.6);
    for (let ly = y + 45; ly <= top; ly += 45) lampR.add(18, ly, 18, 2.6, 2.6, 2.6);
    lampR.add(0, top + 4, 0, 4, 4, 4);
    h = top + 30; rad = 470; note = `six tiers · ${y} m · a mast to ${top} m`;
  }
  group.add(mass.mesh(concrete), deck.mesh(dark), stl.mesh(steel), lampW.mesh(warm), lampC.mesh(cold), lampR.mesh(red), frame.mesh(steel));
  const parts = mass.count + deck.count + stl.count + lampW.count + lampC.count + lampR.count + frame.count + cranes.reduce((n, c) => n + c.parts, 0);
  const top = { rotation: { set y(v) { cranes.forEach((c, i) => { c.top.rotation.y = v * (0.6 + 0.4 * ((i * 0.37) % 1)) + i; }); } } };
  const paints = { set: c => { steel.color.set(c); cranes.forEach(k => k.steel.color.set(c)); } };
  return { group, top, steel: { color: paints }, parts, h, r: rad, note: `${note} · ${cranes.length} cranes` };
}
