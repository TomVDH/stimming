// The live engine voice: one block of sound from the state of the car. Runs in an AudioWorklet and in Node.
import { Engine, rng } from './engine.mjs';
const c0 = (sr, s) => 1 - Math.exp(-1 / (sr * s));
export class Voice {
  constructor(sr) {
    this.sr = sr; const e = (this.e = new Engine(sr, 11)), lr = rng(19); e.s = { ...e.s }; this.q = []; this.ev = 0;
    // Each of the 16 valves has its own gap, so each tick has its own strength and moment.
    this.lash = Float32Array.from({ length: 16 }, () => 0.35 + 1.1 * lr() * lr()); this.late = Float32Array.from({ length: 16 }, () => 0.0008 * lr()); e.ex = e.ex.slice(0, 1); e.endR = 0.3; e.cone = true; const P = e.hose.constructor; e.hose = new P(sr, 0.5, 0.063, 346, { hf: 0.8 });
    this.t = { rpm: 850, gas: 0, v: 0, first: 0, on: 1, teeth: 12, rough: 0.5, shake: 0.6, foot: 0.8, gear: 0, vtec: 0, bite: 0.2, belAt: 3300, belW: 750 }; this.bel = 0; this.vs = 0; this.xl = 0; this.acc = 0; this.last = 850; this.shut = 0; this.thr = 0; this.rpm = 850; this.v = 0; this.m = 0; this.fst = 0; this.n1 = this.n2 = this.wob = 0; this.dc = 0; this.envE = 1e6; this.envI = 0.01; this.load = 0.2; this.r = rng(77);
    const r = rng(7); this.ta = Float32Array.from({ length: 12 }, () => r() * 2 - 1); this.tb = Float32Array.from({ length: 39 }, () => r() * 2 - 1);
    // The engine warms up and settles before the first sound.
    const z = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new Float32Array(1024)); for (let i = 0; i < sr * 0.5; i += 1024) this.block(z);
  }
  tooth(t, x) { const L = t.length, i = Math.floor(x), f = x - i, h = f * f * (3 - 2 * f); return t[i % L] * (1 - h) + t[(i + 1) % L] * h; }
  // out: exhaust pulses, cone intake, whine, load, engine block, cams, bellow.
  block(out) {
    const { e, sr, t } = this; e.vtThr = 0.12; e.s.vtec = t.vtec ? 5600 : 90000; const deep = [0, 0, 0.3, 0.9, 1, 0.9][t.gear] ?? 0, cB = c0(sr, 0.16), cb = c0(sr, 0.4), cA = c0(sr, 0.12), cS = c0(sr, 0.09), cg = c0(sr, 0.55), n = out[0].length, c = (s) => 1 - Math.exp(-1 / (sr * s)), cR = c(0.03), cT = c(0.07), cV = c(0.05), cG = c(0.05), cN = c(1 / 283), cW = c(1 / 56), cD = c(1 / 75), cE = c(0.35), cL = c(0.04), cX = c(1 / 2500);
    for (let i = 0; i < n; i++) {
      this.rpm += cR * (t.rpm - this.rpm); this.thr += cT * (t.gas * Math.min(1, t.foot * (0.18 + this.rpm / 11000)) - this.thr); this.v += cV * (t.v - this.v); this.fst += (t.first > this.fst ? cG : cg) * (t.first - this.fst);
      e.wTo = (this.rpm * Math.PI) / 30; e.fuel = this.thr < 0.02 && this.rpm > 1500 ? 0 : 1;
      const o = e.step(this.thr, this.rpm < 1500 ? 1.15e-5 : 7e-6, 0, t.first || t.v > 1 ? 0.15 : 0);
      this.dc += cD * (e.pj - this.dc); let x = e.pj - this.dc; // After the VTEC change the pulses come a little louder and with a harder edge.
      this.vs += cV * ((e.vtecOn ? 1 : 0) - this.vs); this.xl += cX * (x - this.xl); const vb = this.vs * t.bite; this.envE += cE * (x * x - this.envE); this.envI += cE * (o.intake * o.intake - this.envI); this.load += cL * (Math.max(0, Math.min(1, (e.plS / 101325 - 0.2) / 0.75)) - this.load);
      // Quiet parts come up a little, so idle stays audible.
      out[0][i] = (x * (1 + 0.5 * vb) + (x - this.xl) * vb) * Math.pow(this.envE + 1, -0.24) * (this.rpm < 1300 ? 1 : (0.3 + 0.7 * this.load) * Math.pow(this.rpm / 3500, 0.5)); out[1][i] = o.intake * Math.pow(this.envI + 1e-4, -0.12); out[3][i] = this.load; const kb = o.block * 1e-8; this.envB = (this.envB ?? 1) + cE * (kb * kb - (this.envB ?? 1)); // The bellow: a high gear holds the engine low and loaded, and the long pipe joins in. It builds slowly and is a little uneven from turn to turn.
      // The bellow says ow-a-o-a. It starts open, closes and gets loudest as the engine bursts through its range, then opens as the speed settles.
      this.acc += cA * ((this.rpm - this.last) * sr - this.acc); this.last = this.rpm; const near = (this.rpm - t.belAt) / t.belW, hump = Math.exp(-near * near), rush = 0.3 + 0.7 * Math.min(1, Math.max(0, this.acc) / 450);
      const bt = deep * Math.pow(this.load, 1.3) * Math.exp(-near * near * 0.3) * (0.32 + 0.9 * hump * rush); this.bel += (bt > this.bel ? cB : cb) * (bt - this.bel); this.shut += cS * (hump * rush - this.shut);
      out[6][i] = this.bel * (1 + 0.1 * Math.cos((e.th * Math.PI) / 360)); out[7][i] = this.shut;
      out[4][i] = kb * Math.pow(this.envB + 0.01, -0.32);
      // Cams: a valve lands with a tick, and its rocker taps again a little later.
      if (o.tick > 0) { const s = this.ev++ & 7, a = Math.pow(e.w / 700, 0.6); for (let k = 0; k < 2; k++) { const j = s * 2 + k, d = this.late[j] * (0.7 + 0.6 * this.r()), h = a * this.lash[j] * (0.75 + 0.5 * this.r()); this.q.push([d * sr, h, 0.0002], [(d + (18 + 14 * this.r()) / (this.rpm * 6)) * sr, h * 0.45, 0.00035]); } }
      let ck = 0; for (let k = this.q.length - 1; k >= 0; k--) { const c = this.q[k]; if (c[0] > 0) c[0]--; else { ck += c[1] * (this.r() * 2 - 1); c[1] *= 1 - 1 / (sr * c[2]); if (c[1] < 1e-4) this.q.splice(k, 1); } } out[5][i] = ck;
      if (this.fst > 1e-4 && this.v > 0.05) {
        const w = this.r() * 2 - 1, R = (this.v / 0.298) * 3.25 * 4.06 * 9.5493; this.n1 += cN * (w - this.n1); this.n2 += cN * (this.n1 - this.n2); this.wob += cW * (w - this.wob); const pull = Math.max(0, 1 + (t.shake * e.tqAc) / 220);
        this.m += (t.teeth * R) / 60 / sr; if (this.m > 468) this.m -= 468;
        const m = this.m, k = t.rough, am = k * (0.9 * this.tooth(this.ta, m) + 0.7 * this.tooth(this.tb, m) + 16 * this.n2), p = 6.28318 * m + k * (0.55 * this.tooth(this.tb, m + 5.3) + 0.4 * this.tooth(this.ta, m + 2.1) + 9 * this.wob);
        out[2][i] = this.fst * (0.35 + 0.65 * this.load) * pull * Math.pow(R / 3000, 1.1) * (1 + 0.8 * am) * (Math.sin(p) + 0.22 * Math.sin(2 * p + 0.6) + k * 0.25 * w);
      } else out[2][i] = 0;
    }
  }
}
