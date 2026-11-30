// Probe 1: the pour as formulas. Lengths in cm, volumes in cm³, time in s.
// The body is liquid plus a cloud of rising gas; the head is gas plus liquid.
// Liquid is conserved: poured = liquid + head liquid + spilt.
// Ported from beer/model.js at c1e9e727.
import { clamp, smooth } from '../util.ts';

const G = 981, N = 32;
// A fresh head is wet; it drains toward a dry foam.
const WET0 = 0.35, DRY = 0.08;
// A mean bubble's free rise speed (Stokes, radius near 0.2 mm).
const RISE = 5;

/**
 * fizz: carbonation, 1 is 4.25 volumes of CO2. power: foam stability. half: head half-life (s).
 */
export type Beer = { fizz: number; power: number; half: number; headK?: number };
/** film: 0 a jet into the beer, 1 a film down the wall. depth: body depth (cm). fizz: the user's dial. */
export type PourIn = { speed: number; width: number; drop: number; film: number; depth: number; fizz: number; beer: Beer };
/** depth: body depth (cm). half: head half-life in use (s). */
export type Step = { depth: number; fizz: number; half: number; beer: Beer };

// Volumes of CO2 dissolved in a fresh beer.
export const co2Volumes = (beer: Beer): number => 4.25 * beer.fizz;

// Air a plunging jet carries under the surface, per volume of beer (Biń, 1993).
// speed: jet speed at the surface (cm/s). width: jet diameter (cm). drop: fall length (cm).
export function entrainment(speed: number, width: number, drop: number): number {
  const d = Math.max(width, 0.05);
  const fr = speed * speed / (G * d);
  // Below about 1 m/s a smooth jet entrains nothing.
  return 0.04 * Math.pow(fr, 0.28) * Math.pow(Math.max(drop, d) / d, 0.4) * smooth(70, 130, speed);
}
// How deep the bubble plume reaches (Biń; SI inside, cm out).
export const plumeDepth = (speed: number, width: number): number => 100 * 2.1 * Math.pow(speed / 100, 0.775) * Math.pow(Math.max(width, 0.05) / 100, 0.67);

export type Model = ReturnType<typeof makeModel>;

export function makeModel() {
  const m = {
    liquid: 0,      // beer in the body
    foamGas: 0,     // gas in the head
    foamLiq: 0,     // beer held in the head
    foamAge: 0,     // mean age of the head (s)
    diss: 0,        // CO2 still dissolved, as gas volume
    poured: 0, spilt: 0, burst: 0,
    // Gas in the body by height: cell 0 is the floor.
    cloud: new Float32Array(N),
    gas: 0,
    get body(): number { return m.liquid + m.gas; },
    get foam(): number { return m.foamGas + m.foamLiq; },
    // The head's liquid share: 0.35 fresh, 0.08 dry.
    get wet(): number { const f = m.foamGas + m.foamLiq; return f > 0.01 ? m.foamLiq / f : 0; },
    // The dissolved share left: 1 is a fresh beer.
    saturation(beer: Beer): number { return m.liquid > 1 ? clamp(m.diss / (m.liquid * co2Volumes(beer))) : 0; },
    // The height share below which the body is clear of the cloud.
    clearFront(): number {
      let peak = 0;
      for (let i = 0; i < N; i++) peak = Math.max(peak, m.cloud[i]);
      if (peak < 1e-4) return 1;
      for (let i = 0; i < N; i++) if (m.cloud[i] > peak * 0.15) return i / N;
      return 1;
    },
    reset(): void {
      m.liquid = m.foamGas = m.foamLiq = m.foamAge = m.diss = m.poured = m.spilt = m.burst = m.gas = 0;
      m.cloud.fill(0);
    },
    // Put gas into the top cells of the body, down to a depth share.
    deposit(gas: number, share: number): void {
      const n = clamp(Math.ceil(share * N), 1, N);
      for (let i = N - n; i < N; i++) m.cloud[i] += gas / n;
      m.gas += gas;
    },
    // The jet brings dv of beer.
    pourIn(dv: number, o: PourIn): void {
      if (dv <= 0) return;
      m.liquid += dv;
      m.poured += dv;
      m.diss += dv * co2Volumes(o.beer);
      // A film down the canted wall plunges almost nothing.
      const plunge = 1 - 0.9 * clamp(o.film);
      const ratio = entrainment(o.speed, o.width, o.drop) * plunge;
      // Turbulence knocks CO2 out of solution: the main source of the head.
      // headK: a beer's own head strength; Duvel's proteins and high CO2 throw a big head.
      const loss = (0.03 + 0.14 * clamp(ratio / 0.3)) * (0.4 + 0.9 * o.fizz) * (o.beer.headK ?? 1);
      const freed = Math.min(dv * co2Volumes(o.beer) * loss, m.diss);
      m.diss -= freed;
      m.deposit(dv * ratio + freed, plumeDepth(o.speed, o.width) / Math.max(o.depth, 0.5));
    },
    // A knock or a swirl frees a share k of the dissolved gas, all through the body.
    agitate(k: number): void {
      const freed = m.diss * clamp(k);
      m.diss -= freed;
      m.deposit(freed, 1);
    },
    step(dt: number, o: Step): void {
      if (dt <= 0) return;
      // The cloud rises; a dense cloud rises slower (hindered rise).
      const hc = Math.max(o.depth, 0.5) / N, cell = Math.max(m.body, 1) / N;
      let out = 0;
      for (let i = N - 1; i >= 0; i--) {
        const a = clamp(m.cloud[i] / cell, 0, 0.6);
        const move = m.cloud[i] * Math.min(RISE * Math.pow(1 - a, 2) * dt / hc, 1);
        m.cloud[i] -= move;
        if (i === N - 1) out += move; else m.cloud[i + 1] += move;
      }
      // Bubble trains: slow, steady nucleation, weaker as the beer goes flat.
      if (m.liquid > 20) {
        const nuc = Math.min(0.35 * o.beer.fizz * (0.3 + o.fizz) * m.saturation(o.beer) * dt, m.diss);
        m.diss -= nuc;
        out += nuc;
      }
      let g = 0;
      for (let i = 0; i < N; i++) g += m.cloud[i];
      m.gas = g;
      // Gas that reaches the surface joins the head, or bursts.
      if (out > 0) {
        const kept = out * clamp(0.5 * o.beer.power, 0.3, 0.85);
        const wetIn = Math.min(kept * WET0 / (1 - WET0), m.liquid);
        m.burst += out - kept;
        m.foamAge *= m.foam / (m.foam + kept + wetIn + 1e-6);
        m.foamGas += kept;
        m.foamLiq += wetIn;
        m.liquid -= wetIn;
      }
      // Drainage: the head's liquid runs back into the beer.
      const drain = Math.max(m.foamLiq - DRY / (1 - DRY) * m.foamGas, 0) * (1 - Math.exp(-dt / (0.3 * o.half)));
      m.foamLiq -= drain;
      m.liquid += drain;
      // Collapse: the head's gas halves each half-life (Leike, 2002).
      const k = 1 - Math.exp(-dt * Math.LN2 / o.half);
      const dl = m.foamLiq * k;
      m.burst += m.foamGas * k;
      m.foamGas -= m.foamGas * k;
      m.foamLiq -= dl;
      m.liquid += dl;
      if (m.foam < 0.3 && out < 1e-4) { m.liquid += m.foamLiq; m.burst += m.foamGas; m.foamGas = m.foamLiq = 0; }
      m.foamAge += dt;
    },
    // A sip takes db of the body and a share df of the head.
    sip(db: number, df: number): void {
      const b = m.body;
      if (b > 0) { const k = clamp(db / b); m.spilt += m.liquid * k; m.diss *= 1 - k; m.liquid *= 1 - k; m.scaleCloud(1 - k); }
      m.spilt += m.foamLiq * clamp(df);
      m.foamGas *= 1 - clamp(df);
      m.foamLiq *= 1 - clamp(df);
    },
    scaleCloud(k: number): void { for (let i = 0; i < N; i++) m.cloud[i] *= k; m.gas *= k; },
    // The glass holds bodyMax of body and totalMax of body plus head; the rest spills.
    limit(bodyMax: number, totalMax: number): void {
      if (m.body > bodyMax && m.body > 0) m.sip(m.body - bodyMax, 0);
      const f = m.foam;
      if (m.body + f > totalMax && f > 0) m.sip(0, clamp((m.body + f - totalMax) / f));
    },
  };
  return m;
}
