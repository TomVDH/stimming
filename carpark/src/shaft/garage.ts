// The sunk shafts, as the loop and the bar see them.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { setTray } from '../scene/pallets.ts';
import { setGarage, site } from '../site.ts';
import { BAY, DECK, FACE, levelY, PALLETS } from './dims.ts';
import { setLift } from './hoist.ts';
import { stepLamps } from './lamps.ts';
import { PACE } from './lift.ts';
import { anyCar, fetch, fill, shaftOf, shafts, stepAuto, stepRun, X, Y } from './run.ts';
import { due, SENSE, setRest, sleep, wakeLevel, wakeTurn } from './sensors.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, group?: string) => ({
  id: `pace-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `shaft-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
// A height as a lamp row: 0 is the cabin, 1 is the first level.
const rowOf = (y: number) => (y > levelY(0) ? y / levelY(0) : 1 + (levelY(0) - y) / BAY.H);

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (let p = 0; p < PALLETS; p++) {
      setTray(p, X[p], Y[p], 0, FACE);
      if (carOn[p] >= 0) placeCar(carOn[p], X[p], Y[p] + DECK, 0, FACE);
    }
    for (const [s, w] of shafts.entries()) setLift(s, w.y);
  },
  glow: (dt, now) => stepLamps(dt, now, shafts.map(w => (w.mode === 'rest' ? null : { row: rowOf(w.y), hold: w.mode === 'hold' }))),
  touch: (now, p) => wakeLevel(now, shaftOf(p), Math.round((levelY(0) - Y[p]) / BAY.H)),
  pass(now, az) { wakeTurn(now, Math.min(1, Math.max(0, (az / site.swing + 1) / 2))); },
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('lift', 'Lift speed (m/s)', 0.3, 4, 'Shafts'),
    paceRow('pull', 'Lift pull (m/s²)', 0.1, 2),
    paceRow('slide', 'Pallet speed (m/s)', 0.2, 3),
    paceRow('shove', 'Pallet pull (m/s²)', 0.1, 2),
    paceRow('pause', 'Pause between steps (s)', 0, 3),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps behind the lift stay on (s)', 20, 0.1),
  ],
}));
