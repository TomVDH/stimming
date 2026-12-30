// The View: the alley that looks at downtown. It is stop 6 of the walk.
// index.html holds its bar and its Dev sheet; view-dev.js holds the values.
// ?bench measures drawn frames on the same clock.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { startRenderer } from '../shared/backend.js';
import { dayClock, photocell } from '../shared/daytime.js';
import { makeGrade } from '../shared/grade-tsl.js';
import { makeToyFilm } from '../shared/film-tsl.js';
import { filmClock } from '../shared/film.js';
import { lensLights } from '../shared/lenslights.js';
import { bloomPass, bokehPass } from '../shared/three-post-tsl.js';
import { makeScreenLight } from '../shared/screenlight-tsl.js';
import { solidParts } from '../shared/solidparts-tsl.js';
import { softCompile } from '../shared/softcompile.js';
import { warmDraw } from '../shared/warmdraw.js';
import { soak } from '../shared/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { onQuality, pixelRatio } from '../shared/stim.js';
import { viewResolution } from './view-resolution.js';
import { makeInletFog, makeRain } from './air.js';
import { makeAlley } from './alley.js';
import { STOPS, dayOver, lookAt } from './hour.js';
import { BLOOM, CAMERA, CAR_TRIAL, FOCUS, GRADE, HAZE, LAMPS, LIGHT, LOOK, MIRROR, PROBE, REACH, SCENE, SEDAN, SHADE, SHOTS, SKY, SPRINGS, SURFACES, TIME, VIEW, WEATHER, WEATHER_SHEET, viewAir, viewFog } from './view-dev.js';
import { makeWeather, weatherLook } from './weather.js';

/** Builds the View in root and draws its first picture. root is an empty element that has a size.
 * told.hour(h), told.sky(sky) and told.camera(pov) hear each change, for the bar and the Dev rows.
 * show(false) stops all drawing; show(true) goes on. */
export async function openAlley(root, { query = new URLSearchParams(location.search), told = {} } = {}) {
  root.classList.add('av');
  root.innerHTML = '<canvas aria-label="An East Van back alley in spring, with downtown Vancouver and the mountains behind"></canvas>';
  softCompile();
  const { renderer, backend } = await startRenderer(GPU.WebGPURenderer, { canvas: root.querySelector('canvas'), antialias: false, reversedDepthBuffer: true, trackTimestamp: query.has('bench') });
  const canvas = renderer.domElement;
  renderer.toneMapping = GPU.NoToneMapping;
  renderer.shadowMap.enabled = true;
  const began = performance.now(), alley = await makeAlley(renderer, new URL('./data/alley.bin.gz', import.meta.url), {
    surfaces: SURFACES, spot: SEDAN.spot, rig: query.has('dev') || SEDAN.drive, springs: SPRINGS,
  });
  for (const [set, on] of Object.entries(SCENE)) alley.showSet(set, on);
  // Screen light gives the soft shade and smooths the edges over frames. The grade goes on top.
  const D = 'three/addons/tsl/display/', NODES = { ssgi: 'SSGINode', ao: 'GTAONode', ssr: 'SSRNode', traa: 'TRAANode', denoise: 'DenoiseNode', temporalReproject: 'TemporalReprojectNode', recurrentDenoise: 'RecurrentDenoiseNode', bloom: 'BloomNode' };
  const nodes = Object.fromEntries(await Promise.all(Object.entries(NODES).map(async ([k, n]) => [k, (await import(`${D}${n}.js`))[k === 'bloom' ? 'default' : k]])));
  // Start the grade load after the imports. Its callback needs the draw loop.
  const grade = makeGrade(TSL, GPU, { look: GRADE, changed: () => ask() });
  const screen = makeScreenLight(TSL, GPU, renderer, alley.scene, alley.cam, nodes), { pipe } = screen;
  const shade = SHADE, mirror = MIRROR, surfaces = SURFACES;
  // The fog lies on the finished light, and the rain falls in front of it.
  const farCam = alley.cam.clone(), inlet = makeInletFog(GPU, TSL, renderer, alley.scene, farCam, alley.hazy, alley.u);
  const rain = makeRain(GPU, TSL, alley.head.places['lamp street 0']);
  // Film and the lens lie over the finished picture, in display colour.
  const film = VIEW.film = makeToyFilm(TSL, GPU, renderer, { toy: 'eastvan', camera: alley.cam, dist: () => 60, glass: true, look: LOOK.film ? {} : null }), beat = filmClock(film.look.fps), flares = lensLights(() => film, 'eastvan');
  const sunAt = new GPU.Vector3(), lampAt = ['lamp street 0', 'lamp street 1'].map(k => alley.head.places[k]).filter(Boolean).map(p => new GPU.Vector3(...p.at));
  let joined = null, town = null, soft = null, glow = null, up = 0, level = 0, shine = 0, gate = 1;
  const reshade = () => {
    // The mirror stays in the graph: to add it later builds every material again.
    // On a dry lane its rays have no length and add no light.
    const { wet } = env.now;
    // A graphics card holds 32 bytes a pixel for one pass. Bounce light and the mirror together need 40, so bounce light leaves the mirror out.
    screen.set({ gi: LOOK.bounce ? 'ssgi' : 'gtao', ssr: LOOK.bounce ? 'off' : 'mirror' }, shade, wet > 0.02 ? { ...mirror, amount: mirror.amount * wet } : { ...mirror, amount: 0, quality: 0, reach: 0, res: 0.25 });
    // A new graph loses the air and the grade, so they join it again.
    if (pipe.outputNode === joined) return;
    // The fog lies on the light, and the lens softens the distance. The far lamps go on top as sharp points, and the rain falls near.
    town?.dispose(); soft?.dispose(); glow?.dispose();
    town = alley.farLamps(screen.depth);
    const seen = TSL.convertToTexture(inlet.over(TSL.convertToTexture(pipe.outputNode)));
    soft = bokehPass(GPU, TSL, seen, lensDepth(screen.depth), alley.cam, { max: 0.01, samples: 32 });
    soft.look(0, 0);
    // The edge smoothing shifts alley.cam a part of a pixel each frame. These points lie on the smoothed picture, so they take the still camera.
    const clean = TSL.convertToTexture(TSL.vec4(soft.node.rgb.add(TSL.pass(town.scene, farCam).rgb).add(TSL.pass(rain.scene, farCam).rgb), 1));
    glow = bloomPass(GPU, TSL, nodes.bloom, clean, { ...BLOOM, renderer });
    joined = pipe.outputNode = grade.node(TSL.convertToTexture(TSL.vec4(clean.rgb.add(glow.rgb), 1)));
    fit(); twinkle(); blur(); bloom();
    pipe.outputColorTransform = false;
    pipe.needsUpdate = true;
  };
  // Bokeh reads depth that grows with distance. This picture keeps it the other way round.
  // Near things and the bare sky count as in focus, so only the far town softens.
  const sharp = TSL.uniform(FOCUS.focus);
  const lensDepth = depth => ({ sample: at => { const { near, far } = alley.cam, own = TSL.perspectiveDepthToViewZ(depth.sample(at).r, TSL.float(near), TSL.float(far)).negate(), z = TSL.mix(TSL.max(own, sharp), sharp, TSL.step(40000, own)); return { r: TSL.float(far).sub(TSL.float(near * far).div(z)).div(far - near) }; } });
  const twinkle = () => town?.set({ ...LAMPS, time: seconds, level, up }), blur = () => { sharp.value = FOCUS.focus; soft?.set(FOCUS.focus, FOCUS.far / 1000); };
  // The eye opens in the dark, so the bloom's threshold moves with the exposure. shine is what the picture shows as white.
  const bloom = () => { if (!glow) return; glow.strength.value = LOOK.bloom ? BLOOM.strength : 0; glow.radius.value = BLOOM.radius; glow.threshold.value = BLOOM.threshold * gate; };
  /** The sun and the near street lamps, for the lens. */
  function flare() {
    const on = LOOK.flare ? 1 : 0;
    flares.put('sun', sunAt.copy(alley.cam.position).addScaledVector(alley.u.sun.value, 9000), { camera: alley.cam, k: on * shine, col: [1, 0.86, 0.66], r: 0.006, cover: alley.sees(alley.u.sun.value) ? 1 : 0 });
    lampAt.forEach((p, i) => flares.put(i ? `lamp ${i}` : 'lamp', p, { camera: alley.cam, k: on * up * 0.35, col: [1, 0.78, 0.52], r: 0.004 }));
    flares.done();
  }
  const num = (k, bag, key) => { if (query.has(k)) bag[key] = +query.get(k); };
  const pov = CAMERA, light = LIGHT, tone = GRADE, drag = { turn: 0, tilt: 0 };
  for (const k of ['bearing', 'pitch', 'lens', 'ahead', 'side', 'lift']) num(k, pov, k);
  alley.selectSedan(SEDAN, pov.ahead);
  for (const [k, key] of [['ev', 'ev'], ['con', 'contrast'], ['sat', 'sat'], ['temp', 'temp'], ['tint', 'tint']]) num(k, tone, key);
  for (const [k, key] of [['haze', 'haze'], ['air', 'air'], ['fill', 'fill']]) num(k, light, key);
  // Each render starts three.js's own frame callback, which then runs without end.
  const rest = () => renderer._animation.stop();
  // The smoothing settles in about 48 frames; then the page rests.
  const SETTLE = 48;
  let shown = true, queued = 0, frames = 0, left = 0, then = performance.now(), awake = 0, seconds = 40, stale = false, due = true, probing = false, nextLane = 0;
  const resolution = viewResolution();
  let measure = null, timing = false;
  let full = 1;
  // The shared clock eases the hour. The place gives its own sun and moon, and the system hands them on.
  const time = TIME;
  time.hour = STOPS[query.get('hour')] ?? (query.has('hour') ? +query.get('hour') : STOPS.golden);
  let clock = dayClock({ hour: time.hour, tau: time.tau });
  let d = dayOver(clock.hour);
  // One state holds the storm, the fog, the wind and the wet ground. The picture eases to a new sky.
  const sky = SKY, wx = makeWeather(query.get('sky'), viewAir), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sample = WEATHER.sequence();
  let tune, clouds, fogEdits, nextReading = 0, nextFill = 0;
  const retune = () => {
    tune = WEATHER.tune(sky);
    clouds = WEATHER.part(tune, 'clouddeck');
    fogEdits = WEATHER.part(tune, 'fog');
    const target = sample(sky, 0);
    wx.set({ ...target, tune });
    if (calm.matches) wx.set({ wet: soak(wx.air.air) });
    WEATHER_SHEET.sync(wx.wet, target ?? sky);
  };
  retune();
  const env = makeSkyWeather({ day: { at: () => d }, weather: wx });
  env.join({
    clouddeck: ({ cover, time: at, cloudTravel: travel }) => { alley.deck.set({ ...clouds, cover, high: wx.air.high }); alley.deck.move(at, travel); },
    precip: (now, dt) => rain.take(now, dt, tune),
    fog: (now, dt) => { inlet.set({ ...viewFog(now.fog), ...fogEdits }); inlet.flow(now.windDirection.x, now.windDirection.z); inlet.move(dt * (now.fog > 0.02 ? 4 : HAZE.drift)); },
  });
  /** Lights the picture for the clock's hour. The rows of Light set the golden hour; each other hour moves from there. */
  function relight(refresh = true) {
    d = dayOver(clock.hour);
    env.to(seconds);
    const { now } = env, { air } = wx, k = lookAt(d), dark = now.night * k.screen, w = weatherLook(air, now.day, d.height), town = dark * 0.085, moonlight = now.key === now.sun ? null : now.keyColour.map(c => c * now.keyLevel * k.screen * 7);
    alley.u.cloud.value = air.clouds > 0 || air.high > 0 ? 1 : 0;
    due = !refresh || !!alley.u.cloud.value;
    alley.u.disc.value = w.disc;
    // The sun lights high cloud from under the horizon; then the moon takes over.
    const late = d.height < -7;
    const haze = now.haze * 0.06;
    alley.deck.light({ dir: late ? now.moon : now.sun, gain: late ? 0.2 * Math.max(...(moonlight ?? [0])) : 20 * now.sunShare * Math.min(1, Math.max(0, (d.height + 7) / 1.5)), night: [0.014 * 0.7 * dark + town * 0.9, 0.024 * 0.7 * dark + town * 0.56, 0.05 * 0.7 * dark + town * 0.34], haze, hazeKm: light.hazeKm });
    // A dark sky brings the lamps on early.
    alley.traffic.hour(clock.hour);
    up = photocell(Math.min(1, now.lamps + w.dark), 0.55, time.cell);
    const lamp = level = k.screen * up, drops = k.screen * (0.05 + 0.5 * now.day);
    rain.u.sky.value.set(drops * 0.9, drops * 0.97, drops);
    alley.light({
      ...light, haze, sunShare: now.sunShare, air: light.air + air.murk, low: now.fogDensity * 1000, lowTop: now.fogHeight, fill: light.fill * k.fill * w.fill, dir: now.sun, moon: now.moon, key: now.key, moonlight,
      night: dark * 0.7, stars: now.stars * k.screen * 0.35, town, glow: k.screen * k.glow * light.windows, lamp: lamp * light.lamps,
    }, refresh);
    rain.u.lamp.value.set(1, 0.76, 0.5).multiplyScalar(lamp * 150);
    wetten();
    gate = 2 ** -(tone.ev + k.ev + w.ev);
    // A low sun is dimmer than a high one, and cloud hides its disc.
    shine = now.sunShare * w.disc * Math.min(1, Math.max(0, (d.height + 0.6) / 2.4)) * 0.8;
    bloom();
    // A film stock has its own tone curve, so the shared one steps aside.
    const stock = film.on && film.medium.body === 1;
    grade.set({ ...tone, curve: stock ? 0 : tone.curve, ev: tone.ev + k.ev + w.ev, contrast: tone.contrast * k.contrast * w.contrast, sat: tone.sat * w.sat, temp: tone.temp + k.temp + w.temp, tint: tone.tint + k.tint });
  }
  /** Rain fills the low middle of the lane, and its asphalt goes dark. */
  function wetten() {
    const { wet } = env.now;
    alley.paints.set({ ...surfaces, lit: surfaces.lit * lookAt(d).windows, pools: Math.max(surfaces.pools, wet * 0.86), fade: surfaces.fade * (1 - 0.85 * wet) });
    alley.u.rain.value = env.now.rings;
    alley.u.ring.value = sky.water_ringSize;
    if (!sky.hold_wet && Math.abs(sky.wet - wet) >= 0.005) WEATHER_SHEET.wet(wet);
    reshade();
  }
  // With ?dev the camera walks: W A S D, Q and E for height, Shift to go faster. The drag then turns it freely, and the wheel sets the lens.
  const free = query.has('dev'), held = new Set(), WALK = { KeyW: [1, 0, 0], KeyS: [-1, 0, 0], KeyD: [0, 1, 0], KeyA: [0, -1, 0], KeyE: [0, 0, 1], KeyQ: [0, 0, -1] };
  const put = (key, v) => { const [lo, hi] = REACH[key]; pov[key] = Math.min(hi, Math.max(lo, v)); };
  let quick = false;
  function stroll(dt) {
    const [f, r, up] = [...held].reduce((s, k) => s.map((v, i) => v + WALK[k][i]), [0, 0, 0]), way = alley.head.lane.ahead, step = dt * (quick ? 6 : 1.6);
    // The keys go where the camera looks; the values run along the alley and across it.
    const turn = pov.bearing * Math.PI / 180 - Math.atan2(way[0], -way[2]), c = Math.cos(turn), s = Math.sin(turn);
    put('ahead', pov.ahead + (f * c - r * s) * step); put('side', pov.side + (f * s + r * c) * step); put('lift', pov.lift + up * step);
    left = SETTLE;
    told.camera?.(pov);
  }
  const aim = (w = canvas.clientWidth || 1, h = canvas.clientHeight || 1) => alley.look({ ...pov, bearing: pov.bearing + drag.turn, pitch: pov.pitch + drag.tilt }, w, h);
  function draw() {
    queued = 0;
    if (!shown) return;
    // Keep the GPU query offsets intact until readback finishes.
    if (timing) { queued = requestAnimationFrame(draw); return; }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    // Film shows thirty frames a second.
    if (film.on && live()) { beat.fps = film.look.fps; if (!beat.due(performance.now())) { queued = requestAnimationFrame(draw); return; } }
    const at = performance.now(), gap = at - then, dt = Math.min(0.05, gap / 1000), run = live(), stir = run && stirs();
    then = at;
    if (held.size) stroll(dt);
    if (run) alley.u.time.value = seconds += dt;
    const target = sample(sky, run ? dt : 0);
    if (run !== VIEW.moving) {
      VIEW.moving = run;
      WEATHER_SHEET.sync(wx.wet, target ?? sky);
      if (!run) {
        resolution.pause();
        // Restore the full fog march before the still settles, without advancing time.
        env.to(seconds);
      }
      fit();
      left = SETTLE;
    } else if (run && resolution.frame(gap, film.on ? beat.fps : 30, full)) fit();
    if (run) alley.traffic.run(dt); else alley.traffic.show();
    if (run) alley.sedan?.run(Math.min(gap / 1000, 0.25));
    // Only static picks need easing. The sequence supplies its own curve.
    const { storm, fog } = target ?? sky;
    const fading = target && (wx.storm !== storm || wx.fog !== fog);
    const easing = !target && Math.abs(wx.storm - storm) + Math.abs(wx.fog - fog) > 0.002;
    if (easing) { const k = calm.matches || !sky.ease ? 1 : 1 - Math.exp(-dt / sky.ease); wx.set({ storm: wx.storm + (storm - wx.storm) * k, fog: wx.fog + (fog - wx.fog) * k }); }
    else if (wx.storm !== storm || wx.fog !== fog) { wx.set({ storm, fog }); stale = true; }
    if (target && run && seconds >= nextReading) {
      WEATHER_SHEET.sync(wx.wet, target);
      nextReading = seconds + 0.2;
    }
    // With reduced motion nothing runs, so the ground is wet or dry at once.
    if (easing && calm.matches) wx.set({ wet: soak(wx.air.air) });
    if (clock.moving) { clock.step(dt); if (!clock.moving) clock.snap(); showHour(); stale = true; }
    if (easing || stale) { relight(!fading); left = SETTLE; stale = false; }
    else if (run) {
      env.to(seconds);
      if (stir && frames % 6 === 0) wetten();
      if (!due && stir && frames % 45 === 0 && alley.u.cloud.value) alley.fill();
    }
    aim(w, h);
    if (alley.u.cloud.value && (run || !alley.deck.settled())) { alley.deck.view(alley.cam, canvas.width, canvas.height); }
    // Sample both reflections at 5 Hz during a fade, then settle.
    if (due && (fading ? seconds >= nextFill : !alley.u.cloud.value || alley.deck.domeSettled())) {
      alley.fill();
      nextFill = seconds + 0.2;
      due = !!fading;
    }
    rain.view(alley.cam);
    farCam.copy(alley.cam);
    alley.drawHaze();
    inlet.render(dt);
    twinkle();
    flare();
    renderer.setRenderTarget(film.frame(at));
    screen.render();
    renderer.setRenderTarget(null);
    // The sedan's picture of the lane draws a part each frame.
    if (alley.sedan?.ride && !alley.sedan.ride.done && seconds >= nextLane) { alley.mirrorLane(); nextLane = seconds + 0.4; }
    if (probing && alley.probe.step(alley.scene)) left = Math.max(left, 4);
    film.render(at);
    measure?.(at);
    frames++;
    if (--left > 0 || run || held.size) queued = requestAnimationFrame(draw); else rest();
  }
  const ask = () => { left = SETTLE; awake = performance.now() + 60000; if (queued || !shown) return; then = performance.now(); queued = requestAnimationFrame(draw); };
  // The traffic and the weather move for a minute after the last touch; then the page rests.
  const live = () => !calm.matches && performance.now() < awake, stirs = () => alley.u.cloud.value || wx.air.air > 0 || wx.fog > 0 || wx.wet > 0 || sky.wet > 0;
  // Restore the full image before temporal smoothing settles.
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    full = pixelRatio(w, h, { budget: Infinity });
    const ratio = VIEW.moving ? full * resolution.scale : full;
    if (renderer.getPixelRatio() !== ratio || canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setDrawingBufferSize(w, h, ratio);
      film.reset();
    }
    soft?.setSize(canvas.width, canvas.height);
  };
  const showHour = () => told.hour?.(time.hour = clock.moving ? clock.target : clock.hour);
  const goTo = (h, jump = calm.matches) => { clock.to(h); if (jump) { clock.snap(); stale = true; } showHour(); ask(); };
  const showSky = () => told.sky?.(sky);
  const setSky = next => { Object.assign(sky, next, { sequence: 0 }); retune(); stale = true; showSky(); ask(); };
  showHour(); showSky();
  relight(); reshade(); fit();
  aim();
  // The held queue keeps every draw back until the shaders are there.
  queued = -1;
  solidParts(TSL, alley.scene);
  await screen.ready();
  // The first light in the lens loads its stage, so the stage compiles here too.
  flare();
  await film.ready;
  // The bare picture only: the captures in draw() happen once and need whole shaders.
  await warmDraw(renderer, () => {
    const now = performance.now();
    alley.refreshShadows();
    farCam.copy(alley.cam);
    alley.drawHaze();
    inlet.render(0);
    flare();
    renderer.setRenderTarget(film.frame(now));
    screen.render();
    renderer.setRenderTarget(null);
    film.render(now);
  }, { scene: alley.scene });
  alley.refreshShadows();
  film.reset();
  draw(); ask();
  const resize = () => { resolution.reset(); fit(); ask(); };
  new ResizeObserver(resize).observe(canvas);
  onQuality(resize);

  if (free) {
    addEventListener('keydown', e => {
      if (!shown || !WALK[e.code] || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, [contenteditable]')) return;
      quick = e.shiftKey;
      held.add(e.code);
      ask();
    });
    addEventListener('keyup', e => { quick = e.shiftKey; held.delete(e.code); });
    addEventListener('blur', () => held.clear());
    canvas.addEventListener('wheel', e => { e.preventDefault(); put('lens', pov.lens * Math.exp(-e.deltaY * 0.0012)); told.camera?.(pov); ask(); }, { passive: false });
    VIEW.shoot = shot => { Object.assign(pov, shot); drag.turn = drag.tilt = 0; told.camera?.(pov); ask(); };
  }

  // Without ?dev the drag is a small look round, never a walk.
  let from = null;
  const clamp = (v, m) => Math.min(m, Math.max(-m, v));
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); from = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointermove', e => {
    if (!from) return;
    const k = alley.cam.fov / canvas.clientHeight;
    if (free) { put('bearing', pov.bearing - (e.clientX - from[0]) * k); put('pitch', pov.pitch + (e.clientY - from[1]) * k); told.camera?.(pov); }
    else { drag.turn = clamp(drag.turn - (e.clientX - from[0]) * k, 9); drag.tilt = clamp(drag.tilt + (e.clientY - from[1]) * k, 2); }
    from = [e.clientX, e.clientY];
    ask();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, () => { from = null; });

  // A Dev row or the bar changed one value of a bag.
  VIEW.change = (bag, key) => {
    if (key === 'hour' && bag === time) return goTo(time.hour, true);
    if (key === 'tau') clock = dayClock({ hour: clock.target, tau: time.tau });
    if (bag === light || bag === tone || bag === HAZE || key === 'cell' || key === 'body' || key === 'film') stale = true;
    if (bag === surfaces) stale = true;
    if (bag === sky || bag === light || bag === HAZE) { retune(); stale = true; }
    if (bag === surfaces && key === 'leafDensity') alley.refreshShadows();
    if (bag === sky) showSky();
    if (bag === FOCUS) blur();
    if (bag === BLOOM || key === 'bloom') bloom();
    if (key === 'film' && bag === LOOK) film.set(LOOK.film ? film.look : null);
    if (bag === SCENE) alley.showSet(key, SCENE[key]);
    if (bag === SEDAN) {
      if (!SCENE.sedan) told.showSedan?.();
      alley.selectSedan(SEDAN, pov.ahead);
      film.reset();
    }
    if (bag === shade || bag === mirror || key === 'bounce') reshade();
    if (bag === CAR_TRIAL) alley.trialLook(CAR_TRIAL);
    if (bag === PROBE) { alley.probe.set(PROBE); alley.mirrorLane(); }
    if (bag === SCENE || bag === SEDAN) alley.mirrorLane();
    ask();
  };
  if (query.has('dev') || query.has('bench')) window.alley = { rest() { awake = 0; }, resolution, wx, sky, setSky, rain, inlet, get clock() { return clock; }, goTo, env, alley, grade, screen, shade, reshade, renderer, pov, light, drag, draw, relight, backend, loaded: performance.now() - began };
  if (query.has('bench')) {
    const card = [], gaps = [];
    let last = 0, samples = 0;
    measure = t => {
      if (samples < 30) {
        timing = true;
        renderer.resolveTimestampsAsync('render').then(ms => {
          // Some devices report negative or overlapping pass times.
          if (ms > 0 && ms <= performance.now() - t) card.push(ms);
        }).catch(console.warn).finally(() => {
          if (++samples === 30) {
            window.alley.card = card;
            renderer.backend.trackTimestamp = false;
          }
          timing = false;
        });
        return;
      }
      if (last && t - last < 500) gaps.push(t - last);
      last = t;
      if (gaps.length === 120) {
        gaps.sort((a, b) => a - b);
        const said = `${backend} · ${canvas.width}×${canvas.height} · median ${gaps[60].toFixed(1)} ms · slow frame ${gaps[113].toFixed(1)} ms`;
        window.alley.bench = said;
        gaps.length = 0;
      }
    };
  }
  // Under clouds the ground stays black until their map of the sky stands, so the View waits for it.
  for (let i = 0; i < 40 && due && alley.u.cloud.value; i++) await new Promise(done => setTimeout(done, 50));
  // The first picture is ready when the graphics card has drawn it.
  await renderer.backend.device?.queue.onSubmittedWorkDone();
  // The sedan mirrors the lane as soon as those shaders stand.
  alley.probe.set(PROBE);
  alley.trialLook(CAR_TRIAL);
  alley.probe.share(() => screen.unshaded);
  alley.probe.ready(alley.scene).then(() => { probing = true; ask(); });
  return {
    goTo, setSky,
    /** Looks down the lane again. */
    home() { drag.turn = drag.tilt = 0; if (free) VIEW.shoot(SHOTS.alley); ask(); },
    /** Starts or stops the drawing. */
    show(on) {
      shown = on;
      if (on) return ask();
      cancelAnimationFrame(queued);
      queued = 0;
      held.clear();
      resolution.pause();
      beat.reset();
      rest();
    },
  };
}
