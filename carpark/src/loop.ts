// The frame loop: it runs while the tower, a car or the camera moves, then stops.
import { state } from './state.ts';
import { held, renderer } from './setup.ts';
import { camera, scene } from './scene/world.ts';
import { sendPallets, setPallet } from './scene/pallets.ts';
import { bayX, DECK, floorY, rowZ, STREET } from './scene/dims.ts';
import { runChains } from './scene/chains.ts';
import { cars, renew, sendCars } from './scene/cars.ts';
import { B, EXIT, PALLETS, park, R } from './park.ts';
import { setDoor } from './scene/door.ts';
import { stepLamps } from './scene/lamps.ts';
import { stepBeacon } from './scene/beacon.ts';
import { drawHaze, stepHaze } from './scene/haze.ts';
import { D, stepView } from './view.ts';
import { climb, doorAt, layout, reach, run, stepRun } from './run.ts';

const at = new Float32Array(PALLETS * 3), rise = new Float32Array(B * R), arms = new Float32Array(PALLETS);

// On the last rung a moving tower redraws its shadows every third frame.
let tick = 0;

export function draw(shade = true) {
  try {
    layout(at);
    reach(arms);
    for (let p = 0; p < PALLETS; p++) {
      const x = bayX(at[3 * p]), y = floorY(at[3 * p + 1]), z = rowZ(at[3 * p + 2]);
      setPallet(p, x, y, z, arms[p]);
      const c = park.carOn[p];
      if (c >= 0) { cars[c].position.set(x, y + DECK, z); cars[c].visible = true; }
    }
    sendPallets();
    climb(rise);
    runChains(rise);
    setDoor(doorAt());
    const d = run.drive;
    if (d >= 0) {
      cars[d].visible = run.phase !== 'wait';
      cars[d].position.set(bayX(EXIT % B) - run.off, STREET, rowZ(0));
    }
    sendCars();
    drawHaze(shade);
  } finally { renderer.render(scene, camera); }
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  const gap = (now - (state.lastT || now)) / 1000, dt = Math.min(0.05, gap);
  state.lastT = now;
  // The watch gets the true time, so it can skip the gaps of a hidden page.
  D.frame(gap);
  let moving = false, lit = false, turning = false;
  try {
    moving = stepRun(dt, c => renew(c, 1 + Math.random() * 1e6));
    lit = stepBeacon(dt, moving);
    // The lamps go off for a run; the chosen car's box stays lit.
    // The last drawn layout says where the car stands.
    const p = run.p;
    if (p < 0 ? stepLamps(dt) : stepLamps(dt, at[3 * p], at[3 * p + 1], at[3 * p + 2])) lit = true;
    stepHaze(dt);
    turning = stepView(dt);
  } finally {
    // A turn alone moves no shadow.
    const shade = moving || lit || !turning;
    draw(shade && (D.rung < 3 || !(moving || lit) || ++tick % 3 === 0));
  }
  // A still tower ends the loop; a tap or a drag wakes it.
  if (moving || lit || turning || held) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
