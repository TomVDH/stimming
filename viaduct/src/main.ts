import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { initPage, whenVisible, pixelRatio, quality, onQuality } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

type Vec3 = [number, number, number];
interface Orb {
  pos: THREE.Vector3;
  color: Vec3;
  k: number;
  size: number;
  train?: boolean;
}
interface PostSpec {
  expo?: number;
  bloom: Vec3;
  orbK?: number;
  orbSize?: number;
  tint: string | Vec3;
  vig: number;
  vigIn: number;
  grain: number;
}
interface TuneKnob {
  group: string;
  key: string;
  label: string;
  type?: 'color';
  min?: number;
  max?: number;
  step?: number;
  bake?: boolean;
  def?: number | string;
  get(): number | string;
  set(v: number | string): void;
  sync?: () => void;
}
interface SceneInstance {
  readonly run: { queued: boolean; parked: boolean };
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  frame(w: number, h: number, pr: number): void;
  bake?(renderer: THREE.WebGLRenderer): void;
  tune?: { list: TuneKnob[]; set(key: string, v: number | string): boolean };
  dispose(): void;
  orbs?: Orb[];
  update?(dt: number, pace: number): void;
  tap?(ndc?: THREE.Vector2): void;
  steer?(ndc: THREE.Vector2): void;
  release?(): void;
  lively(): boolean;
  lower?(rung: number): void;
  post: PostSpec;
}

// The shell builds the bar from this spec; Settings holds Quality.
const ui = initPage({ id: 'viaduct', silent: true, bar: {
  choice: {
    label: 'Scene', value: 'port',
    options: [{ value: 'pass', label: 'Pass', key: '1' }, { value: 'port', label: 'Port', key: '2' }],
    onPick: id => show(id),
  },
  actions: [{ verb: 'add', noun: 'Train', key: 'space', onPress: () => { cur?.tap?.(); wake(); } }],
  quality: true,
  help: [
    ['click', 'Send a train or cancel its return', 'Pass'],
    ['click the sky', 'Send a train or cancel its return', 'Port'],
    ['click the train', 'Ride beside the train', 'Port'],
    ['click during a ride', 'Return to the wide view', 'Port'],
    ['click the water', 'Make a ripple', 'Port'],
    ['drag', 'Aim the searchlight', 'Port'],
    ['hold', 'Keep the searchlight still', 'Port'],
    ['space', 'Send a train or cancel its return', 'Train'],
    ['enter', 'Send a train or select a control', 'Train'],
    ['1', 'Go to Pass', 'Scene'], ['2', 'Go to Port', 'Scene'],
  ],
} });
const trainAction = ui.action('add');
const stage = document.getElementById('stage')!;
const fail = stage.querySelector<HTMLElement>('.fail')!;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} } };
const SCENES: Record<string, () => Promise<{ build: () => SceneInstance }>> = { pass: () => import('./pass.js'), port: () => import('./port.js') };
let markReady!: () => void;
const sceneReady = new Promise<void>(r => { markReady = r; });

// The intro holds until the page, the font and the first scene are ready.
const loaded = new Promise<Event | void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, sceneReady]) });

let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  fail.hidden = false; markReady();
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const canvas = renderer.domElement;
stage.prepend(canvas);

/* ---------- K2: bloom ---------- */
// Half-resolution bloom on a float target; only bright sources cross the threshold.
function makeBloom(strength: number, radius: number, threshold: number) {
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  const full = bloom.setSize.bind(bloom);
  bloom.setSize = (w: number, h: number) => full(Math.max(1, w / 2), Math.max(1, h / 2));
  return bloom;
}
/* ---------- end K2 ---------- */

/* ---------- K2: orbs ---------- */
// Soft glows round the brightest lamps, squashed sideways, so light bleeds into haze.
const ORB_N = 24;
function makeOrbs() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uOP: { value: Array.from({ length: ORB_N }, () => new THREE.Vector3()) },
      uOC: { value: Array.from({ length: ORB_N }, () => new THREE.Vector4()) },
      uN: { value: 0 },
      uAsp: { value: 1 },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec3 uOP[${ORB_N}];
    uniform vec4 uOC[${ORB_N}];
    uniform int uN;
    uniform float uAsp;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      for (int i = 0; i < ${ORB_N}; i++) {
        if (i >= uN) break;
        vec2 d = vUv - uOP[i].xy;
        float r = length(vec2(d.x * uAsp * 0.6, d.y));
        // A tight core and a wide skirt; z holds the orb size.
        c += uOC[i].rgb * uOC[i].w * (exp(-r * 40.0 / uOP[i].z) + 0.35 * exp(-r * 9.0 / uOP[i].z));
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
}
// Each frame, project the orbs to the screen; hidden ones get no glow.
const tmpV = new THREE.Vector3();
function placeOrbs(pass: ShaderPass, s: SceneInstance) {
  const list = s.orbs || [];
  // The camera matrices must be current before projecting.
  s.camera.updateMatrixWorld();
  let n = 0;
  for (const o of list) {
    if (n >= ORB_N) break;
    tmpV.copy(o.pos).project(s.camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.3 || Math.abs(tmpV.y) > 1.3) continue;
    pass.uniforms.uOP.value[n].set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, o.size * look.orbSize);
    pass.uniforms.uOC.value[n].set(o.color[0], o.color[1], o.color[2], o.k * look.orbK);
    n++;
  }
  pass.uniforms.uN.value = n;
  pass.uniforms.uAsp.value = size.w / size.h;
}
/* ---------- end K2 ---------- */

/* ---------- K2: grade ---------- */
// Linear grade before tone mapping: haze lift, vignette, fixed grain.
function makeGrade({ tint, vig, vigIn, grain }: PostSpec) {
  // A hex tint uses the tune panel's scale: colour over 40.
  if (typeof tint === 'string') { const c = new THREE.Color(tint); tint = [c.r / 40, c.g / 40, c.b / 40]; }
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTint: { value: new THREE.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain;
    varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb + uTint;
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= 1.0 + (h(vUv * uRes) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}
/* ---------- end K2 ---------- */

// One scene lives at a time; a switch disposes the old one.
let rung = 0, bloomPass: UnrealBloomPass | null = null;
// Page-level look knobs: exposure and lamp orbs.
const look = { orbK: 1, orbSize: 1 };
let cur: SceneInstance | null = null, composer: EffectComposer | null = null, grade: ShaderPass | null = null, orbPass: ShaderPass | null = null, size = { w: 1, h: 1, dpr: 1 }, loading = 0;
// High with no slow-frame step takes four MSAA samples.
// Other cases take two; rung 3 takes none.
const samples = () => (rung >= 3 ? 0 : quality() === 'high' && rung === 0 ? 4 : 2);
const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: samples() });
// Only a scene switch builds the chain; the old passes dispose.
function disposeChain() {
  for (const p of composer?.passes || []) p.dispose?.();
  composer?.dispose();
  composer = null;
}
function chain(s: SceneInstance) {
  disposeChain();
  composer = new EffectComposer(renderer, target());
  composer.addPass(new RenderPass(s.scene, s.camera));
  orbPass = makeOrbs();
  composer.addPass(orbPass);
  bloomPass = makeBloom(...s.post.bloom);
  composer.addPass(bloomPass);
  grade = makeGrade(s.post);
  composer.addPass(grade);
  composer.addPass(new OutputPass());
}
// A new sample count swaps the targets.
// The passes and their tuned values stay.
function retarget() {
  if (composer && composer.renderTarget1.samples !== samples()) composer.reset(target());
}
function resize() {
  if (lost || closedPage) return;
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // High falls back to Standard first. Later steps cap both modes.
  const budget = rung >= 3 ? 600000 : rung === 2 ? 1000000 : 1600000;
  size = { w, h, dpr: pixelRatio(w, h, { maxDpr: rung >= 2 ? 1 : 1.5, budget, low: rung >= 1 }) };
  renderer.setPixelRatio(size.dpr);
  renderer.setSize(size.w, size.h, false);
  if (!cur) return;
  composer!.setPixelRatio(size.dpr);
  composer!.setSize(size.w, size.h);
  grade!.uniforms.uRes.value.set(size.w * size.dpr, size.h * size.dpr);
  cur.frame(size.w, size.h, size.dpr);
  // Scenes with a matte painting re-bake their still layers here.
  cur.bake?.(renderer);
  cur.update?.(0, pace);
  draw();
}
let visible = !document.hidden, lost = false, closedPage = false;
function draw() {
  if (!cur || !visible || lost || closedPage) return;
  trainAction.pressed = cur.run.queued;
  trainAction.label = cur.run.queued ? 'Queued' : '+ Train';
  placeOrbs(orbPass!, cur);
  composer!.render();
}

/* Frame loop: full rate in an event, 30 fps while drifting, then sleep. */
const reducedRM = matchMedia('(prefers-reduced-motion: reduce)');
// QA can shorten the sleep with ?sleep=<ms>.
const SLEEP = +new URLSearchParams(location.search).get('sleep')! || 60000;
let raf = 0, lastT = 0, lastDraw = 0, lastInput = performance.now(), pace = reducedRM.matches ? 0 : 1;
function loop(now: number) {
  raf = 0;
  if (!cur?.update || !visible) return;
  const dt = Math.min(0.05, Math.max(0, (now - (lastT || now)) / 1000));
  lastT = now;
  // Ambient motion eases out over 2 s once idle, and stays off in reduced motion.
  const awake = !reducedRM.matches && now - lastInput < SLEEP;
  pace = awake ? Math.min(1, pace + dt / 2) : Math.max(0, pace - dt / 2);
  const lively = cur.lively();
  if (!lively && !awake && pace === 0) { draw(); return; }
  try {
    if (lively || now - lastDraw >= 31) {
      // A drift frame covers the gap since the last draw, never more than 0.1 s.
      cur.update(lively ? dt : Math.min(0.1, Math.max(dt, (now - lastDraw) / 1000)), pace);
      draw();
      watch(now, lively);
      lastDraw = now;
    }
  } finally {
    if (visible && !lost && !closedPage) raf = requestAnimationFrame(loop);
  }
}
/* Performance ladder: slow frames step quality down a rung, never back up. */
let watchFrom = 0, watchN = 0, watchSum = 0, prevDraw = 0;
function watch(now: number, lively: boolean) {
  const gap = Math.min(200, now - prevDraw);
  prevDraw = now;
  if (!watchFrom) { watchFrom = now; return; }
  // Measure after 4 s of motion, over windows of 2 s.
  if (now - watchFrom < 4000) return;
  watchN++; watchSum += gap;
  if (watchN < 2 || now - watchFrom < 6000) return;
  const want = lively ? 1000 / 38 : 1000 / 22;
  if (watchSum / watchN > want && rung < 3) {
    rung++;
    cur!.lower?.(rung);
    retarget();
    resize();
  }
  watchFrom = now - 4000; watchN = watchSum = 0;
}
function wake() {
  lastInput = performance.now();
  if (!raf && visible && !lost && !closedPage && cur?.update) {
    watchFrom = watchN = watchSum = 0;
    lastT = lastDraw = lastInput;
    raf = requestAnimationFrame(loop);
  }
}
function stop() {
  cancelAnimationFrame(raf);
  raf = lastT = 0;
  if (press) endPress(false);
}
const offVisible = whenVisible(stage, v => {
  visible = v;
  if (!v) { stop(); return; }
  draw(); wake();
});
reducedRM.addEventListener('change', wake);

/* Pointer: a press is a tap unless it moves 8 px or holds 260 ms. */
let press: { id: number; x: number; y: number; steer: boolean; ndc: THREE.Vector2 } | null = null, holdTimer = 0;
const ndcOf = (e: PointerEvent) => {
  const r = stage.getBoundingClientRect();
  return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
};
stage.addEventListener('pointerdown', e => {
  if (press || !e.isPrimary || e.button !== 0) return;
  stage.setPointerCapture(e.pointerId);
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, steer: false, ndc: ndcOf(e) };
  // A hold aims the searchlight where the pointer rests.
  holdTimer = setTimeout(() => { if (press) { press.steer = true; cur?.steer?.(press.ndc); wake(); } }, 260);
  wake();
});
stage.addEventListener('pointermove', e => {
  if (press?.id !== e.pointerId) return;
  press.ndc = ndcOf(e);
  if (!press.steer && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { press.steer = true; clearTimeout(holdTimer); }
  if (press.steer) { cur?.steer?.(press.ndc); wake(); }
});
function endPress(tap: boolean) {
  clearTimeout(holdTimer);
  if (press && tap && !press.steer) cur?.tap?.(press.ndc);
  if (press?.steer) cur?.release?.();
  press = null; wake();
}
stage.addEventListener('pointerup', e => { if (press?.id === e.pointerId) endPress(true); });
stage.addEventListener('pointercancel', e => { if (press?.id === e.pointerId) endPress(false); });
stage.addEventListener('lostpointercapture', e => { if (press?.id === e.pointerId) endPress(false); });
addEventListener('blur', () => { if (press) endPress(false); });

let pending = '';
async function show(id: string) {
  if (lost || closedPage || id === pending) return;
  const ticket = ++loading;
  pending = id;
  trainAction.disabled = true;
  let next: SceneInstance | undefined;
  try {
    // Picking the active scene cancels a pending switch.
    if (cur && stage.dataset.scene === id) return;
    const { build } = await SCENES[id]();
    if (ticket !== loading) return;
    next = build();
    if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(next.scene, next.camera);
    else renderer.compile(next.scene, next.camera);
    if (ticket !== loading) return;
    if (press) endPress(false);
    clearTimeout(bakeTimer);
    cur?.dispose();
    cur = next;
    renderer.toneMappingExposure = cur.post.expo ?? 1;
    look.orbK = cur.post.orbK ?? 1; look.orbSize = cur.post.orbSize ?? 1;
    chain(cur);
    cur.lower?.(rung);
    tuneScene(id);
    resize();
    store.set('stimming.viaduct.scene', id);
    stage.dataset.scene = id;
    canvas.classList.add('on');
    fail.hidden = true;
  } catch (err) {
    if (ticket !== loading) return;
    console.error(err);
    if (cur && cur !== next && stage.dataset.scene) {
      ui.choice?.set(stage.dataset.scene);
    } else {
      cur = null;
      disposeChain();
      canvas.classList.remove('on');
      fail.hidden = false;
    }
  } finally {
    if (next && next !== cur) next.dispose();
    if (ticket === loading) {
      pending = '';
      trainAction.disabled = !cur || cur.run.parked;
      markReady();
      wake();
    }
  }
}

/* ---------- tune panel (?tune) ---------- */
// Lists every knob of the scene and the post chain. Changes save per scene.
const TUNING = new URLSearchParams(location.search).has('tune');
const postKnobs = (): TuneKnob[] => {
  const g = grade!.uniforms, col = { get: () => '#' + new THREE.Color(g.uTint.value.x * 40, g.uTint.value.y * 40, g.uTint.value.z * 40).getHexString(), set: (h: string) => { const c = new THREE.Color(h); g.uTint.value.set(c.r / 40, c.g / 40, c.b / 40); } };
  const k = (key: string, label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void): TuneKnob => ({ group: 'Post', key, label, min, max, step, get, set });
  return [
    k('expo', 'Exposure', 0.2, 3, 0.01, () => renderer.toneMappingExposure, v => { renderer.toneMappingExposure = v; }),
    k('bloom', 'Bloom strength', 0, 3, 0.01, () => bloomPass!.strength, v => { bloomPass!.strength = v; }),
    k('bloomR', 'Bloom radius', 0, 1.5, 0.01, () => bloomPass!.radius, v => { bloomPass!.radius = v; }),
    k('bloomT', 'Bloom threshold', 0, 3, 0.01, () => bloomPass!.threshold, v => { bloomPass!.threshold = v; }),
    k('orbK', 'Lamp glow', 0, 4, 0.01, () => look.orbK, v => { look.orbK = v; }),
    k('orbSize', 'Lamp glow size', 0.2, 4, 0.01, () => look.orbSize, v => { look.orbSize = v; }),
    k('vig', 'Vignette', 0, 1, 0.01, () => g.uVig.value, v => { g.uVig.value = v; }),
    k('vigIn', 'Vignette start', 0, 1, 0.01, () => g.uVigIn.value, v => { g.uVigIn.value = v; }),
    k('grain', 'Grain', 0, 0.2, 0.001, () => g.uGrain.value, v => { g.uGrain.value = v; }),
    { group: 'Post', key: 'tint', label: 'Black lift (tint)', type: 'color' as const, ...col },
  ].map(t => ({ ...t, def: t.get() }));
};
let tunePanel: HTMLElement | null = null, bakeTimer = 0;
function tuneScene(id: string) {
  const key = `stimming.viaduct.tune.${id}`;
  let saved: Record<string, unknown> = {};
  try {
    const data = JSON.parse(store.get(key) || '{}');
    if (data && typeof data === 'object') saved = data;
  } catch {}
  const list: TuneKnob[] = [...(cur!.tune?.list || []), ...postKnobs()];
  const setOne = (t: TuneKnob, v: number | string) => (cur!.tune?.list.includes(t) ? cur!.tune.set(t.key, v) : (t.set(v), false));
  // Saved values apply on every load, panel or not.
  for (const t of list) {
    const v = saved[t.key];
    if (t.type === 'color') {
      if (typeof v === 'string' && /^#[a-f0-9]{6}$/i.test(v)) setOne(t, v);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      setOne(t, Math.min(t.max ?? Infinity, Math.max(t.min ?? -Infinity, v)));
    }
  }
  if (!TUNING) return;
  tunePanel?.remove();
  const el = document.createElement('aside');
  el.className = 'tune';
  el.innerHTML = `<div class="head"><b>Tune · ${id}</b><a href="protos/" style="color:inherit">Prototypes</a><button data-a="copy">Copy JSON</button><button data-a="reset">Reset</button><button data-a="hide">Hide</button></div>
    <p class="note">Changes save in this browser. <kbd>T</kbd> shows or hides it. Knobs marked · re-bake the still layer; changed knobs turn amber.</p><div class="body"></div>`;
  const body = el.querySelector('.body')!;
  const groups: Record<string, HTMLDetailsElement> = {};
  const save = () => { const o: Record<string, number | string> = {}; for (const t of list) { const v = t.get(); if (v !== t.def) o[t.key] = v; } store.set(key, JSON.stringify(o)); return o; };
  const rebake = () => { clearTimeout(bakeTimer); bakeTimer = setTimeout(() => { resize(); wake(); }, 150); };
  for (const t of list) {
    if (!groups[t.group]) { const d = document.createElement('details'); d.open = !Object.keys(groups).length; d.innerHTML = `<summary>${t.group}</summary>`; body.append(d); groups[t.group] = d; }
    const row = document.createElement('label');
    row.className = 'row';
    const name = document.createElement('span');
    name.textContent = t.label + (t.bake ? ' ·' : '');
    if (t.bake) name.title = 'Re-bakes the still layer';
    row.append(name);
    const mark = () => row.classList.toggle('changed', t.get() !== t.def);
    if (t.type === 'color') {
      const c = document.createElement('input'); c.type = 'color'; c.value = t.get() as string;
      c.addEventListener('input', () => { if (setOne(t, c.value)) rebake(); else draw(); save(); mark(); wake(); });
      row.append(c, document.createElement('span'));
      t.sync = () => { c.value = t.get() as string; mark(); };
    } else {
      const r = document.createElement('input'); r.type = 'range'; r.min = t.min as unknown as string; r.max = t.max as unknown as string; r.step = t.step as unknown as string; r.value = t.get() as unknown as string;
      const n = document.createElement('input'); n.type = 'number'; n.min = t.min as unknown as string; n.max = t.max as unknown as string; n.step = t.step as unknown as string; n.value = +(+t.get()).toFixed(5) as unknown as string;
      const apply = (v: number) => { if (!Number.isFinite(v)) return; if (setOne(t, v)) rebake(); else draw(); save(); mark(); wake(); };
      r.addEventListener('input', () => { n.value = r.value; apply(+r.value); });
      n.addEventListener('change', () => { r.value = n.value; n.value = r.value; apply(+r.value); });
      row.append(r, n);
      t.sync = () => { r.value = t.get() as unknown as string; n.value = +(+t.get()).toFixed(5) as unknown as string; mark(); };
    }
    body.querySelector('details:last-of-type')!.append(row);
    mark();
  }
  el.addEventListener('click', e => {
    const a = (e.target as Element).closest('button')?.dataset.a;
    if (a === 'copy') navigator.clipboard?.writeText(JSON.stringify(save(), null, 2));
    if (a === 'reset') { let b = false; for (const t of list) b = setOne(t, t.def!) || b; for (const t of list) t.sync!(); save(); if (b) rebake(); else draw(); wake(); }
    if (a === 'hide') el.hidden = true;
  });
  // The panel takes its own keys and pointer, away from the stage.
  el.addEventListener('keydown', e => e.stopPropagation());
  document.body.append(el);
  tunePanel = el;
}
addEventListener('keydown', e => { if (TUNING && e.code === 'KeyT' && !(e.target as Element).closest?.('input')) tunePanel && (tunePanel.hidden = !tunePanel.hidden); });
/* ---------- end tune panel ---------- */

const first = new URLSearchParams(location.search).get('scene') || store.get('stimming.viaduct.scene');
const start = first === 'pass' ? first : 'port';
ui.choice?.set(start);
const observer = new ResizeObserver(resize);
observer.observe(stage);
// A new quality choice clears the slow-frame steps.
const offQuality = onQuality(() => { rung = 0; cur?.lower?.(0); retarget(); resize(); });
addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.target as Element).closest?.('button, a, input, textarea, select, [contenteditable], .sg-sheet, .intro-gate') || document.querySelector('.intro.is-gated')) return;
  e.preventDefault();
  trainAction.set(null, true);
});
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  lost = true;
  loading++;
  pending = '';
  stop();
  // Release old handles before Three attaches the restored context.
  clearTimeout(bakeTimer);
  cur?.dispose();
  cur = null;
  disposeChain();
  tunePanel?.remove();
  trainAction.disabled = true;
  canvas.classList.remove('on');
  fail.hidden = false;
  markReady();
});
canvas.addEventListener('webglcontextrestored', () => {
  lost = false;
  delete stage.dataset.scene;
  show(ui.choice?.value ?? start);
});
addEventListener('pagehide', e => {
  if (e.persisted) return;
  closedPage = true;
  loading++;
  stop();
  observer.disconnect();
  offVisible();
  offQuality();
  clearTimeout(bakeTimer);
  cur?.dispose();
  cur = null;
  disposeChain();
  renderer.dispose();
});
show(start);
