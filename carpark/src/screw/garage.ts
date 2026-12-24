// The screw tower, as the loop and the bar see it.
import { carOn } from '../lot.ts';
import { placeCar } from '../scene/cars.ts';
import { setTray } from '../scene/pallets.ts';
import { setGarage } from '../site.ts';
import { CELL, DECK, faceOf, PALLETS, STEP } from './dims.ts';
import { NUTLAMP, setNut, stepLamps } from './lamps.ts';
import { anyCar, fetch, fill, screw, served, stepAuto, stepRun, works } from './run.ts';
import { due, SENSE, setRest, sleep, wakeCell, wakeTurn } from './sensors.ts';
import { setTower } from './tower.ts';
import { atStop, bayOf, heightOf, PACE } from './turn.ts';

const paceRow = (id: keyof typeof PACE, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `screw-${id}`, label, type: 'slider' as const, min, max, step, value: PACE[id], persist: true, group,
  onInput: (v: number) => { PACE[id] = v; },
});
const senseRow = (id: keyof typeof SENSE, label: string, max: number, step: number, group?: string) => ({
  id: `screw-${id}`, label, type: 'slider' as const, min: 0, max, step, value: SENSE[id], persist: true, group,
  onInput: (v: number) => { SENSE[id] = v; setRest(); },
});
const nutRow = (id: keyof typeof NUTLAMP, label: string, max: number) => ({
  id: `screw-nut-${id}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: NUTLAMP[id], persist: true,
  onInput: (v: number) => { NUTLAMP[id] = v; setNut(); },
});

setGarage({
  fill(seed) { sleep(); fill(seed); },
  fetch,
  anyCar,
  step: stepRun,
  auto: stepAuto,
  place() {
    const { pos } = screw;
    for (let p = 0; p < PALLETS; p++) {
      const k = bayOf(p, pos), x = CELL * Math.sin(k * STEP), y = heightOf(p, pos), z = CELL * Math.cos(k * STEP), h = faceOf(k);
      setTray(p, x, y, z, h);
      if (carOn[p] >= 0) placeCar(carOn[p], x, y + DECK, z, h);
    }
    setTower(pos);
  },
  glow: (dt, now) => stepLamps(dt, now, works() ? [...served(), ...atStop(screw.to, screw.queue)] : null),
  touch: wakeCell,
  pass: (now, az) => { wakeTurn(now, az, screw.pos); },
  due: () => due(performance.now() / 1000),
  rows: [
    paceRow('turn', 'Tower turn (degrees a second)', 2, 40, 1, 'Screw'),
    paceRow('twist', 'Turn pull (degrees/s²)', 0.5, 15, 0.5),
    paceRow('pause', 'Pause before a turn (s)', 0, 3, 0.05),
    senseRow('rest', 'Lamps on at rest (share)', 1, 0.01, 'Lamp sensors'),
    senseRow('stay', 'Woken lamps stay on (s)', 120, 1),
    senseRow('trail', 'Lamps of the last stop stay on (s)', 20, 0.1),
    nutRow('light', 'Ring lamps (nut and foot)', 5),
    nutRow('rest', 'Ring lamps at rest', 1),
  ],
});
