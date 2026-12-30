// The frame loop: it runs while the garage, a car or the camera moves, then stops.
import { reduced } from '../../shared/stim.js';
import { slowTV } from '../../shared/slowtv.js';
import { state } from './state.ts';
import { held } from './setup.ts';
import { sendPallets } from './scene/pallets.ts';
import { STREET } from './scene/dims.ts';
import { hideCar, placeCar, playLean, renew, sendCars, stepCars } from './scene/cars.ts';
import { setDoor, setSignal } from './scene/door.ts';
import { stepBeacon } from './scene/beacon.ts';
import { stepHaze } from './scene/haze.ts';
import { CAM, D, stepView, widen } from './view.ts';
import { garage } from './site.ts';
import { filmGap, filmHolds, filmOwes } from './film.ts';
import { paint } from './picture.ts';
import { jumped, stepRide } from './ride.ts';
import { doorAt, driveAt, gateAt, goAt, goneAt, goneLampsAt, goneTurnAt, lampsAt, street, tableAt, turnAt, waitAt } from './street.ts';
import type { Spot } from './lane.ts';
import { setTable } from './scene/lanes.ts';
import { setGate } from './scene/gate.ts';
import { setHeads } from './scene/heads.ts';
import type { Lit } from './scene/heads.ts';

/** Slow TV: a garage left alone works by itself. */
export const tv = slowTV({ toy: 'carpark', onCalm: () => wake(), onWake: () => wake() });
const calm = () => tv.state === 'calm' && !reduced();

// On the last rung a moving garage redraws its shadows every third frame.
let tick = 0;

// Puts a car on the street, or takes it away.
const lit: Lit[] = [];
function show(c: number, spot: Spot | null, level = 1, beam = 1, turn = 0) {
  if (!spot) { hideCar(c); return; }
  const y = STREET + (garage.rise?.(spot.x) ?? 0);
  placeCar(c, spot.x, y, spot.z, spot.h, true);
  lit.push({ c, spot, y, level, beam, turn });
}

// True while a body still swings on its springs.
let sways = false;
// True while the camera goes with a car.
let rides = false;
export function draw(shade = true, dt = 0) {
  try {
    garage.place();
    sendPallets();
    for (const d of street.doors.keys()) {
      setDoor(d, doorAt(d));
      setTable(d, tableAt(d));
      setSignal(d, goAt(d));
    }
    for (const g of street.gates.keys()) setGate(g, gateAt(g));
    lit.length = 0;
    for (const [i, d] of street.doors.entries()) {
      if (d.drive >= 0) show(d.drive, driveAt(i), lampsAt(i), 1, turnAt(i));
      if (d.gone >= 0) show(d.gone, goneAt(i), goneLampsAt(i), 1, goneTurnAt(i));
      for (const { c, spot, beam, turn } of waitAt(i)) show(c, spot, 1, beam, turn);
    }
    for (const c of street.away) hideCar(c);
    for (const m of street.leans.splice(0)) playLean(m.c, m, m.age);
    if (dt) sways = stepCars(dt);
    rides = stepRide(dt, calm());
    setHeads(lit);
    sendCars();
  } finally {
    // A frame from outside the loop is a cut.
    paint(shade, !dt || jumped());
  }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  if (filmHolds(now)) { state.raf = requestAnimationFrame(loop); return; }
  // The first frame after a wake can carry a time before the wake.
  const slot = filmGap(), gap = Math.max(0, now - (state.lastT || now)) / 1000, dt = Math.min(Math.max(0.05, slot * 1.5), gap);
  state.lastT = now;
  // The watch gets the true time, so it can skip the gaps of a hidden page.
  // A frame that Film holds back is not a slow one.
  D.frame(slot ? Math.max(0, gap - slot) + 1 / 60 : gap);
  let moving = false, lit = false, turning = false, auto = false, drifts = false;
  try {
    // Reduced motion starts nothing by itself.
    auto = garage.auto(dt, calm());
    moving = garage.step(dt, c => renew(c, 1 + Math.random() * 1e6));
    lit = stepBeacon(dt, moving);
    const az = CAM.az;
    if (garage.rush) widen(garage.rush.on());
    turning = stepView(dt);
    if (CAM.az !== az) garage.pass(now / 1000, CAM.az);
    if (garage.glow(dt, now / 1000)) lit = true;
    drifts = garage.drift?.(dt, (tv.state === 'active' || tv.state === 'calm') && !reduced()) ?? false;
    stepHaze(dt);
  } finally {
    // A turn or the water alone moves no shadow.
    const shade = moving || lit || sways || !(turning || drifts);
    draw(shade && (D.rung < 3 || !(moving || lit) || ++tick % 3 === 0), dt);
  }
  // A still garage ends the loop; a tap or a drag wakes it.
  const moves = moving || lit || turning || sways || held || auto || drifts || rides;
  if (filmOwes(moves) || moves) { state.raf = requestAnimationFrame(loop); return; }
  // Woken lamps go off later; until then the page sleeps.
  clearTimeout(nap);
  const t = garage.due() * 1000 - performance.now();
  if (t < Infinity) nap = setTimeout(wake, Math.max(0, t) + 5);
}
let nap: ReturnType<typeof setTimeout> | undefined;
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
