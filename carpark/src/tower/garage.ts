// The slide-puzzle tower, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { placeCar } from '../scene/cars.ts';
import { setGarage } from '../site.ts';
import { chosen } from '../street.ts';
import { anyCar, stepAuto } from './auto.ts';
import { runChains } from './chains.ts';
import { CUT, goneAt, stepCut } from './cut.ts';
import { B, bayX, DECK, floorY, PALLETS, R, rowZ } from './dims.ts';
import { stepLamps } from './lamps.ts';
import { setPallet } from './pallets.ts';
import { fill, park } from './park.ts';
import { climb, fetch, halt, layout, reach, stepRun } from './run.ts';
import { nearDoors, rushOn, startRush, stepRush, stopRush } from './rush.ts';
import { due, SENSE, setRest, sleep, wakeBox, wakeTurn } from './sensors.ts';
import { TIME, where } from './tower.ts';

// Each pallet's bay, floor and row; each lift's climb; and how far each pallet's arms are out.
const at = new Float32Array(PALLETS * 3), rise = new Float32Array(B * R), arms = new Float32Array(PALLETS);

const timeRow = (id: keyof typeof TIME, label: string, min: number, max: number, group?: string) => ({
  id: `time-${id}`, label, type: 'slider' as const, min, max, step: 0.05, value: TIME[id], persist: true, group,
  onInput: (v: number) => { TIME[id] = v; },
});
const cutRow = (id: keyof typeof CUT, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `cut-${id}`, label, type: 'slider' as const, min, max, step, value: CUT[id], persist: true, group,
  onInput: (v: number) => { CUT[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `sense-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});

setGarage({
  fill(seed) { halt(); stopRush(); sleep(); fill(seed); },
  fetch,
  anyCar,
  step(dt, onArrive) { stepRush(); return stepRun(dt, onArrive); },
  rush: { start: startRush, on: rushOn },
  // Slow TV picks no car while the rush does.
  auto: (dt, on) => stepAuto(dt, on && !rushOn()) || on,
  place() {
    layout(at);
    reach(arms);
    for (let p = 0; p < PALLETS; p++) {
      const x = bayX(at[3 * p]), y = floorY(at[3 * p + 1]), z = rowZ(at[3 * p + 2]);
      const cut = goneAt(p);
      setPallet(p, x, y, z, arms[p], cut);
      if (carOn[p] >= 0) placeCar(carOn[p], x, y + DECK, z, undefined, false, cut);
    }
    climb(rise);
    runChains(rise);
  },
  glow(dt, now) {
    // The lamps go off for a run; the light goes with each chosen car.
    // The last drawn layout says where a car stands.
    const ps = [...chosen(), ...nearDoors()], lit = stepLamps(dt, now, ps.map(p => ({ x: at[3 * p], y: at[3 * p + 1], z: at[3 * p + 2] })));
    return stepCut(dt, at, ps) || lit;
  },
  touch: (now, p) => wakeBox(now, where(park.grid, p)),
  pass: wakeTurn,
  due,
  rows: [
    timeRow('slide', 'Slide one bay (s)', 0.3, 20, 'Tower'),
    timeRow('lift', 'Lift one floor (s)', 0.3, 20),
    timeRow('cross', 'Cross to the other row (s)', 0.3, 20),
    timeRow('pause', 'Pause between moves (s)', 0, 3),
    cutRow('fade', 'Fade (s)', 0.1, 4, 0.05, 'Cutaway'),
    cutRow('wide', 'Opening, half width (m)', 0, 20, 0.1),
    cutRow('high', 'Opening, half height (m)', 0, 10, 0.1),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps behind the car stay on (s)', 20, 0.1),
  ],
});
