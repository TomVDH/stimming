// Pure mesh primitives: {pos, nrm, idx}, centred on their bounding box.
// Bevel normals blend from face to face, so edges catch light like toys.

export interface Mesh { pos: Float32Array; nrm: Float32Array; idx: Uint32Array }

function mesh() {
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [];
  const vert = (p: readonly number[], n: number[]) => {
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    pos.push(p[0], p[1], p[2]);
    nrm.push(n[0] / l, n[1] / l, n[2] / l);
    return pos.length / 3 - 1;
  };
  // Adds a triangle wound so its face points along `out`.
  const tri = (a: number, b: number, c: number, out: number[]) => {
    const P = (i: number) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const [p0, p1, p2] = [P(a), P(b), P(c)];
    const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0) idx.push(a, b, c);
    else idx.push(a, c, b);
  };
  const done = (): Mesh => ({ pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), idx: Uint32Array.from(idx) });
  return { vert, tri, done };
}

export function chamferBox(w: number, h: number, d: number, b = 0.12) {
  const m = mesh();
  const H = [w / 2, h / 2, d / 2];
  const bb = Math.min(b, H[0] * 0.45, H[1] * 0.45, H[2] * 0.45);
  const I = H.map((v) => v - bb);
  const unit = (axis: number, s: number) => { const n = [0, 0, 0]; n[axis] = s; return n; };
  // Point on face (axis, s) at in-face coordinates for the other two axes.
  const onFace = (axis: number, s: number, o: number[]) => { const p = [...o]; p[axis] = s * H[axis]; return p; };
  for (let axis = 0; axis < 3; axis++) {
    for (const s of [1, -1]) {
      const a1 = (axis + 1) % 3, a2 = (axis + 2) % 3, n = unit(axis, s);
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const o = [0, 0, 0]; o[a1] = u * I[a1]; o[a2] = v * I[a2]; return m.vert(onFace(axis, s, o), n); });
      m.tri(c[0], c[1], c[2], n);
      m.tri(c[0], c[2], c[3], n);
    }
  }
  // Edges: a quad joins the borders of two neighbouring faces.
  for (let a = 0; a < 3; a++) {
    for (let bAx = a + 1; bAx < 3; bAx++) {
      const c = 3 - a - bAx;
      for (const sa of [1, -1]) {
        for (const sb of [1, -1]) {
          const na = unit(a, sa), nb = unit(bAx, sb), out = [na[0] + nb[0], na[1] + nb[1], na[2] + nb[2]];
          const pts = [];
          for (const sc of [-1, 1]) {
            const pa = [0, 0, 0]; pa[a] = sa * H[a]; pa[bAx] = sb * I[bAx]; pa[c] = sc * I[c];
            const pb = [0, 0, 0]; pb[a] = sa * I[a]; pb[bAx] = sb * H[bAx]; pb[c] = sc * I[c];
            pts.push(m.vert(pa, na), m.vert(pb, nb));
          }
          m.tri(pts[0], pts[1], pts[3], out);
          m.tri(pts[0], pts[3], pts[2], out);
        }
      }
    }
  }
  // Corners: one triangle touches three faces.
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      for (const sz of [1, -1]) {
        const s = [sx, sy, sz];
        const v = [0, 1, 2].map((axis) => { const p = [s[0] * I[0], s[1] * I[1], s[2] * I[2]]; p[axis] = s[axis] * H[axis]; return m.vert(p, unit(axis, s[axis])); });
        m.tri(v[0], v[1], v[2], s);
      }
    }
  }
  return m.done();
}

// Right-triangle prism: tall side at -x, sloping down to +x; extruded along z.
export function wedge(W: number, h: number, D: number) {
  const m = mesh();
  const x0 = -W / 2, x1 = W / 2, y0 = -h / 2, y1 = h / 2, z0 = -D / 2, z1 = D / 2;
  const slope = [h, W, 0];
  const quad = (a: number[], b: number[], c: number[], e: number[], n: number[]) => { const q = [a, b, c, e].map((p) => m.vert(p, n)); m.tri(q[0], q[1], q[2], n); m.tri(q[0], q[2], q[3], n); };
  quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]);
  quad([x0, y1, z0], [x1, y0, z0], [x1, y0, z1], [x0, y1, z1], slope);
  for (const [z, s] of [[z0, -1], [z1, 1]]) {
    const n = [0, 0, s];
    const t = [[x0, y0, z], [x1, y0, z], [x0, y1, z]].map((p) => m.vert(p, n));
    m.tri(t[0], t[1], t[2], n);
  }
  return m.done();
}

// Revolves a profile of [radius, y] pairs around the y axis; recentres on y.
export function lathe(profile: [number, number][], seg = 12) {
  const m = mesh();
  const ys = profile.map((p) => p[1]);
  const mid = (Math.min(...ys) + Math.max(...ys)) / 2;
  const rings = [];
  for (let i = 0; i < profile.length; i++) {
    const [r, y] = profile[i];
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)];
    // The normal is perpendicular to the profile tangent.
    const tr = b[0] - a[0], ty = b[1] - a[1];
    const ring = [];
    for (let k = 0; k < seg; k++) {
      const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      ring.push(m.vert([r * c, y - mid, r * s], [ty * c, -tr, ty * s]));
    }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = rings[i][k], b = rings[i][(k + 1) % seg], c = rings[i + 1][(k + 1) % seg], e = rings[i + 1][k];
      const t = ((k + 0.5) / seg) * Math.PI * 2, out = [Math.cos(t), 0, Math.sin(t)];
      if (profile[i][0] > 1e-6 || profile[i + 1][0] > 1e-6) { m.tri(a, b, c, out); m.tri(a, c, e, out); }
    }
  }
  return m.done();
}

function capped(r0: number, r1: number, h: number, seg: number) {
  const m = mesh();
  const tr = r1 - r0;
  const ring = (r: number, y: number) => Array.from({ length: seg }, (_, k) => {
    const t = (k / seg) * Math.PI * 2;
    return [r * Math.cos(t), y, r * Math.sin(t)];
  });
  const lo = ring(r0, -h / 2), hi = ring(r1, h / 2);
  for (let k = 0; k < seg; k++) {
    const t = ((k + 0.5) / seg) * Math.PI * 2;
    const out = [h * Math.cos(t), -tr, h * Math.sin(t)];
    const k1 = (k + 1) % seg;
    // Side normals vary per vertex, so the side shades smooth.
    const nk = (j: number) => { const a = (j / seg) * Math.PI * 2; return [h * Math.cos(a), -tr, h * Math.sin(a)]; };
    const a = m.vert(lo[k], nk(k)), b = m.vert(lo[k1], nk(k1)), c = m.vert(hi[k1], nk(k1)), e = m.vert(hi[k], nk(k));
    if (r1 > 1e-6) { m.tri(a, b, c, out); m.tri(a, c, e, out); } else m.tri(a, b, c, out);
  }
  // Each cap is a fan around its centre.
  for (const [r, y, s] of [[r0, -h / 2, -1], [r1, h / 2, 1]]) {
    if (r <= 1e-6) continue;
    const up = [0, s, 0];
    const centre = m.vert([0, y, 0], up);
    const rim = ring(r, y).map((p) => m.vert(p, up));
    for (let k = 0; k < seg; k++) m.tri(centre, rim[k], rim[(k + 1) % seg], up);
  }
  return m.done();
}

export const cylinder = (r: number, h: number, seg = 12) => capped(r, r, h, seg);
export const cone = (r: number, h: number, seg = 12) => capped(r, 0, h, seg);
