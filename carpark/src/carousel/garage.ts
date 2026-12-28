// The Carousel, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { DECK, DISC, faceOf, PALLETS } from './dims.ts';
import { HEADLAMP, setHead, stepLamps } from './lamps.ts';
import { setLift } from './lift.ts';
import { cellOf, PACE } from './rings.ts';
import { setRing } from './rounds.ts';
import { anyCar, asked, fetch, fill, placeOf, stepAuto, stepRun, works } from './run.ts';
import { due, lampAt, SENSE, setRest, sleep, wakeAt, wakeTurn } from './sensors.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, step = 0.05, group?: string) => ({
  id: `carousel-${id}`, label, type: 'slider' as const, min, max, step, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `carousel-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
const headRow = (id: keyof typeof HEADLAMP, label: string, max: number) => ({
  id: `carousel-head-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: HEADLAMP[id], persist: true,
  onInput: (v: number) => { HEADLAMP[id] = v; setHead(); },
});
// The arc over a pallet. A pallet on its way to the lift passes under the arcs of the inner rings.
function arcOver(p: number): number[] {
  const { r, a } = placeOf(p), { l } = cellOf(p);
  return r > DISC ? [lampAt(l, r > 14.7 ? 2 : r > 8.8 ? 1 : 0, a)] : [];
}

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (const [l, rings] of works.rings.entries()) for (const [i, { a }] of rings.entries()) setRing(l, i, a);
    for (let p = 0; p < PALLETS; p++) {
      const { r, a, y } = placeOf(p), x = r * Math.sin(a), z = r * Math.cos(a), h = faceOf(a);
      setTray(p, x, y, z, h);
      if (carOn[p] >= 0) placeCar(carOn[p], x, y + DECK, z, h);
    }
    setLift(works.lift.y, works.lift.a);
  },
  glow: (dt, now) => stepLamps(dt, now, asked()?.flatMap(arcOver) ?? null),
  touch(now, p) { const { l, i } = cellOf(p); return wakeAt(now, l, i, placeOf(p).a); },
  pass: wakeTurn,
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('ring', 'Ring speed (m/s)', 0.2, 3, 0.05, 'Carousel'),
    paceRow('swing', 'Ring pull (m/s²)', 0.05, 1),
    paceRow('lift', 'Lift speed (m/s)', 0.2, 3),
    paceRow('pull', 'Lift pull (m/s²)', 0.1, 2),
    paceRow('turn', 'Lift turn (degrees a second)', 5, 90, 1),
    paceRow('twist', 'Turn pull (degrees/s²)', 2, 60, 1),
    paceRow('slide', 'Pallet speed (m/s)', 0.2, 3),
    paceRow('push', 'Pallet pull (m/s²)', 0.1, 2),
    paceRow('pause', 'Pause between steps (s)', 0, 3),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps behind a car stay on (s)', 20, 0.1),
    headRow('light', 'Lamp on the lift', 5),
    headRow('rest', 'Lamp on the lift at rest', 1),
  ],
}));
