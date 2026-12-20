// The soup's flow: stable fluids, 128 x 128 on the CPU, over the soup disc.
// Soup units put the soup's radius at 1; the grid spans FE either side.
// The wall is solid. The same maths as index.html.

export const FN = 128, FE = 1.04;
const FC = 2 * FE / FN, FA = FN * FN;
const cx = (i: number) => -FE + (i + 0.5) * FC;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function createFluid() {
  const fu = new Float32Array(FA), fv = new Float32Array(FA), fu0 = new Float32Array(FA), fv0 = new Float32Array(FA);
  const fp = new Float32Array(FA), fdiv = new Float32Array(FA), fcurl = new Float32Array(FA);
  const fluid = new Uint8Array(FA), edge = new Uint8Array(FA);
  for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) fluid[j * FN + i] = Math.hypot(cx(i), cx(j)) < 1 ? 1 : 0;
  for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) {
    const k = j * FN + i;
    edge[k] = fluid[k] && (!fluid[k - 1] || !fluid[k + 1] || !fluid[k - FN] || !fluid[k + FN]) ? 1 : 0;
  }
  // Bilinear sample of a grid at soup point (x, z).
  const sampleF = (a: Float32Array, x: number, z: number) => {
    const gx = (x + FE) / FC - 0.5, gz = (z + FE) / FC - 0.5;
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
    if (i < 0 || j < 0 || i >= FN - 1 || j >= FN - 1) return 0;
    const k = j * FN + i;
    return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fz) + (a[k + FN] * (1 - fx) + a[k + FN + 1] * fx) * fz;
  };

  // Removes the divergence: Gauss-Seidel with over-relaxation; the wall reflects.
  const project = (iters: number) => {
    const h = FC;
    for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) {
      const k = j * FN + i;
      if (!fluid[k]) continue;
      fdiv[k] = -0.5 * h * ((fluid[k + 1] ? fu[k + 1] : 0) - (fluid[k - 1] ? fu[k - 1] : 0) + (fluid[k + FN] ? fv[k + FN] : 0) - (fluid[k - FN] ? fv[k - FN] : 0));
    }
    for (let it = 0; it < iters; it++) {
      for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) {
        const k = j * FN + i;
        if (!fluid[k]) continue;
        let s = 0, c = 0;
        if (fluid[k - 1]) { s += fp[k - 1]; c++; }
        if (fluid[k + 1]) { s += fp[k + 1]; c++; }
        if (fluid[k - FN]) { s += fp[k - FN]; c++; }
        if (fluid[k + FN]) { s += fp[k + FN]; c++; }
        if (c) fp[k] += 1.7 * ((fdiv[k] + s) / c - fp[k]);
      }
    }
    for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) {
      const k = j * FN + i;
      if (!fluid[k]) continue;
      const p0 = fp[k];
      fu[k] -= 0.5 * ((fluid[k + 1] ? fp[k + 1] : p0) - (fluid[k - 1] ? fp[k - 1] : p0)) / h;
      fv[k] -= 0.5 * ((fluid[k + FN] ? fp[k + FN] : p0) - (fluid[k - FN] ? fp[k - FN] : p0)) / h;
    }
  };

  const F = {
    fu, fv,
    // 1 where the grid lies inside the soup.
    mask: fluid,
    // The pot's spin, angular momentum over inertia; and the mean squared speed.
    omega: 0, energy: 0,
    // thick: 0 for broth, 1 for stew.
    step(dt: number, thick: number, drag = 0) {
      // Vorticity confinement keeps thin broth swirly; stew stays smooth.
      const eps = 0.9 * (1 - 0.8 * thick);
      for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) {
        const k = j * FN + i;
        fcurl[k] = fluid[k] ? ((fv[k + 1] - fv[k - 1]) - (fu[k + FN] - fu[k - FN])) / (2 * FC) : 0;
      }
      for (let j = 2; j < FN - 2; j++) for (let i = 2; i < FN - 2; i++) {
        const k = j * FN + i;
        if (!fluid[k] || edge[k]) continue;
        const gx = (Math.abs(fcurl[k + 1]) - Math.abs(fcurl[k - 1])) / (2 * FC), gz = (Math.abs(fcurl[k + FN]) - Math.abs(fcurl[k - FN])) / (2 * FC);
        const l = Math.hypot(gx, gz) + 1e-5, w = fcurl[k];
        fu[k] += eps * FC * (gz / l) * w * dt;
        fv[k] -= eps * FC * (gx / l) * w * dt;
      }
      // Advect the velocity by itself, midpoint rule.
      fu0.set(fu); fv0.set(fv);
      for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
        const k = j * FN + i;
        if (!fluid[k]) { fu[k] = fv[k] = 0; continue; }
        const x = cx(i), z = cx(j);
        const mx = x - 0.5 * dt * fu0[k], mz = z - 0.5 * dt * fv0[k];
        const sx = x - dt * sampleF(fu0, mx, mz), sz = z - dt * sampleF(fv0, mx, mz);
        fu[k] = sampleF(fu0, sx, sz);
        fv[k] = sampleF(fv0, sx, sz);
      }
      // Thick soup slows faster; the iron drags at the edge.
      const damp = Math.exp(-dt * (0.07 + 0.55 * thick + drag)), dampEdge = Math.exp(-dt * (0.6 + 1.2 * thick + drag));
      for (let k = 0; k < FA; k++) { const d = edge[k] ? dampEdge : damp; fu[k] *= d; fv[k] *= d; }
      // The pressure warm-starts from the last step, so 18 sweeps hold at 128².
      project(18);
      let L = 0, I = 0, E = 0, n = 0;
      for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
        const k = j * FN + i;
        if (!fluid[k]) continue;
        const x = cx(i), z = cx(j);
        L += z * fu[k] - x * fv[k];
        I += x * x + z * z;
        E += fu[k] * fu[k] + fv[k] * fv[k];
        n++;
      }
      F.omega = L / I;
      F.energy = E / n;
    },
    // A plume drives two opposite rolls. The outer flow returns inward.
    roll(x: number, z: number, angle: number, impulse: number) {
      const R = 0.46, u = Math.cos(angle), v = Math.sin(angle);
      const i0 = Math.max(0, Math.floor((x - R + FE) / FC)), i1 = Math.min(FN, Math.ceil((x + R + FE) / FC));
      const j0 = Math.max(0, Math.floor((z - R + FE) / FC)), j1 = Math.min(FN, Math.ceil((z + R + FE) / FC));
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
        const k = j * FN + i;
        const dx = (cx(i) - x) / R, dz = (cx(j) - z) / R;
        const q = 1 - dx * dx - dz * dz;
        if (q <= 0 || !fluid[k]) continue;
        // Curl of lateral distance times q³ survives pressure projection.
        const cross = 6 * (u * dz - v * dx), a = impulse * q * q;
        fu[k] += a * (u * q - dz * cross);
        fv[k] += a * (v * q + dx * cross);
      }
    },
    // The spoon drags nearby soup toward its own speed; thick soup resists more.
    stir(ax: number, az: number, bx: number, bz: number, vx: number, vz: number, dt: number, thick: number) {
      const R = 0.13 + 0.07 * thick, K = 10 / (1 + 2 * thick);
      const i0 = Math.max(1, Math.floor((Math.min(ax, bx) - 2 * R + FE) / FC)), i1 = Math.min(FN - 2, Math.ceil((Math.max(ax, bx) + 2 * R + FE) / FC));
      const j0 = Math.max(1, Math.floor((Math.min(az, bz) - 2 * R + FE) / FC)), j1 = Math.min(FN - 2, Math.ceil((Math.max(az, bz) + 2 * R + FE) / FC));
      const abx = bx - ax, abz = bz - az, ab2 = Math.max(abx * abx + abz * abz, 1e-8);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * FN + i;
        if (!fluid[k]) continue;
        const x = cx(i), z = cx(j);
        const t = clamp01(((x - ax) * abx + (z - az) * abz) / ab2);
        const dx = x - ax - abx * t, dz = z - az - abz * t;
        const a = 1 - Math.exp(-dt * K * Math.exp(-(dx * dx + dz * dz) / (R * R)));
        fu[k] += (vx - fu[k]) * a;
        fv[k] += (vz - fv[k]) * a;
      }
    },
    // Transfer the ladle's turn to the core. The wall stays still.
    wind(dt: number, depth: number, torque: number) {
      const turn = Math.max(-1, Math.min(1, torque)) * depth * dt * 11;
      if (!turn) return;
      for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
        const x = cx(i), z = cx(j), r2 = x * x + z * z;
        if (r2 > 1) continue;
        const k = j * FN + i, impulse = turn * (1 - r2) / (1 + 12 * r2);
        fu[k] += z * impulse;
        fv[k] -= x * impulse;
      }
    },
    // Spin about the vertical axis at a soup point: half the curl, with omega's sign.
    spinAt(x: number, z: number) {
      const e = FC;
      return 0.5 * ((sampleF(fu, x, z + e) - sampleF(fu, x, z - e)) - (sampleF(fv, x + e, z) - sampleF(fv, x - e, z))) / (2 * e);
    },
    sample: (x: number, z: number): [number, number] => [sampleF(fu, x, z), sampleF(fv, x, z)],
    // The drain's whirl: a rigid turn at rate k.
    spinUp(k: number) {
      for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
        const q = j * FN + i;
        if (fluid[q]) { fu[q] += cx(j) * k; fv[q] -= cx(i) * k; }
      }
    },
    clear() { fu.fill(0); fv.fill(0); fp.fill(0); F.omega = F.energy = 0; },
  };
  return F;
}
export type Fluid = ReturnType<typeof createFluid>;
