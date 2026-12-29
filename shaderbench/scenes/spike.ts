// The scenes' own trial page: one scene, its views, moves and knobs.
// ?scene=<id>, ?gl for WebGL2, ?film for the raw GLSL film on the frame.
// ?was=<version> opens an earlier version, built by tools/scenewas.mjs; V steps through them.
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, WebGPURenderer } from 'three/webgpu';
import { makeCamera, makeShoot, MOVES, SCENES } from './index.js';
import { startRenderer } from '../../shared/backend.js';
import type { Move, ViewName } from './camera.js';
import type { LabScene, MakeScene } from './types.js';

const q = new URLSearchParams(location.search), id = q.get('scene') ?? Object.keys(SCENES)[0];
const host = document.getElementById('view')!, panel = document.getElementById('panel')!, read = document.getElementById('read')!;
const withFilm = q.has('film');

let canvas = document.createElement('canvas');
host.append(canvas);
// A raw GLSL pass needs the context before three takes it.
const raw = withFilm ? canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' }) : null;
const { renderer, backend } = await startRenderer(WebGPURenderer, {
  canvas, antialias: false, search: location.search, ...(raw ? { context: raw, forceWebGL: true } : {}),
} as any);
canvas = renderer.domElement;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;

// Earlier versions of the scene, when this copy of the site has them.
const was: { name: string; file: string; make: string }[] = await fetch(new URL('./was/versions.json', import.meta.url)).then(r => (r.ok ? r.json() : {})).then(x => x[id] ?? []).catch(() => []);
const NOW = 'Now', names = [...was.map(v => v.name), NOW];
const makeOf = async (name: string): Promise<MakeScene> => {
  const v = was.find(x => x.name === name);
  return v ? (await import(new URL(`./was/${v.file}`, import.meta.url).href))[v.make] : SCENES[id].load();
};
let version = names.includes(q.get('was') ?? '') ? q.get('was')! : NOW;
let lab: LabScene = (await makeOf(version))(renderer);
const camera = new PerspectiveCamera(40, 1, lab.near, lab.far);
const cam = makeCamera(camera, lab);
let shoot = makeShoot(renderer, lab, camera);
const film = raw ? (await import('../../shared/film-gl.js')).makeFilm(raw, { look: { grain: 0.6, vignette: 0.6, halation: 0.5 } as any }) : null;

const s = { view: (q.get('view') ?? 'wide') as ViewName, move: 'still' as Move, play: false, film: !!film };
const start = (l: LabScene): Record<string, number> => {
  const values = Object.fromEntries(l.knobs.map(k => [k[0], Number(q.get(k[0]) ?? k[5])]));
  for (const [key, choices] of Object.entries(l.loads ?? {})) {
    for (const [k, x] of Object.entries(choices[values[key]] ?? {})) if (!q.has(k)) values[k] = x;
  }
  return values;
};
let vals = start(lab);
// Each version keeps its own knobs; the hour is common to all.
// Keep the numbers, not a city, a 4K shadow map and a cloud deck per version.
const kept = new Map([[version, vals]]);
let request = 0;
async function pickVersion(name: string) {
  const ticket = ++request;
  if (name === version) { stat(); return; }
  read.textContent = 'Loading…';
  const make = await makeOf(name).catch(() => null);
  if (ticket !== request) return;
  if (!make) { read.textContent = `${name} could not load.`; return; }
  const next = make(renderer);
  await next.ready;
  if (ticket !== request) { next.dispose(); return; }
  const hour = vals.hour;
  lab.dispose();
  shoot.dispose();
  lab = next;
  shoot = makeShoot(renderer, lab, camera);
  cam.scene(lab);
  version = name;
  vals = kept.get(name) ?? start(lab);
  kept.set(name, vals);
  if (hour !== undefined) vals.hour = hour;
  lab.set(vals);
  const url = new URL(location.href);
  url.searchParams.set('was', name);
  history.replaceState(null, '', url);
  looks();
  knobs();
  versionPaint();
  ask();
}
let raf = 0, last = 0, owed = 0;

const size = () => {
  const w = host.clientWidth || 1, h = host.clientHeight || 1;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  ask();
};
const draw = (now: number) => {
  cam.pose();
  shoot.draw(canvas.width, canvas.height);
  shoot.show();
  if (film) {
    film.set(s.film ? film.look : null);
    film.render(now, {
      proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements,
      view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements, depth: shoot.handles()?.depth ?? null,
    } as any);
    shoot.reset();
  }
};
const loop = (now: number) => {
  raf = 0;
  if (document.hidden) { last = 0; return; }
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  if (s.play) { lab.update(dt); cam.advance(dt, 1); }
  draw(now);
  if (owed > 0) owed--;
  if (s.play || owed > 0 || !(lab.settled?.() ?? true)) raf = requestAnimationFrame(loop);
  else { last = 0; stat(); }
};
// Two draws: the first one compiles.
const ask = () => { owed = 2; if (!raf) raf = requestAnimationFrame(loop); };
const stat = () => {
  const r = renderer.info.render, m = renderer.info.memory;
  read.textContent = `${backend} · ${canvas.width} x ${canvas.height}\n${r.drawCalls} draws · ${(r.triangles / 1000).toFixed(0)}k triangles\n${m.geometries} geometries · ${m.textures} textures`;
};
setInterval(() => { if (s.play) stat(); }, 1000);

/* ---------- the panel ---------- */
const seg = (name: string, list: readonly string[], now: () => string, pick: (v: string) => void) => {
  const row = document.createElement('div'), box = document.createElement('div');
  row.className = 'r';
  box.className = 'seg';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', name);
  row.append(Object.assign(document.createElement('span'), { textContent: name }), box);
  const paint = () => { for (const b of box.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.v === now())); };
  for (const v of list) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: v[0].toUpperCase() + v.slice(1) });
    b.dataset.v = v;
    b.addEventListener('click', () => { pick(v); paint(); ask(); });
    box.append(b);
  }
  paint();
  panel.append(row);
};
const go = (k: string, v: string | null) => { const u = new URL(location.href); v === null ? u.searchParams.delete(k) : u.searchParams.set(k, v); location.href = u.href; };
seg('Scene', Object.keys(SCENES), () => id, v => go('scene', v));
if (was.length) {
  seg('Version', names, () => version, v => { pickVersion(v); });
  const row = panel.lastElementChild!;
  row.setAttribute('title', 'V steps through the versions.');
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'v' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    pickVersion(names[(names.indexOf(version) + 1) % names.length]);
  });
}
function versionPaint() { for (const b of panel.querySelectorAll<HTMLElement>('[aria-label="Version"] button')) b.setAttribute('aria-pressed', String(b.dataset.v === version)); }
seg('Backend', ['webgpu', 'webgl2'], () => backend, v => go('gl', v === 'webgl2' ? '1' : null));
seg('View', ['wide', 'medium', 'close'], () => s.view, v => { s.view = v as ViewName; cam.view(s.view); });
seg('Move', MOVES, () => s.move, v => { s.move = v as Move; cam.move(s.move); });
seg('Run', ['pause', 'play'], () => (s.play ? 'play' : 'pause'), v => { s.play = v === 'play'; last = 0; });
if (film) seg('Film', ['off', 'on'], () => (s.film ? 'on' : 'off'), v => { s.film = v === 'on'; });
if (q.has('from')) {
  const row = document.createElement('div');
  row.className = 'seg';
  const back = document.createElement('a');
  back.href = `../?m=${encodeURIComponent(q.get('from')!)}`;
  back.textContent = '‹ Back to Shader bench';
  row.append(back);
  panel.prepend(row);
}
function looks() {
  panel.querySelector('[aria-label="Look"]')?.parentElement?.remove();
  if (!lab.looks) return;
  let look = '';
  seg('Look', Object.keys(lab.looks), () => look, v => { look = v; Object.assign(vals, start(lab), lab.looks?.[v]); lab.set(vals); knobs(); });
  panel.insertBefore(panel.lastElementChild!, box);
}
const box = document.createElement('div');
panel.append(box);
looks();
function knobs() {
  box.replaceChildren();
  for (const [k, label, lo, hi, step, , hint] of lab.knobs) {
    const row = document.createElement('label'), out = document.createElement('output');
    const inp = Object.assign(document.createElement('input'), { type: 'range', min: String(lo), max: String(hi), step: String(step) });
    inp.value = String(vals[k]);
    out.textContent = inp.value;
    row.title = hint ?? '';
    row.append(Object.assign(document.createElement('span'), { textContent: label }), inp, out);
    inp.addEventListener('input', () => {
      vals[k] = Number(inp.value);
      out.textContent = inp.value;
      const patch = lab.loads?.[k]?.[vals[k]];
      lab.set({ [k]: vals[k], ...patch });
      if (patch) { Object.assign(vals, patch); knobs(); }
      ask();
    });
    box.append(row);
  }
}
knobs();

/* ---------- the hand ---------- */
host.addEventListener('pointerdown', e => { if (e.target === canvas) canvas.setPointerCapture(e.pointerId); });
host.addEventListener('pointermove', e => { if (canvas.hasPointerCapture(e.pointerId)) { cam.drag(e.movementX, e.movementY, host.clientHeight); ask(); } });
host.addEventListener('wheel', e => { e.preventDefault(); cam.zoom(Math.exp(-e.deltaY * 0.001)); ask(); }, { passive: false });
host.addEventListener('dblclick', () => { cam.home(); ask(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });

lab.set(vals);
cam.view(s.view);
new ResizeObserver(size).observe(host);
size();
await lab.ready;
ask();
const set = (v: Record<string, number>) => { Object.assign(vals, v); lab.set(vals); knobs(); ask(); };
Object.assign(window, { cam, renderer, camera, ask, pickVersion, set });
