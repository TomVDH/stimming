// Albedo: a white island city across the water, in the day sun.
// The sea moves for a minute after the last input, then the page sleeps.
import { Scene } from 'three';
import type { Group } from 'three';
import { buildSteps, initPage, onQuality, onReducedChange, quality, reduced, whenVisible } from '../../shared/stim.js';
import { canvas, fail, markReady, renderer, stage, TOY, U, wait } from './setup.ts';
import { deck, DECK, light, lightNow, setAir, sky, SKY, watchMirror } from './sky.ts';
import { BAY, bayConditions } from '../../shared/bay-light.js';
import { pfRain } from '../../shared/precipfield.js';
import { PRECIP_FX } from '../../shared/precip-fx.js';
import { CLOUDDECK_FX } from '../../shared/clouddeck-fx.js';
import { DAYTIME_FX } from '../../shared/daytime-fx.js';
import { WEATHER_FX } from '../../shared/weather-fx.js';
import { fxDev, fxPreset, fxStored } from '../../shared/fx-presets.js';
import { fxRows, fxStart, fxValues } from '../../shared/fxrows.js';
import { makeCity } from './city.ts';
import { MAP, streetsOnIsland } from './island.ts';
import type { MapKey } from './island.ts';
import { aim, CAM, camera, resize, setTop, setView, viewJSON } from './view.ts';
import { makeQuay } from './quay.ts';
import { makePlane } from './plane.ts';
import { makeShafts } from './shafts.ts';
import { drawRain, freeRain } from './rain.ts';
import { mirrorPass, retuneSea, rainSea, SEA, sea, sizeWater, stepSea } from './water.ts';
import type { CamKey } from './view.ts';

const scene = new Scene();
scene.add(...sky, sea.group);
const quay = makeQuay(scene);
const plane = makePlane();
const shafts = makeShafts(quay.citySun);
let high = true;
scene.add(plane.group);
let city: { group: Group, free: () => void } | null = null, edge = true, roads: number[][] | undefined, ready = false, visible = true, raf = 0;

const draw = (dt = 0) => {
  lightNow();
  stepSea(camera);
  U.uStarT.value = SEA.time;
  wx.to(SEA.time);
  deck.move(wx.time, wx.travel);
  deck.view(camera);
  quay.prepare();
  mirrorPass(renderer, scene, camera);
  // On High the towers' shadows darken the lit haze.
  if (high && shafts.live()) shafts.draw(scene, camera);
  else renderer.render(scene, camera);
  quay.draw();
  if (rain.count > 0) drawRain(renderer, camera, dt, wx.wind(), rain);
};
watchMirror(camera);
// High quality marches at half size with 34 steps; Standard at a third with 24.
const setQuality = () => {
  high = quality() === 'high';
  if (high) deck.quality(0.5, 34); else deck.quality(0.34, 24);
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
    const step = Math.min(0.1, (now - lastDraw) / 1000) * pace;
    SEA.time += step;
    plane.move(step, camera, canvas.height);
    draw(step);
    lastDraw = now;
  }
  // A still page draws on until the clouds' frames have settled.
  if (pace > 0 || !deck.settled()) raf = requestAnimationFrame(loop);
}
// One frame on the next paint; a moving sea goes on from there.
const redraw = () => {
  if (!ready || !visible || raf) return;
  lastT = 0;
  lastDraw = 0;
  raf = requestAnimationFrame(loop);
};
const wake = () => { lastInput = performance.now(); redraw(); };

const persist = fxDev(), weather = fxValues(WEATHER_FX, TOY);
SKY.hour = fxValues(DAYTIME_FX, TOY).hour;
weather.fog = Math.min(BAY.fogMax, weather.fog);
// One wind and one clock for the rain, the clouds and the sea.
const wx = bayConditions(weather.storm, weather.fog);
const dropKeys = ['fall', 'radius', 'radiusVar', 'lobe', 'expo'] as const;
const rain = { ...pfRain(wx.air.drops), ...fxPreset(TOY, 'precip'), ...fxStored(TOY, 'precip', [...dropKeys]) };
// Storm drives the drops: a drop row starts from what the storm gives now.
const rainStart = Object.fromEntries(dropKeys.map(k => [k, () => ({ ...pfRain(wx.air.drops), ...fxPreset(TOY, 'precip') } as Record<string, number>)[k]]));
const setWeather = (follow: boolean) => {
  SEA.state = wx.air.sea;
  retuneSea();
  rainSea(wx.air.dimples);
  if (follow) DECK.cover = wx.air.cover;
  setAir(wx.air);
};
// Storm restores the deck and drops. Fog keeps manual edits.
const weatherChanged = (key: string) => {
  wx.set(weather);
  setWeather(key === 'storm');
  if (key === 'storm') {
    Object.assign(rain, pfRain(wx.air.drops));
    for (const k of dropKeys) ui.setting(`precip.${k}`).set(rain[k]);
    ui.slider?.set(weather.storm);
    ui.setting('clouddeck.cover').set(DECK.cover);
  } else ui.setting('fog').set(weather.fog / BAY.fogMax);
  wake();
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

// tools/scenewas.mjs builds the old skies locally. The player never requests them.
const archive = '../shaderbench/scenes/was/';
const versions: { name: string; file: string; commit: string }[] = persist && ['localhost', '127.0.0.1'].includes(location.hostname)
  ? await fetch(archive + 'versions.json').then(async r => r.ok ? (await r.json()).albedoToy ?? [] : []).catch(() => [])
  : [];
const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'View', value: 'quay', onPick: pickView,
    options: [{ value: 'quay', label: 'Quay', key: '1' }, { value: 'skyline', label: 'Skyline', key: '2' }],
  },
  help: [['1', 'Show the quay'], ['2', 'Show the skyline'], ['V', 'Switch views'], ['Home', 'Return to the quay']],
  quality: true,
  slider: { label: 'Weather', min: 0, max: 1, step: 0.01, value: weather.storm, onInput: (v: number) => ui.setting('weather.storm').set(v, true) },
  // A staged 24 h day from shared/daytime.js; a full moon stands high every night.
  settings: [
    { id: 'tod', label: 'Time of day', type: 'slider' as const, min: 0, max: 24, step: 0.01, value: SKY.hour,
      onInput: (v: number) => ui.setting('daytime.hour').set(v, true) },
    { id: 'fog', label: 'Fog', type: 'slider' as const, min: 0, max: 1, step: 0.01, value: weather.fog / BAY.fogMax,
      onInput: (v: number) => ui.setting('weather.fog').set(BAY.fogMax * v, true) },
    // Fine grains turn a low sun red: 0.04 is a clear day, 0.5 forest-fire smoke.
    { id: 'smoke', label: 'Smoke and dust', type: 'slider' as const, min: 0, max: 0.6, step: 0.01, value: SKY.smoke,
      onInput: (v: number) => { SKY.smoke = v; light(); wake(); } },
    { id: 'high', label: 'High cloud', type: 'slider' as const, min: 0, max: 1, step: 0.01, value: DECK.high,
      onInput: (v: number) => ui.setting('clouddeck.high').set(v, true) },
    // The sun of 21 June in Vancouver sets at 21:20 on a slant, so the gold lasts twice as long.
    { id: 'summer', label: 'June sun', type: 'toggle' as const, value: false,
      onToggle: (on: boolean) => { SKY.summer = on ? 1 : 0; light(); wake(); } },
    { id: 'plane', label: 'Airplane', type: 'choice' as const, value: '0', display: 'segments' as const,
      options: [{ value: '0', label: 'Off' }, { value: '1', label: 'Distant' }, { value: '2', label: 'Overhead' }],
      onPick: (v: string) => { plane.set(Number(v)); plane.move(0, camera, canvas.height); wake(); } },
  ],
  // The trial toy of the Dev sheet's tree (stimming-xynf).
  devTree: true,
  dev: [
    ...versions.map(({ name, file, commit }) => ({
      id: `was-${commit}`, label: name, type: 'link' as const, group: 'Versions', href: archive + file, hint: commit,
    })),
    skyRow('expo', 'Exposure', 0.1, 2, 0.01, 'Light'),
    skyRow('haze', 'Haze distance, km', 3, 80, 0.5, 'Light'),
    { id: 'shafts', label: 'Shadow in haze', type: 'slider' as const, min: 0, max: 1, step: 0.01, value: 1, group: 'Light',
      onInput: (v: number) => { shafts.u.value = v; redraw(); } },
    ...fxRows(WEATHER_FX, weather, weatherChanged, { persist, range: { fog: [0, BAY.fogMax, BAY.fogMax * 0.01] } }),
    ...fxRows(PRECIP_FX, rain, wake, { persist, only: dropKeys, start: rainStart })
      .map(row => ({ ...row, group: PRECIP_FX.group })),
    ...fxRows(DAYTIME_FX, SKY, () => { ui.setting('tod').set(SKY.hour); light(); wake(); }, { persist, only: ['hour'], start: fxStart(DAYTIME_FX, TOY) }),
    ...fxRows(CLOUDDECK_FX, DECK, key => {
      if (key === 'high') ui.setting('high').set(DECK.high);
      light(); wake();
    }, { persist, range: { cover: [0, 1, 0.001] }, start: { cover: () => wx.air.cover } }),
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
addEventListener('pagehide', () => { city?.free(); quay.dispose(); plane.dispose(); shafts.dispose(); freeRain(); deck.dispose(); renderer.dispose(); });

(async () => {
  const step = buildSteps(3, ['The city', 'The shaders', 'The first frame']);
  // The intro paints before the city takes the main thread.
  // Central Singapore's streets, from OpenStreetMap; without them the city keeps its grid.
  const [map] = await Promise.all([fetch('./data/singapore.json').then(r => r.json()).catch(() => null), wait(60)]);
  roads = map?.roads;
  build();
  step();
  fit();
  setWeather(fxStored(TOY, 'clouddeck', ['cover']).cover === undefined);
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
