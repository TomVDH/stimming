// The Shader bench's Film and Lens cards on the dockyard and the test chart, filmed by either backend.
// Albedo, the scene they open on, is in albedobench.js.
// WebGPU runs shared/film-tsl.js; WebGL2 runs shared/film-gl.js; both take FILM_FX's and LENS_FX's keys.
// Each card sets its own keys, and the other effect stays at neutral.
// The first scene is the dockyard, with a lantern on a turning wheel: it moves on its own,
// and its hot light feeds the halation, the light trails, the smear and the lens dirt.
// The other scene is the test chart (testchart.js), at known values and without tone mapping.
import { FILM, FILM_FX, filmClock, filmTrail } from '../shared/film.js';
import { LENS_FX, lensLook } from '../shared/lens-fx.js';
import { lensPlace, lensShot, lensWarp } from '../shared/lens.js';
import { startRenderer } from '../shared/backend.js';
import { oklchRgb } from '../shared/stim.js';
import { standardStage } from './stages.js';
import { CHART, LIGHT_AT, buildChart } from './testchart.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
const DEG = Math.PI / 180;
// The dockyard's views, in the order of its View knob.
const VIEWS = ['gi', 'water', 'street'];
// The wheel stands on the open quay, right of the boat.
const WHEEL = [3.4, 1.9, -0.4];
// Each move at Camera speed 1: degrees a second, or metres a second for Track.
const RATE = { pan: 20, sweep: 24, track: 1.2, orbit: 12 };
// How far each move goes to each side, in the same units.
const REACH = { pan: 22, sweep: 16, track: 2, orbit: 35 };
// Frames that lead up to a still: enough for the blend, few enough to draw at once.
const RUN_IN = 24;
// What a card does not set: both effects at neutral, on the dockyard.
const BASE = { ...FILM_FX.defaults, ...FILM_FX.neutral, fps: 60, ...LENS_FX.defaults, ...LENS_FX.neutral, call: 'sweep', speed: 0.3, turns: 0.5, lamp: 1, kind: 0, hour: 21, dock: 0, subject: 0, sel: 0, on1: 1, on2: 1, on3: 1, on4: 1, ...Object.fromEntries(LIGHT_AT.flatMap(([x, y], i) => [[`x${i + 1}`, x], [`y${i + 1}`, y]])) };
// The lamp's shapes, in metres: the disc's radius, and half the strip's length.
const DISC = 0.16, STRIP = 0.3;
/** A triangle wave from -a to a: p is the distance run, so its slope is 1. */
const tri = (p, a) => { const f = (((p + a) % (4 * a)) + 4 * a) % (4 * a); return f < 2 * a ? f - a : 3 * a - f; };

/** The WebGPU side: film-tsl.js draws the scene into Film's frame, then filters it. */
async function gpuRig(canvas) {
  const [THREE, TSL, { makeToyFilm }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/film-tsl.js'),
  ]);
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: false, search: '', canvas });
  return { THREE, renderer, backend, film(camera) {
    // A pass() node draws once a screen refresh; a still needs several frames in one.
    const shot = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
    const pipe = new THREE.RenderPipeline(renderer, TSL.renderOutput(TSL.texture(shot.texture))), size = new THREE.Vector2();
    const flat = new THREE.RenderPipeline(renderer, TSL.renderOutput(TSL.texture(shot.texture), THREE.NoToneMapping));
    pipe.outputColorTransform = flat.outputColorTransform = false;
    const film = makeToyFilm(TSL, THREE, renderer, { camera, depth: TSL.texture(shot.depthTexture), look: FILM });
    const bare = new THREE.RenderPipeline(renderer, TSL.texture(film.frame(0).texture));
    bare.outputColorTransform = false;
    return { film, dispose() { for (const x of [shot.depthTexture, shot, pipe, flat, bare]) x.dispose(); }, draw(now, cut, w, h, scene, chart) {
      renderer.getDrawingBufferSize(size);
      shot.setSize(size.x, size.y);
      renderer.setRenderTarget(shot);
      renderer.render(scene, camera);
      renderer.setRenderTarget(film.frame(now));
      (chart ? flat : pipe).render();
      renderer.setRenderTarget(null);
      film.render(now);
      if (!cut) return;
      // A scissored clear would still empty the whole canvas.
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, w * cut, h);
      bare.render();
      renderer.setScissorTest(false);
      renderer.autoClear = true;
    } };
  } };
}

/** The WebGL2 side: the scene draws to the screen, then film-gl.js filters it in place. */
async function glRig(canvas) {
  const [THREE, { makeFilm }] = await Promise.all([import(R + 'build/three.module.min.js'), import('../shared/film-gl.js')]);
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  return { THREE, renderer, backend: 'webgl2', film(camera) {
    const film = makeFilm(gl, { look: FILM });
    const deep = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
    const size = new THREE.Vector2(), flat = new THREE.MeshBasicMaterial({ colorWrite: false });
    const cam = {
      proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements,
      view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements,
    };
    return { film, dispose() { for (const x of [deep.depthTexture, deep, flat]) x.dispose(); }, draw(now, cut, w, h, scene) {
      renderer.resetState();
      renderer.getDrawingBufferSize(size);
      deep.setSize(size.x, size.y);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      // The blur reads depth, and the screen's own depth has no texture.
      renderer.shadowMap.autoUpdate = false;
      scene.overrideMaterial = flat;
      renderer.setRenderTarget(deep);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      renderer.setRenderTarget(null);
      film.render(now, { ...cam, depth: renderer.properties.get(deep.depthTexture).__webglTexture ?? null });
      if (cut) {
        renderer.resetState();
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, w * cut, h);
        renderer.render(scene, camera);
        renderer.setScissorTest(false);
      }
      renderer.shadowMap.autoUpdate = true;
    } };
  } };
}

/**
 * Builds the Film card on the frame's canvas.
 * Resolves to null when the browser has no WebGL2.
 * @param {HTMLCanvasElement} host
 * @param {import('./frame.js').CardCtx} ctx
 */
export async function make(host, ctx) {
  const rig = await (ctx.backend === 'webgl2' ? glRig : gpuRig)(host);
  if (!rig) return null;
  const { THREE, renderer, backend } = rig, canvas = renderer.domElement;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;

  /* ---------- the dockyard, and a lantern on a wheel ---------- */
  let hour = 21;
  const st = standardStage(THREE, { hour });
  const scene = new THREE.Scene();
  scene.add(st.group);
  scene.background = st.background;
  scene.fog = st.fog;
  scene.environment = st.environment;
  scene.environmentIntensity = 0.4;
  const ok = (L, C, h) => new THREE.Color().setRGB(...oklchRgb(L, C, h), THREE.SRGBColorSpace);
  const wheel = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: ok(0.82, 0.01, 90), roughness: 0.5, metalness: 0.2 });
  const add = (geo, mat, at = [0, 0, 0], turn = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...at);
    m.rotation.z = turn;
    wheel.add(m);
    return m;
  };
  add(new THREE.TorusGeometry(0.62, 0.028, 8, 64), steel);
  const spoke = new THREE.BoxGeometry(0.026, 1.24, 0.026);
  for (let i = 0; i < 4; i++) add(spoke, steel, [0, 0, 0], i * Math.PI / 4);
  const amber = ok(0.86, 0.13, 70), hot = new THREE.MeshBasicMaterial({ fog: false });
  const bulb = add(new THREE.SphereGeometry(0.062, 20, 14), hot, [0, 0.62, 0]);
  const glow = new THREE.PointLight(amber, 0, 9, 2);
  glow.position.set(0, 0.62, 0);
  wheel.add(glow);
  // The lamp's other shapes: a disc, a strip, and two navigation lamps.
  const disc = add(new THREE.SphereGeometry(DISC, 32, 24), hot, [0, 0.62, 0]);
  const strip = add(new THREE.CapsuleGeometry(0.022, STRIP * 2, 6, 14), hot, [0, 0.62, 0], Math.PI / 2);
  const pair = [[[1, 0.12, 0.08], -0.62], [[0.1, 1, 0.45], 0.62]].map(([col, x]) => {
    const mat = new THREE.MeshBasicMaterial({ fog: false });
    return { col, mat, mesh: add(new THREE.SphereGeometry(0.062, 20, 14), mat, [x, 0, 0]) };
  });
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 10), steel);
  // It faces the quay view.
  wheel.position.set(...WHEEL);
  wheel.rotation.y = Math.atan2(5, 9.5);
  stand.position.set(WHEEL[0], WHEEL[1] - 0.55, WHEEL[2]);
  scene.add(wheel, stand);

  /* ---------- the camera ---------- */
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400);
  const { film, draw: shoot, dispose: free } = rig.film(camera);
  /** The test chart, from the first time the Scene row picks it. @type {ReturnType<typeof buildChart> | null} */
  let chart = null;
  const up = new THREE.Vector3(0, 1, 0), arm = new THREE.Vector3(), side = new THREE.Vector3(), spot = new THREE.Vector3();
  let v = { ...BASE }, clean = false, cut = 0, w = 1, h = 1;
  // Each clock runs in its own units, so a new speed never jumps the picture.
  // Two copies side by side share the clocks and the hand, so both show one moment.
  const t = Object.assign(ctx.clock, { path: 0, spin: 0, yaw: 0, pitch: 0, now: 0, ...ctx.clock });
  const advance = dt => { t.path += dt * v.speed * (RATE[v.call] ?? 0); t.spin += dt * v.turns * Math.PI * 2; };
  const pose = () => {
    const on = v.subject ? chart : null, at = on?.view ?? st.views[VIEWS[Math.round(v.dock)]] ?? st.views.gi;
    arm.copy(at.eye).sub(at.target);
    side.crossVectors(up, arm).normalize();
    (on?.rotor ?? wheel).rotation.z = -t.spin;
    let yaw = 0, slide = 0;
    if (v.call === 'pan') yaw = tri(t.path, REACH.pan);
    else if (v.call === 'sweep') { const a = t.path / REACH.sweep; yaw = REACH.sweep * Math.sin(a); slide = 0.08 * Math.sin(a / 2); }
    else if (v.call === 'track') slide = tri(t.path, REACH.track) / arm.length();
    else if (v.call === 'orbit') arm.applyAxisAngle(up, tri(t.path, REACH.orbit) * DEG);
    camera.position.copy(at.target).add(arm).addScaledVector(side, slide * arm.length());
    spot.copy(at.target).addScaledVector(side, slide * arm.length());
    camera.lookAt(spot);
    if (v.call === 'hand') { camera.rotateOnWorldAxis(up, t.yaw); camera.rotateX(t.pitch); } else if (yaw) camera.rotateOnWorldAxis(up, yaw * DEG);
    const fov = on ? on.fov(camera.aspect) : at.fov;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    (on?.scene ?? wheel).updateMatrixWorld(true);
    film.setLight(v.lamp > 0 ? lights(on) : null);
  };
  /** The lamps Film hears about: they flare, and the first one lights the dirt. */
  function lights(on) {
    const k = v.lamp, col = [1, 0.82, 0.55], kind = v.kind;
    const at = () => { spot.project(camera); return [spot.x / 2 + 0.5, spot.y / 2 + 0.5]; };
    const seen = l => spot.z < 1 && Math.abs(spot.x) < 1.2 && Math.abs(spot.y) < 1.2 && l;
    if (on) {
      const lit = on.lamps.map((l, i) => { l.mesh.getWorldPosition(spot); return v[`on${i + 1}`] > 0 && seen({ at: at(), k, col: l.col, look: v.looks?.[i + 1], r: l.r / (2 * CHART.away * Math.tan(camera.fov * DEG / 2)) }); }).filter(Boolean);
      return lit.length ? lit : null;
    }
    if (kind === 3) return pair.map(p => { p.mesh.getWorldPosition(spot); return seen({ at: at(), k, col: p.col }); }).filter(Boolean);
    bulb.getWorldPosition(spot);
    const far = spot.distanceTo(camera.position), one = { at: at(), k, col };
    if (!seen(one)) return null;
    if (kind === 1) one.r = DISC / (2 * far * Math.tan(camera.fov * DEG / 2));
    if (kind === 2) {
      // The strip turns with the wheel, so its ends give its length and angle.
      const [a, b] = [-STRIP, STRIP].map(y => { strip.localToWorld(spot.set(0, y, 0)); return at(); }), dx = (b[0] - a[0]) * camera.aspect, dy = b[1] - a[1];
      one.len = Math.hypot(dx, dy) / 2;
      one.turn = Math.atan2(dy, dx);
    }
    return one;
  }
  // A single light's own style can start the lens stage during pose().
  const draw = now => { pose(); wait(); if (layer.style.opacity === '1') ring(); shoot(now, clean ? cut : 0, w, h, v.subject && chart ? chart.scene : scene, !!v.subject); };

  /* ---------- the loop ---------- */
  let shown = false, playing = false, up2 = !film.ready, raf = 0, last = 0, told = 0, clock = filmClock(FILM.fps), at = 0;
  // A held frame shows the blend, the blur and the trails: a short run leads up to it.
  // Many changes in one screen refresh draw once.
  let soon = 0;
  const still = () => { soon ||= requestAnimationFrame(() => { soon = 0; stillNow(); }); };
  const stillNow = () => {
    if (!shown || playing || !up2) return;
    const dt = 1 / film.look.fps, n = Math.min(RUN_IN, filmTrail(film.look.blend) + 2 + (film.medium.bulb > 0 ? RUN_IN : 0));
    at = performance.now();
    film.reset();
    advance(-dt * (n - 1));
    for (let i = n - 1; i >= 0; i--) { draw(at - i * dt * 1000); if (i) advance(dt); }
  };
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(run);
    // The first copy to wake moves the clock; the other finds it moved.
    if (last && t.now !== now) advance(Math.min(0.1, (now - last) / 1000));
    t.now = last = now;
    if (!up2 || !clock.due(now)) return;
    at = now;
    draw(now);
    if (now - told > 500) { told = now; ctx.read({ drawn: film.drawn }); }
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) { last = 0; raf = requestAnimationFrame(run); } };
  // A lens or a medium loads its own stage, and then the still draws again.
  let seen = null, told2 = '';
  const wait = () => {
    if (!film.ready || film.ready === seen) return;
    seen = film.ready;
    seen.then(() => { up2 = true; still(); });
  };
  wait();
  // The diorama loads after the first frame.
  st.ready.then(still);
  const wake = () => { film.reset(); kick(); };
  document.addEventListener('visibilitychange', wake);

  /* ---------- the chart's lights: click one to pick it, drag it to move it ---------- */
  const layer = document.createElement('div');
  layer.style.cssText = 'position:absolute;inset:0;z-index:3;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .15s';
  const rings = LIGHT_AT.concat([[0, 0]]).map((_, i) => {
    const e = document.createElement('span');
    e.style.cssText = 'position:absolute;left:0;top:0;width:32px;height:32px;margin:-16px 0 0 -16px;box-sizing:border-box;border:1.5px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #000a;font:11px/1 var(--mono, monospace);color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;display:grid;place-items:center end';
    e.innerHTML = `<b style="font-weight:500;transform:translateX(13px)">${i < LIGHT_AT.length ? i + 1 : 'R'}</b>`;
    layer.append(e);
    return e;
  });
  canvas.parentElement?.append(layer);
  /** A lamp's place on the picture in CSS pixels, as the lens bends it. */
  const onPicture = (l, s) => {
    l.mesh.getWorldPosition(spot).project(camera);
    const [x, y] = lensPlace(s, [spot.x / 2 + 0.5, spot.y / 2 + 0.5], camera.aspect);
    return [x * w, (1 - y) * h];
  };
  const places = () => { const s = lensShot(lensLook(v), camera.aspect); return chart ? chart.lamps.map(l => onPicture(l, s)) : []; };
  function ring() {
    places().forEach(([x, y], i) => { rings[i].style.transform = `translate(${x}px,${y}px)`; rings[i].style.borderStyle = v[`on${i + 1}`] ? 'solid' : 'dashed'; rings[i].style.borderWidth = v.sel === i + 1 ? '3px' : '1.5px'; });
  }
  const show = on => { if (on) ring(); layer.style.opacity = on ? '1' : '0'; };
  /** The light under the pointer, from 0, or -1. @param {{ clientX: number, clientY: number, pointerType?: string }} e */
  const under = e => {
    if (!v.subject || !chart) return -1;
    const b = canvas.getBoundingClientRect(), near = e.pointerType === 'mouse' ? 18 : 28;
    const far = places().map(([x, y]) => Math.hypot(x - (e.clientX - b.left) * w / b.width, y - (e.clientY - b.top) * h / b.height));
    const i = far.indexOf(Math.min(...far));
    return far[i] < near ? i : -1;
  };
  const ray = new THREE.Raycaster(), face = new THREE.Plane(), toward = new THREE.Vector3(), flat = new THREE.Vector2();
  /** The place on the chart under the pointer: back through the lens, then through the camera. */
  const onChart = (e, l) => {
    const b = canvas.getBoundingClientRect(), s = lensShot(lensLook(v), camera.aspect), hd = Math.hypot(camera.aspect, 1) / 2;
    const [x, y] = lensWarp(s, ((e.clientX - b.left) / b.width - 0.5) * camera.aspect / hd, (0.5 - (e.clientY - b.top) / b.height) / hd);
    ray.setFromCamera(flat.set(x * hd / camera.aspect * 2, y * hd * 2), camera);
    l.mesh.getWorldPosition(spot);
    const p = ray.ray.intersectPlane(face.setFromNormalAndCoplanarPoint(toward.set(0, 0, 1), spot), spot);
    return p ? [p.x, p.y] : null;
  };
  /** @type {{ id: number, i: number, x: number, y: number, at: [number, number], moved: boolean } | null} */
  let held = null;
  let next1 = 0;
  const again = () => { next1 ||= requestAnimationFrame(() => { next1 = 0; if (!playing && shown && up2) draw(performance.now()); }); };
  canvas.addEventListener('pointerdown', e => {
    const i = e.button || held ? -1 : under(e);
    if (i < 0) return;
    // The light keeps its distance to the pointer, so a grab never jumps it.
    const at = onChart(e, chart.lamps[i]) ?? [0, 0];
    held = { id: e.pointerId, i, x: e.clientX, y: e.clientY, at: [(v[`x${i + 1}`] ?? 0) - at[0], (v[`y${i + 1}`] ?? 0) - at[1]], moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer tracks */ }
    show(true);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!held) {
      show(!!v.subject && !grab);
      if (v.subject) canvas.style.cursor = under(e) >= 0 ? 'pointer' : v.call === 'hand' ? 'grab' : '';
      return;
    }
    if (e.pointerId !== held.id) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y, n = held.i + 1;
    if (!held.moved && Math.hypot(dx, dy) < 4) return;
    held.moved = true;
    // The rotor turns its own lamp.
    if (n > LIGHT_AT.length) return;
    const p = onChart(e, chart.lamps[held.i]), to = (x, m) => Math.round(Math.max(-m, Math.min(m, x)) * 100) / 100;
    if (!p) return;
    const put = { [`x${n}`]: to(held.at[0] + p[0], CHART.x), [`y${n}`]: to(held.at[1] + p[1], CHART.y) };
    v = { ...v, ...put };
    setLights();
    canvas.style.cursor = 'grabbing';
    ctx.view(put);
    again();
  });
  canvas.addEventListener('pointerup', e => {
    if (e.pointerId !== held?.id) return;
    // A light that a hand touches becomes the one the flare settings edit.
    const put = { sel: held.i + 1, [`on${held.i + 1}`]: 1 };
    if (v.sel !== put.sel || !v[`on${put.sel}`]) { v = { ...v, ...put }; setLights(); ctx.view(put); }
    held = null;
    canvas.style.cursor = '';
    ring();
    still();
  });
  canvas.addEventListener('pointercancel', e => { if (e.pointerId === held?.id) held = null; });
  canvas.addEventListener('pointerleave', () => { if (!held) show(false); });
  // A finger on a light drags it; a finger elsewhere scrolls the page.
  canvas.addEventListener('touchstart', e => { if (under(e.touches[0]) >= 0) e.preventDefault(); }, { passive: false });
  /** Puts the chart's lights where the values say. */
  function setLights() {
    chart?.lamps.forEach((l, i) => {
      if (i < LIGHT_AT.length) { l.mesh.position.x = v[`x${i + 1}`]; l.mesh.position.y = v[`y${i + 1}`]; }
      l.light(v[`on${i + 1}`] > 0 && v.lamp > 0);
    });
  }

  // Hand: a drag on the picture turns the camera.
  /** @type {{ id: number, x: number, y: number } | null} */
  let grab = null;
  canvas.addEventListener('pointerdown', e => {
    if (v.call !== 'hand' || held || grab) return;
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer tracks */ }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== grab?.id) return;
    const k = camera.fov * DEG / Math.max(1, h);
    t.yaw += (e.clientX - grab.x) * k;
    t.pitch = Math.max(-0.6, Math.min(0.6, t.pitch + (e.clientY - grab.y) * k));
    Object.assign(grab, { x: e.clientX, y: e.clientY });
    again();
    // The other copy turns with this one.
    if (!playing) ctx.view({});
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => { if (e.pointerId === grab?.id) grab = null; });

  return {
    canvas, backend,
    splits: ['off'],
    size(cw, ch) {
      w = cw; h = ch;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      still();
    },
    /**
     * Sets one card's keys and the lab's own: call, speed, turns, lamp, kind, hour, dock, subject, and the chart lights' on, x and y.
     * @param {Record<string, any>} next
     * @param {'off' | null} left The frame with no Film, left of the split.
     * @param {number} split
     */
    set(next, left, split) {
      // A new place of the dividing line needs no new still.
      const key = JSON.stringify([next, left, t.yaw, t.pitch]);
      if (key === told2) { cut = split; if (left === 'off') again(); return; }
      told2 = key;
      // Here subject is 1 on the test chart and 0 on the dockyard.
      v = { ...BASE, ...next, subject: next.subject === 1 ? 1 : 0 };
      if (v.subject && !chart) chart = buildChart(THREE);
      setLights();
      if (!v.subject) show(false);
      if (v.hour !== hour) { hour = v.hour; st.setHour(hour); }
      hot.color.copy(amber).multiplyScalar(9 * v.lamp);
      glow.intensity = 5 * v.lamp;
      bulb.visible = v.kind === 0;
      disc.visible = v.kind === 1;
      strip.visible = v.kind === 2;
      for (const p of pair) { p.mesh.visible = v.kind === 3; p.mat.color.setRGB(...p.col.map(c => 9 * v.lamp * c)); }
      if (v.fps !== film.look.fps) clock = filmClock(v.fps);
      film.tune(v);
      film.setFinish(v);
      film.setLens(v);
      film.setMedium(v);
      wait();
      clean = left === 'off'; cut = split;
      const hand = v.call === 'hand';
      canvas.style.cursor = hand ? 'grab' : '';
      canvas.style.touchAction = hand ? 'none' : '';
      still();
    },
    /** One film frame on, while paused: the blend and the trails carry over. */
    step() {
      if (playing || !shown || !up2) return;
      if (ctx.lead) advance(1 / film.look.fps);
      at += 1000 / film.look.fps;
      draw(at);
    },
    dispose() {
      document.removeEventListener('visibilitychange', wake);
      for (const id of [raf, soon, next1]) cancelAnimationFrame(id);
      layer.remove();
      free?.();
      film.dispose?.();
      for (const root of [scene, chart?.scene]) root?.traverse(o => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) { for (const x of Object.values(m)) if (x?.isTexture) x.dispose(); m.dispose(); }
      });
      renderer.dispose();
    },
    show(on) { const was = shown; shown = on; if (!on) show(false); if (on && !was) still(); kick(); },
    play(on) { playing = on; last = 0; kick(); },
  };
}
