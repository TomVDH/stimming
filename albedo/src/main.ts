// Albedo: a white island city across the water, in the day sun. A still frame for now.
// The page draws on load, resize, a quality change or a Dev row, never in a loop.
import { Scene } from 'three';
import type { Group } from 'three';
import { buildSteps, initPage, onQuality, whenVisible } from '../../shared/stim.js';
import { canvas, fail, markReady, renderer, stage, TOY, wait } from './setup.ts';
import { light, sky, SKY } from './sky.ts';
import { makeCity } from './city.ts';
import { MAP, streetsOnIsland } from './island.ts';
import type { MapKey } from './island.ts';
import { aim, CAM, camera, resize, setTop, viewJSON } from './view.ts';
import { retuneSea, runSea, SEA, sizeWater, water } from './water.ts';
import type { CamKey } from './view.ts';

const scene = new Scene();
scene.add(...sky, water);
let city: { group: Group, free: () => void } | null = null, edge = true, roads: number[][] | undefined, ready = false, visible = true, raf = 0;

const draw = () => { runSea(renderer); renderer.render(scene, camera); };
// One frame, on the next paint.
const redraw = () => {
  if (!ready || !visible || raf) return;
  raf = requestAnimationFrame(() => { raf = 0; draw(); });
};
const build = () => {
  if (city) { scene.remove(city.group); city.free(); }
  city = makeCity(edge, roads && streetsOnIsland(roads));
  scene.add(city.group);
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

initPage({ id: TOY, silent: true, bar: {
  help: [],
  quality: true,
  dev: [
    skyRow('hour', 'Hour', 5, 21, 0.05, 'Light'),
    skyRow('expo', 'Exposure', 0.05, 1.5, 0.01, 'Light'),
    skyRow('haze', 'Seeing, km', 2, 40, 0.5, 'Light'),
    skyRow('white', 'White haze', 0, 1, 0.01, 'Light'),
    skyRow('fill', 'Bounce fill', 0, 2, 0.01, 'Light'),
    camRow('h', 'Height', 20, 600, 1, 'Camera'),
    camRow('turn', 'Turn', -60, 60, 0.5, 'Camera'),
    camRow('tilt', 'Tilt', -30, 30, 0.25, 'Camera'),
    camRow('lens', 'Lens', 12, 80, 1, 'Camera'),
    { id: 'top', label: 'Top down', type: 'toggle' as const, value: false, group: 'Camera',
      onToggle: (on: boolean) => { setTop(on); redraw(); } },
    { id: 'copyView', label: 'Camera', type: 'button' as const, text: 'Copy view JSON', group: 'Lock in',
      onClick: () => { const t = viewJSON(); console.info(t); navigator.clipboard?.writeText(t).catch(() => { /* the console copy stands */ }); } },
    { id: 'sea', label: 'Sea state', type: 'slider' as const, min: 0, max: 0.6, step: 0.01, value: SEA.state, group: 'Water',
      onInput: (v: number) => { SEA.state = v; retuneSea(); redraw(); } },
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

whenVisible(stage, (v: boolean) => { visible = v; if (v) redraw(); });
// The reflection keeps the canvas's size.
const fit = () => { resize(); sizeWater(canvas.width, canvas.height); };
new ResizeObserver(() => { fit(); redraw(); }).observe(stage);
onQuality(() => { fit(); redraw(); });
// A lost context waits; a restored one draws again.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
canvas.addEventListener('webglcontextrestored', () => { retuneSea(); redraw(); });
addEventListener('pagehide', () => { city?.free(); water.dispose(); renderer.dispose(); });

(async () => {
  const step = buildSteps(3, ['The city', 'The shaders', 'The first frame']);
  // The intro paints before the city takes the main thread.
  // Central Singapore's streets, from OpenStreetMap; without them the city keeps its grid.
  const [map] = await Promise.all([fetch('./data/singapore.json').then(r => r.json()).catch(() => null), wait(60)]);
  roads = map?.roads;
  build();
  step();
  fit();
  light();
  // A hidden tab never polls the compile, so a timeout caps the wait.
  await Promise.race([renderer.compileAsync(scene, camera), wait(4000)]);
  step();
  draw();
  step();
  ready = true;
  markReady();
  requestAnimationFrame(() => canvas.classList.add('on'));
})().catch(err => { console.error(err); fail(); markReady(); });
