// Earth's air as numbers, after Hillaire (2020) and Bruneton (2017).
// Two tables build once at start: transmittance and multiple scatter.
// Units are km.

export const RG = 6371, RT = 6471;
// Per km, red, green, blue: Rayleigh scattering and ozone absorption.
export const RAY = [5.802e-3, 13.558e-3, 33.1e-3] as const;
export const OZONE = [0.65e-3, 1.881e-3, 0.085e-3] as const;
// Mie scattering and extinction per km, and its forward lobe.
export const MIE_S = 3.996e-3, MIE_E = 4.44e-3, MIE_G = 0.8;
// Scale heights, in km.
export const H_RAY = 8, H_MIE = 1.2;
// The ground's mean albedo sends light back into the air.
export const ALBEDO = 0.3;
// Table sizes: transmittance width and height, multiple-scatter side.
export const TW = 256, TH = 64, MS = 32;

type RGB = [number, number, number];
const HT = Math.sqrt(RT * RT - RG * RG);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// Ozone lies in a tent 30 km wide, round 25 km up.
export const ozone = (h: number) => Math.max(0, 1 - Math.abs(h - 25) / 15);

// The distance from radius r to the top of the air, at zenith cosine mu.
export const toTop = (r: number, mu: number) => Math.max(0, -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT)));

// A unit range to texel centres, and back.
export const toTex = (x: number, n: number) => 0.5 / n + x * (1 - 1 / n);
const fromTex = (u: number, n: number) => (u - 0.5 / n) / (1 - 1 / n);

// The transmittance table's coordinates for r and mu (Bruneton 2017).
// The horizon sits at u 1, so rays near it get the most texels.
export function tUV(r: number, mu: number): [number, number] {
  const rho = Math.sqrt(Math.max(0, r * r - RG * RG));
  const d = toTop(r, mu), dMin = RT - r, dMax = rho + HT;
  return [toTex((d - dMin) / (dMax - dMin), TW), toTex(rho / HT, TH)];
}
export function tRMu(u: number, v: number): [number, number] {
  const rho = HT * fromTex(v, TH), r = Math.sqrt(rho * rho + RG * RG);
  const dMin = RT - r, dMax = rho + HT, d = dMin + fromTex(u, TW) * (dMax - dMin);
  return [r, d === 0 ? 1 : clamp((HT * HT - rho * rho - d * d) / (2 * r * d), -1, 1)];
}

// Scattering and extinction per km at height h.
function medium(h: number) {
  const r = Math.exp(-h / H_RAY), m = Math.exp(-h / H_MIE), o = ozone(h);
  const sc: RGB = [RAY[0] * r + MIE_S * m, RAY[1] * r + MIE_S * m, RAY[2] * r + MIE_S * m];
  const ext: RGB = [RAY[0] * r + MIE_E * m + OZONE[0] * o, RAY[1] * r + MIE_E * m + OZONE[1] * o, RAY[2] * r + MIE_E * m + OZONE[2] * o];
  return { sc, ext };
}

// Transmittance from radius r to the top along mu, by midpoint steps.
export function transmittance(r: number, mu: number, steps = 64): RGB {
  const d = toTop(r, mu), dt = d / steps, od = [0, 0, 0];
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) * dt, h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG;
    const { ext } = medium(h);
    for (let c = 0; c < 3; c++) od[c] += ext[c] * dt;
  }
  return [Math.exp(-od[0]), Math.exp(-od[1]), Math.exp(-od[2])];
}

// RGBA rows, TW wide and TH high.
export function transmittanceTable(): Float32Array {
  const out = new Float32Array(TW * TH * 4);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const [r, mu] = tRMu((i + 0.5) / TW, (j + 0.5) / TH), T = transmittance(r, mu), k = (j * TW + i) * 4;
    out[k] = T[0]; out[k + 1] = T[1]; out[k + 2] = T[2]; out[k + 3] = 1;
  }
  return out;
}

// The table's light at r and mu; zero in Earth's shadow.
export function sampleT(table: Float32Array, r: number, mu: number): RGB {
  if (mu < -Math.sqrt(Math.max(0, 1 - (RG / r) ** 2))) return [0, 0, 0];
  const [u, v] = tUV(r, mu);
  const x = clamp(u * TW - 0.5, 0, TW - 1), y = clamp(v * TH - 0.5, 0, TH - 1);
  const x0 = Math.min(Math.floor(x), TW - 2), y0 = Math.min(Math.floor(y), TH - 2), fx = x - x0, fy = y - y0;
  const at = (i: number, j: number, c: number) => table[(j * TW + i) * 4 + c];
  const out: RGB = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    out[c] = (at(x0, y0, c) * (1 - fx) + at(x0 + 1, y0, c) * fx) * (1 - fy) + (at(x0, y0 + 1, c) * (1 - fx) + at(x0 + 1, y0 + 1, c) * fx) * fy;
  }
  return out;
}

// Hillaire's multiple-scatter table: column i is the Sun's zenith cosine, row j the height.
// Each texel sums second-order light over 64 directions, then the series 1 / (1 - f).
export function multiScatterTable(table: Float32Array): Float32Array {
  const out = new Float32Array(MS * MS * 4), N = 8, STEPS = 20, PU = 1 / (4 * Math.PI);
  for (let j = 0; j < MS; j++) for (let i = 0; i < MS; i++) {
    const muS = ((i + 0.5) / MS) * 2 - 1, r = RG + ((j + 0.5) / MS) * (RT - RG);
    const sun = [Math.sqrt(1 - muS * muS), 0, muS];
    const L2 = [0, 0, 0], f = [0, 0, 0];
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const th = 2 * Math.PI * (a + 0.5) / N, ph = Math.acos(1 - 2 * (b + 0.5) / N);
      const w = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)];
      // The ray from (0, 0, r) along w: the ground or the top.
      const bb = r * w[2], dg = bb * bb - (r * r - RG * RG);
      const tg = dg >= 0 ? -bb - Math.sqrt(dg) : -1, ground = tg > 0;
      const tMax = ground ? tg : -bb + Math.sqrt(bb * bb - (r * r - RT * RT));
      const dt = tMax / STEPS, thru = [1, 1, 1], L = [0, 0, 0], F = [0, 0, 0];
      for (let s = 0; s < STEPS; s++) {
        const t = (s + 0.5) * dt, p = [w[0] * t, w[1] * t, r + w[2] * t];
        const rp = Math.hypot(p[0], p[1], p[2]);
        const { sc, ext } = medium(rp - RG);
        const Ts = sampleT(table, rp, (p[0] * sun[0] + p[2] * sun[2]) / rp);
        for (let c = 0; c < 3; c++) {
          const step = Math.exp(-ext[c] * dt), k = (1 - step) / ext[c];
          L[c] += thru[c] * Ts[c] * sc[c] * PU * k;
          F[c] += thru[c] * sc[c] * k;
          thru[c] *= step;
        }
      }
      if (ground) {
        const n = [w[0] * tg / RG, w[1] * tg / RG, (r + w[2] * tg) / RG];
        const nl = n[0] * sun[0] + n[2] * sun[2], Tg = sampleT(table, RG, nl);
        for (let c = 0; c < 3; c++) L[c] += thru[c] * Tg[c] * Math.max(0, nl) * ALBEDO / Math.PI;
      }
      for (let c = 0; c < 3; c++) { L2[c] += L[c] / (N * N); f[c] += F[c] / (N * N); }
    }
    const k = (j * MS + i) * 4;
    for (let c = 0; c < 3; c++) out[k + c] = L2[c] / (1 - f[c]);
    out[k + 3] = 1;
  }
  return out;
}
