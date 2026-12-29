// THROWAWAY SPIKE (stimming-k6rq): gas model of a stock 1.6 SOHC VTEC four.
// SI units. Crank angle in degrees; 0 is the firing top dead centre.
export const P0 = 101325, R = 287, G0 = 1.4, RHO0 = 1.2;
const PI = Math.PI, D2R = PI / 180;
const area = (d) => (PI * d * d) / 4;

export const SPEC = {
  // From sources: bore, stroke, compression, valve sizes, firing order, VTEC speed.
  bore: 0.075, stroke: 0.09, cr: 9.6, dIn: 0.03, dEx: 0.026, order: [0, 2, 3, 1], vtec: 5600,
  // Estimates below.
  rod: 0.137, mRec: 0.46,
  low: { open: 354, dur: 222, lift: 0.0078 }, high: { open: 336, dur: 272, lift: 0.0102 },
  ex: { open: 132, dur: 244, lift: 0.0088 },
  jEngine: 0.13,
};

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Orifice mass flow per area from (p1,T1) to p2, p1 >= p2.
function psi(p1, T1, p2, g) {
  const r = p2 / p1, crit = Math.pow(2 / (g + 1), g / (g - 1));
  const k = p1 / Math.sqrt(R * T1);
  if (r <= crit) return k * Math.sqrt(g) * Math.pow(2 / (g + 1), (g + 1) / (2 * (g - 1)));
  // A linear zone near equal pressure keeps the solve stable.
  const rr = Math.min(r, 0.9995), a = Math.sqrt(((2 * g) / (g - 1)) * (Math.pow(rr, 2 / g) - Math.pow(rr, (g + 1) / g)));
  return k * a * (r > 0.9995 ? (1 - r) / 0.0005 : 1);
}
// Flow from a volume (pc,Tc) through area cda into a pipe end that receives wave g.
// Returns mass flow into the pipe.
function valveFlow(pc, Tc, cda, gIn, c, A, Tp, gam) {
  if (cda <= 0) return 0;
  const z = c / A, pq = Math.max(P0 + 2 * gIn, 4000);
  const out = pc > pq;
  let lo = out ? 0 : -1, m = 0;
  // Bisection on pipe pressure between the quiet pressure and the cylinder pressure.
  let a = pq, b = pc;
  for (let i = 0; i < 11; i++) {
    const p = 0.5 * (a + b);
    m = out ? cda * psi(pc, Tc, p, gam) : -cda * psi(p, Tp, pc, G0);
    const need = (p - pq) / z;
    if (out ? m > need : m < need) a = p; else b = p;
  }
  return m;
}

class Pipe {
  // Two travelling pressure waves. k steepens strong waves.
  constructor(sr, L, d, c, { loss = 0.997, hf = 0.9, k = 0.86 } = {}) {
    this.sr = sr; this.L = L; this.A = area(d); this.loss = loss; this.hf = hf; this.k = k / P0;
    this.n = 2048; this.f = new Float64Array(this.n); this.b = new Float64Array(this.n); this.i = 0;
    this.ref = 0; this.lf = 0; this.lb = 0; this.atEnd = 0; this.atStart = 0; this.setC(c);
  }
  setC(c) { this.c = c; this.D = Math.max(2, (this.L / c) * this.sr); this.Y = (this.A * c) / (G0 * P0); }
  rd(buf, D) { const x = this.i - D + this.n * 2, j = Math.floor(x), t = x - j, m = this.n - 1; return buf[j & m] * (1 - t) + buf[(j + 1) & m] * t; }
  read() {
    const one = (buf) => {
      let v = this.rd(buf, this.D);
      const q = Math.max(-0.25, Math.min(0.35, v * this.k));
      return this.rd(buf, Math.max(1.5, this.D / (1 + q)));
    };
    this.lf += this.hf * (one(this.f) - this.lf); this.lb += this.hf * (one(this.b) - this.lb);
    const q = this.ref; this.atEnd = q + (this.lf - q) * this.loss; this.atStart = q + (this.lb - q) * this.loss;
  }
  // Writes the waves that enter at the start and at the end.
  write(s, e) { this.f[this.i] = s; this.b[this.i] = e; this.i = (this.i + 1) & (this.n - 1); }
}
const lp = (sr, f) => { const a = 1 - Math.exp((-2 * PI * f) / sr); let y = 0; return (x) => (y += a * (x - y)); };
const hp = (sr, f) => { const l = lp(sr, f); return (x) => x - l(x); };
export function reson(sr, f, q) {
  const g = Math.tan((PI * f) / sr), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2; let i1 = 0, i2 = 0;
  return (x) => { const v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; return k * v1; };
}
const liftOf = (cam, th) => { const x = (((th - cam.open) % 720) + 720) % 720 / cam.dur; return x >= 1 ? 0 : cam.lift * Math.pow(Math.sin(PI * x), 1.6); };

export class Engine {
  constructor(sr = 96000, seed = 3, spec = SPEC) {
    this.sr = sr; this.dt = 1 / sr; this.s = spec; this.r = rng(seed);
    const s = spec; this.Ap = area(s.bore); this.Vd = this.Ap * s.stroke; this.Vc = this.Vd / (s.cr - 1);
    this.th = 0; this.w = 80; this.rpm = 760; this.vtecOn = false; this.vt = 0;
    const phase = []; s.order.forEach((cyl, k) => (phase[cyl] = k * 180));
    const Le = [0.36, 0.29, 0.29, 0.36], Li = [0.42, 0.4, 0.4, 0.42];
    this.cy = phase.map((ph, i) => ({ ph, m: 5e-4, T: 400, p: P0, fresh: 4e-4, back: 0, heat: 0, dur: 50, spark: -15, xb: 0, burning: false, pk: 1 + (this.r() - 0.5) * 0.03, ev: 0, iv: 0, dp: 0, qin: 0, trapped: 0, resid: 0,
      ex: new Pipe(sr, Le[i], 0.036, 620), in: new Pipe(sr, Li[i], 0.04, 350, { hf: 0.85 }) }));
    this.Tex = 800; this.pl = 0.35 * P0; this.Vpl = 0.0016; this.box = 0; this.Vbox = 0.006;
    // From the manifold to the tail: length, diameter, loss, share of the exhaust heat.
    const X = [[0.95, 0.046, 0.996, 0.9, 1], [0.13, 0.1, 0.9, 0.35, 0.9], [1.05, 0.045, 0.996, 0.9, 0.75], [0.32, 0.11, 0.93, 0.35, 0.62], [1.1, 0.042, 0.996, 0.9, 0.52], [0.16, 0.17, 0.97, 0.5, 0.45], [0.14, 0.038, 0.995, 0.9, 0.43], [0.24, 0.17, 0.97, 0.5, 0.42], [0.3, 0.04, 0.996, 0.9, 0.4]];
    this.ex = X.map(([L, d, loss, hf, heat]) => Object.assign(new Pipe(sr, L, d, 550, { loss, hf }), { heat }));
    this.hose = new Pipe(sr, 0.45, 0.06, 346, { hf: 0.8 }); this.snk = new Pipe(sr, 0.4, 0.055, 344, { hf: 0.85 });
    this.tailLp = lp(sr, 3800); this.snkLp = lp(sr, 3000); this.uT = 0; this.uS = 0;
    this.nT = [lp(sr, 5000), hp(sr, 300)]; this.nV = lp(sr, 6000); this.nI = lp(sr, 5000);
    this.o = { tail: 0, intake: 0, block: 0, tick: 0, shake: 0, react: 0 };
    this.air = 0; this.trq = 0; this.fuel = 1; this.upd = 0; this.cav = 0; this.blowNoise = 0.06; this.endR = 0.97; this.pj = 0; this.tqAvg = 0; this.tqAc = 0; this.rpmS = 760; this.plS = 4e4;
  }
  setHeat() {
    // Pipe wave speeds follow the exhaust heat.
    const cOf = (T) => Math.sqrt(1.35 * R * T);
    for (const c of this.cy) c.ex.setC(cOf(this.Tex));
    for (const p of this.ex) p.setC(cOf(300 + (this.Tex - 300) * p.heat));
  }
  // thr: throttle 0..1. idleA: idle valve area in m2. load: brake torque in N m. J: added inertia.
  step(thr, idleA, load, J) {
    const s = this.s, dt = this.dt, o = this.o;
    if ((this.upd++ & 255) === 0) this.setHeat();
    this.rpm = (this.w * 30) / PI; this.rpmS += (this.rpm - this.rpmS) * this.dt * 25; this.plS += (this.pl - this.plS) * this.dt * 25;
    if (!this.vtecOn && this.rpm > s.vtec && thr > (this.vtThr ?? 0.35)) this.vtecOn = true;
    else if (this.vtecOn && (this.rpm < s.vtec - 250 || thr < (this.vtThr ?? 0.35) * 0.57)) this.vtecOn = false;
    const dth = this.w * dt / D2R; this.th = (this.th + dth) % 720;
    let Tq = 0, shake = 0, block = 0, tick = 0, plm = 0, sumIn = 0;
    const rc = s.stroke / 2, lam = rc / s.rod, nz = this.r() * 2 - 1, nv = this.nV(nz), pmap = this.pl / P0;
    const pr = this.ex[0]; for (const p of this.ex) p.read();
    let num = 2 * pr.atStart * pr.Y, den = pr.Y;
    for (const c of this.cy) {
      const th = (((this.th - c.ph) % 720) + 720) % 720, a = th * D2R, sn = Math.sin(a), cs = Math.cos(a);
      const rt = Math.sqrt(1 - lam * lam * sn * sn);
      const x = rc * (1 - cs) + s.rod * (1 - rt), dx = rc * sn * (1 + (lam * cs) / rt), V = this.Vc + this.Ap * x, dV = this.Ap * dx * this.w * dt;
      const acc = rc * this.w * this.w * (cs + lam * Math.cos(2 * a));
      c.ex.read(); c.in.ref += (0.5 * (this.pl - P0) - c.in.ref) * dt * 60; c.in.read();
      // VTEC changes a cylinder's cam only while its intake valves are shut.
      const cam = c.hi ? s.high : s.low;
      const li = liftOf(cam, th), le = liftOf(s.ex, th);
      if (li === 0 && c.iv > 0) { tick += 0.8 * this.w * (c.hi ? 1.25 : 1) / 700; c.hi = this.vtecOn; c.trapped = c.fresh; c.resid = 1 - c.fresh / c.m; this.air += (c.fresh / (this.Vd * RHO0) - this.air) * 0.1; }
      if (le === 0 && c.ev > 0) tick += 0.9 * this.w / 700;
      c.iv = li; c.ev = le;
      const g = Math.max(1.25, 1.39 - 8e-5 * (c.T - 300)), cv = R / (g - 1), cp = cv + R;
      const p = (c.m * R * c.T) / V;
      // Combustion: a Wiebe burn with a random change each cycle.
      const tb = th > 360 ? th - 720 : th;
      let dQ = 0;
      if (!c.burning && tb > -60 && tb < 0 && !c.done) {
        const rich = Math.max(0, c.resid - 0.08);
        const adv = Math.min(30, 9 + this.rpm * 0.0055) + (1 - pmap) * 9 - (thr < 0.03 && this.rpm < 1300 ? 9 - Math.max(-9, Math.min(12, (760 - this.rpmS) / 12)) : 0);
        const u = Math.sqrt(-2 * Math.log(this.r() + 1e-9)) * Math.cos(2 * PI * this.r());
        c.dur = (46 + this.rpm * 0.0022) * (1 + 1.3 * rich) * Math.max(0.6, 1 + u * (0.05 + 0.35 * rich));
        c.spark = -adv + 5; c.heat = this.fuel ? c.fresh * 2.62e6 * c.pk * (1 + u * 0.012) : 0; c.burning = true; c.done = true; c.xb = 0;
      }
      if (c.burning && tb > c.spark && tb < 130) { const y = (tb - c.spark) / c.dur, xb = 1 - Math.exp(-5 * y * y * y); dQ = c.heat * (xb - c.xb); c.xb = xb; }
      if (tb > 130 && c.burning) { c.burning = false; c.fresh = c.heat ? 0 : c.fresh; }
      if (th > 200 && th < 600) c.done = false;
      // Heat to the walls.
      const Sp = (s.stroke * this.w) / PI, wv = 2.28 * Sp + (c.burning && c.xb > 0 ? 5 * pmap : 0) + 1;
      const h = 3.26 * Math.pow(s.bore, -0.2) * Math.pow(p / 1000, 0.8) * Math.pow(c.T, -0.55) * Math.pow(wv, 0.8);
      dQ -= h * (2 * this.Ap + PI * s.bore * x) * (c.T - 440) * dt;
      // Valves.
      let mE = 0, mI = 0;
      const eA = le > 0 ? 0.68 * Math.min(2 * PI * s.dEx * le, 2 * area(s.dEx) * 0.85) : 0, iA = li > 0 ? 0.66 * Math.min(2 * PI * s.dIn * li, 2 * area(s.dIn) * 0.85) : 0;
      if (eA) mE = valveFlow(p, c.T, eA, c.ex.atStart, c.ex.c, c.ex.A, this.Tex, g);
      if (iA) mI = valveFlow(p, c.T, iA, c.in.atStart, c.in.c, c.in.A, 318, g);
      const mE0 = mE * dt, mI0 = mI * dt;
      let dE = dQ - p * dV;
      if (mE0 > 0) { dE -= mE0 * R * c.T; c.fresh -= (mE0 * c.fresh) / c.m; this.Tex += (Math.min(1150, c.T * 0.86) - this.Tex) * mE0 * 1.2; } else dE += -mE0 * (cp * this.Tex - cv * c.T);
      if (mI0 > 0) { dE -= mI0 * R * c.T; c.back += mI0 * (1 - c.fresh / c.m); c.fresh -= (mI0 * c.fresh) / c.m; }
      else { const b = Math.min(c.back, -mI0); c.back -= b; c.fresh += -mI0 - b; dE += -mI0 * (cp * 318 - cv * c.T); }
      c.m = Math.max(1e-6, c.m - mE0 - mI0); c.fresh = Math.max(0, Math.min(c.fresh, c.m)); c.T = Math.max(200, Math.min(3200, c.T + dE / (c.m * cv)));
      // Fast exhaust flow carries turbulence.
      c.ex._s = c.ex.atStart + (mE * (1 + this.blowNoise * nv * Math.min(1, Math.abs(mE) * 12)) * c.ex.c) / c.ex.A;
      c.in._s = c.in.atStart + (mI * c.in.c) / c.in.A;
      num += 2 * c.ex.atEnd * c.ex.Y; den += c.ex.Y;
      Tq += (p - P0) * this.Ap * dx - s.mRec * acc * dx; shake += s.mRec * acc;
      const dp = p - c.p; c.p = p; block += dp;
      // The runner opens into the plenum.
      const e = this.pl - P0 - c.in.atEnd; plm += (c.in.A * (c.in.atEnd - e)) / c.in.c; c.in.write(c.in._s, e);
      sumIn += mI;
    }
    // Manifold joint.
    const pj = num / den; this.pj = pj; for (const c of this.cy) c.ex.write(c.ex._s, pj - c.ex.atEnd);
    let sIn = pj - pr.atStart;
    // The chain of exhaust parts.
    for (let i = 0; i < this.ex.length; i++) {
      const q = this.ex[i], n = this.ex[i + 1]; let e;
      if (n) { const j = (2 * (q.atEnd * q.Y + n.atStart * n.Y)) / (q.Y + n.Y); e = j - q.atEnd; q._n = j - n.atStart; }
      else {
        e = -this.endR * this.tailLp(q.atEnd); const U = q.Y * (q.atEnd - e), v = U / q.A;
        // Jet noise at the tail grows with the square of the speed.
        const jet = this.nT[1](this.nT[0](this.r() * 2 - 1)) * v * Math.abs(v) * 1.2e-4;
        o.tail = ((U - this.uT) * this.sr * RHO0) / (4 * PI) + jet; this.uT = U;
      }
      q.write(sIn, e); sIn = q._n;
    }
    // Throttle, hose, air box and snorkel.
    const hz = this.hose, sk = this.snk; hz.read(); sk.read();
    const at = area(0.056) * (0.0008 + 0.999 * Math.pow(thr, 1.7)) * 0.8 + idleA;
    const mT = -valveFlow(this.pl, 315, at, hz.atEnd, hz.c, hz.A, 300, G0);
    const mTn = mT * (1 + (this.cone ? 0.02 : 0.05) * this.nI(this.r() * 2 - 1));
    const eT = hz.atEnd - (mTn * hz.c) / hz.A;
    this.pl = Math.max(8000, this.pl + ((1.3 * R * 315) / this.Vpl) * (mTn + plm) * dt);
    if (this.cone) { const h0 = -0.93 * this.snkLp(hz.atStart), Uc = hz.Y * (hz.atStart - h0); hz.write(h0, eT); o.intake = ((Uc - this.uS) * this.sr * RHO0) / (4 * PI); this.uS = Uc; } else {
    const hs = this.box - hz.atStart, se = this.box - sk.atEnd;
    this.box += ((G0 * P0) / this.Vbox) * (sk.Y * (sk.atEnd - se) - hz.Y * (hs - hz.atStart)) * dt;
    hz.write(hs, eT); const sr0 = -0.96 * this.snkLp(sk.atStart), Us = sk.Y * (sk.atStart - sr0);
    sk.write(sr0, se); o.intake = ((Us - this.uS) * this.sr * RHO0) / (4 * PI); this.uS = Us; }
    // Crank.
    const n = this.rpm / 1000, fr = ((0.75 + 0.09 * n + 0.028 * n * n) * 1e5 * this.Vd * 4) / (4 * PI);
    if (this.wTo) { this.tqAvg += (Tq - this.tqAvg) * dt * 14; this.tqAc = Tq - this.tqAvg; this.w = Math.max(20, this.w + (this.tqAc / (s.jEngine + J) + 30 * (this.wTo - this.w)) * dt); } else this.w = Math.max(20, this.w + ((Tq - fr - load) / (s.jEngine + J)) * dt);
    this.trq += (Tq - fr - this.trq) * dt * 8;
    o.block = block * this.sr; o.tick = tick; o.shake = shake; o.react = Tq;
    return o;
  }
}
