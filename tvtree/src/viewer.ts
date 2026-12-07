// The model viewer: every TV tree model alone, on an orbit camera.
// A workbench page; it shares the toy's model builders.
import { Box3, Color, DirectionalLight, Group, HemisphereLight, LinearFilter, LinearSRGBColorSpace, Mesh, NeutralToneMapping, OrthographicCamera, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, type Object3D } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { initPage } from '../../shared/stim.js';
import { GROUPS, NCH, groupOf } from './lib.ts';
import { PAL, WARM, col3 } from './colour.ts';
import { QUAD_VS, TC, TH, TW, atlasFS } from './shaders/atlas.ts';
import { KINDS, buildSet, type SetDef } from './models/tv/set.ts';
import type { TvKind } from './models/tv/kind.ts';
import { TRIALS } from './models/tv/trials/index.ts';
import { caseMaterials, screenMaterial, setMaterials } from './models/tv/materials.ts';
import { cordGeometry, hookGeometry } from './models/cord.ts';
import { buildLantern } from './models/lantern.ts';
import { buildSpark } from './models/spark.ts';
import { setShape, treeGeometry } from './models/tree.ts';
import { LU, buildScenery, treeMesh } from './world/scenery.ts';

/* ---------- renderer and stage ---------- */
const panel = document.getElementById('stage') as HTMLDivElement;
const fail = () => { const f = panel.querySelector<HTMLElement>('.fail'); if (f) f.hidden = false; };
const renderer = new WebGLRenderer({ antialias: true });
if (!renderer.capabilities.isWebGL2) fail();
// The toy's tone map, so the sets read as they do on the tree.
renderer.toneMapping = NeutralToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
panel.prepend(renderer.domElement);

const scene = new Scene();
scene.background = col3(PAL.bgMid);
const room = new RoomEnvironment(), pm = new PMREMGenerator(renderer);
scene.environment = pm.fromScene(room, 0.04).texture;
room.dispose();
pm.dispose();

/* ---------- light: the toy's night, or plain light for shapes ---------- */
const hemi = new HemisphereLight(col3(PAL.sky), col3(PAL.ground), 0.08);
const key = new DirectionalLight(col3(PAL.key), 0.12);
key.position.set(-2.5, 4, 5);
const rim = new DirectionalLight(col3(PAL.rim), 1.3);
rim.position.set(2.5, 3, -4);
scene.add(hemi, key, rim);
// The tree and shrub shaders take their light from these uniforms.
const NIGHT = { key: LU.uKey.value.clone(), sky: LU.uSky.value.clone(), ground: LU.uGround.value.clone() };
let plain = false;
function setLight() {
  // The cases are near black by design, so plain light runs strong.
  hemi.intensity = plain ? 2.4 : 0.08;
  key.intensity = plain ? 4 : 0.12;
  rim.intensity = plain ? 1.5 : 1.3;
  scene.environmentIntensity = plain ? 6 : 1;
  const k = plain ? 24 : 1;
  LU.uKey.value.copy(NIGHT.key).multiplyScalar(k);
  LU.uSky.value.copy(NIGHT.sky).multiplyScalar(k);
  LU.uGround.value.copy(NIGHT.ground).multiplyScalar(k);
}

/* ---------- screens: one atlas tile per kind, drawn once per change ---------- */
// The tree's kinds first, then the trials.
// The atlas holds sixteen tiles; later kinds share them in turn.
const KIND_MAP: Record<string, TvKind> = { ...KINDS, ...TRIALS };
const KIND_NAMES = Object.keys(KIND_MAP), TREE_KINDS = Object.keys(KINDS), NEW_KINDS = Object.keys(TRIALS);
const atlasRT = new WebGLRenderTarget(TW * TC, TH * TC, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false });
const v4 = () => Array.from({ length: 16 }, () => new Vector4());
const atlasU = { uTime: { value: 7.3 }, uA: { value: v4() }, uB: { value: v4() }, uC: { value: v4() }, uD: { value: v4() }, uBig: { value: new Vector4() } };
const atlasMats = GROUPS.map(code => new ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: atlasFS(code), depthTest: false, depthWrite: false, uniforms: atlasU }));
const atlasQuad = new Mesh(new PlaneGeometry(2, 2), atlasMats[0]);
atlasQuad.frustumCulled = false;
const atlasScene = new Scene().add(atlasQuad), atlasCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
// Static is the last channel, so the step skips it.
const TILES = TC * TC;
const chans = Array.from({ length: Math.min(KIND_NAMES.length, TILES) }, (_, k) => (k * 23 + 4) % (NCH - 1));
function drawAtlas() {
  atlasRT.scissorTest = true;
  chans.forEach((ch, i) => {
    atlasU.uA.value[i].set(ch, 0.37 + i * 0.11, 0, 0);
    atlasRT.scissor.set((i % TC) * TW, Math.floor(i / TC) * TH, TW, TH);
    atlasQuad.material = atlasMats[groupOf(ch)];
    renderer.setRenderTarget(atlasRT);
    renderer.render(atlasScene, atlasCam);
  });
  atlasRT.scissorTest = false;
  renderer.setRenderTarget(null);
}

/* ---------- models ---------- */
const mats = setMaterials(), cordGeo = cordGeometry();
// A hung set shows its cord and the hook on its branch.
const CORD = 0.32, HOOK = 0.045;
function tvGroup(name: string, seated: boolean) {
  const k = KIND_NAMES.indexOf(name);
  // The def names a tree kind; buildSet takes the real kind beside it.
  const def: SetDef = seated ? { b: -1, seat: [0, 0, 0], w: 0, al: 0, kind: 'classic', s: 1, yaw: 0 } : { b: 0, t: 0, L: CORD, kind: 'classic', s: 1, yaw: 0 };
  const info = buildSet(def, KIND_MAP[name]), { body, bezel } = caseMaterials(k), g = new Group();
  for (const p of Object.keys(info.geo) as (keyof typeof info.geo)[]) {
    const geo = info.geo[p];
    if (geo) g.add(new Mesh(geo, p === 'body' ? body : p === 'bezel' ? bezel : mats[p]));
  }
  const t = k % TILES;
  g.add(new Mesh(info.screen, screenMaterial(atlasRT.texture, t % TC, Math.floor(t / TC), 0.5).sm));
  for (const e of info.ears || []) {
    const ear = new Mesh(e.geo, mats.metal);
    ear.position.set(...e.at);
    g.add(ear);
  }
  if (!seated) {
    const cord = new Mesh(cordGeo, mats.cord);
    cord.position.y = info.attach;
    cord.scale.y = CORD;
    const hook = new Mesh(hookGeometry(HOOK), mats.cord);
    hook.rotation.y = Math.PI / 2;
    hook.position.y = info.attach + CORD + HOOK;
    g.add(cord, hook);
  }
  return { g, w: info.w };
}
// Kinds in rows of at most `per`, with a gap between sets.
// Each row hangs just below the lowest part of the row above.
function lineup(names: string[], seated: boolean, per: number) {
  const all = new Group(), gap = 0.18, box = new Box3();
  let floor = 0;
  for (let r = 0; r * per < names.length; r++) {
    const built = names.slice(r * per, r * per + per).map(k => tvGroup(k, seated));
    let top = -Infinity, low = Infinity;
    for (const { g } of built) {
      box.setFromObject(g);
      top = Math.max(top, box.max.y);
      low = Math.min(low, box.min.y);
    }
    const y = r ? floor - gap * 0.6 - top : 0;
    floor = y + low;
    let x = -(built.reduce((a, b) => a + b.w, 0) + gap * (built.length - 1)) / 2;
    for (const { g, w } of built) {
      g.position.set(x + w / 2, y, 0);
      x += w + gap;
      all.add(g);
    }
  }
  return all;
}
const [, tree, , shrubs] = buildScenery();
setShape(1.42, 1);
treeMesh.geometry = treeGeometry().g;
const lantern = buildLantern(0, 0), spark = buildSpark();
// The lantern shows lit, at the toy's full flame.
lantern.light.intensity = 1.6;
lantern.glass.material.color.setRGB(WARM[0] * 2.8, WARM[1] * 2.8, WARM[2] * 2.8, LinearSRGBColorSpace);
spark.group.visible = true;

const label = (k: string) => k[0].toUpperCase() + k.slice(1);
// The list runs in three groups; each set group opens on its lineup.
// Trials go in name order, so a set is quick to find.
const TRIAL_ORDER = [...NEW_KINDS].sort();
const MODELS: { id: string; label: string; group: string; tv?: string; row?: string[]; make?: () => Object3D }[] = [
  { id: 'all', label: 'All tree sets', group: 'Tree sets', row: TREE_KINDS },
  ...TREE_KINDS.map(k => ({ id: k, label: label(k), group: 'Tree sets', tv: k })),
  { id: 'new', label: 'All trial sets', group: 'Trial sets', row: TRIAL_ORDER },
  ...TRIAL_ORDER.map(k => ({ id: k, label: label(k), group: 'Trial sets', tv: k })),
  { id: 'tree', label: 'Tree', group: 'Scenery', make: () => tree },
  { id: 'shrubs', label: 'Shrubs', group: 'Scenery', make: () => shrubs },
  { id: 'lantern', label: 'Lantern', group: 'Scenery', make: () => lantern.group },
  { id: 'spark', label: 'Spark', group: 'Scenery', make: () => spark.group },
];
// Built models stay cached, so a switch back is instant.
const cache = new Map<string, Object3D>();
let pick = 'all', seated = false, shown: Object3D | null = null;
function show() {
  const m = MODELS.find(x => x.id === pick) ?? MODELS[0];
  const id = m.tv || m.row ? `${m.id}:${seated}` : m.id;
  let o = cache.get(id);
  if (!o) {
    o = m.row ? lineup(m.row, seated, m.row.length > 6 ? 5 : 6) : m.tv ? tvGroup(m.tv, seated).g : (m.make as () => Object3D)();
    cache.set(id, o);
  }
  if (shown) scene.remove(shown);
  scene.add(o);
  shown = o;
  frame();
}

/* ---------- camera ---------- */
const cam = new PerspectiveCamera(32, 1, 0.01, 100);
const controls = new OrbitControls(cam, renderer.domElement);
// Orbit and zoom redraw only when they change the view.
controls.addEventListener('change', () => draw());
// Frames the model from the front, a little from above.
// The distance fits the box to the narrower side of the view.
function frame() {
  if (!shown) return;
  const box = new Box3().setFromObject(shown), c = box.getCenter(new Vector3()), sz = box.getSize(new Vector3());
  const t = Math.tan((cam.fov * Math.PI) / 360);
  const dist = 1.15 * Math.max(sz.y / 2 / t, sz.x / 2 / (t * cam.aspect)) + sz.z / 2;
  controls.target.copy(c);
  cam.position.copy(c).add(new Vector3(0.25, 0.2, 1).normalize().multiplyScalar(dist));
  controls.update();
}
function draw() {
  drawAtlas();
  renderer.render(scene, cam);
}
new ResizeObserver(() => {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  frame();
  draw();
}).observe(panel);

/* ---------- the bar ---------- */
initPage({ id: 'tvtree', silent: true, bar: {
  choice: { label: 'Model', display: 'stepper', value: pick, options: MODELS.map(m => ({ value: m.id, label: m.label, group: m.group })), onPick: v => { pick = v; show(); } },
  actions: [
    { verb: 'seat', label: 'Seat', key: 'T', onPress: () => { seated = !seated; show(); } },
    { verb: 'channel', label: 'Channel', key: 'C', onPress: () => { chans.forEach((c, i) => { chans[i] = (c + 1) % (NCH - 1); }); draw(); } },
    { verb: 'light', label: 'Light', key: 'L', onPress: () => { plain = !plain; setLight(); draw(); } },
  ],
  keys: [['drag', 'turn the view'], ['scroll', 'zoom the view']],
  help: [['drag', 'Turn the view'], ['scroll', 'Zoom the view'], ['T', 'Seat or hang the sets'], ['C', 'Step every screen one channel'], ['L', 'Switch between night and plain light']],
} });
setLight();
show();
