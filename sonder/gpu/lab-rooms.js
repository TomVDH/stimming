// @ts-check
// Sonder lab: the rooms as TSL beside their WebGL twin, pixel for pixel.
// One module draws both. The twin runs in a frame with three 0.170 and the GLSL.
// Query: ?gl or ?gpu, ?view=<name> or all, ?size=256, ?lite, ?stage=shell, ?t=<seconds>, ?clean, ?rain.
// ?mix gives the rooms TV light, people, blinds and curtains; the pictures of both are test patterns.
// ?real gives the rooms the true figures, and a still TV picture through a canvas.
// ?stage=folk shows the figures' texture itself.
// ?glow shows the slabs and the balcony things alone, in the light of the rooms; the concrete grain is off.
// ?city puts a test city round the tower, for the glass to mirror; every side of it has its own colour.
// ?room= adds the front view of the first such room, and takes a list: living, bedroom, shop, lobby, office.
// ?nth= takes a later room of that kind.
// ?whole puts the whole shader on every face, in place of one program for each use.
// ?cold changes each shader a little, so no cache holds it, and compiles every face: use it to time a compile.
// ?serial compiles the programs one after the other. ?alone draws no twin.
// ?hash gives both shaders a hash with no sine: WebGPU and WebGL round sin() differently.
import { Mesh, BoxGeometry, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Scene, PerspectiveCamera, HemisphereLight, Color, Vector3, DataTexture, LinearFilter, LinearMipmapLinearFilter, ACESFilmicToneMapping } from 'three';
import { makeVanTower } from '../../shared/megacity/vancouver.js';
import { makeRoomBook, slabPatch, GLASS, glassSync, glassU } from '../../shared/megacity/near/rooms.js';
import { artU } from '../../shared/megacity/near/art.js';
import { FOLK_CELL, FOLK_FOOT, makeFolk } from '../../shared/megacity/near/folk.js';
import { dressTower } from '../field.js';
import { bayShape } from '../van-bay-shape.js';
import { makeTv } from '../tv.js';
import { makeLife } from '../life.js';
import { useAt } from '../../shared/megacity/near/uses.js';

const twin = /** @type {any} */ (globalThis).__twin, q = new URLSearchParams(twin?.search ?? location.search);
const size = Number(q.get('size') ?? 256), lite = q.has('lite'), shell = q.get('stage') === 'shell', atlas = q.get('stage') === 'folk', glow = q.has('glow'), real = q.has('real') || atlas, city = q.has('city');
// Where the eye stands: metres from the glass, sideways, above the floor; and the span it sees.
const VIEWS = {
  front: { d: 14, x: 0, y: 1.5, span: 7 },
  left: { d: 9, x: -7, y: 1, span: 6 },
  right: { d: 9, x: 7, y: 1, span: 6 },
  below: { d: 12, x: 2, y: -6, span: 7 },
  wide: { d: 60, x: 8, y: 4, span: 26 },
};
// All the views share one compile, which is the slow part.
const kinds = (q.get('room') ?? '').split(',').filter(Boolean);
const views = [...(q.get('view') === 'all' ? Object.keys(VIEWS) : VIEWS[q.get('view') ?? ''] ? [q.get('view')] : kinds.length ? [] : ['front']), ...kinds];

/** A smooth test picture with mipmaps. */
function pattern(w, h, at) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set([...at((x + 0.5) / w, (y + 0.5) / h), 1].map(v => 255 * Math.min(1, Math.max(0, v))), (y * w + x) * 4);
  const t = new DataTexture(d, w, h);
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
/** The TVs' own texture with a still picture: the loops never match frame for frame. */
function still() {
  const { texture } = makeTv(''), c = texture.image, g = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * 128, y = (i >> 2) * 128;
    g.fillStyle = `hsl(${i * 45} 70% 45%)`;
    g.fillRect(x, y, 128, 128);
    g.fillStyle = '#fff';
    g.fillRect(x + 12 + i * 6, y + 10, 30, 22);
  }
  return texture;
}
/** Gives the rooms the figures. For the atlas, one plane shows their texture. */
function people(s, texture) {
  s.book.folkU.value = texture;
  if (!atlas) return;
  s.scene.clear();
  s.scene.add(new Mesh(new PlaneGeometry(4, 4), new MeshBasicMaterial({ map: texture, toneMapped: false })));
  s.camera.position.set(0, 0, 4 / (2 * Math.tan(15 * Math.PI / 180)));
  s.camera.rotation.set(0, 0, 0);
  s.camera.fov = 30;
  s.camera.updateProjectionMatrix();
  s.camera.updateMatrixWorld();
  s.look = () => {};
}
/** A tile of round drops, coded as shared/wetglass-sim codes them: the place a drop shows (rg) and its light (b). */
function drops() {
  const n = 256, grid = 16, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n, v = (y + 0.5) / n, a = (u * grid) % 1 - 0.5, b = (v * grid) % 1 - 0.5, r = Math.hypot(a, b), k = r < 0.35 ? 1.3 - r : 1, bend = r < 0.35 ? 0.08 : 0, i = (y * n + x) * 4;
    d[i] = 255 * ((u - a * bend) * 0.3 + 0.05) * k;
    d[i + 1] = 255 * ((v - b * bend) * 0.3 + 0.05) * k;
    d[i + 2] = 255 * 0.35 * k;
  }
  const t = new DataTexture(d, n, n);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** A city of plain boxes: red to the east, green to the west, blue to the south, white to the north. */
function town() {
  const scene = new Scene(), box = new BoxGeometry(1, 1, 1);
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), tall = 40 + 70 * ((i * 0.37) % 1), far = 150 + 90 * ((i * 0.61) % 1);
    const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(0.05 + Math.max(0, x) + Math.max(0, -z), 0.05 + Math.max(0, -x) + Math.max(0, -z), 0.05 + Math.max(0, z) + Math.max(0, -z)), toneMapped: false }));
    m.scale.set(16, tall, 16);
    m.position.set(x * far, tall / 2, z * far);
    m.rotation.y = a;
    scene.add(m);
  }
  return scene;
}
/** The window of a kind of room. */
function find(tower, want) {
  const skip = Number(q.get('nth') ?? 0), all = [];
  for (const face of tower.faces) for (let floor = 0; floor < face.floors; floor++) for (let col = 0; col < face.cols.length; col++) {
    const z = tower.plans[(floor * tower.cols + face.col0 + col) * 4 + 2], use = useAt(z), lobby = z > 0 && Math.floor(z % 256 / 32) === 6;
    if (face.width > 2.5 && (use === 'street' ? lobby ? 'lobby' : 'shop' : use) === want) all.push({ face, floor, col });
  }
  if (!all.length) throw new Error(`No ${want} here`);
  return all[skip % all.length];
}
const CITY_AT = new Vector3(0, 55, 0);
/** Builds the scene. The seeds are fixed, so both renderers get the same rooms. */
function build() {
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 500);
  // Black: the two renderers tone-map a background differently.
  scene.background = new Color(0);
  scene.add(new HemisphereLight(0x8090b0, 0x302418, 0.3));
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const book = makeRoomBook(256), life = makeLife(book, rng, { reduced: () => true });
  const U = { uRoomT: { value: Number(q.get('t') ?? 3) }, uSheen: { value: new Color(0.05, 0.06, 0.09) } };
  const tower = makeVanTower(o => o, 'bay', 11, { shape: bayShape() });
  const slot = dressTower(tower, U, o => o, book, life);
  const mix = q.has('mix') || real;
  if (real) book.tvU.value = still();
  else if (mix) {
    // A person is a capsule: the distance in red, the light in green.
    book.folkU.value = pattern(8 * 64, 6 * 64, (u, v) => {
      const x = ((u * 8) % 1 - 0.5) * FOLK_CELL, y = ((v * 6) % 1) * FOLK_CELL - FOLK_FOOT, d = Math.hypot(x, y - Math.min(1.5, Math.max(0.2, y))) - 0.2;
      return [0.5 - d * 2, 0.4 + 0.3 * Math.sin(y * 9), 0];
    });
    book.tvU.value = pattern(256, 128, (u, v) => [0.5 + 0.5 * Math.sin(u * 40), 0.5 + 0.5 * Math.sin(v * 30), 0.6]);
  }
  // Without ?mix every room is lit and no cover hangs, so the rooms show.
  for (let f = 0; f < slot.floors; f++) for (let c = 0; c < slot.cols; c++) book.set(slot, f, c, mix ? { kind: (f * 3 + c) % 4, level: 0.5 + (c % 3) / 4, blind: f % 3 === 1 ? 0.35 : 0, curtain: f % 3 === 2 ? 0.4 : 0 } : { kind: 1 + (f + c) % 2, level: 1, blind: 0, curtain: 0 });
  book.flush();
  if (q.has('clean')) { GLASS.fog = GLASS.wave = GLASS.dust = 0; glassSync(); }
  if (q.has('rain')) { glassU.tWet.value = drops(); glassU.uWet.value = [1, 1.5, 1, 0]; glassU.uWetWind.value = [0.97, 0.243, 0.6, 0.8]; }
  for (const o of tower.group.children) if (!tower.faces.some(f => f.mesh === o)) o.visible = q.has('tower') && !/halos|folk/.test(o.name);
  if (glow) {
    for (const o of tower.group.children) o.visible = o.name === 'slabs' || o.name === 'decor';
    // The twin's slabs lose their grain: the TSL side has none yet.
    const slabs = /** @type {any} */ (tower.group.getObjectByName('slabs')), sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }, { color, roughness } = slabs.material;
    slabs.material.onBeforeCompile(sh);
    slabs.material = new MeshStandardMaterial({ color, roughness });
    slabPatch(slabs.material, sh.uniforms);
  }
  scene.add(tower.group);
  tower.group.updateMatrixWorld(true);
  const face = tower.faces.filter(f => !f.podium)[Number(q.get('face') ?? 0)], floor = Number(q.get('floor') ?? 12), col = Number(q.get('col') ?? Math.floor(face.cols.length / 2));
  const look = name => {
    const view = VIEWS[name] ?? VIEWS.front, spot = VIEWS[name] ? { face, floor, col } : find(tower, name);
    const at = new Vector3((spot.col + 0.5) * spot.face.pitch, spot.floor * spot.face.floorH + 1.4, 0), eye = at.clone().add(new Vector3(view.x, view.y, view.d));
    spot.face.mesh.localToWorld(at);
    spot.face.mesh.localToWorld(eye);
    camera.position.copy(eye);
    camera.fov = 2 * Math.atan(view.span / 2 / eye.distanceTo(at)) * 180 / Math.PI;
    camera.lookAt(at);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  return { scene, camera, tower, book, U, look };
}
/** The pictures load late; both sides wait for them. */
const pictures = async () => { for (let i = 0; i < 100 && artU.tArt.value.version < 2; i++) await new Promise(go => setTimeout(go, 50)); if (artU.tArt.value.version < 2) console.warn('the pictures did not load'); };
/** Copies a canvas: the next view draws over it. */
const copy = from => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')?.drawImage(from, 0, 0); return c; };
// The shell stage empties the rooms in both shaders.
const bare = book => { if (!shell) return; const d = book.layouts.image.data; d.fill(0); book.layouts.needsUpdate = true; };

if (twin) {
  const { WebGLRenderer, WebGLCubeRenderTarget, CubeCamera, HalfFloatType } = /** @type {any} */ (await import('three'));
  const s = build();
  bare(s.book);
  await pictures();
  const renderer = new WebGLRenderer({ canvas: twin.canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.toneMapping = atlas ? 0 : ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  renderer.setSize(size, size, false);
  if (city) {
    const cube = new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }), eye = new CubeCamera(5, 12000, cube);
    renderer.setClearColor(0, 0);
    eye.position.copy(CITY_AT);
    eye.update(renderer, town());
    s.book.envU.value = cube.texture;
    s.book.envK.value = 1;
  }
  if (real) { const folk = makeFolk(renderer); folk.step(Number(q.get('t') ?? 3), 6); people(s, folk.texture); }
  if (lite) for (const f of s.tower.faces) f.mesh.material = f.lite;
  for (const m of new Set([...s.tower.faces.map(f => f.mesh), ...['slabs', 'decor'].map(n => s.tower.group.getObjectByName(n))].flatMap(o => o.material))) {
    const patch = m.onBeforeCompile, key = m.customProgramCacheKey;
    if (!q.has('hash')) continue;
    m.onBeforeCompile = sh => { patch(sh); for (const k of ['vertexShader', 'fragmentShader']) sh[k] = sh[k].replace('{ return fract(sin(p.x * 41.3 + p.y * 289.1) * 15731.743); }', '{ vec3 h = fract(p.xyx * 0.1031); h += dot(h, h.yzx + 33.33); return fract((h.x + h.y) * h.z); }'); };
    m.customProgramCacheKey = () => key() + 'hash';
  }
  const t0 = performance.now();
  // The driver compiles all the programs at once, and the page stays live.
  await renderer.compileAsync(s.scene, s.camera);
  const shots = views.map(v => { s.look(v); renderer.render(s.scene, s.camera); return copy(twin.canvas); });
  twin.done({ ms: performance.now() - t0, shots });
} else {
  const $ = id => /** @type {any} */ (document.getElementById(id)), say = t => { $('say').textContent = t; };
  // One column of views in each canvas.
  for (const id of 'abd') { $(id).width = size; $(id).height = size * views.length; }
  for (const v of [...Object.keys(VIEWS), 'all']) {
    const u = new URLSearchParams(location.search), a = document.createElement('a');
    u.set('view', v);
    a.href = `?${u}`;
    a.textContent = v;
    if (v === (q.get('view') ?? 'front')) a.setAttribute('aria-current', 'true');
    $('nav').append(a);
  }
  const errors = [];
  let folkMs = 0;
  for (const k of ['error', 'warn']) { const was = console[k]; console[k] = (...a) => { errors.push(a.map(String).join(' ').slice(0, 1500)); was.apply(console, a); }; }
  /** Draws the twin in its own frame: a page holds one importmap. */
  const drawTwin = () => new Promise((yes, no) => {
    const frame = document.createElement('iframe');
    frame.id = 'twin';
    frame.srcdoc = `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</${'script'}><canvas id="c"></canvas><script>const p=parent.__lab;window.__twin={search:p.search,canvas:document.getElementById('c'),done:p.done};addEventListener('error',e=>p.fail(e.message));addEventListener('unhandledrejection',e=>p.fail(e.reason&&e.reason.stack||e.reason));</${'script'}><script type="module" src="${new URL('./lab-rooms.js', import.meta.url)}"></${'script'}>`;
    /** @type {any} */ (globalThis).__lab = { search: location.search, done: r => yes(r), fail: m => no(new Error(`twin: ${m}`)) };
    document.body.append(frame);
  });
  try {
    const [THREE, TSL, { makeRooms }] = await Promise.all([import('three/webgpu'), import('three/tsl'), import('../../shared/megacity/near/rooms-tsl.js')]);
    const s = build();
    bare(s.book);
    await pictures();
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.has('gl') });
    renderer.toneMapping = atlas ? 0 : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;
    await renderer.init();
    renderer.setSize(size, size, false);
    if (real) {
      const folk = (await import('../../shared/megacity/near/folk-tsl.js')).makeFolkGpu(THREE, TSL, renderer), f0 = performance.now();
      await folk.start(Number(q.get('t') ?? 3));
      folkMs = Math.round(performance.now() - f0);
      people(s, folk.texture);
    }
    const U = { uRoomT: TSL.uniform(s.U.uRoomT.value), uSheen: TSL.uniform(s.U.uSheen.value) };
    // The glass compiles for the cube, so the cube comes first.
    const mirror = city ? (await import('./mirror.js')).makeMirror(THREE, renderer, { book: s.book, size: 512 }) : null;
    const rooms = makeRooms(THREE, TSL, U, { book: s.book, swap: q.has('hash') ? { rmHash: ([p]) => { const h = TSL.fract(p.xyx.mul(0.1031)).toVar(); h.addAssign(TSL.dot(h, h.yzx.add(33.33))); return TSL.fract(h.x.add(h.y).mul(h.z)); } } : {} });
    rooms.dress(s.tower, lite);
    if (q.has('whole')) for (const f of s.tower.faces) f.mesh.material = rooms.full('');
    if (q.has('cold')) for (const f of s.tower.faces) f.mesh.frustumCulled = false;
    if (q.has('cold')) for (const m of new Set(s.tower.faces.flatMap(f => f.mesh.material))) m.emissiveNode = m.emissiveNode.add(TSL.vec3(Math.random() * 1e-9));
    if (mirror) { renderer.setClearColor(0, 0); mirror.draw({ scene: town(), at: CITY_AT, rooms }); }
    rooms.update();
    const backend = /** @type {any} */ (renderer.backend).isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    $('capA').textContent = `TSL on ${backend}`;
    s.look(views[0]);
    // Each pipeline's start and length, and the size of its shader.
    /** @type {any[]} */
    const pipes = [], device = renderer.backend.device, sizes = new Map();
    if (device) {
      const make = device.createRenderPipelineAsync.bind(device), read = device.createShaderModule.bind(device);
      device.createShaderModule = d => { const m = read(d); sizes.set(m, d.code.length); return m; };
      device.createRenderPipelineAsync = async d => {
        // three empties the record after the call.
        const from = performance.now(), one = { name: d.label, kb: Math.round((sizes.get(d.fragment?.module) ?? 0) / 1024), at: Math.round(from - t0), ms: 0 }, out = await make(d);
        one.ms = Math.round(performance.now() - from);
        pipes.push(one);
        return out;
      };
    }
    const t0 = performance.now();
    if (!lite && !q.has('whole') && !q.has('serial')) await rooms.compile([s.tower], m => renderer.compileAsync(m, s.camera, s.scene));
    await renderer.compileAsync(s.scene, s.camera);
    const t1 = performance.now();
    // A canvas keeps its picture only until the frame ends.
    const A = $('a').getContext('2d'), B = $('b').getContext('2d');
    views.forEach((v, i) => { s.look(v); renderer.render(s.scene, s.camera); A.drawImage(canvas, 0, i * size); });
    const t2 = performance.now();
    say(`Drawn. The twin follows.\n${errors.join('\n')}`);
    if (q.has('alone')) /** @type {any} */ (globalThis).__result = { backend, compileMs: Math.round(t1 - t0), drawMs: Math.round(t2 - t1), pipes, errors };
    if (q.has('alone')) say(`${backend}\nCompile ${Math.round(t1 - t0)} ms, draws ${Math.round(t2 - t1)} ms.\n${errors.join('\n')}`);
    else {
    const b = await drawTwin();
    b.shots.forEach((c, i) => B.drawImage(c, 0, i * size));
    const D = $('d').getContext('2d'), rows = views.map((v, n) => {
      const a8 = A.getImageData(0, n * size, size, size).data, b8 = B.getImageData(0, n * size, size, size).data, dd = D.createImageData(size, size);
      let sum = 0, over = 0, most = 0;
      for (let i = 0; i < a8.length; i += 4) {
        let m = 0;
        for (let k = 0; k < 3; k++) { const x = Math.abs(a8[i + k] - b8[i + k]); sum += x; m = Math.max(m, x); dd.data[i + k] = x * 4; }
        dd.data[i + 3] = 255;
        if (m > 2) over++;
        most = Math.max(most, m);
      }
      D.putImageData(dd, 0, n * size);
      return { view: v, mean: +(sum / (size * size * 3)).toFixed(3), over2: +(100 * over / (size * size)).toFixed(2), most };
    });
    const result = { backend, rows, compileMs: Math.round(t1 - t0), drawMs: Math.round(t2 - t1), folkMs, twinMs: Math.round(b.ms), pipes, errors };
    /** @type {any} */ (globalThis).__result = result;
    say(`${backend}\n${rows.map(r => `${r.view}: mean difference ${r.mean} of 255; ${r.over2}% of pixels differ by more than 2; the most is ${r.most}`).join('\n')}\nCompile ${result.compileMs} ms, draws ${result.drawMs} ms. Twin, compile and draws: ${result.twinMs} ms.\n${errors.join('\n')}`);
    }
  } catch (e) {
    /** @type {any} */ (globalThis).__result = { error: String(/** @type {any} */ (e).stack ?? e), errors };
    say(`Failed: ${/** @type {any} */ (e).stack ?? e}\n${errors.join('\n')}`);
  }
}
