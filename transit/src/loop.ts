// The frame loop: it runs while the traffic drives, the view turns or a wall moves.
import { state } from './state.ts';
import { held, renderer, TOY } from './setup.ts';
import { filmGap, filmHolds, filmOver, filmOwes } from './film.ts';
import { camera, scene } from './scene/world.ts';
import { CAM, D, look, stepView } from './view.ts';
import { stepCut } from './scene/cut.ts';
import { light } from './scene/signals.ts';
import { crowd, placePeople } from './scene/people.ts';
import { placeRail, rail } from './scene/rail.ts';
import { setSwitches } from './scene/switches.ts';
import { placeRoad, road } from './scene/traffic.ts';
import { V } from './scene/vehicles.ts';
import { stepTime } from './time.ts';
import { conditions, runWeather, wind } from './weather.ts';
import { hideRain, stepRain } from './scene/rain.ts';
import { drawMirror } from './scene/puddle.ts';
import { drawRays, plainLight, raysOn } from './scene/light.ts';
import { flareFaces } from './scene/lamps.ts';
import { reduced } from '../../shared/stim.js';
import { slowTV } from '../../shared/slowtv.js';

/** Left alone, all of it runs down to a stop and the loop ends. An input wakes it. */
export const tv = slowTV({ toy: TOY, calmMs: 0, notice: false, onWake: () => wake() });

const points = () => { const { cross, siding } = rail.blades; setSwitches([cross.at, cross.at, siding.at], rail.signals()); };
// Moves the road, the rails and the people on by dt seconds. True while it drives.
function drive(dt: number): boolean {
  if (reduced() || !tv.running()) return false;
  road.step(dt * tv.level);
  rail.step(dt * tv.level, road);
  placeRoad(dt * tv.level);
  placeRail();
  V.boxes!.update();
  crowd.step(dt * tv.level);
  runWeather(dt * tv.level);
  stepRain(dt * tv.level, conditions.air.air, wind());
  light(road.t);
  points();
  return true;
}

/** Draws the frame: first the view that a wet street mirrors, then the scene. */
function paint(cut = false) {
  drawMirror(() => {
    const back = plainLight(), { lamps } = V.values;
    hideRain(true);
    // A near lamp is far brighter than the screen shows. From afar its mirror image is a speck, so it gets no more.
    const k = 1 - Math.min(1, Math.max(0, (camera.position.distanceTo(look) - 40) / 110));
    flareFaces(1 + 8 * k);
    V.values.lamps = lamps * (1 + 6 * k);
    V.tune();
    return () => { V.values.lamps = lamps; V.tune(); flareFaces(1); hideRain(false); back(); };
  }, raysOn());
  drawRays();
  renderer.render(scene, camera);
  filmOver(cut);
}
/** Draws a still view, with each wall where it belongs. */
export function draw() {
  light(road.t);
  points();
  V.boxes!.update();
  placePeople(CAM.az);
  stepCut(CAM.az, look.y, 0, !state.raf);
  renderer.shadowMap.needsUpdate = true;
  stepRain(0, reduced() ? 0 : conditions.air.air, wind());
  paint(true);
}
function loop(now: number) {
  state.raf = 0;
  if (!state.visible) return;
  if (filmHolds(now)) { state.raf = requestAnimationFrame(loop); return; }
  const gap = (now - (state.lastT || now)) / 1000;
  state.lastT = now;
  // A frame that Film holds back is not a slow one.
  const slot = filmGap();
  D.frame(slot ? Math.max(0, gap - slot) + 1 / 60 : gap);
  let moving = false;
  try {
    const dt = Math.min(0.05, gap), driving = drive(Math.min(0.1, gap)), turning = stepView(dt), lit = stepTime(dt, tv.running() ? tv.level : 0);
    moving = stepCut(CAM.az, look.y, dt, reduced()) || turning || driving || lit;
    if (moving) placePeople(CAM.az);
    renderer.shadowMap.needsUpdate = moving;
  } finally { paint(); }
  if (filmOwes(moving) || moving || held) state.raf = requestAnimationFrame(loop);
}
export function wake() {
  if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
}
