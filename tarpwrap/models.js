// Tarp wrap: procedural models for the far city, at full detail.
// The bench (lab.html) shows each one alone. Units are metres.
import {
  Group, Mesh, InstancedMesh, CylinderGeometry, BoxGeometry, SphereGeometry, TorusGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Matrix4, Quaternion, Vector3, Color, CanvasTexture, SRGBColorSpace,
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

  return { group, top, steel, parts: fx.count + fd.count + tx.count + td.count, note: `mast ${H} m · jib ${L} m` };
}

// Collects boxes by centre and size, then draws them as one instanced mesh.
function boxes(keep) {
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
function curtainWall(keep, cols, rows, r) {
  const cw = 20, ch = 30, cv = document.createElement('canvas'), em = document.createElement('canvas');
  cv.width = em.width = cols * cw; cv.height = em.height = rows * ch;
  const g = cv.getContext('2d'), e = em.getContext('2d');
  g.fillStyle = '#0d1218';
  g.fillRect(0, 0, cv.width, cv.height);
  e.fillStyle = '#000';
  e.fillRect(0, 0, em.width, em.height);
  // Two floors are at fit-out: most of their bays are lit cold white.
  const busy = [Math.floor(r() * rows), Math.floor(r() * rows)];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cw, y = j * ch, work = busy.includes(j);
    if (r() < (work ? 0.7 : 0.07)) {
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

/**
 * A tower under construction, with its crane.
 * `top` is the crane's slewing part.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ floors?: number, wide?: number, deep?: number, paint?: number, seed?: number }} [o]
 */
export function makeTower(keep, { floors: N = 42, wide: W = 30, deep: D = 26, paint = 0xc9c6bb, seed = 4117 } = {}) {
  const r = rng(seed), group = new Group(), F = 3.6, H = N * F;
  const done = Math.round(N * 0.56), part = 3, doneY = done * F;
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

  /* ---------- the site ---------- */
  one(concrete, W + 30, 0.3, D + 30, 0, 0.15, 0);
  // A hoarding fence stands round the site.
  for (const s of [-1, 1]) { drk.add(0, 1.5, s * (D / 2 + 13), W + 26, 2.4, 0.12); drk.add(s * (W / 2 + 13), 1.5, 0, 0.12, 2.4, D + 26); }
  // Site cabins, stacked two high; one window is lit.
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) stl.add(W / 2 + 7, 1.6 + j * 2.65, -6 + i * 6.3, 2.5, 2.6, 6);
  lampW.add(W / 2 + 5.72, 4.6, -5, 0.06, 0.9, 1.6);

  /* ---------- the closed part ---------- */
  // A wider podium, then the shaft behind its curtain wall.
  one(curtainWall(keep, 16, 4, r), W + 12, F * 4, D + 8, 0, F * 2, 0);
  one(curtainWall(keep, 12, done, r), W, doneY, D, 0, doneY / 2, 0);

  /* ---------- the frame ---------- */
  const xs = [], zs = [];
  for (let i = 0; i < 6; i++) xs.push(-W / 2 + 0.7 + i * (W - 1.4) / 5);
  for (let i = 0; i < 5; i++) zs.push(-D / 2 + 0.7 + i * (D - 1.4) / 4);
  const posts = [];
  for (const x of xs) for (const z of zs) if (x === xs[0] || x === xs[5] || z === zs[0] || z === zs[4]) posts.push([x, z]);
  const bw = W / 10, bd = D / 9;
  for (let f = done; f <= N; f++) {
    const y = f * F;
    slab.add(0, y - 0.15, 0, W + 0.7, 0.3, D + 0.7);
    if (f < N) for (const [x, z] of posts) col.add(x, y + F / 2 - 0.15, z, 0.8, F - 0.3, 0.8);
    // Above the glass line the panels go on bay by bay.
    if (f < done + part) {
      const p = 0.75 - (f - done) * 0.25;
      for (let i = 0; i < 10; i++) for (const s of [-1, 1]) if (r() < p) pane.add(-W / 2 + (i + 0.5) * bw, y + F / 2 - 0.15, s * (D / 2 + 0.05), bw - 0.12, F - 0.4, 0.08);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (r() < p) pane.add(s * (W / 2 + 0.05), y + F / 2 - 0.15, -D / 2 + (i + 0.5) * bd, 0.08, F - 0.4, bd - 0.12);
    }
    // Work lamps hang under the open slabs, a few on each floor.
    if (f < N) for (let i = 0, m = 2 + Math.floor(r() * 5); i < m; i++) {
      const onX = r() < 0.55, t = r() - 0.5, s = r() < 0.5 ? -1 : 1;
      (r() < 0.8 ? lampW : lampC).add(onX ? t * (W - 3) : s * (W / 2 - 1.4), y + F - 0.75, onX ? s * (D / 2 - 1.4) : t * (D - 3), 0.45, 0.2, 0.45);
    }
  }
  // Two bands of floors are wrapped in sheeting and lit inside.
  // Each floor's sheet stops at the slab edge, so the slab lines show.
  for (const [f0, k] of [[done + part + 2, 3], [done + part + 8, 2]]) for (let f = f0; f < f0 + k && f < N - 3; f++) wrap.add(0, (f + 0.5) * F - 0.15, 0, W + 1.1, F - 0.55, D + 1.1);
  // Climbing screens close the top three floors, panel by panel.
  const sy = (N - 1.5) * F;
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) screen.add(-W / 2 + (i + 0.5) * bw, sy + (r() - 0.5) * 0.7, s * (D / 2 + 0.75), bw - 0.08, F * 3.3, 0.1);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) screen.add(s * (W / 2 + 0.75), sy + (r() - 0.5) * 0.7, -D / 2 + (i + 0.5) * bd, 0.1, F * 3.3, bd - 0.08);

  /* ---------- the core and the top deck ---------- */
  const cw = 9, cd = 11, cx = -2, coreTop = H + F * 3;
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
  for (const [x, z] of posts) for (const [ax, az] of [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]]) bars.add([x + ax, H, z + az], [x + ax, H + 1.7, z + az], 0.02);
  // The top deck: stacked material, and floods on poles.
  for (let i = 0; i < 5; i++) stl.add(6 + (r() - 0.5) * 12, H + 0.5, (r() < 0.5 ? -1 : 1) * (5 + r() * 5), 3 + r() * 3, 0.9, 1.3);
  for (const [x, z] of [[W / 2 - 2, D / 2 - 2], [-W / 2 + 2, -D / 2 + 2], [W / 2 - 2, -D / 2 + 2]]) { frame.add([x, H, z], [x, H + 5, z], 0.05); lampC.add(x, H + 5.1, z, 0.7, 0.3, 0.5); }
  const beacon = new Mesh(keep(new SphereGeometry(0.3, 10, 8)), red);
  beacon.position.set(cx, coreTop + 2.4, 0);
  group.add(beacon);

  /* ---------- the hoist ---------- */
  // Two lattice masts on one face; a car rides each.
  for (const hx of [5, 8.2]) {
    const z0 = D / 2 + 1.2, hw = 0.38, top = H + 5;
    for (const [ax, az] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) frame.add([hx + ax, 0.3, z0 + az], [hx + ax, top, z0 + az], 0.04);
    for (let y = 0.3, i = 0; y < top - 3; y += 3, i++) {
      frame.add([hx - hw, y, z0 + (i % 2 ? hw : -hw)], [hx + hw, y + 3, z0 + (i % 2 ? hw : -hw)], 0.025);
      frame.add([hx + (i % 2 ? hw : -hw), y, z0 - hw], [hx + (i % 2 ? hw : -hw), y + 3, z0 + hw], 0.025);
      // A tie to the slab edge at every third floor.
      if (i % 4 === 3) frame.add([hx, y, z0 - hw], [hx, y, D / 2], 0.035);
    }
  }
  for (const [hx, y] of [[5, H * 0.34], [8.2, H * 0.81]]) { stl.add(hx, y, D / 2 + 2.6, 1.7, 2.7, 1.6); lampW.add(hx, y + 0.4, D / 2 + 3.42, 1.1, 0.5, 0.05); }

  /* ---------- the crane ---------- */
  const crane = makeCrane(keep, { mast: Math.round(H + 24), jib: 62, paint });
  const kx = -W / 2 - 4, kz = D / 2 - 7;
  crane.group.position.set(kx, 0.3, kz);
  group.add(crane.group);
  // Tie frames hold the mast to the slabs.
  for (let f = 6; f < N; f += 6) for (const s of [-0.9, 0.9]) frame.add([kx + 1, f * F, kz + s], [-W / 2, f * F, kz + s * 2.2], 0.06);

  group.add(wrap.mesh(wrapMat), slab.mesh(concrete), col.mesh(concrete), pane.mesh(glassMat), screen.mesh(screenMat), lampW.mesh(warm), lampC.mesh(cold), drk.mesh(dark), stl.mesh(steel), bars.mesh(rust), frame.mesh(steel));
  const parts = wrap.count + slab.count + col.count + pane.count + screen.count + lampW.count + lampC.count + drk.count + stl.count + bars.count + frame.count + crane.parts;
  // The crane shares the tower's paint.
  const paints = { set color(c) { steel.color.set(c); crane.steel.color.set(c); } };
  return { group, top: crane.top, steel: { color: { set: c => { paints.color = c; } } }, parts, note: `${N} floors · ${Math.round(H)} m · glass to floor ${done}` };
}

/**
 * A giant: a shaft on four lattice legs, ringed with crane decks, unfinished at the top.
 * `top` turns every crane at once.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ paint?: number, seed?: number }} [o]
 */
export function makeGiant(keep, { paint = 0xc9c6bb, seed = 7723 } = {}) {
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
  return { group, top, steel: { color: paints }, parts, note: `${H} m frame · shaft closed to ${SET} m · ${cranes.length} cranes` };
}
