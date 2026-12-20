// Albedo: a white island city across the water, in the day sun.
// The sea moves for a minute after the last input, then the page sleeps.
import { Scene } from 'three';
import type { Group } from 'three';
import { buildSteps, initPage, onQuality, onReducedChange, quality, reduced, whenVisible } from '../../shared/stim.js';
import { canvas, fail, markReady, renderer, stage, TOY, U, wait } from './setup.ts';
import { CLOUD, deck, FOG, light, sky, SKY, THICK, watchMirror } from './sky.ts';
import { weather } from '../../shared/weather.js';
import { makeCity } from './city.ts';
import { MAP, streetsOnIsland } from './island.ts';
import type { MapKey } from './island.ts';
import { aim, CAM, camera, resize, setTop, setView, viewJSON } from './view.ts';
import { makeQuay } from './quay.ts';
import { drawRain, freeRain, setRain } from './rain.ts';
import { mirrorPass, retuneSea, rainSea, SEA, sea, sizeWater, stepSea } from './water.ts';
import type { CamKey } from './view.ts';

const scene = new Scene();
scene.add(...sky, sea.group);
const quay = makeQuay(scene);
let city: { group: Group, free: () => void } | null = null, edge = true, roads: number[][] | undefined, ready = false, visible = true, raf = 0;

const draw = () => {
  stepSea(camera);
  CLOUD.uCloudT.value = deck.u.uCdTime.value = U.uStarT.value = SEA.time;
  deck.render(renderer, camera);
  CLOUD.uCdTex.value = deck.texture();
  renderer.getDrawingBufferSize(CLOUD.uCdRes.value);
  quay.prepare();
  mirrorPass(renderer, scene, camera);
  renderer.render(scene, camera);
  quay.draw();
  drawRain(renderer, camera, SEA.time);
};
watchMirror(camera);
// High quality marches at half size with 40 steps; Standard at a third with 28.
const setQuality = () => {
  const high = quality() === 'high';
  if (high) deck.quality(0.5, 40); else deck.quality(0.34, 28);
  quay.quality(high);
};
setQuality();
// The loop draws 30 frames a second.
// Motion eases out over 2 s, a minute after the last input; reduced motion keeps it off.
const SLEEP = 60000, FRAME = 1000 / 30;
let lastInput = performance.now(), lastT = 0, lastDraw = 0, pace = reduced() ? 0 : 1;
function loop(now: number) {
  raf = 0;
  if (!visible) return;
  const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
  lastT = now;
  const awake = !reduced() && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  if (now - lastDraw >= FRAME - 2) {
    SEA.time += Math.min(0.1, (now - lastDraw) / 1000) * pace;
    draw();
    lastDraw = now;
  }
  if (pace > 0) raf = requestAnimationFrame(loop);
}
// One frame on the next paint; a moving sea goes on from there.
const redraw = () => {
  if (!ready || !visible || raf) return;
  lastT = 0;
  lastDraw = 0;
  raf = requestAnimationFrame(loop);
};
const wake = () => { lastInput = performance.now(); redraw(); };

// The Weather slider: 0 is calm, 1 a storm, through the shared weather(k, { fog }).
// The page opens on a calm, clear afternoon, with no fog.
const WEATHER0 = 0.13;
const AIR_NOW = { k: WEATHER0, fog: 0 };
// The skyline stands kilometres off: the Fog slider's top is weather()'s 0.4, about 1 km.
const FOG_MAX = 0.4;
const setWeather = (k: number, fog = AIR_NOW.fog) => {
  AIR_NOW.k = k; AIR_NOW.fog = fog;
  const w = weather(k, { fog });
  // The bay is sheltered: a storm raises the sea state to 0.6 at most.
  // Fog stills the sea as it stills the chop.
  SEA.state = 0.6 * k * (w.chop / weather(k).chop);
  retuneSea();
  FOG.d = w.fogD; FOG.h = w.fogH; FOG.sunK = w.sunK;
  THICK.k = w.haze / weather(WEATHER0).haze;
  CLOUD.uCover.value = w.clouds;
  // The calm opening stays dry: rain starts above it.
  const w0 = weather(WEATHER0), dry = (v: number, v0: number) => Math.max(0, (v - v0) / (1 - v0));
  setRain(dry(w.air, w0.air), w.wind);
  rainSea(dry(w.rings, w0.rings));
  deck.cover(w.clouds);
  light();
};
const build = () => {
  if (city) { scene.remove(city.group); city.free(); }
  city = makeCity(edge, roads && streetsOnIsland(roads));
  scene.add(city.group);
  quay.invalidate();
};

const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); light(); redraw(); },
});
// A map row rebuilds the city once the slider rests.
let rebuild = 0;
const mapRow = (id: MapKey, label: string, min: number, max: number, step: number) => ({
  id, label, type: 'slider' as const, min, max, step, value: MAP[id], group: 'City',
  onInput: (v: number) => { MAP[id] = v; clearTimeout(rebuild); rebuild = setTimeout(() => { build(); redraw(); }, 200); },
});
const skyRow = (id: keyof typeof SKY, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: SKY[id], group,
  onInput: (v: number) => { SKY[id] = v; light(); redraw(); },
});

function pickView(name: string) {
  setView(name);
  ui.setting('top').set(false);
  for (const key of ['h', 'turn', 'tilt', 'lens'] as const) ui.setting(key).set(CAM[key]);
  deck.reset();
  light();
  wake();
}

const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'View', value: 'quay', onPick: pickView,
    options: [{ value: 'quay', label: 'Quay', key: '1' }, { value: 'skyline', label: 'Skyline', key: '2' }],
  },
  help: [['1', 'Show the quay'], ['2', 'Show the skyline'], ['V', 'Switch views'], ['Home', 'Return to the quay']],
  quality: true,
  slider: { label: 'Weather', min: 0, max: 1, step: 0.01, value: WEATHER0, onInput: (v: number) => { setWeather(v); wake(); } },
  // A staged 24 h day from shared/daytime.js; a full moon stands high every night.
  settings: [
    { id: 'tod', label: 'Time of day', type: 'slider' as const, min: 0, max: 24, step: 0.01, value: SKY.hour,
      onInput: (v: number) => { SKY.hour = v; light(); wake(); } },
    { id: 'fog', label: 'Fog', type: 'slider' as const, min: 0, max: 1, step: 0.01, value: 0,
      onInput: (v: number) => { setWeather(AIR_NOW.k, FOG_MAX * v); wake(); } },
  ],
  dev: [
    skyRow('expo', 'Exposure', 0.05, 1.5, 0.01, 'Light'),
    skyRow('haze', 'Seeing, km', 2, 40, 0.5, 'Light'),
    skyRow('white', 'White haze', 0, 1, 0.01, 'Light'),
    skyRow('fill', 'Bounce fill', 0, 2, 0.01, 'Light'),
    camRow('h', 'Height', 20, 600, 1, 'Camera'),
    camRow('turn', 'Turn', -60, 60, 0.5, 'Camera'),
    camRow('tilt', 'Tilt', -30, 30, 0.01, 'Camera'),
    camRow('lens', 'Lens', 12, 80, 1, 'Camera'),
    { id: 'top', label: 'Top down', type: 'toggle' as const, value: false, group: 'Camera',
      onToggle: (on: boolean) => { setTop(on); light(); redraw(); } },
    { id: 'copyView', label: 'Camera', type: 'button' as const, text: 'Copy view JSON', group: 'Lock in',
      onClick: () => { const t = viewJSON(); console.info(t); navigator.clipboard?.writeText(t).catch(() => { /* the console copy stands */ }); } },
    { id: 'seaTime', label: 'Moment, s', type: 'slider' as const, min: 0, max: 120, step: 0.5, value: SEA.time, group: 'Water',
      onInput: (v: number) => { SEA.time = v; retuneSea(); redraw(); } },
    { id: 'reach', label: 'Mirror reach, m', type: 'slider' as const, min: 200, max: 8000, step: 50, value: SEA.reach, group: 'Water',
      onInput: (v: number) => { SEA.reach = v; retuneSea(); redraw(); } },
    { id: 'edge', label: 'Edge City', type: 'toggle' as const, value: edge, group: 'City',
      onToggle: (on: boolean) => { edge = on; build(); redraw(); } },
    mapRow('zoom', 'Map zoom', 1, 4, 0.05),
    mapRow('east', 'Map east, km', -3, 3, 0.05),
    mapRow('north', 'Map north, km', -3, 3, 0.05),
  ],
} });

document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key !== 'Home' && e.key.toLowerCase() !== 'v') return;
  if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (document.querySelector('.sg-sheet:not([hidden]), .intro.is-gated')) return;
  e.preventDefault();
  ui.choice?.set(e.key === 'Home' || ui.choice.value === 'skyline' ? 'quay' : 'skyline', true);
});

whenVisible(stage, (v: boolean) => { visible = v; if (v) wake(); else { cancelAnimationFrame(raf); raf = 0; } });
stage.addEventListener('pointerdown', wake);
stage.addEventListener('keydown', wake);
onReducedChange(wake);
// The reflection keeps the canvas's size.
const fit = () => { resize(); sizeWater(canvas.width, canvas.height); };
new ResizeObserver(() => { fit(); redraw(); }).observe(stage);
onQuality(() => { fit(); setQuality(); redraw(); });
// A lost context waits; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
canvas.addEventListener('webglcontextrestored', () => { quay.invalidate(); retuneSea(); redraw(); });
addEventListener('pagehide', () => { city?.free(); quay.dispose(); freeRain(); deck.dispose(); renderer.dispose(); });

(async () => {
  const step = buildSteps(3, ['The city', 'The shaders', 'The first frame']);
  // The intro paints before the city takes the main thread.
  // Central Singapore's streets, from OpenStreetMap; without them the city keeps its grid.
  const [map] = await Promise.all([fetch('./data/singapore.json').then(r => r.json()).catch(() => null), wait(60)]);
  roads = map?.roads;
  build();
  step();
  fit();
  setWeather(WEATHER0);
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  step();
  draw();
  step();
  ready = true;
  markReady();
  wake();
  requestAnimationFrame(() => canvas.classList.add('on'));
})().catch(err => { console.error(err); fail(); markReady(); });
