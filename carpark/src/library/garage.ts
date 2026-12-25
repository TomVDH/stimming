// The garage under the library, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { cellAt, colOf, COLS, DECK, PALLETS } from './dims.ts';
import { HOUSELAMP, setHouse, stepLamps } from './lamps.ts';
import { setLift } from './lifts.ts';
import { sendRobots, setRobot } from './robots.ts';
import { anyCar, asked, cellOf, fetch, fill, placeOf, stepAuto, stepRun, works } from './run.ts';
import { due, lampAt, SENSE, setRest, sleep, wakeAt, wakeTurn } from './sensors.ts';
import { PACE } from './traffic.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, group?: string) => ({
  id: `library-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `library-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
const lampRow = (id: keyof typeof HOUSELAMP, label: string) => ({
  id: `library-lamp-${id}`, label, type: 'slider' as const, min: 0, max: 1.5, step: 0.01, value: HOUSELAMP[id], persist: true,
  onInput: (v: number) => { HOUSELAMP[id] = v; setHouse(); },
});
// The lamps over each asked pallet, and over and beside each robot at work.
function lit(): number[] | null {
  const all = asked();
  if (!all) return null;
  const out = all.map(p => { const { l, i } = cellOf(p); return lampAt(l, i); });
  for (const r of works.robots) if (r.job && !['up', 'change', 'down'].includes(r.job.stage)) {
    const i = cellAt(r.x, r.z);
    for (const s of [-1, 0, 1]) if (colOf(i) + s >= 0 && colOf(i) + s < COLS) out.push(lampAt(r.l, i + s));
  }
  return out;
}

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (let p = 0; p < PALLETS; p++) {
      const { x, y, z } = placeOf(p);
      setTray(p, x, y, z, Math.PI);
      if (carOn[p] >= 0) placeCar(carOn[p], x, y + DECK, z, Math.PI);
    }
    for (const [i, { x, y, z, up }] of works.robots.entries()) setRobot(i, x, y, z, up);
    sendRobots();
    for (const [k, { y }] of works.lifts.entries()) setLift(k, y);
  },
  glow: (dt, now) => stepLamps(dt, now, lit(), works.lifts.map(o => !!o.job)),
  touch(now, p) { const { l, i } = cellOf(p); return wakeAt(now, l, i); },
  pass: wakeTurn,
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('drive', 'Robot speed (m/s)', 0.2, 3, 'Library'),
    paceRow('pull', 'Robot pull (m/s²)', 0.1, 2),
    paceRow('hook', 'Lift a pallet (s)', 0.1, 4),
    paceRow('corner', 'Pause at a corner (s)', 0, 3),
    paceRow('lift', 'Lift speed (m/s)', 0.2, 3),
    paceRow('haul', 'Lift pull (m/s²)', 0.1, 2),
    paceRow('pause', 'Pause on the lift (s)', 0, 3),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps behind a car stay on (s)', 20, 0.1),
    lampRow('light', 'Light in the library'),
    lampRow('door', 'Lamps over the lifts at rest'),
  ],
}));
