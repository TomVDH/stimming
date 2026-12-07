// The cosmic web's matter, grown as real structure grows.
// A random density field with a cold dark matter spectrum moves a grid of particles.
// The move is the Zel'dovich step: each particle slides along the field's pull.
// Particles meet in sheets, threads and knots, with lace at every scale.
// Particles in the voids drop out, so the voids stay dark.
// The tile repeats, so the web fills all space with no seam.

// The result: n particles, sorted by sub-box, in random order inside each.
// pos: x, y, z in Mpc on the tile, 0 to L, and the density over the mean.
// start: each sub-box's first particle; S sub-boxes along the tile.
export type Field = { n: number; pos: Float32Array; start: Uint32Array; S: number };

// The whole bake lives in one function, so a worker can run its source.
// It names nothing outside itself.
function job() {
  // Grid cells along the tile, for the field.
  const N = 128;
  // Particles start on a jittered grid, this many along the tile.
  const M = 200;
  // The growth: the field's rms density contrast at the grid scale.
  const GROW = 1.6;
  // The spectrum's shape parameter, in 1 / Mpc.
  const GAMMA = 0.21;
  // Cells along the tile, for the density each particle reads.
  const G = 192;

  function rng(seed: number) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // One in-place radix-2 FFT along a line.
  function fft(re: Float64Array, im: Float64Array, n: number, inv: boolean) {
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const u = i + k, v = u + len / 2;
          const tr = re[v] * cr - im[v] * ci, ti = re[v] * ci + im[v] * cr;
          re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
          const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }

  // A 3D FFT, one axis at a time; it yields between slabs of lines.
  function* fft3(R: Float32Array, I: Float32Array, n: number, inv: boolean) {
    const lr = new Float64Array(n), li = new Float64Array(n);
    for (const s of [1, n, n * n]) {
      const o1 = s === 1 ? n : 1, o2 = s === n * n ? n : n * n;
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const base = a * o1 + b * o2;
          for (let c = 0; c < n; c++) { lr[c] = R[base + c * s]; li[c] = I[base + c * s]; }
          fft(lr, li, n, inv);
          for (let c = 0; c < n; c++) { R[base + c * s] = lr[c]; I[base + c * s] = li[c]; }
        }
        yield;
      }
    }
    if (inv) { const k = 1 / (n * n * n); for (let i = 0; i < R.length; i++) { R[i] *= k; I[i] *= k; } }
  }

  // Trilinear and periodic: a grid's value at u, in tile units.
  function at(g: Float32Array, n: number, x: number, y: number, z: number) {
    const u = x * n - 0.5, v = y * n - 0.5, w = z * n - 0.5;
    const ix = Math.floor(u), iy = Math.floor(v), iz = Math.floor(w), fx = u - ix, fy = v - iy, fz = w - iz;
    const m = (a: number) => ((a % n) + n) % n;
    const x0 = m(ix), x1 = m(ix + 1), y0 = m(iy) * n, y1 = m(iy + 1) * n, z0 = m(iz) * n * n, z1 = m(iz + 1) * n * n;
    const a0 = g[z0 + y0 + x0] + (g[z0 + y0 + x1] - g[z0 + y0 + x0]) * fx, a1 = g[z0 + y1 + x0] + (g[z0 + y1 + x1] - g[z0 + y1 + x0]) * fx;
    const b0 = g[z1 + y0 + x0] + (g[z1 + y0 + x1] - g[z1 + y0 + x0]) * fx, b1 = g[z1 + y1 + x0] + (g[z1 + y1 + x1] - g[z1 + y1 + x0]) * fx;
    const a = a0 + (a1 - a0) * fy, b = b0 + (b1 - b0) * fy;
    return a + (b - a) * fz;
  }

  // L: the tile in Mpc. want: the particles to keep. S: sub-boxes along the tile.
  function* growField(L: number, want: number, seed: number, S: number): Generator<void, Field> {
    const rand = rng(seed), n3 = N * N * N;
    // White noise, then its spectrum.
    const R = new Float32Array(n3), I = new Float32Array(n3);
    for (let i = 0; i < n3; i++) {
      R[i] = Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());
      if ((i & 0x3ffff) === 0) yield;
    }
    yield* fft3(R, I, N, false);
    const kf = 2 * Math.PI / L, fq = (m: number) => (m <= N / 2 ? m : m - N);
    // The density's spectrum: CDM in the BBKS form, cut at the Nyquist planes.
    let s2 = 0;
    for (let z = 0; z < N; z++, yield) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = z * N * N + y * N + x, mx = fq(x), my = fq(y), mz = fq(z);
      const k = kf * Math.hypot(mx, my, mz);
      if (k === 0 || Math.abs(mx) === N / 2 || Math.abs(my) === N / 2 || Math.abs(mz) === N / 2) { R[i] = I[i] = 0; continue; }
      const q = k / GAMMA;
      const T = Math.log(1 + 2.34 * q) / (2.34 * q) * Math.pow(1 + 3.89 * q + (16.1 * q) ** 2 + (5.46 * q) ** 3 + (6.71 * q) ** 4, -0.25);
      const a = Math.sqrt(k) * T;
      R[i] *= a; I[i] *= a;
      s2 += R[i] * R[i] + I[i] * I[i];
    }
    // Parseval gives the rms contrast; the growth scales the move to GROW.
    const grow = GROW / (Math.sqrt(s2) / n3);
    yield;
    // The move along each axis: i k / k^2 times the density.
    const psi: Float32Array[] = [];
    for (let c = 0; c < 3; c++) {
      const pr = new Float32Array(n3), pi = new Float32Array(n3);
      for (let z = 0; z < N; z++, yield) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = z * N * N + y * N + x, m = c === 0 ? fq(x) : c === 1 ? fq(y) : fq(z);
        const k2 = (fq(x) ** 2 + fq(y) ** 2 + fq(z) ** 2) * kf * kf;
        if (k2 === 0) continue;
        const kc = m * kf / k2 * grow;
        pr[i] = -kc * I[i]; pi[i] = kc * R[i];
      }
      yield;
      yield* fft3(pr, pi, N, true);
      psi.push(pr);
    }
    // Two passes over the same jittered grid: the first counts density, the second keeps.
    const cell = 1 / M, rho = new Float32Array(G * G * G), seed2 = seed ^ 0x5bd1e995;
    const wrap = (v: number) => v - Math.floor(v);
    const gi = (x: number, y: number, z: number) => (Math.min(G - 1, Math.floor(z * G)) * G + Math.min(G - 1, Math.floor(y * G))) * G + Math.min(G - 1, Math.floor(x * G));
    const p = [0, 0, 0];
    const walk = function* (r: () => number, each: (x: number, y: number, z: number) => void) {
      for (let z = 0; z < M; z++) {
        for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
          const qx = (x + r()) * cell, qy = (y + r()) * cell, qz = (z + r()) * cell;
          p[0] = wrap(qx + at(psi[0], N, qx, qy, qz) / L);
          p[1] = wrap(qy + at(psi[1], N, qx, qy, qz) / L);
          p[2] = wrap(qz + at(psi[2], N, qx, qy, qz) / L);
          each(p[0], p[1], p[2]);
        }
        yield;
      }
    };
    yield* walk(rng(seed2), (x, y, z) => { rho[gi(x, y, z)] += 1; });
    const mean = M ** 3 / rho.length;
    // A 1-2-1 blur along each axis smooths the counts; the tile wraps.
    const tmp = new Float32Array(rho.length);
    const blur = function* (f: Float32Array) {
      for (const st of [1, G, G * G, 1, G, G * G]) {
        const o1 = st === 1 ? G : 1, o2 = st === G * G ? G : G * G;
        for (let u = 0; u < G; u++, yield) for (let v = 0; v < G; v++) {
          const base = u * o1 + v * o2;
          for (let c = 0; c < G; c++) tmp[base + c * st] = 0.25 * f[base + ((c + G - 1) % G) * st] + 0.5 * f[base + c * st] + 0.25 * f[base + ((c + 1) % G) * st];
        }
        f.set(tmp);
      }
    };
    yield* blur(rho);
    // The densest spot sits at the tile's middle, so the long lens frames a rich cluster.
    let best = 0;
    for (let i = 0; i < rho.length; i++) if (rho[i] > rho[best]) best = i;
    const o = [(best % G + 0.5) / G - 0.5, (Math.floor(best / G) % G + 0.5) / G - 0.5, (Math.floor(best / G / G) + 0.5) / G - 0.5];
    // A particle stays by its density; the cut K gives about the count wanted.
    const kept = (K: number) => { let s = 0; for (let i = 0; i < rho.length; i++) if (rho[i]) s += rho[i] * Math.min(1, (rho[i] / mean / K) ** 1.5); return s; };
    let k0 = 0.1, k1 = 1000;
    for (let j = 0; j < 30; j++, yield) { const km = Math.sqrt(k0 * k1); if (kept(km) > want) k0 = km; else k1 = km; }
    const K = k1;
    yield;
    const raw = new Float32Array(want * 4);
    let n = 0;
    const keep = rng(seed + 1);
    yield* walk(rng(seed2), (x, y, z) => {
      const d = rho[gi(x, y, z)] / mean;
      if (n >= want || keep() >= Math.min(1, (d / K) ** 1.5)) return;
      raw[n * 4] = wrap(x - o[0]) * L; raw[n * 4 + 1] = wrap(y - o[1]) * L; raw[n * 4 + 2] = wrap(z - o[2]) * L; raw[n * 4 + 3] = d;
      n++;
    });
    // Shuffle, then sort by sub-box: each sub-box holds a random order.
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(keep() * (i + 1));
      for (let c = 0; c < 4; c++) { const t = raw[i * 4 + c]; raw[i * 4 + c] = raw[j * 4 + c]; raw[j * 4 + c] = t; }
      if ((i & 0x3ffff) === 0) yield;
    }
    yield;
    const sb = (i: number) => {
      const f = (v: number) => Math.min(S - 1, Math.floor(v / L * S));
      return (f(raw[i * 4 + 2]) * S + f(raw[i * 4 + 1])) * S + f(raw[i * 4]);
    };
    const start = new Uint32Array(S * S * S + 1);
    for (let i = 0; i < n; i++) start[sb(i) + 1]++;
    for (let b = 0; b < S * S * S; b++) start[b + 1] += start[b];
    const fill = start.slice(0, S * S * S), pos = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const j = fill[sb(i)]++; pos.set(raw.subarray(i * 4, i * 4 + 4), j * 4); }
    return { n, pos, start, S };
  }

  // In a worker, a message starts the bake and the result goes back.
  const g = globalThis as unknown as { document?: unknown; onmessage: unknown; postMessage: (m: unknown, t: unknown[]) => void };
  if (!g.document) {
    g.onmessage = (e: { data: [number, number, number, number] }) => {
      const it = growField(...e.data);
      let r = it.next();
      while (!r.done) r = it.next();
      g.postMessage(r.value, [r.value.pos.buffer, r.value.start.buffer]);
    };
  }
  return { rng, growField };
}

export const { rng, growField } = job();

// Bakes in a worker, so the frame keeps its pace; else on this thread.
export function bakeField(L: number, want: number, seed: number, S: number, done: (f: Field) => void) {
  try {
    const url = URL.createObjectURL(new Blob([`(${job.toString()})()`], { type: 'text/javascript' }));
    const w = new Worker(url);
    w.onmessage = (e) => { done(e.data as Field); w.terminate(); URL.revokeObjectURL(url); };
    w.postMessage([L, want, seed, S]);
  } catch {
    const it = growField(L, want, seed, S);
    const step = () => {
      const t0 = performance.now();
      let r = it.next();
      while (!r.done && performance.now() - t0 < 8) r = it.next();
      if (r.done) done(r.value);
      else setTimeout(step, 0);
    };
    step();
  }
}
