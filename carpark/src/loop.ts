// The frame loop: it runs while the tower, a car or the camera moves, then stops.
import { reduced } from '../../shared/stim.js';
import { slowTV } from '../../shared/slowtv.js';
import { state } from './state.ts';
import { stepAuto } from './auto.ts';
import { held } from './setup.ts';
import { sendPallets, setPallet } from './scene/pallets.ts';
import { bayX, DECK, floorY, rowZ, STREET } from './scene/dims.ts';
import { goneAt as cutAt, stepCut } from './scene/cut.ts';
import { runChains } from './scene/chains.ts';
import { hideCar, placeCar, renew, playLean, sendCars, stepCars } from './scene/cars.ts';
import { B, PALLETS, park, R } from './park.ts';
import { setDoor, setSignal } from './scene/door.ts';
import { stepLamps } from './scene/lamps.ts';
import { stepBeacon } from './scene/beacon.ts';
import { stepHaze } from './scene/haze.ts';
import { CAM, D, stepView } from './view.ts';
import { due, wakeTurn } from './sensors.ts';
import { filmGap, filmHolds, filmOwes } from './film.ts';
import { paint } from './picture.ts';
import { chosen, climb, doorAt, driveAt, gateAt, goAt, goneAt, lampsAt, layout, nextAt, reach, run, stepRun, tableAt } from './run.ts';
import type { Spot } from './lane.ts';
import { setTable } from './scene/lanes.ts';
import { setGate } from './scene/gate.ts';
import { setHeads } from './scene/heads.ts';
import type { Lit } from './scene/heads.ts';

const at = new Float32Array(PALLETS * 3), rise = new Float32Array(B * R), arms = new Float32Array(PALLETS);

/** Slow TV: a garage left alone works by itself. */
export const tv = slowTV({ toy: 'carpark', onCalm: () => wake(), onWake: () => wake() });

// On the last rung a moving tower redraws its shadows every third frame.
let tick = 0;

// Puts a car on the street, or takes it away.
const lit: Lit[] = [];
function street(c: number, spot: Spot | null, level = 1) {
  if (!spot) { hideCar(c); return; }
  placeCar(c, spot.x, STREET, spot.z, spot.h, true);
  lit.push({ c, spot, level });
}

// True while a body still swings on its springs.
let sways = false;
export function draw(shade = true, dt = 0) {
  try {
    layout(at);
    reach(arms);
    for (let p = 0; p < PALLETS; p++) {
      const x = bayX(at[3 * p]), y = floorY(at[3 * p + 1]), z = rowZ(at[3 * p + 2]);
      const cut = cutAt(p);
      setPallet(p, x, y, z, arms[p], cut);
      const c = park.carOn[p];
      if (c >= 0) placeCar(c, x, y + DECK, z, undefined, false, cut);
    }
    sendPallets();
    climb(rise);
    runChains(rise);
    for (const d of run.doors.keys()) {
      setDoor(d, doorAt(d));
      setTable(d, tableAt(d));
      setSignal(d, goAt(d));
    }
    setGate(gateAt());
    lit.length = 0;
    for (const [i, d] of run.doors.entries()) {
      if (d.drive >= 0) street(d.drive, driveAt(i), lampsAt(i));
      if (d.gone >= 0) street(d.gone, goneAt(i));
      if (d.next >= 0) street(d.next, nextAt(i));
    }
    for (const m of run.leans.splice(0)) playLean(m.c, m, m.age);
    if (dt) sways = stepCars(dt);
    setHeads(lit);
    sendCars();
  } finally {
    // A frame from outside the loop is a cut.
    paint(shade, !dt);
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
  let moving = false, lit = false, turning = false, auto = false;
  try {
    // Reduced motion starts nothing by itself.
    auto = stepAuto(dt, tv.state === 'calm' && !reduced());
    moving = stepRun(dt, c => renew(c, 1 + Math.random() * 1e6));
    lit = stepBeacon(dt, moving);
    turning = stepView(dt);
    if (turning) wakeTurn(now / 1000, CAM.az);
    // The lamps go off for a run; the light goes with each chosen car.
    // The last drawn layout says where a car stands.
    const ps = chosen();
    if (stepLamps(dt, now / 1000, ps.map(p => ({ x: at[3 * p], y: at[3 * p + 1], z: at[3 * p + 2] })))) lit = true;
    if (stepCut(dt, at, ps)) lit = true;
    stepHaze(dt);
  } finally {
    // A turn alone moves no shadow.
    const shade = moving || lit || sways || !turning;
    draw(shade && (D.rung < 3 || !(moving || lit) || ++tick % 3 === 0), dt);
  }
  // A still tower ends the loop; a tap or a drag wakes it.
  const moves = moving || lit || turning || sways || held || auto;
  if (filmOwes(moves) || moves) { state.raf = requestAnimationFrame(loop); return; }
  // Woken lamps go off later; until then the page sleeps.
  clearTimeout(nap);
  const t = due() * 1000 - performance.now();
  if (t < Infinity) nap = setTimeout(wake, Math.max(0, t) + 5);
}
let nap: ReturnType<typeof setTimeout> | undefined;
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
