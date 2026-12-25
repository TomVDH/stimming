// The Sky garage, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { DECK, FLATS, levelOf, levelY, sideOf, signOf } from './dims.ts';
import { addPerson, clearPeople, sendPeople } from './figures.ts';
import { HOME, jump, setCab, setHome, stepLamps } from './lamps.ts';
import { PACE } from './lift.ts';
import { home, spotOf } from './people.ts';
import { anyCar, fetch, fill, headOf, litFor, stepAuto, stepRun, TURN, wings, X, Y } from './run.ts';
import { due, SENSE, setRest, sleep, wakeAt, wakeTurn } from './sensors.ts';
import { setCabin, setLift } from './tower.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, group?: string) => ({
  id: `sky-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `sky-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
const homeRow = (id: keyof typeof HOME, label: string) => ({
  id: `sky-lamp-${id}`, label, type: 'slider' as const, min: 0, max: 2, step: 0.01, value: HOME[id], persist: true,
  onInput: (v: number) => { HOME[id] = v; setHome(); },
});

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); jump(home); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (let p = 0; p < FLATS; p++) {
      const s = sideOf(p), x = signOf(s) * X[p], h = headOf(s, TURN[p]);
      setTray(p, x, Y[p], 0, h);
      if (carOn[p] >= 0) placeCar(carOn[p], x, Y[p] + DECK, 0, h);
    }
    clearPeople();
    // At home the owners look at their cars.
    for (let p = 0; p < FLATS; p++) if (home[p]) { const { x, z } = spotOf(p); addPerson(p, x, levelY(levelOf(p)) + 0.01, z, signOf(sideOf(p)) * Math.PI / 2, -1); }
    for (const [s, w] of wings.entries()) {
      setLift(s, w.y, w.turn);
      setCab(s, w.y);
      setCabin(s, w.cabin.y);
      for (const o of w.people) addPerson(o.p, o.x, o.y + 0.02, o.z, o.leg === 'ride' ? 0 : o.face, o.leg === 'lift' || o.leg === 'last' ? o.walk : -1);
    }
    sendPeople();
  },
  glow: (dt, now) => stepLamps(dt, now, litFor, home),
  touch: wakeAt,
  pass: wakeTurn,
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('lift', 'Car lift speed (m/s)', 0.2, 4, 'Sky garage'),
    paceRow('pull', 'Car lift pull (m/s²)', 0.1, 2),
    paceRow('slide', 'Pallet speed (m/s)', 0.2, 3),
    paceRow('shove', 'Pallet pull (m/s²)', 0.1, 2),
    paceRow('pause', 'Pause between steps (s)', 0, 3),
    paceRow('walk', 'Walk (m/s)', 0.4, 4),
    paceRow('cabin', 'People lift speed (m/s)', 0.5, 6),
    paceRow('tug', 'People lift pull (m/s²)', 0.2, 2),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps of the last trip stay on (s)', 20, 0.1),
    senseRow('awake', 'Living rooms lit (share)', 1, 0.01),
    homeRow('rooms', 'Light in the living rooms'),
    homeRow('lobby', 'Light in the lobby'),
  ],
}));
