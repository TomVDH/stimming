// Load order: play/place runs first.
import './place.ts';
import { stageEl } from '../setup.ts';
import { DX, NX, NY, LENGTH, WIDTH } from '../sim/bed.ts';
import { field, sample } from '../sim/solve.ts';
import { FRY_PER_REDD, nextRun, scourStep } from '../keeper/tally.ts';
import type { Tally } from '../keeper/tally.ts';
import type { YearState } from '../keeper/year.ts';
import { redds, setRunSize } from '../fish/school.ts';
import { reddData, reddTex } from '../world/ground.ts';
import { keeper, washGravel } from './place.ts';
import { year } from './year.ts';

// Year one's run, before any tally.
const FIRST_RUN = 90;
export const tally: Tally = { year: 1, run: FIRST_RUN, redds: 0, winter: 0, fry: 0, next: FIRST_RUN };
setRunSize(FIRST_RUN);

/* ---------- the card ---------- */
// Five one-word rows and the year; numbers change at their season's end.
const card = document.createElement('div');
card.className = 'sr-tally';
card.setAttribute('role', 'group');
card.setAttribute('aria-label', 'Tally');
const style = document.createElement('style');
style.textContent = `
.sr-tally { position: absolute; top: 12px; right: 12px; z-index: 2; pointer-events: none;
  font: 500 11px/1.5 var(--slab); letter-spacing: 0.06em; text-transform: uppercase; color: var(--fg);
  background: var(--glass); box-shadow: var(--shadow); padding: 8px 10px; min-width: 9.5em; }
.sr-tally b { font-weight: 500; color: var(--muted); }
.sr-tally div { display: flex; justify-content: space-between; gap: 1.2em; }
.sr-tally .sr-year { color: var(--muted); margin-bottom: 2px; }`;
document.head.append(style);
stageEl.append(card);
const ROWS: [keyof Tally, string][] = [['run', 'Run'], ['redds', 'Redds'], ['winter', 'Winter'], ['fry', 'Fry'], ['next', 'Next']];
// Which rows hold a number yet this year.
let known = new Set<keyof Tally>(['next']);
const el = (tag: string, text: string, cls = ''): HTMLElement => {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
function render(): void {
  const rows = ROWS.map(([k, label]) => {
    const row = document.createElement('div');
    row.append(el('b', label), el('span', known.has(k) ? String(tally[k]) : '–'));
    return row;
  });
  card.replaceChildren(el('div', `Year ${tally.year}`, 'sr-year'), ...rows);
}
render();

/* ---------- the seasons ---------- */
const withEggs = () => redds.all().filter(r => r.eggs > 0);
year.onSeason((s, y) => {
  if (s === 'winter') {
    tally.run = tally.next;
    tally.redds = withEggs().length;
    known.add('run'); known.add('redds');
  } else if (s === 'spring') {
    // A female who finished her dig after fall still counts in Redds.
    tally.redds = Math.max(tally.redds, withEggs().length);
    tally.winter = withEggs().filter(r => r.alive).length;
    tally.fry = tally.winter * FRY_PER_REDD;
    known.add('winter'); known.add('fry');
  } else if (s === 'summer') {
    tally.next = nextRun(tally.fry);
    tally.year = y;
    setRunSize(tally.next);
    known = new Set(['next']);
  }
  render();
});

/* ---------- the flood and the redd ovals ---------- */
const ci = (xs: number): number => xs / DX;
const speedAt = (xs: number, ys: number): number =>
  field.at < 0 ? 0 : Math.hypot(sample(field.u, ci(xs), ci(ys)), sample(field.v, ci(xs), ci(ys)));
// Seconds of fast water over each gravel patch this winter.
const patchScour = new Map<number, number>();
// Each redd's oval strength, 0 to 1; a lost redd's oval washes out.
const ovals = new Map<number, number>();
let sinceDraw = 0;

function drawOvals(): void {
  reddData.fill(0);
  for (const r of redds.all()) {
    const k = ovals.get(r.id) ?? 0;
    if (k <= 0.01) continue;
    // An oval 1.2 m along the flow and 0.8 m across.
    const ri = 0.4 / DX, rj = 0.6 / DX, i0 = ci(r.xs), j0 = ci(r.ys);
    for (let j = Math.floor(j0 - rj); j <= Math.ceil(j0 + rj); j++) {
      for (let i = Math.floor(i0 - ri); i <= Math.ceil(i0 + ri); i++) {
        if (i < 0 || i >= NX || j < 0 || j >= NY) continue;
        const q = ((i + 0.5 - i0) / ri) ** 2 + ((j + 0.5 - j0) / rj) ** 2;
        if (q < 1) reddData[j * NX + i] = Math.max(reddData[j * NX + i], Math.round(255 * k * (1 - q * q)));
      }
    }
  }
  reddTex.needsUpdate = true;
}

// dt: the simulated seconds since the last call.
export function stepTally(dt: number, s: YearState): void {
  if (dt <= 0) return;
  if (s.season === 'winter') {
    for (const r of redds.all()) scourStep(r, speedAt(r.xs, r.ys), dt);
    for (const p of keeper.pieces()) {
      if (p.kind !== 'gravel') continue;
      const t = speedAt(p.xs, p.ys) > 1.5 ? (patchScour.get(p.id) ?? 0) + dt : 0;
      patchScour.set(p.id, t);
      if (t >= 4) { washGravel(p.xs, p.ys); patchScour.set(p.id, -1e9); }
    }
  } else patchScour.clear();
  for (const r of redds.all()) {
    const want = r.alive ? r.dug : 0;
    const k = ovals.get(r.id) ?? 0;
    // A lost oval washes out over about 3 s.
    ovals.set(r.id, r.alive ? want : Math.max(0, k - dt / 3));
  }
  sinceDraw += dt;
  if (sinceDraw > 0.5) { sinceDraw = 0; drawOvals(); }
}

// Grid metres to world, for the fry.
export const toWorld = (xs: number, ys: number): [number, number] => [ys - LENGTH / 2, xs - WIDTH / 2];
