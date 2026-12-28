// The Paternoster, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { rushed } from '../rush.ts';
import { placeCar } from '../scene/cars.ts';
import { setGarage } from '../site.ts';
import { sendCabins, setCabin } from './cabins.ts';
import { runChain } from './chains.ts';
import { AHEAD, CABINS, DECK, loopX, PIN } from './dims.ts';
import { turned } from './lampmap.ts';
import { sendLamps, setLamp, stepLamps } from './lamps.ts';
import { chainAt, PACE, pinAt, placeOf } from './loop.ts';
import { anyCar, fetch, fill, litFor, loops, stepAuto, stepRun } from './run.ts';
import { due, SENSE, setRest, sleep, wakeCabin, wakeTurn } from './sensors.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `paternoster-${id}`, label, type: 'slider' as const, min, max, step, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `paternoster-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});

setGarage(rushed({
  fill(seed, share) { sleep(); fill(seed, share); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    for (const [g, { pos }] of loops.entries()) {
      turned[g].x = pos;
      for (let n = 0; n < CABINS; n++) {
        const p = g * CABINS + n, u = placeOf(n, pos), pin = pinAt(u), chain = chainAt(u), x = loopX(g) + pin.x, y = pin.y - PIN;
        setCabin(p, x, y, loopX(g) + chain.x, chain.y, pin.a);
        setLamp(p, x, y);
        if (carOn[p] >= 0) placeCar(carOn[p], x, y + DECK, 0, AHEAD);
      }
      runChain(g, pos);
    }
    sendCabins();
    sendLamps();
  },
  glow: (dt, now) => stepLamps(dt, now, litFor),
  touch: wakeCabin,
  pass: (now, az) => { wakeTurn(now, az); },
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('chain', 'Chain speed (m/s)', 0.1, 2, 0.05, 'Paternoster'),
    paceRow('pull', 'Chain pull (m/s²)', 0.05, 1, 0.05),
    paceRow('pause', 'Pause before a trip (s)', 0, 3, 0.05),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps of the last trip stay on (s)', 20, 0.1),
  ],
}));
