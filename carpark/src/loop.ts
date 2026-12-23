// The frame loop: it runs while the tower, a car or the camera moves, then stops.
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { sendPallets, setPallet } from './scene/pallets.ts';
import { bayX, DECK, floorY, rowZ, STREET } from './scene/dims.ts';
import { goneAt as cutAt, stepCut } from './scene/cut.ts';
import { runChains } from './scene/chains.ts';
import { hideCar, placeCar, renew, playLean, sendCars, stepCars } from './scene/cars.ts';
import { B, PALLETS, park, R } from './park.ts';
import { setDoor } from './scene/door.ts';
import { stepLamps } from './scene/lamps.ts';
import { stepBeacon } from './scene/beacon.ts';
import { drawHaze, stepHaze } from './scene/haze.ts';
import { D, stepView } from './view.ts';
import { drawFilm, filmGap, filmHolds, filmOwes } from './film.ts';
import { climb, doorAt, driveAt, gateAt, goneAt, lampsAt, layout, nextAt, reach, run, stepRun, tableAt } from './run.ts';
import type { Spot } from './lane.ts';
import { setTable } from './scene/lanes.ts';
import { setGate } from './scene/gate.ts';
import { setHeads } from './scene/heads.ts';
import type { Lit } from './scene/heads.ts';

const at = new Float32Array(PALLETS * 3), rise = new Float32Array(B * R), arms = new Float32Array(PALLETS);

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
    setDoor(doorAt());
    setTable(tableAt());
    setGate(gateAt());
    lit.length = 0;
    if (run.drive >= 0) street(run.drive, driveAt(), lampsAt());
    if (run.gone >= 0) street(run.gone, goneAt());
    if (run.next >= 0) street(run.next, nextAt());
    for (const m of run.leans.splice(0)) playLean(m.c, m, m.age);
    if (dt) sways = stepCars(dt);
    setHeads(lit);
    sendCars();
    drawHaze(shade);
  } finally {
    renderer.render(scene, camera);
    // A frame from outside the loop is a cut.
    drawFilm(!dt);
  }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  if (filmHolds(now)) { state.raf = requestAnimationFrame(loop); return; }
  const slot = filmGap(), gap = (now - (state.lastT || now)) / 1000, dt = Math.min(Math.max(0.05, slot * 1.5), gap);
  state.lastT = now;
  // The watch gets the true time, so it can skip the gaps of a hidden page.
  // A frame that Film holds back is not a slow one.
  D.frame(slot ? Math.max(0, gap - slot) + 1 / 60 : gap);
  let moving = false, lit = false, turning = false;
  try {
    moving = stepRun(dt, c => renew(c, 1 + Math.random() * 1e6));
    lit = stepBeacon(dt, moving);
    // The lamps go off for a run; the chosen car's box stays lit.
    // The last drawn layout says where the car stands.
    const p = run.p;
    if (p < 0 ? stepLamps(dt) : stepLamps(dt, at[3 * p], at[3 * p + 1], at[3 * p + 2])) lit = true;
    if (stepCut(dt, at, p)) lit = true;
    stepHaze(dt);
    turning = stepView(dt);
  } finally {
    // A turn alone moves no shadow.
    const shade = moving || lit || sways || !turning;
    draw(shade && (D.rung < 3 || !(moving || lit) || ++tick % 3 === 0), dt);
  }
  // A still tower ends the loop; a tap or a drag wakes it.
  const moves = moving || lit || turning || sways || held;
  if (filmOwes(moves) || moves) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
