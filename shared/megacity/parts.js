// @ts-check
// Megacity: the shared kit for the far city's smaller models.
// Mid-rises, low-rises and works build from it. Units are metres.
import { Group, Mesh, BoxGeometry, CylinderGeometry, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, Color, Vector3, Quaternion, DoubleSide } from 'three';
import { struts, boxes, rng } from './models.js';

const UP = new Vector3(0, 1, 0);

/**
 * A lattice box girder from a to b: four chords, rails, zigzag braces.
 * @param {{ add: Function }} st The strut collector that takes it.
 * @param {number[]} a @param {number[]} b
 * @param {number} hw Half the width. @param {number} hh Half the depth.
 * @param {number} n The count of bays. @param {number} rad The chord radius.
 */
export function girder(st, a, b, hw, hh, n, rad) {
  const A = new Vector3(...a), B = new Vector3(...b), u = B.clone().sub(A), len = u.length();
  u.normalize();
  const side = Math.abs(u.z) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1), up = new Vector3().crossVectors(side, u).normalize();
  side.crossVectors(u, up).normalize();
  const at = (k, j) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j]; return A.clone().addScaledVector(u, len * k / n).addScaledVector(side, q[0] * hw).addScaledVector(up, q[1] * hh).toArray(); };
  for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) {
    st.add(at(k, j), at(k + 1, j), rad);
    st.add(at(k + 1, j), at(k + 1, (j + 1) % 4), rad * 0.5);
    st.add(at(k, (k + j) % 2 ? j : (j + 1) % 4), at(k + 1, (k + j) % 2 ? (j + 1) % 4 : j), rad * 0.45);
  }
}

/**
 * Materials, collectors and builders for one model.
 * Call `finish()` last: it adds each collector's mesh to `group`.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {number} [paint] The steel colour. @param {number} [seed]
 */
export function makeKit(keep, paint = 0xc9c6bb, seed = 1) {
  const r = rng(seed), group = new Group();
  const std = (color, roughness, metalness = 0, more = {}) => keep(new MeshStandardMaterial({ color, roughness, metalness, ...more }));
  const glow = (cr, cg, cb, k) => keep(new MeshBasicMaterial({ color: new Color(cr, cg, cb).multiplyScalar(k) }));
  const sheeting = (k, color = 0xa9a59a) => keep(new MeshStandardMaterial({ color, roughness: 0.9, emissive: new Color(1, 0.62, 0.3), emissiveIntensity: k, side: DoubleSide }));
  const concrete = std(0x77756e, 0.95), steel = std(paint, 0.55, 0.35), dark = std(0x23262a, 0.7, 0.4);
  const brickMat = std(0x6b4636, 0.95), blockMat = std(0x8f8d86, 0.95), woodMat = std(0xb08a55, 0.8), cladMat = std(0xb4b8bc, 0.5, 0.3);
  const insMat = std(0xa88f3a, 0.95), rust = std(0x4a2c1e, 0.9), glassMat = std(0x10161d, 0.15, 0.7);
  const earth = std(0x37322c, 1), sideMat = std(0x8d968f, 0.85), roofMat = std(0x2b2c30, 0.9, 0, { side: DoubleSide }), charMat = std(0x14110f, 1);
  const plantMat = std(0xb8891c, 0.6, 0.2), tarpMat = keep(new MeshStandardMaterial({ color: 0x2c5fb4, roughness: 0.7, emissive: new Color(0.1, 0.25, 0.6), emissiveIntensity: 0.12, side: DoubleSide }));
  const sheetMat = sheeting(0.07);
  const warm = glow(1, 0.66, 0.34, 3.2), cold = glow(0.8, 0.9, 1, 4), red = glow(1, 0.07, 0.03, 5);
  let n = 0;
  const one = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); n++; return m; };
  const con = boxes(keep), drk = boxes(keep), stl = boxes(keep), sheet = boxes(keep), lampW = boxes(keep), lampC = boxes(keep), lampR = boxes(keep);
  const brick = boxes(keep), blk = boxes(keep), wood = boxes(keep), clad = boxes(keep), ins = boxes(keep), pane = boxes(keep);
  const dirt = boxes(keep), side = boxes(keep), char = boxes(keep), plant = boxes(keep), tarp = boxes(keep);
  const tube = struts(keep), dtube = struts(keep), bars = struts(keep), woodT = struts(keep);

  // Scaffold along one face, from a to b; n points away from the wall.
  const scaf = (ax, az, bx, bz, nx, nz, y1, { y0 = 0, o = 1.3, lift = 2, bay = 2.4, cover = 0.8, from = y0 + lift, lamps = 0.3 } = {}) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / bay)), lifts = Math.ceil((y1 - y0) / lift), top = y0 + lifts * lift;
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      tube.add([x, y0, z], [x, top + 1, z], 0.035);
      tube.add([x - nx * (o - 0.2), y0, z - nz * (o - 0.2)], [x - nx * (o - 0.2), top, z - nz * (o - 0.2)], 0.035);
    }
    // The sheeting is one cloth with torn-out patches, or a few loose patches.
    const full = cover >= 0.5, cell = Array.from({ length: lifts + 1 }, () => new Array(n).fill(full));
    for (let k = 0, left = Math.round((full ? 1 - cover : cover) * n * lifts); left > 0 && k < 40; k++) {
      const w = 1 + Math.floor(r() * 4), h = 2 + Math.floor(r() * 4), i0 = Math.floor(r() * n), l0 = 1 + Math.floor(r() * lifts);
      for (let l = l0; l < l0 + h && l <= lifts; l++) for (let i = i0; i < i0 + w && i < n; i++) if (cell[l][i] === full) { cell[l][i] = !full; left--; }
    }
    for (let l = 1; l <= lifts; l++) {
      const y = y0 + l * lift;
      tube.add([ax, y, az], [bx, y, bz], 0.03);
      tube.add([ax, y + 1, az], [bx, y + 1, bz], 0.022);
      drk.add((ax + bx) / 2 - nx * o / 2, y + 0.04, (az + bz) / 2 - nz * o / 2, nx ? o - 0.3 : len, 0.05, nz ? o - 0.3 : len);
      // Each sheet meets the next, so the cloth shows no seams.
      for (let i = 0; i < n; i++) {
        if (!cell[l][i] || y - lift < from) continue;
        const t = (i + 0.5) / n;
        sheet.add(ax + (bx - ax) * t + nx * 0.06, y - lift / 2, az + (bz - az) * t + nz * 0.06, nx ? 0.05 : len / n, lift, nz ? 0.05 : len / n);
      }
      if (r() < lamps) { const t = r(); lampW.add(ax + (bx - ax) * t - nx * 0.7, y + 1.5, az + (bz - az) * t - nz * 0.7, 0.4, 0.3, 0.4); }
    }
    // A zigzag brace climbs every sixth bay.
    for (let i = 0; i + 1 <= n; i += 6) for (let l = 0; l < lifts; l++) {
      const t0 = (i + (l % 2)) / n, t1 = (i + 1 - (l % 2)) / n;
      tube.add([ax + (bx - ax) * t0, y0 + l * lift, az + (bz - az) * t0], [ax + (bx - ax) * t1, y0 + (l + 1) * lift, az + (bz - az) * t1], 0.022);
    }
  };
  // Scaffold on all four faces of a W by D block; c is its centre.
  const ring = (W, D, y1, opt = {}) => {
    const o = opt.o ?? 1.3, hw = W / 2 + o, hd = D / 2 + o, [cx, cz] = opt.c ?? [0, 0];
    scaf(cx - hw, cz + hd, cx + hw, cz + hd, 0, 1, y1, opt); scaf(cx + hw, cz - hd, cx - hw, cz - hd, 0, -1, y1, opt); scaf(cx + hw, cz + hd, cx + hw, cz - hd, 1, 0, y1, opt); scaf(cx - hw, cz - hd, cx - hw, cz + hd, -1, 0, y1, opt);
  };
  // A lattice mast: four chords, and a zigzag on two faces.
  const mast = (x, z, top, hw = 0.38, y0 = 0.2) => {
    const bay = Math.max(1.5, hw * 4);
    for (const [ax, az] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) tube.add([x + ax, y0, z + az], [x + ax, top, z + az], hw * 0.105);
    for (let y = y0, i = 0; y < top - bay; y += bay, i++) {
      const s = i % 2 ? hw : -hw;
      tube.add([x - hw, y, z + s], [x + hw, y + bay, z + s], hw * 0.058);
      tube.add([x + s, y, z - hw], [x + s, y + bay, z + hw], hw * 0.058);
    }
  };
  // A wall with real window holes: piers, and a band at each floor.
  // top(i) gives the wall's height at bay i, above base.
  const pierced = (coll, ax, az, bx, bz, nb, F, top, { pier = 1.1, sill = 1, head = 0.5, t = 0.4, base = 0 } = {}) => {
    const onX = az === bz, bw = Math.hypot(bx - ax, bz - az) / nb;
    const put = (u, y0, y1, w) => { if (y1 > y0) coll.add(ax + (bx - ax) * u, base + (y0 + y1) / 2, az + (bz - az) * u, onX ? w : t, y1 - y0, onX ? t : w); };
    for (let i = 0; i <= nb; i++) put(i / nb, 0, Math.max(top(Math.max(0, i - 1)), top(Math.min(nb - 1, i))), pier);
    for (let i = 0; i < nb; i++) for (let f = 0; f * F - head < top(i); f++) put((i + 0.5) / nb, Math.max(0, f * F - head), Math.min(top(i), f * F + sill), bw - pier);
  };
  // Four pierced walls round a w by d plan; top is a height or top(face, bay).
  const shell = (coll, cx, cz, w, d, F, top, opt = {}) => {
    const nbx = opt.nbx ?? Math.max(1, Math.round(w / 3)), nbz = opt.nbz ?? Math.max(1, Math.round(d / 3)), fn = f => (typeof top === 'number' ? () => top : i => top(f, i));
    pierced(coll, cx - w / 2, cz + d / 2, cx + w / 2, cz + d / 2, nbx, F, fn(0), opt); pierced(coll, cx - w / 2, cz - d / 2, cx + w / 2, cz - d / 2, nbx, F, fn(1), opt);
    pierced(coll, cx + w / 2, cz - d / 2, cx + w / 2, cz + d / 2, nbz, F, fn(2), opt); pierced(coll, cx - w / 2, cz - d / 2, cx - w / 2, cz + d / 2, nbz, F, fn(3), opt);
  };
  // Starter bars stand on a point.
  const starters = (x, y, z, h, q = 0.25) => { for (const [ax, az] of [[-q, -q], [q, -q], [q, q], [-q, q]]) bars.add([x + ax, y, z + az], [x + ax, y + h, z + az], 0.022); };
  // A cylinder or a cone; axis 'x' or 'z' lays it down.
  const cyl = (mat, r0, r1, h, x, y, z, seg = 20, axis = 'y') => {
    const m = new Mesh(keep(new CylinderGeometry(r1, r0, h, seg)), mat);
    m.position.set(x, y, z);
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    group.add(m); n++;
    return m;
  };
  // A round bar from a to b, r0 thick at a and r1 at b.
  const tubeTo = (mat, a, b, r0, r1 = r0, seg = 12) => {
    const A = new Vector3(...a), D = new Vector3(...b).sub(A), len = D.length(), m = new Mesh(keep(new CylinderGeometry(r1, r0, len, seg)), mat);
    m.quaternion.copy(new Quaternion().setFromUnitVectors(UP, D.clone().normalize()));
    m.position.copy(A).addScaledVector(D, 0.5);
    group.add(m); n++;
    return m;
  };
  // A roof prism: span wide, rise high, len long; its ridge lies on x or on z.
  const prismGeo = keep(new BufferGeometry());
  const A0 = [-0.5, 0, -0.5], B0 = [-0.5, 0, 0.5], C0 = [-0.5, 1, 0], A1 = [0.5, 0, -0.5], B1 = [0.5, 0, 0.5], C1 = [0.5, 1, 0];
  prismGeo.setAttribute('position', new Float32BufferAttribute([A0, B0, C0, A1, C1, B1, A0, C0, C1, A0, C1, A1, B0, B1, C1, B0, C1, C0, A0, A1, B1, A0, B1, B0].flat(), 3));
  prismGeo.computeVertexNormals();
  const prism = (mat, span, rise, len, x, y, z, onX = true) => {
    const m = new Mesh(prismGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(len, rise, span);
    if (!onX) m.rotation.y = Math.PI / 2;
    group.add(m); n++;
    return m;
  };
  // Pairs of rafters, eaves to ridge, with the ridge on x or on z.
  const rafters = (st, a0, a1, step, y, half, rise, onX = true, c = 0, rad = 0.06) => {
    for (let a = a0; a <= a1 + 0.01; a += step) for (const s of [-1, 1]) st.add(onX ? [a, y, c + s * half] : [c + s * half, y, a], onX ? [a, y + rise, c] : [c, y + rise, a], rad);
  };
  // A small excavator: tracks, a cab, a two-part boom.
  const digger = (x, y, z, ry = 0, s = 1) => {
    const g = new Group(), b = (mat, w, h, d, px, py, pz) => { const m = new Mesh(keep(new BoxGeometry(w * s, h * s, d * s)), mat); m.position.set(px * s, py * s, pz * s); g.add(m); n++; return m; };
    for (const q of [-1, 1]) b(dark, 3.6, 0.8, 0.7, 0, 0.4, q * 1.1);
    b(plantMat, 3, 1.5, 2.3, -0.3, 1.7, 0); b(dark, 1.2, 1.3, 1, 0.7, 2.6, 0.6);
    b(plantMat, 4.6, 0.4, 0.4, 2.6, 3.4, -0.4).rotation.z = 0.75; b(plantMat, 3.4, 0.3, 0.3, 5.2, 3.6, -0.4).rotation.z = -0.95; b(dark, 0.9, 0.8, 0.9, 6.3, 1.9, -0.4);
    g.position.set(x, y, z); g.rotation.y = ry;
    group.add(g);
    return g;
  };

  const sets = [[con, concrete], [drk, dark], [stl, steel], [sheet, sheetMat], [brick, brickMat], [blk, blockMat], [wood, woodMat], [clad, cladMat], [ins, insMat], [pane, glassMat], [dirt, earth], [side, sideMat], [char, charMat], [plant, plantMat], [tarp, tarpMat], [lampW, warm], [lampC, cold], [lampR, red], [tube, steel], [dtube, dark], [bars, rust], [woodT, woodMat]];
  // An empty set draws nothing: finish leaves it out.
  const finish = () => { for (const [c, mat] of sets) if (c.count) group.add(c.mesh(mat)); return n + sets.reduce((k, [c]) => k + c.count, 0); };
  return { r, group, std, glow, sheeting, concrete, steel, dark, brickMat, blockMat, woodMat, cladMat, insMat, rust, glassMat, earth, sideMat, roofMat, charMat, plantMat, tarpMat, sheetMat, warm, cold, red,
    one, con, drk, stl, sheet, lampW, lampC, lampR, brick, blk, wood, clad, ins, pane, dirt, side, char, plant, tarp, tube, dtube, bars, woodT,
    scaf, ring, mast, pierced, shell, starters, cyl, tubeTo, prism, rafters, digger, finish };
}

/**
 * The value a maker returns, from a finished kit.
 * @param {ReturnType<typeof makeKit>} K
 * @param {number} H The model's height. @param {number} rad Its reach from the centre.
 * @param {string} note
 */
export function result(K, H, rad, note) {
  return { group: K.group, top: { rotation: { y: 0 } }, steel: K.steel, parts: K.finish(), h: H + 10, r: rad, note };
}
