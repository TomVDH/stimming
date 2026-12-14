/* ---------- the tree surface mesher ---------- */
// This module imports nothing: a worker runs the function from its source text.

// One sample along a strand: position, radius and shading data.
export interface Sample { x: number; y: number; z: number; r: number; along: number; mix: number; f: number }
export interface Strand { slot: number; S: Sample[] }
export interface MeshData { P: number[]; N: number[]; INFO: number[]; I: number[]; AX: number[] }

// One smooth surface for the whole tree.
// Each strand is a run of samples: position, radius and shading data.
// Strands are tapered capsules; a smooth union joins them with fillets.
// Surface nets mesh the field; normals follow its gradient.
export function treeSurface(strands: Strand[], h = 0.012, K = 0.1): MeshData {
  const band = 2.5 * h, near = band + K * 0.25, FAR = 1;
  // Flat segment arrays keep the field fast.
  let n = 0;
  for (const st of strands) n += st.S.length - 1;
  const AX = new Float64Array(n), AY = new Float64Array(n), AZ = new Float64Array(n);
  const DX = new Float64Array(n), DY = new Float64Array(n), DZ = new Float64Array(n), L2 = new Float64Array(n);
  const RA = new Float64Array(n), RD = new Float64Array(n), SI = new Int32Array(n);
  // Unit direction of each segment: the branch axis for the bark.
  const TX = new Float64Array(n), TY = new Float64Array(n), TZ = new Float64Array(n);
  const ALA = new Float64Array(n), ALD = new Float64Array(n), MXA = new Float64Array(n), MXD = new Float64Array(n), FA = new Float64Array(n), FD = new Float64Array(n);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let k = 0;
  strands.forEach((st, si) => {
    for (let i = 0; i + 1 < st.S.length; i++, k++) {
      const a = st.S[i], b = st.S[i + 1];
      AX[k] = a.x; AY[k] = a.y; AZ[k] = a.z;
      DX[k] = b.x - a.x; DY[k] = b.y - a.y; DZ[k] = b.z - a.z;
      L2[k] = Math.max(1e-12, DX[k] * DX[k] + DY[k] * DY[k] + DZ[k] * DZ[k]);
      const tl = Math.sqrt(L2[k]);
      TX[k] = DX[k] / tl; TY[k] = DY[k] / tl; TZ[k] = DZ[k] / tl;
      RA[k] = a.r; RD[k] = b.r - a.r; SI[k] = si;
      ALA[k] = a.along; ALD[k] = b.along - a.along;
      MXA[k] = a.mix; MXD[k] = b.mix - a.mix;
      FA[k] = a.f; FD[k] = b.f - a.f;
      const r = Math.max(a.r, b.r) + near + 2 * h;
      for (const [p, q] of [[a, b]]) {
        lo[0] = Math.min(lo[0], p.x - r, q.x - r); hi[0] = Math.max(hi[0], p.x + r, q.x + r);
        lo[1] = Math.min(lo[1], p.y - r, q.y - r); hi[1] = Math.max(hi[1], p.y + r, q.y + r);
        lo[2] = Math.min(lo[2], p.z - r, q.z - r); hi[2] = Math.max(hi[2], p.z + r, q.z + r);
      }
    }
  });
  // Coarse bins list the segments near each region.
  const B = 0.08, bo = lo, bn = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / B) + 1);
  const bins: (number[] | undefined)[] = new Array(bn[0] * bn[1] * bn[2]);
  for (let s = 0; s < n; s++) {
    const r = Math.max(RA[s], RA[s] + RD[s]) + near + K;
    const x0 = Math.min(AX[s], AX[s] + DX[s]) - r, x1 = Math.max(AX[s], AX[s] + DX[s]) + r;
    const y0 = Math.min(AY[s], AY[s] + DY[s]) - r, y1 = Math.max(AY[s], AY[s] + DY[s]) + r;
    const z0 = Math.min(AZ[s], AZ[s] + DZ[s]) - r, z1 = Math.max(AZ[s], AZ[s] + DZ[s]) + r;
    for (let bz = Math.max(0, Math.floor((z0 - bo[2]) / B)); bz <= Math.min(bn[2] - 1, Math.floor((z1 - bo[2]) / B)); bz++)
      for (let by = Math.max(0, Math.floor((y0 - bo[1]) / B)); by <= Math.min(bn[1] - 1, Math.floor((y1 - bo[1]) / B)); by++)
        for (let bx = Math.max(0, Math.floor((x0 - bo[0]) / B)); bx <= Math.min(bn[0] - 1, Math.floor((x1 - bo[0]) / B)); bx++) {
          const id = (bz * bn[1] + by) * bn[0] + bx;
          (bins[id] || (bins[id] = [])).push(s);
        }
  }
  // The field: each strand is a hard union, strands join with a smooth union.
  const best = new Float64Array(strands.length).fill(Infinity), bestK = new Int32Array(strands.length), bestT = new Float64Array(strands.length);
  const touched: number[] = [];
  const attr = [0, 0, 0, 0], axis = [0, 1, 0];
  function field(x: number, y: number, z: number, want?: boolean) {
    const bx = Math.floor((x - bo[0]) / B), by = Math.floor((y - bo[1]) / B), bz = Math.floor((z - bo[2]) / B);
    if (bx < 0 || by < 0 || bz < 0 || bx >= bn[0] || by >= bn[1] || bz >= bn[2]) return FAR;
    const list = bins[(bz * bn[1] + by) * bn[0] + bx];
    if (!list) return FAR;
    touched.length = 0;
    for (let j = 0; j < list.length; j++) {
      const s = list[j], px = x - AX[s], py = y - AY[s], pz = z - AZ[s];
      let t = (px * DX[s] + py * DY[s] + pz * DZ[s]) / L2[s];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = px - DX[s] * t, qy = py - DY[s] * t, qz = pz - DZ[s] * t;
      const d = Math.sqrt(qx * qx + qy * qy + qz * qz) - (RA[s] + RD[s] * t), o = SI[s];
      if (d < best[o]) {
        if (best[o] === Infinity) touched.push(o);
        best[o] = d; bestK[o] = s; bestT[o] = t;
      }
    }
    if (!touched.length) return FAR;
    let d = Infinity, dmin = Infinity, own = touched[0];
    for (const o of touched) {
      const e = best[o];
      if (d === Infinity) d = e;
      else { const g = Math.max(K - Math.abs(d - e), 0) / K; d = Math.min(d, e) - g * g * K * 0.25; }
      if (e < dmin) { dmin = e; own = o; }
    }
    if (want) {
      // The nearest strand owns the wobble; colour blends across the joint.
      const s = bestK[own], t = bestT[own];
      attr[0] = strands[own].slot;
      attr[1] = ALA[s] + ALD[s] * t;
      attr[3] = FA[s] + FD[s] * t;
      axis[0] = TX[s]; axis[1] = TY[s]; axis[2] = TZ[s];
      let mw = 0, mv = 0;
      for (const o of touched) {
        const w = Math.exp(-(best[o] - dmin) / 0.03), q = bestK[o];
        mw += w; mv += w * (MXA[q] + MXD[q] * bestT[o]);
      }
      attr[2] = mv / mw;
    }
    for (const o of touched) best[o] = Infinity;
    return d;
  }
  // The grid lives in sparse blocks of eight cubed.
  const ox = lo[0], oy = lo[1], oz = lo[2];
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 2, ny = Math.ceil((hi[1] - lo[1]) / h) + 2, nz = Math.ceil((hi[2] - lo[2]) / h) + 2;
  const nbx = (nx >> 3) + 1, nby = (ny >> 3) + 1, blocks = new Map<number, Float32Array>();
  const bkey = (x: number, y: number, z: number) => ((z >> 3) * nby + (y >> 3)) * nbx + (x >> 3);
  const loc = (x: number, y: number, z: number) => ((z & 7) << 6) | ((y & 7) << 3) | (x & 7);
  const get = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return NaN;
    const b = blocks.get(bkey(x, y, z));
    return b ? b[loc(x, y, z)] : NaN;
  };
  // Blocks far from the surface are skipped or filled whole.
  const cand = new Set<number>(), S8 = 8 * h, R8 = 7 * h * 0.87 + h;
  for (let s = 0; s < n; s++) {
    const r = Math.max(RA[s], RA[s] + RD[s]) + near;
    const i0 = Math.max(0, Math.floor((Math.min(AX[s], AX[s] + DX[s]) - r - ox) / S8)), i1 = Math.min(nbx - 1, Math.floor((Math.max(AX[s], AX[s] + DX[s]) + r - ox) / S8));
    const j0 = Math.max(0, Math.floor((Math.min(AY[s], AY[s] + DY[s]) - r - oy) / S8)), j1 = Math.min(nby - 1, Math.floor((Math.max(AY[s], AY[s] + DY[s]) + r - oy) / S8));
    const k0 = Math.max(0, Math.floor((Math.min(AZ[s], AZ[s] + DZ[s]) - r - oz) / S8)), k1 = Math.floor((Math.max(AZ[s], AZ[s] + DZ[s]) + r - oz) / S8);
    for (let bz = k0; bz <= k1; bz++) for (let by = j0; by <= j1; by++) for (let bx = i0; bx <= i1; bx++) cand.add((bz * nby + by) * nbx + bx);
  }
  for (const key of cand) {
    const bx = key % nbx, by = Math.floor(key / nbx) % nby, bz = Math.floor(key / (nbx * nby));
    const dc = field(ox + (bx * 8 + 3.5) * h, oy + (by * 8 + 3.5) * h, oz + (bz * 8 + 3.5) * h, false);
    if (dc > R8) continue;
    const b = new Float32Array(512);
    if (dc < -R8) { b.fill(-band * 2); blocks.set(key, b); continue; }
    for (let l = 0; l < 512; l++) {
      const ix = bx * 8 + (l & 7), iy = by * 8 + ((l >> 3) & 7), iz = bz * 8 + (l >> 6);
      b[l] = field(ox + ix * h, oy + iy * h, oz + iz * h, false);
    }
    blocks.set(key, b);
  }
  // One vertex per cell that the surface crosses.
  const P: number[] = [], N: number[] = [], INFO: number[] = [], I: number[] = [], AXIS: number[] = [], cells = new Map<number, number>();
  const val = (x: number, y: number, z: number) => { const v = get(x, y, z); return v !== v ? band * 2 : Math.min(v, band * 2); };
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float64Array(8), eps = h * 0.5;
  function vertex(cx: number, cy: number, cz: number) {
    const key = cx + nx * (cy + ny * cz);
    let id = cells.get(key);
    if (id !== undefined) return id;
    for (let c = 0; c < 8; c++) cv[c] = val(cx + C[c][0], cy + C[c][1], cz + C[c][2]);
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of E) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t;
      m++;
    }
    if (!m) { sx = sy = sz = 0.5; m = 1; }
    const x = ox + (cx + sx / m) * h, y = oy + (cy + sy / m) * h, z = oz + (cz + sz / m) * h;
    const gx = field(x + eps, y, z) - field(x - eps, y, z), gy = field(x, y + eps, z) - field(x, y - eps, z), gz = field(x, y, z + eps) - field(x, y, z - eps);
    const gl = Math.hypot(gx, gy, gz) || 1;
    field(x, y, z, true);
    id = P.length / 3;
    P.push(x, y, z);
    N.push(gx / gl, gy / gl, gz / gl);
    INFO.push(attr[0], attr[1], attr[2], attr[3]);
    AXIS.push(axis[0], axis[1], axis[2]);
    cells.set(key, id);
    return id;
  }
  // Each crossed grid edge makes a quad from its four cells.
  const AXS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (const [key, b] of blocks) {
    const bx = (key % nbx) << 3, by = (Math.floor(key / nbx) % nby) << 3, bz = Math.floor(key / (nbx * nby)) << 3;
    for (let l = 0; l < 512; l++) {
      const v = b[l];
      if (!(v < 0)) continue;
      const ix = bx + (l & 7), iy = by + ((l >> 3) & 7), iz = bz + (l >> 6);
      for (let a = 0; a < 3; a++) for (const dir of [1, -1]) {
        const e = AXS[a], w = val(ix + e[0] * dir, iy + e[1] * dir, iz + e[2] * dir);
        if (w < 0) continue;
        const mx = dir > 0 ? ix : ix - e[0], my = dir > 0 ? iy : iy - e[1], mz = dir > 0 ? iz : iz - e[2];
        const u = AXS[(a + 1) % 3], q = AXS[(a + 2) % 3];
        const at = (du: number, dq: number) => vertex(mx - u[0] * du - q[0] * dq, my - u[1] * du - q[1] * dq, mz - u[2] * du - q[2] * dq);
        const v0 = at(0, 0), v1 = at(1, 0), v2 = at(1, 1), v3 = at(0, 1);
        I.push(v0, v1, v2, v0, v2, v3);
      }
    }
  }
  return { P, N, INFO, I, AX: AXIS };
}
