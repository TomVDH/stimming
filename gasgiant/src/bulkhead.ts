// Ten-centimetre patches surround the observer, including the unseen aft wall.
// Each channel stores a separate source's indirect irradiance.
export const NX = 14, NY = 10, NZ = 8;
export const GI_W = 2 * NZ, GI_H = NY * 2 + NZ * 2;

export function cabinTransfer() {
  const hull: { x: number; y: number; z: number; nx: number; ny: number; nz: number;
    cell: number; albedo: number; source: number }[] = [];
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const x = i - 6.5, y = j - 4.5;
      // Low delta, in patch units: clipped shoulders and a shallow keel.
      const port = Math.abs(x) < 4.1 && Math.abs(y) < 2.13 && Math.abs(x)+y < 5.41
        && -y + 0.468 * (Math.abs(x)-0.66) < 2.13;
      hull.push({ x, y, z: 0, nx: 0, ny: 0, nz: 1, cell: j * GI_W + i,
        albedo: port ? 0.04 : 0.24, source: port ? (x < 0 ? 0 : 1) : -1 });
      // Each half of the aft slit lights the cabin independently.
      const slit = j === 6 && Math.abs(x) < 3;
      hull.push({ x, y, z: NZ, nx: 0, ny: 0, nz: -1, cell: -1, albedo: 0.43,
        source: slit ? (x < 0 ? 2 : 3) : -1 });
    }
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < NZ; k++) {
      for (let j = 0; j < NY; j++) {
        hull.push({ x: 7 * s, y: j - 4.5, z: k + 0.5, nx: -s, ny: 0, nz: 0,
          cell: (j + NY) * GI_W + k + (s > 0 ? 0 : NZ), albedo: 0.32, source: -1 });
      }
      for (let i = 0; i < NX; i++) {
        hull.push({ x: i - 6.5, y: 5 * s, z: k + 0.5, nx: 0, ny: -s, nz: 0,
          cell: (2 * NY + k + (s > 0 ? 0 : NZ)) * GI_W + i,
          albedo: s > 0 ? 0.48 : 0.18, source: -1 });
      }
    }
  }
  const count = hull.length;
  const weights = new Float32Array(count * count);
  // Reciprocal form factors for equal areas in a convex enclosure.
  for (let i = 0; i < count; i++) {
    const a = hull[i];
    for (let j = 0; j < i; j++) {
      const b = hull[j];
      const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
      const d2 = x*x + y*y + z*z;
      const ca = a.nx*x + a.ny*y + a.nz*z, cb = -b.nx*x - b.ny*y - b.nz*z;
      weights[i * count + j] = weights[j * count + i] = ca * cb / (Math.PI * d2 * (d2 + 0.32));
    }
  }
  let flux = new Float32Array(count * 4), next = new Float32Array(count * 4);
  const sum = new Float32Array(count * 4);
  hull.forEach(({ source }, i) => { if (source >= 0) flux[4*i + source] = 1; });
  for (let bounce = 0; bounce <= 4; bounce++) {
    next.fill(0);
    for (let i = 0; i < count; i++) {
      const at = i * 4;
      for (let j = 0; j < count; j++) {
        const w = weights[i * count + j];
        if (!w) continue;
        for (let c = 0; c < 4; c++) next[at+c] += w * flux[4*j+c];
      }
      for (let c = at; c < at + 4; c++) {
        if (bounce) sum[c] += next[c];
        next[c] *= hull[i].albedo;
      }
    }
    [flux, next] = [next, flux];
  }
  const pixels = new Uint8Array(GI_W * GI_H * 4);
  hull.forEach(({ cell }, i) => {
    if (cell < 0) return;
    const offset = 4 * cell;
    for (let c = 0; c < 4; c++) pixels[offset+c] = Math.min(255, Math.round(1020 * Math.sqrt(sum[4*i+c])));
  });
  return pixels;
}
