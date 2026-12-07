// The signal's sequence: pure maths, no three.js.
// Each region runs its own program of phases over the same base cycle.

export type Region = 'be' | 'nl' | 'uk' | 'van' | 'jp' | 'tw' | 'tx' | 'ru' | 'cn' | 'kr' | 'de' | 'fr';
// Round lamps, then the arrow lamps of a turn head.
export type LampId = 'red' | 'amber' | 'green' | 'ared' | 'aamber' | 'afya' | 'agreen';
export type Lamps = Partial<Record<LampId, number>>;
// Kept for the Belgian code paths and the tests.
export type Lamp = 'red' | 'amber' | 'green';

// Phase lengths in seconds. The Dev sheet edits them.
export const CYCLE = { green: 20, amber: 3, red: 25 };
// Regional extras in seconds.
export const EXTRA = { redAmber: 2, redAmberShort: 1, flashGreen: 3, arrow: 7, arrowAmber: 3 };
// At night the blink lamp flashes with this period in seconds.
export const BLINK = { from: 0, to: 6, period: 1 };

type Show = 'on' | 'blink';
interface Phase { len: () => number; on: Partial<Record<LampId, Show>>; count?: 'red' | 'green' }
interface Program { lamps: LampId[]; phases: Phase[]; night: LampId | null; countdown?: boolean }

const ph = (len: () => number, on: Phase['on'], count?: Phase['count']): Phase => ({ len, on, count });
const G = () => CYCLE.green, A = () => CYCLE.amber, R = () => CYCLE.red;
const RAG: LampId[] = ['red', 'amber', 'green'];

export const PROGRAMS: Record<Region, Program> = {
  // Green, amber, red. Red and amber never show together.
  be: { lamps: RAG, night: 'amber', phases: [ph(G, { green: 'on' }), ph(A, { amber: 'on' }), ph(R, { red: 'on' })] },
  nl: { lamps: RAG, night: 'amber', countdown: true, phases: [ph(G, { green: 'on' }), ph(A, { amber: 'on' }), ph(R, { red: 'on' }, 'red')] },
  // Red and amber together before green.
  uk: { lamps: RAG, night: null, phases: [
    ph(G, { green: 'on' }), ph(A, { amber: 'on' }), ph(() => CYCLE.red - EXTRA.redAmber, { red: 'on' }),
    ph(() => EXTRA.redAmber, { red: 'on', amber: 'on' }),
  ] },
  // A crossing on a button: the green flashes.
  van: { lamps: RAG, night: null, phases: [ph(G, { green: 'blink' }), ph(A, { amber: 'on' }), ph(R, { red: 'on' })] },
  jp: { lamps: RAG, night: 'amber', phases: [ph(G, { green: 'on' }), ph(A, { amber: 'on' }), ph(R, { red: 'on' })] },
  tw: { lamps: RAG, night: 'amber', countdown: true, phases: [ph(G, { green: 'on' }, 'green'), ph(A, { amber: 'on' }), ph(R, { red: 'on' }, 'red')] },
  // A protected green arrow, then a flashing yellow arrow beside the through green.
  tx: { lamps: [...RAG, 'ared', 'aamber', 'afya', 'agreen'], night: 'amber', phases: [
    ph(() => EXTRA.arrow, { red: 'on', agreen: 'on' }),
    ph(() => EXTRA.arrowAmber, { red: 'on', aamber: 'on' }),
    ph(G, { green: 'on', afya: 'blink' }),
    ph(A, { amber: 'on', aamber: 'on' }),
    ph(() => Math.max(1, CYCLE.red - EXTRA.arrow - EXTRA.arrowAmber), { red: 'on', ared: 'on' }),
  ] },
  // Green flashes three times, then amber; red and amber before green.
  ru: { lamps: RAG, night: 'amber', countdown: true, phases: [
    ph(() => Math.max(1, CYCLE.green - EXTRA.flashGreen), { green: 'on' }, 'green'),
    ph(() => EXTRA.flashGreen, { green: 'blink' }, 'green'),
    ph(A, { amber: 'on' }),
    ph(() => CYCLE.red - EXTRA.redAmber, { red: 'on' }, 'red'),
    ph(() => EXTRA.redAmber, { red: 'on', amber: 'on' }),
  ] },
  // The through green flashes three times; a left arrow runs in the red.
  cn: { lamps: [...RAG, 'ared', 'aamber', 'agreen'], night: 'amber', countdown: true, phases: [
    ph(() => Math.max(1, CYCLE.green - EXTRA.flashGreen), { green: 'on', ared: 'on' }, 'green'),
    ph(() => EXTRA.flashGreen, { green: 'blink', ared: 'on' }, 'green'),
    ph(A, { amber: 'on', ared: 'on' }),
    ph(() => Math.max(1, CYCLE.red - EXTRA.arrow - EXTRA.arrowAmber), { red: 'on', ared: 'on' }, 'red'),
    ph(() => EXTRA.arrow, { red: 'on', agreen: 'on' }, 'red'),
    ph(() => EXTRA.arrowAmber, { red: 'on', aamber: 'on' }, 'red'),
  ] },
  // Straight first, then the left arrow; the amber ball ends each.
  kr: { lamps: ['red', 'amber', 'agreen', 'green'], night: 'amber', phases: [
    ph(G, { green: 'on' }), ph(A, { amber: 'on' }),
    ph(() => EXTRA.arrow, { red: 'on', agreen: 'on' }), ph(A, { amber: 'on' }),
    ph(() => Math.max(1, CYCLE.red - EXTRA.arrow - CYCLE.amber), { red: 'on' }),
  ] },
  // Red and amber together for one second before green.
  de: { lamps: RAG, night: 'amber', phases: [
    ph(G, { green: 'on' }), ph(A, { amber: 'on' }), ph(() => CYCLE.red - EXTRA.redAmberShort, { red: 'on' }),
    ph(() => EXTRA.redAmberShort, { red: 'on', amber: 'on' }),
  ] },
  fr: { lamps: RAG, night: 'amber', phases: [ph(G, { green: 'on' }), ph(A, { amber: 'on' }), ph(R, { red: 'on' })] },
};

const wrap = (h: number) => ((h % 24) + 24) % 24;
const mod = (t: number, p: number) => ((t % p) + p) % p;
const total = (p: Program) => p.phases.reduce((s, f) => s + f.len(), 0);

export function isNight(hour: number, region: Region = 'be'): boolean {
  if (!PROGRAMS[region].night) return false;
  const h = wrap(hour);
  return h >= BLINK.from && h < BLINK.to;
}

// The phase at time t, with the time already spent in it.
function phaseAt(t: number, p: Program) {
  let c = mod(t, total(p));
  for (let i = 0; i < p.phases.length; i++) {
    const len = p.phases[i].len();
    if (c < len) return { i, phase: p.phases[i], into: c, len };
    c -= len;
  }
  const last = p.phases.length - 1;
  return { i: last, phase: p.phases[last], into: 0, len: p.phases[last].len() };
}

const lit = (into: number) => (mod(into, BLINK.period) < BLINK.period / 2 ? 1 : 0);

// The lamps at time t: 1 for on, 0 for off.
export function lampsAt(t: number, hour: number, region: Region = 'be'): Lamps {
  const p = PROGRAMS[region];
  const out: Lamps = {};
  for (const l of p.lamps) out[l] = 0;
  if (isNight(hour, region)) {
    out[p.night!] = lit(t);
    return out;
  }
  const { phase, into } = phaseAt(t, p);
  for (const [l, show] of Object.entries(phase.on) as [LampId, Show][]) out[l] = show === 'on' ? 1 : lit(into);
  return out;
}

// The countdown: whole seconds left in the red or green stretch, or null.
export function countdown(t: number, hour: number, region: Region): { lamp: 'red' | 'green'; secs: number } | null {
  const p = PROGRAMS[region];
  if (!p.countdown || isNight(hour, region)) return null;
  const lamp = phaseAt(t, p).phase.count;
  if (!lamp) return null;
  return { lamp, secs: Math.ceil(stretchLeft(t, p) - 1e-9) };
}

// Seconds left in the stretch of phases that share the current count colour.
function stretchLeft(t: number, p: Program) {
  const at = phaseAt(t, p);
  let left = at.len - at.into;
  for (let k = at.i + 1; k < p.phases.length && p.phases[k].count === at.phase.count; k++) left += p.phases[k].len();
  return left;
}

// Seconds from t to the next change of any lamp or countdown digit; always above 0.
export function nextChange(t: number, hour: number, region: Region = 'be'): number {
  const p = PROGRAMS[region];
  const half = BLINK.period / 2;
  if (isNight(hour, region)) return half - mod(t, half) || half;
  const { phase, into, len } = phaseAt(t, p);
  let d = len - into;
  if (Object.values(phase.on).includes('blink')) d = Math.min(d, half - mod(into, half) || half);
  // A countdown digit changes each time the seconds left cross a whole number.
  const cd = countdown(t, hour, region);
  if (cd) d = Math.min(d, mod(stretchLeft(t, p), 1) || 1);
  return d > 1e-9 ? d : total(p);
}
