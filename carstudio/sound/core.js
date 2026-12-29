// Shared by the page and the build script.
function rand(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// The gearbox case and the floor: many short ringing modes, weaker towards the top.
function bodyIR(sr) {
  const r = rand(41), n = Math.round(sr * 0.12), y = new Float32Array(n);
  for (let m = 0; m < 60; m++) { const f = 180 * Math.pow(15, (m + r()) / 60), a = (0.35 + r()) * (f < 800 ? 1 : Math.pow(800 / f, 1.7)) * (r() < 0.5 ? -1 : 1), d = 0.006 + 0.02 * r() * Math.min(1, 500 / f + 0.3), p = 6.283 * r(); for (let i = 0; i < n; i++) y[i] += a * Math.exp(-i / (sr * d)) * Math.sin((6.28318 * f * i) / sr + p) * Math.min(1, i / 20); }
  let e = 0; for (const v of y) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) y[i] *= e; return y;
}
// First gear: every tooth differs a little, so the tone is grainy and never pure.
// road: engine speed that matches the road speed, 2000 a second. gear: 0 is first.
// shake: how much the firing pulses of the engine press and release the teeth.
function whine(road, gear, sr, N, teeth, rough, rpm, shake) {
  const r = rand(7), A = 12, B = 39, ta = Float32Array.from({ length: A }, () => r() * 2 - 1), tb = Float32Array.from({ length: B }, () => r() * 2 - 1), y = new Float32Array(N);
  const at = (t, x) => { const L = t.length, i = Math.floor(x), f = x - i, h = f * f * (3 - 2 * f); return t[((i % L) + L) % L] * (1 - h) + t[(((i + 1) % L) + L) % L] * h; };
  const c = (s) => 1 - Math.exp(-1 / (sr * s)), sm = c(0.015), sT = c(0.1), sG = c(0.05), sN = c(1 / (6.283 * 45)), sW = c(1 / (6.283 * 9)); const T = new Float32Array(rpm.length); { let a = 0, b = 0, q = 0; for (let i = 1; i < T.length; i++) { const d = rpm[i] - rpm[i - 1]; a += 0.02 * (d - a); b = d - a; q += 0.004 * (b * b - q); T[i] = b / Math.sqrt(q + 0.02); } }
  let R = 0, slow = 0, prev = 0, tq = 0, on = 0, m = 0, n1 = 0, n2 = 0, wob = 0;
  for (let k = 0; k < N; k++) {
    const u = Math.min(road.length - 1.001, (k / sr) * 2000), i = Math.floor(u), v = road[i] + (road[i + 1] - road[i]) * (u - i);
    const F = T[i] + (T[i + 1] - T[i]) * (u - i), push = Math.max(0, 1 + shake * 0.75 * F); R += sm * (v - R); slow += sT * (v - slow); tq += sT * ((slow - prev) * sr * 0.0525 - tq); prev = slow; on += sG * ((gear[i] === 0 ? 1 : 0) - on);
    m += (teeth * (R + shake * 0.25 * (rpm[i] - road[i]) * on)) / 60 / sr; const w = r() * 2 - 1; n1 += sN * (w - n1); n2 += sN * (n1 - n2); wob += sW * (w - wob);
    const e = rough * (0.9 * at(ta, m) + 0.7 * at(tb, m) + 16 * n2), p = 6.28318 * m + rough * (0.55 * at(tb, m + 5.3) + 0.4 * at(ta, m + 2.1) + 9 * wob);
    const load = tq > 0 ? 0.35 + 0.65 * Math.min(1, tq / 45) : 0.35 + 0.3 * Math.min(1, -tq / 30);
    y[k] = push * on * load * Math.pow(Math.max(0, R) / 3000, 1.1) * (1 + 0.8 * e) * (Math.sin(p) + 0.22 * Math.sin(2 * p + 0.6) + rough * 0.5 * w);
  }
  return y;
}

// Ringing metal: short modes between two frequencies. The engine block is low and dull, the valve cover high and thin.
function metalIR(sr, f0, f1, count, d0, d1, seed) {
  const r = rand(seed), n = Math.round(sr * 0.05), y = new Float32Array(n);
  for (let m = 0; m < count; m++) { const f = f0 * Math.pow(f1 / f0, (m + r()) / count), a = 0.3 + r(), d = d0 + (d1 - d0) * r(), p = 6.283 * r(); for (let i = 0; i < n; i++) y[i] += a * Math.exp(-i / (sr * d)) * Math.sin((6.28318 * f * i) / sr + p); }
  let e = 0; for (const v of y) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) y[i] *= e; return y;
}
// A small car cabin, one ear at a time: the direct sound, reflections from glass and trim, and a short soft tail.
// az: where the source sits, -1 left to 1 right. far: 0 near, 1 behind the seats.
function cabinIR(sr, ear, az, far, seed) {
  const r = rand(seed), r2 = rand(seed * 7 + ear), n = Math.round(sr * 0.16), y = new Float32Array(n), side = ear ? 1 : -1;
  const put = (t, a) => { const x = t * sr, i = Math.floor(x), f = x - i; if (i + 1 < n) { y[i] += a * (1 - f); y[i + 1] += a * f; } };
  put(0.001 - side * az * 0.0003, 1 + side * az * 0.35);
  for (let k = 0; k < 16; k++) { const t = 0.0015 + 0.013 * Math.pow(r(), 1.3), p = r() * 2 - 1, g = (0.2 + 0.12 * far) * (0.4 + r()) * Math.exp(-t / 0.007) * (r() < 0.3 ? -1 : 1); put(t - side * p * 0.0004, g * (1 + side * p * 0.5)); }
  let l = 0, h = 0; for (let i = Math.round(sr * 0.004); i < n; i++) { const t = i / sr; l += 0.22 * (r2() * 2 - 1 - l); h += 0.02 * (l - h); y[i] += (l - h) * 0.14 * (1 + far) * Math.exp(-t / 0.022); }
  let e = 0; for (const v of y) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) y[i] *= e * Math.min(1, (n - i) / 400); return y;
}
// Every firing differs: strength changes from pulse to pulse, more at idle than under load.
function firing(rpm, load, sr, N, phase, seed) {
  const r = rand(seed), y = new Float32Array(N); let p = phase, a = 0, b = 0, cyl = [0, 0, 0, 0], j = 0; const nx = () => (r() + r() + r() - 1.5) * 1.1;
  for (let k = 0; k < N; k++) { const i = Math.min(rpm.length - 1, Math.floor((k / sr) * 2000)); p += rpm[i] / 30 / sr; if (p >= 1) { p -= 1; a = b; j = (j + 1) & 3; cyl[j] = 0.45 * cyl[j] + nx(); b = cyl[j] * (1.25 - 0.75 * load[i]); } const s = Math.min(1, p / 0.3); y[k] = a + (b - a) * s * s * (3 - 2 * s); }
  return y;
}
