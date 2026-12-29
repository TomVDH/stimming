// The robot valet field, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar, wheelsOf } from '../scene/cars.ts';
import { sets, setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { street } from '../street.ts';
import { CABINS, CELLS, cellAt, HANDS, HOLDERS, INS, OUTS, padOf, PLACES, STREET } from './dims.ts';
import { FIELD, setField, stepLamps } from './lamps.ts';
import { sendPairs, setPair } from './robots.ts';
import { anyCar, asked, fetch, fill, placeOf, stepAuto, stepRun, works } from './run.ts';
import { due, lampAt, SENSE, setRest, sleep, wakeAt, wakeTurn } from './sensors.ts';
import { PACE } from './traffic.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, group?: string) => ({
  id: `field-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `field-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
const lampRow = (id: keyof typeof FIELD, label: string, max: number) => ({
  id: `field-lamp-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: FIELD[id], persist: true,
  onInput: (v: number) => { FIELD[id] = v; setField(); },
});
// The cars stand on the ground, so no tray shows. A tap still finds the empty places.
for (const o of sets) o.visible = false;

const at = (p: number) => { const { x, z } = placeOf(p); return cellAt(x, z); };
// The lamps over the cars that move, and over the robots on their way.
function lit(): number[] | null {
  const all = asked();
  return all && [...all.filter(p => p < OUTS || p >= HANDS).map(p => lampAt(at(p))), ...works.robots.filter(r => r.runs.length).map(r => lampAt(cellAt(r.x, r.z)))];
}
const worksAt = (first: number, door: number) => CABINS.map((_, k) => carOn[first + k] >= 0 || street.doors[door + k].phase !== 'idle');

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (let p = 0; p < HOLDERS; p++) {
      const { x, z, up } = placeOf(p);
      setTray(p, x, STREET, z, Math.PI, p < PLACES ? 0 : 1);
      if (carOn[p] >= 0) placeCar(carOn[p], x, STREET + up, z);
    }
    for (const [i, r] of works.robots.entries()) setPair(i, r.x, r.z, r.grip, r.c >= 0 ? wheelsOf(r.c) : 2.8, r.stage !== 'rest' || r.at !== padOf(i));
    sendPairs();
  },
  glow: (dt, now) => stepLamps(dt, now, lit(), [...worksAt(OUTS, 0), ...worksAt(INS, CABINS.length)]),
  touch: (now, p) => wakeAt(now, p < CELLS.length ? CELLS[p] : at(p)),
  pass: wakeTurn,
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('drive', 'Robot speed (m/s)', 0.2, 4, 'Field'),
    paceRow('pull', 'Robot pull (m/s²)', 0.1, 2),
    paceRow('hook', 'Take hold of a car (s)', 0.2, 5),
    paceRow('corner', 'Pause at a corner (s)', 0, 3),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps behind a car stay on (s)', 20, 0.1),
    lampRow('light', 'Light of the field lamps', 6),
    lampRow('cabin', 'Lamps in the cabins at rest', 1),
  ],
}));
