// The Shader bench's Compact sedan card: the shared near sedan on a lane between garages, on either backend.
// The walls beside the lane show only when the car stands in front of them. The car mirrors all of them.
// Dragging the picture turns the camera. It draws on change; Play blinks the indicators and turns the camera.
import { COMPACT_GREEN, loadCompact, makeCompact } from '../shared/vehicles/compact-tsl.js';
import { CAR_PAINTS } from '../shared/vehicles/sizes.js';
import { dragOn } from './drag.js';
import { solidParts } from '../shared/solidparts-tsl.js';
import { compileTogether, warmDraw } from '../shared/warmdraw.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', RAD = Math.PI / 180;
/** Each view: the point it looks at, how far back the eye stands, and its lens in degrees. The driver looks out from the seat. */
export const VIEWS = {
  whole: { at: [0, 0.66, 0], far: 9.6, fov: 26 }, wheel: { at: [1.31, 0.32, 0.8], far: 2.3, fov: 24 }, lamp: { at: [1.95, 0.62, 0.55], far: 2.3, fov: 24 },
  tail: { at: [-2.1, 0.8, 0.5], far: 2.4, fov: 24 }, driver: { eye: [-0.36, 1.1, -0.36], fov: 62 },
};
/** Each light: the sun's height and way in degrees, the sky's fill, the street lamp, and the exposure. */
export const LIGHTS = {
  day: { high: 40, way: 40, fill: 1.5, lamp: 0, ev: 1.7 }, evening: { high: 5, way: 62, fill: 1.7, lamp: 0, ev: 2 }, night: { high: -12, way: 40, fill: 1, lamp: 1, ev: 1.3 },
};
// The night sky over a town, in scene light.
const DARK = [0.034, 0.042, 0.066];

/** @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export async function make(canvas, ctx) {
  const [G, T, { makeSkyBake }, { makeOutdoor }, { makeReflectionProbe }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/atmosphere-tsl.js'), import('../shared/surfaces-outdoor.js'), import('../shared/reflectprobe-tsl.js'), loadCompact(),
  ]);
  const renderer = new G.WebGPURenderer({ canvas, antialias: true, forceWebGL: ctx.backend === 'webgl2' });
  await renderer.init();
  if (ctx.backend === 'webgpu' && !renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = G.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const { Fn, cameraPosition, float, fog, length, max, mix, normalize, positionWorld, smoothstep, transformNormalToView, uniform, uv, vec3, vec4 } = T;
  const scene = new G.Scene(), cam = new G.PerspectiveCamera(26, 1, 0.05, 400), S = makeOutdoor(T, { values: { pools: 0, cracks: 0.6, fade: 1 }, G }), sky = makeSkyBake(G, T, renderer);

  /* ---------- the light ---------- */
  const sun = new G.DirectionalLight(0xffffff, 1), street = new G.SpotLight(0xffc27f, 0, 30, 1.1, 0.8, 2), sunC = uniform(new G.Vector3()), up = uniform(1), dark = uniform(0), fill = uniform(1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 80 });
  street.castShadow = true;
  street.shadow.mapSize.set(1024, 1024);
  street.shadow.normalBias = 0.02;
  street.position.set(3.6, 6.4, 5.2);
  street.target.position.set(0.2, 0, 0.2);
  // The headlamps light the lane too.
  const beams = [-0.58, 0.58].map(z => { const b = new G.SpotLight(0xffe6c2, 0, 26, 0.42, 0.7, 2); b.position.set(2.25, 0.62, z); b.target.position.set(9, 0.1, z * 1.5); return b; });
  scene.add(sun, sun.target, street, street.target, ...beams.flatMap(b => [b, b.target]));
  const dome = gain => {
    const m = new G.NodeMaterial();
    m.side = G.BackSide;
    m.depthWrite = m.fog = false;
    m.fragmentNode = Fn(() => {
      const d = normalize(positionWorld.sub(cameraPosition)).toVar(), above = sky.at(normalize(vec3(d.x, max(d.y, 0.005), d.z))).add(vec3(...DARK).mul(dark));
      const low = vec3(0.16).mul(sunC.mul(up).mul(0.3).add(sky.at(vec3(0, 1, 0))).add(vec3(...DARK).mul(dark)));
      return vec4(mix(low, above, smoothstep(-0.02, 0.01, d.y)).mul(gain), 1);
    })();
    return m;
  };
  const back = new G.Mesh(new G.SphereGeometry(200, 48, 24), dome(1)), room = new G.Scene(), pmrem = new G.PMREMGenerator(renderer);
  back.frustumCulled = false;
  back.renderOrder = -1;
  scene.add(back);
  room.add(new G.Mesh(new G.SphereGeometry(10, 32, 16), dome(1)));

  // The ground runs into the haze over the horizon, so its far edge never shows.
  const far = positionWorld.sub(cameraPosition), rim = sky.at(normalize(vec3(far.x, length(far).mul(0.005), far.z))).add(vec3(...DARK).mul(dark));
  scene.fogNode = fog(rim, smoothstep(14, 85, length(far)));

  /* ---------- the lane ---------- */
  const coat = c => {
    const m = new G.MeshStandardNodeMaterial();
    m.colorNode = c.color;
    m.roughnessNode = c.roughness ?? float(0.8);
    if (c.normal) m.normalNode = transformNormalToView(c.normal);
    if (c.bump) m.normalNode = c.bump;
    return m;
  };
  const p = positionWorld, paint = (color, more = {}) => ({ p, uv: uv(), color: vec3(...color), ...more });
  const floor = new G.Mesh(new G.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), coat(S.asphalt({ p, off: p.z.abs().mul(0.5) })));
  floor.receiveShadow = true;
  scene.add(floor);
  // A box with a uv in metres on each face.
  const block = (w, h, d) => {
    const g = new G.BoxGeometry(w, h, d).translate(0, h / 2, 0), t = g.getAttribute('uv'), size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * size[i >> 2][0], t.getY(i) * size[i >> 2][1]);
    return g;
  };
  const sides = [[], []], put = (side, m, w, h, d, x, z, y = 0) => { const b = new G.Mesh(block(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); sides[side].push(b); };
  const red = coat(S.siding(paint([0.20, 0.035, 0.028]))), blue = coat(S.siding(paint([0.05, 0.10, 0.15]))), pale = coat(S.siding(paint([0.55, 0.50, 0.40]))), wood = coat(S.planks(paint([0.24, 0.17, 0.11]))), white = coat(S.siding(paint([0.60, 0.59, 0.55], { pitch: 0.52 }))), roof = coat(S.wornPaint({ p, color: vec3(0.05), scale: 2, bump: 0.5 }));
  for (const [side, z] of [[0, -8], [1, 8]]) {
    const near = z - Math.sign(z) * 2.53;
    put(side, side ? pale : red, 6, 2.7, 5, side ? 3.5 : -2.5, z);
    put(side, roof, 6.5, 0.16, 5.5, side ? 3.5 : -2.5, z, 2.7);
    put(side, white, 4.6, 2.1, 0.06, side ? 3.5 : -2.5, near);
    put(side, wood, 5, 1.8, 0.08, side ? -2.4 : 3.2, near);
    put(side, side ? red : blue, 5.5, 2.9, 5, side ? -8.6 : 8.7, z);
    put(side, roof, 6, 0.16, 5.5, side ? -8.6 : 8.7, z, 2.9);
  }
  put(0, wood, 0.3, 8, 0.3, 4.6, -4.7);

  /* ---------- the car ---------- */
  const sedan = makeCompact(T, G);
  sedan.group.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial; o.receiveShadow = !o.material.isMeshBasicMaterial; } });
  scene.add(sedan.group);
  const probe = makeReflectionProbe(T, G, renderer), ball = probe.sky(dome(fill));
  let env = pmrem.fromScene(room, 0, 0.1, 100);
  probe.see(sun, street, floor, ...sides.flat());
  scene.add(ball);
  for (const m of sedan.coats) Object.assign(m, { envMap: env.texture, envMapIntensity: 1 });
  probe.dress(sedan.coats, (d, level) => T.pmremTexture(env.texture, d, level).mul(fill));
  const eye = new G.Vector3(0, 0.9, 0), ask = () => probe.ask(eye, { lo: [-30, -0.9, -5.4], hi: [30, 40, 5.4] });
  scene.environment = env.texture;

  /* ---------- the card ---------- */
  let v = { view: 'whole', light: 'day', paint: 0, yaw: 35, pitch: 8, zoom: 1 }, shown = false, playing = false, built = false, lit = '', raf = 0, last = 0, seconds = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const light = () => {
    if (lit === v.light) return;
    lit = v.light;
    const L = LIGHTS[v.light] ?? LIGHTS.day, e = L.high * RAD, a = L.way * RAD, dir = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
    sky.render({ dir, sunE: 4.2, haze: 0.004, hazeKm: 0.9 });
    const c = L.high > 0 ? sky.sunShare(dir[1]).map(k => k * 4.2) : [0, 0, 0], top = Math.max(...c, 1e-6);
    sunC.value.set(...c);
    up.value = Math.max(dir[1], 0);
    dark.value = L.lamp;
    fill.value = scene.environmentIntensity = L.fill;
    sun.color.setRGB(c[0] / top, c[1] / top, c[2] / top);
    sun.intensity = top;
    sun.position.set(...dir.map(k => k * 40));
    street.intensity = L.lamp * 190;
    renderer.toneMappingExposure = L.ev;
    env = pmrem.fromScene(room, 0, 0.1, 100, { renderTarget: env });
    ask();
  };
  const look = () => {
    const V = VIEWS[v.view] ?? VIEWS.whole, a = v.yaw * RAD, e = v.pitch * RAD;
    if (V.eye) {
      cam.position.set(...V.eye);
      cam.lookAt(V.eye[0] + Math.cos(a) * Math.cos(e), V.eye[1] - Math.sin(e), V.eye[2] + Math.sin(a) * Math.cos(e));
      cam.fov = Math.min(90, V.fov / v.zoom);
    } else {
      // A narrow picture steps back, so the whole car stays in it.
      const d = V.far / v.zoom * Math.max(0.75, 1.25 / cam.aspect);
      cam.position.set(V.at[0] + Math.cos(a) * Math.cos(e) * d, Math.max(0.08, V.at[1] + Math.sin(e) * d), V.at[2] + Math.sin(a) * Math.cos(e) * d);
      cam.lookAt(...V.at);
      cam.fov = V.fov;
    }
    cam.updateProjectionMatrix();
    // A wall between the eye and the car shows only in the car's reflection.
    sides.forEach((list, i) => { const free = cam.position.z * (i ? 1 : -1) < 2; for (const b of list) free ? b.layers.enable(0) : b.layers.disable(0); });
  };
  const draw = () => {
    sedan.step(playing && !calm.matches ? seconds : 0);
    look();
    renderer.render(scene, cam);
    ctx.read({ calls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles });
  };
  const run = now => {
    raf = 0;
    if (!shown || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing) {
      seconds += dt;
      if (!calm.matches && v.view !== 'driver') { v.yaw = (v.yaw + dt * 9 + 180) % 360 - 180; ctx.view({ yaw: v.yaw }); }
    }
    draw();
    const more = built && probe.step(scene);
    if (playing || more) raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && shown) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  dragOn(canvas, (dx, dy) => {
    const seat = v.view === 'driver' ? -1 : 1, yaw = (v.yaw + seat * dx * 0.35 + 540) % 360 - 180, pitch = Math.max(seat < 0 ? -40 : 0, Math.min(80, v.pitch + seat * dy * 0.25));
    v.yaw = yaw; v.pitch = pitch;
    ctx.view({ yaw, pitch });
    kick();
  });

  light();
  look();
  // All shaders compile at the same time, before the first draw. In the draw they compile one by one and the page stands still.
  // Parts outside this first view compile too, so a turn of the camera never waits.
  solidParts(T, scene);
  const culled = [];
  scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  await compileTogether(renderer, () => renderer.compileAsync(scene, cam));
  for (const o of culled) o.frustumCulled = true;
  // Shadows need one frame before the first capture.
  await warmDraw(renderer, draw);
  draw();
  probe.ready(scene).then(() => { built = true; kick(); });
  return {
    backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2',
    size(w, h) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; if (shown) draw(); },
    set(next) {
      v = { ...v, ...next };
      sedan.set(v);
      sedan.colour(CAR_PAINTS[Math.round(v.paint) - 1]?.hex ?? COMPACT_GREEN);
      light();
      for (const b of beams) b.intensity = 90 * (v.lamps ?? 0);
      kick();
    },
    show(on) { shown = on; if (on) kick(); else { cancelAnimationFrame(raf); raf = 0; } },
    play(on) { playing = on; kick(); },
    dispose() { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', kick); probe.dispose(); sedan.dispose(); renderer.dispose(); },
  };
}
