// The Pencil towers, as the loop and the bar see them.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { AHEAD, DECK, FIRST, PALLETS, towerOf } from './dims.ts';
import { setCab, stepLamps } from './lamps.ts';
import { PACE } from './lift.ts';
import { anyCar, fetch, fill, litFor, stepAuto, stepRun, towers, X, Y } from './run.ts';
import { due, SENSE, setRest, sleep, wakeAt, wakeTurn } from './sensors.ts';
import { setLift } from './towers.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, group?: string) => ({
  id: `pencil-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `pencil-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
// The lamps over the asked pallets of a tower. A pallet on the lift has the lift's own lamp.
const lit = (t: number) => litFor(t)?.flatMap(p => { const i = towers[t].slot.indexOf(p); return i < 0 ? [] : [FIRST[t] + i]; }) ?? null;

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (let p = 0; p < PALLETS; p++) {
      setTray(p, X[p], Y[p], 0, AHEAD);
      if (carOn[p] >= 0) placeCar(carOn[p], X[p], Y[p] + DECK, 0, AHEAD);
    }
    for (const [t, { y }] of towers.entries()) { setLift(t, y); setCab(t, y); }
  },
  glow: (dt, now) => stepLamps(dt, now, lit),
  touch(now, p) { const t = towerOf(p), i = towers[t].slot.indexOf(p); return i >= 0 && wakeAt(now, t, i); },
  pass: wakeTurn,
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('lift', 'Lift speed (m/s)', 0.2, 4, 'Pencil towers'),
    paceRow('pull', 'Lift pull (m/s²)', 0.1, 2),
    paceRow('slide', 'Pallet speed (m/s)', 0.2, 3),
    paceRow('shove', 'Pallet pull (m/s²)', 0.1, 2),
    paceRow('pause', 'Pause between steps (s)', 0, 3),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps of the last trip stay on (s)', 20, 0.1),
  ],
}));
