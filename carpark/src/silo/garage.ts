// The glass silo, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { DECK, faceOf, PALLETS, STEP } from './dims.ts';
import { HEADLAMP, setHead, stepLamps } from './lamps.ts';
import { PACE, stopOf } from './lift.ts';
import { setLift } from './mast.ts';
import { anyCar, fetch, fill, K, R, silo, stepAuto, stepRun, works, Y } from './run.ts';
import { due, lampOfSlot, SENSE, setRest, sleep, wakeCell, wakeTurn } from './sensors.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, step = 0.05, group?: string) => ({
  id: `silo-${id}`, label, type: 'slider' as const, min, max, step, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `silo-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
const headRow = (id: keyof typeof HEADLAMP, label: string, max: number) => ({
  id: `silo-head-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: HEADLAMP[id], persist: true,
  onInput: (v: number) => { HEADLAMP[id] = v; setHead(); },
});

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (let p = 0; p < PALLETS; p++) {
      const x = R[p] * Math.sin(K[p] * STEP), z = R[p] * Math.cos(K[p] * STEP), h = faceOf(K[p]);
      setTray(p, x, Y[p], z, h);
      if (carOn[p] >= 0) placeCar(carOn[p], x, Y[p] + DECK, z, h);
    }
    setLift(silo.y, silo.k);
  },
  glow: (dt, now) => stepLamps(dt, now, works() ? (silo.cell >= 0 ? [lampOfSlot(silo.cell)] : []) : null, silo.bays.map(b => b.mode !== 'free')),
  touch(now, p) {
    const i = silo.slot.indexOf(p);
    if (i < 0) return false;
    const { l, k } = stopOf(i);
    return wakeCell(now, l, k);
  },
  pass: wakeTurn,
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('lift', 'Lift speed (m/s)', 0.3, 5, 0.05, 'Silo'),
    paceRow('pull', 'Lift pull (m/s²)', 0.1, 2),
    paceRow('turn', 'Lift turn (degrees a second)', 2, 60, 1),
    paceRow('twist', 'Turn pull (degrees/s²)', 1, 40, 1),
    paceRow('slide', 'Pallet speed (m/s)', 0.2, 3),
    paceRow('shove', 'Pallet pull (m/s²)', 0.1, 2),
    paceRow('pause', 'Pause between steps (s)', 0, 3),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps behind the lift stay on (s)', 20, 0.1),
    headRow('light', 'Lamp on the lift', 5),
    headRow('rest', 'Lamp on the lift at rest', 1),
  ],
}));
