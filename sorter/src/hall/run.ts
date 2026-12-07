// The hall's boot, camera, bar and frame loop.
import { PerspectiveCamera, Vector3 } from 'three';
import { initPage, onQuality, onReducedChange, pixelRatio, reduced, whenVisible } from '../../../shared/stim.js';
import { canvas, fail, held, markReady, qs, renderer, stage, TOY, wait } from '../setup.ts';
import { fill, key, scene } from './build.ts';
import { beltMap } from './surfaces.ts';
import { setRuns } from './parcels.ts';
import { lightRoom } from '../env.ts';
import { swingArms } from './arms.ts';
import { SPEEDS } from './flow.ts';

renderer.shadowMap.enabled = false;
stage.setAttribute('aria-label', 'A huge automated sorting hall. Thousands of parcels ride belts and gates send them into cages by colour.');

// Height, distance, look-at height and depth, and lens. fit is the half width a narrow stage keeps.
const CAM = { h: 25, back: 36, ly: 6, lz: -60, fov: 55, fit: 30 };
const camera = new PerspectiveCamera(CAM.fov, 16 / 9, 1, 600);
const look = new Vector3();
// Seconds of belt time, for the slow camera sway.
let time = 0;
function aim() {
  const sway = reduced() ? 0 : Math.sin(time * 0.06) * 4;
  camera.position.set(sway, CAM.h, CAM.back);
  camera.lookAt(look.set(sway * 0.3, CAM.ly, CAM.lz));
}

// Frames slower than 1/38 s for 2 s drop the pixel ratio once.
const slow = { low: false, avg: 1 / 60, over: 0, t: 0 };
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h, { low: slow.low }));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const tall = 2 * Math.atan(CAM.fit / (CAM.back - CAM.lz) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(CAM.fov, Math.min(78, tall));
  camera.updateProjectionMatrix();
  aim();
}
function slowStep(dt: number) {
  slow.t += dt;
  if (slow.low || slow.t < 4) return;
  slow.avg += (dt - slow.avg) * 0.1;
  slow.over = slow.avg > 1 / 38 ? slow.over + dt : 0;
  if (slow.over > 2) { slow.low = true; resize(); }
}

const SLEEP = +(qs.get('sleep') ?? '') || 60000;
// Milliseconds the belts take to stop.
const EASE = 2000;
const loopState = { raf: 0, last: 0, input: performance.now(), visible: true, ready: false };
// Metres of belt so far; a large start fills every lane.
let belt = 4000;
let pace: keyof typeof SPEEDS = 'busy';

function draw() { renderer.render(scene, camera); }
function loop(now: number) {
  loopState.raf = 0;
  if (!loopState.visible) return;
  const gap = (now - (loopState.last || now)) / 1000;
  const dt = Math.min(0.05, gap);
  loopState.last = now;
  const run = Math.max(0, Math.min(1, 1 - (now - loopState.input - SLEEP) / EASE));
  // The belts wait while the intro holds.
  const sdt = held ? 0 : dt * run;
  belt += SPEEDS[pace] * sdt;
  time += sdt;
  beltMap.offset.y = (belt / 0.5) % 1;
  setRuns(belt);
  swingArms(belt, sdt);
  aim();
  draw();
  if (!held) slowStep(Math.min(0.25, gap));
  if (run > 0) loopState.raf = requestAnimationFrame(loop);
}
function wake() {
  loopState.input = performance.now();
  if (loopState.ready && loopState.visible && !loopState.raf) { loopState.last = performance.now(); loopState.raf = requestAnimationFrame(loop); }
}
const stop = () => { cancelAnimationFrame(loopState.raf); loopState.raf = 0; };

const camRow = (id: keyof typeof CAM, label: string, min: number, max: number, step: number, group?: string) => ({
  id: `hall-${id}`, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; resize(); wake(); },
});
const reset = () => { belt = 4000; time = 0; wake(); };
initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Pace', value: pace, display: 'segments',
    options: [{ value: 'calm', label: 'Calm' }, { value: 'busy', label: 'Busy' }, { value: 'rush', label: 'Rush' }],
    onPick: (id: string) => { pace = id as keyof typeof SPEEDS; wake(); },
  },
  actions: [],
  help: [['watch', 'The hall sorts by itself'], ['pace', 'Set the belt speed']],
  quality: true,
  reset,
  dev: [
    { id: 'hall-key', label: 'Key light', type: 'slider' as const, min: 0, max: 4, step: 0.05, value: key.intensity, group: 'Light', onInput: (v: number) => { key.intensity = v; wake(); } },
    { id: 'hall-fill', label: 'Room fill', type: 'slider' as const, min: 0, max: 4, step: 0.05, value: fill.intensity, onInput: (v: number) => { fill.intensity = v; wake(); } },
    camRow('h', 'Camera height', 3, 38, 0.5, 'Camera'),
    camRow('back', 'Camera back', -60, 48, 0.5),
    camRow('ly', 'Look height', -5, 15, 0.5),
    camRow('lz', 'Look depth', -200, 0, 1),
    camRow('fov', 'Lens', 20, 75, 1),
    camRow('fit', 'Fit width', 6, 80, 1),
  ],
} });

onQuality(() => { resize(); wake(); });
onReducedChange(() => wake());
whenVisible(stage, (v: boolean) => {
  loopState.visible = v;
  if (v) { if (loopState.ready) draw(); wake(); } else { stop(); loopState.last = 0; }
});
new ResizeObserver(() => { resize(); if (loopState.ready) draw(); }).observe(stage);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); });
canvas.addEventListener('webglcontextrestored', () => { lightRoom(scene); draw(); wake(); });
for (const type of ['pointerdown', 'pointermove', 'keydown'] as const) window.addEventListener(type, wake);

(async () => {
  resize();
  setRuns(belt);
  swingArms(belt, 1);
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  draw();
  loopState.ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
  wake();
})().catch(err => { console.error(err); fail(); markReady(); });
