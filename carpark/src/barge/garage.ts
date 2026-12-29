// The balance barge, as the loop and the bar see it.
import { moduleRows, readRows } from '../../../shared/devrows.js';
import type { SettingRow } from '../../../shared/stim.js';
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { sets, setTray } from '../scene/pallets.ts';
import { setGarage, site } from '../site.ts';
import { HULL } from './balance.ts';
import { PACE } from './crane.ts';
import { setCrane } from './cranes.ts';
import { BAY, BAYS, DECK, levelY, PALLETS } from './dims.ts';
import { follow } from './harbour.ts';
import { hull, rise, tip } from './hull.ts';
import { BILGELAMP, setBilge, stepLamps } from './lamps.ts';
import { anyCar, asked, barge, FACE, fetch, fill, settle, sideOf, stepAuto, stepRun, works, X, Y, Z } from './run.ts';
import { due, SENSE, setRest, sleep, wakeBay, wakeTurn } from './sensors.ts';
import { setTanks } from './shell.ts';
import { flow, setWater, WATERV } from './water.ts';

for (const o of sets) hull.add(o);
// The first shot knows the cars' weights, so the tanks fill then.
let level = false;

const row = <K extends string>(of: Record<K, number>, name: string, done?: () => void) => (id: K, label: string, min: number, max: number, step: number, group?: string): SettingRow => ({
  id: `barge-${name}${id}`, label, type: 'slider', min, max, step, value: of[id], persist: true, group,
  onInput: (v: number) => { of[id] = v; done?.(); },
});
const pace = row(PACE, ''), balance = row(HULL, 'hull-'), sense = row(SENSE, '', setRest), low = row(BILGELAMP, 'bilge-', setBilge);
// A place in the hull as a bay and a level, with fractions.
const cell = (x: number, y: number) => ({ b: x / BAY.L + (BAYS - 1) / 2, l: (y - levelY(0)) / BAY.H });

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); level = false; },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    if (!level) { settle(); level = true; }
    tip(barge.hull.a);
    hull.updateMatrixWorld();
    const cos = Math.cos(barge.hull.a), sin = Math.sin(barge.hull.a);
    for (let p = 0; p < PALLETS; p++) {
      const h = FACE[sideOf(p)], y = Y[p] + DECK;
      setTray(p, X[p], Y[p], Z[p], h);
      if (carOn[p] >= 0) placeCar(carOn[p], X[p] * cos + y * sin, y * cos - X[p] * sin, Z[p], h);
    }
    for (const [i, c] of barge.cranes.entries()) setCrane(i, c.x, c.y);
    setTanks(barge.hull.water);
    follow();
  },
  rise,
  drift(dt, on) { if (on) flow(dt); return on; },
  glow(dt, now) {
    const at = works() ? [...asked().map(p => cell(X[p], Y[p])), ...barge.cranes.filter(c => c.job !== 'free').map(c => cell(c.x, c.y))] : null;
    return stepLamps(dt, now, at, barge.hull.pumps);
  },
  touch(now, p) { const { b, l } = cell(X[p], Y[p]); return wakeBay(now, Math.round(b), Math.round(l)); },
  pass(now, az) { wakeTurn(now, Math.min(1, Math.max(0, (az / site.swing + 1) / 2))); },
  due: () => due(performance.now() / 1000),
  rows: [
    pace('run', 'Crane speed (m/s)', 0.3, 4, 0.05, 'Cranes'),
    pace('tug', 'Crane pull (m/s²)', 0.1, 2, 0.05),
    pace('lift', 'Lift speed (m/s)', 0.2, 3, 0.05),
    pace('pull', 'Lift pull (m/s²)', 0.1, 2, 0.05),
    pace('slide', 'Pallet speed (m/s)', 0.2, 3, 0.05),
    pace('shove', 'Pallet pull (m/s²)', 0.1, 2, 0.05),
    pace('poise', 'Counterweight speed (m/s)', 0.2, 3, 0.05),
    pace('pause', 'Pause between steps (s)', 0, 3, 0.05),
    pace('wait', 'Time for a second tap (s)', 0, 4, 0.1),
    balance('tilt', 'Tilt (degrees a tonne-metre)', 0, 0.08, 0.001, 'Balance'),
    balance('pump', 'Pumps (tonne-metres a second)', 0.2, 15, 0.1),
    balance('period', 'Swing time (s)', 2, 20, 0.1),
    balance('damp', 'Swing dampers', 0.05, 1, 0.01),
    sense('rest', 'Lamps on at rest (share)', 0, 1, 0.01, 'Lamp sensors'),
    sense('stay', 'Woken lamps stay on (s)', 0, 120, 1),
    sense('trail', 'Lamps behind a crane stay on (s)', 0, 20, 0.1),
    low('light', 'Tank lamp', 0, 5, 0.01),
    low('rest', 'Tank lamp at rest', 0, 1, 0.01),
    ...moduleRows('water', WATERV, setWater) as SettingRow[],
  ],
  restore(ui) { readRows(ui as never, 'water', WATERV); setWater(); },
}));
