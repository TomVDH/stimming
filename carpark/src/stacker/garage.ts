// The Autostacker, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { sets, setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { street } from '../street.ts';
import { PACE } from './belts.ts';
import type { Spot } from './belts.ts';
import { BAY, bay, BAYS, colOf, COLS, floorOf, floorY, HOLDERS } from './dims.ts';
import { ROOMS, setRooms, setSignals, stepLamps } from './lamps.ts';
import { setLift } from './lifts.ts';
import { stepRelays } from './relays.ts';
import { anyCar, asked, fetch, fill, placeOf, stepAuto, stepRun, works } from './run.ts';
import { due, SENSE, setRest, sleep, wakeAt, wakeTurn } from './sensors.ts';
import { roll } from './strips.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, group?: string) => ({
  id: `stacker-${id}`, label, type: 'slider' as const, min, max, step: 0.01, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `stacker-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
// The cars stand on the belts, so no tray shows. A tap still finds the empty bays.
for (const o of sets) o.visible = false;

const col = (x: number) => Math.min(COLS - 1, Math.max(0, Math.round(x / 5.2 + (COLS - 1) / 2)));
// The lamp over a place: a floor's, or the one over a street belt.
function lampAt({ x, y }: Spot): number {
  const f = Math.round((y - floorY(0)) / (floorY(1) - floorY(0)));
  return f < 0 ? BAYS + col(x) : bay(Math.min(7, f), col(x));
}
function lit(): number[] | null {
  const all = asked();
  if (!all) return null;
  const ends = street.doors.flatMap((d, i) => (d.phase === 'idle' ? [] : [BAYS + (i ? COLS - 1 : 0)]));
  return [...all.bays, ...ends, ...all.trips.map(t => lampAt(t.at)), ...works.lifts.flatMap((o, k) => (o.trip ? [lampAt({ x: (3 * k + 1 - 5.5) * 5.2, y: o.y, z: 0 })] : []))];
}
// A car on its way stands askew by this much when it jams, in radians.
const ASKEW = 0.12;
const seen = new Map<number, Spot>();

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step(dt, onArrive) {
    const busy = stepRun(dt, onArrive);
    stepRelays(dt, busy);
    return busy;
  },
  auto: stepAuto,
  place() {
    for (let p = 0; p < HOLDERS; p++) {
      const c = carOn[p];
      setTray(p, p < BAYS ? placeOf(p).x : 0, p < BAYS ? floorY(floorOf(p)) : 0, BAY, Math.PI, p < BAYS ? 0 : 1);
      if (c < 0) continue;
      const { x, y, z, skew } = placeOf(p);
      placeCar(c, x, y, z, Math.PI + (p % 2 ? 1 : -1) * ASKEW * skew);
    }
    for (const t of works.trips) {
      const was = seen.get(t.c);
      if (was && t.run) roll(was, t.at, t.run.from, t.run.to);
      seen.set(t.c, { ...t.at });
    }
    for (const c of seen.keys()) if (!works.trips.some(t => t.c === c)) seen.delete(c);
    for (const [k, { y }] of works.lifts.entries()) setLift(k, y);
    // The red lamps blink twice a second.
    setSignals(works.trips.filter(t => t.stuck >= 0 && t.stuck * 2 % 1 < 0.55).map(t => lampAt(t.at)));
  },
  glow: (dt, now) => stepLamps(dt, now, lit()),
  touch: (now, p) => p < BAYS && wakeAt(now, bay(floorOf(p), colOf(p))),
  pass: wakeTurn,
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('belt', 'Belt speed (m/s)', 0.2, 3, 'Autostacker'),
    paceRow('pull', 'Belt pull (m/s²)', 0.1, 2),
    paceRow('lift', 'Lift speed (m/s)', 0.2, 3),
    paceRow('haul', 'Lift pull (m/s²)', 0.1, 2),
    paceRow('pause', 'Pause between two belts (s)', 0, 2),
    paceRow('jam', 'Runs that jam (share)', 0, 1),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps behind a car stay on (s)', 20, 0.1),
    { id: 'stacker-lamp-rooms', label: 'Light in the rooms', type: 'slider', min: 0, max: 1.5, step: 0.01, value: ROOMS.light, persist: true, onInput: (v: number) => { ROOMS.light = v; setRooms(); } },
  ],
}));
