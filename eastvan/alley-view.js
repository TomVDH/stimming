// The View: the alley that looks at downtown, with its Hour and Weather controls.
// It is stop 6 of the walk, and spike-alley.html shows it alone.
// It draws on input only. ?dev shows the rows, and ?bench runs free.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { startRenderer } from '../shared/backend.js';
import { dayClock, photocell } from '../shared/daytime.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { fxValues } from '../shared/fxrows.js';
import { makeGrade } from '../shared/grade-tsl.js';
import { GI_FX, SSR_FX } from '../shared/screenlight-fx.js';
import { makeScreenLight } from '../shared/screenlight-tsl.js';
import { SURFACES_FX } from '../shared/surfaces-fx.js';
import { soak } from '../shared/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { WATER_FX } from '../shared/water-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { makeInletFog, makeRain } from './air.js';
import { makeAlley } from './alley.js';
import { FLOW, FLOW_ROWS } from './alley-traffic.js';
import { TRAFFIC, TRAFFIC_ROWS } from '../shared/trafficsim.js';
import { STOPS, clockText, dayOver, lookAt } from './hour.js';
import { SKIES, inletFog, makeWeather, weatherLook } from './weather.js';

/** The credits that the data asks for. They stand on screen with the picture. */
export const CREDITS = '<a href="https://www.openstreetmap.org/copyright">Buildings © OpenStreetMap contributors (ODbL)</a><br>Heights: <a href="../credits/#copernicus-dem">produced using Copernicus WorldDEM-30</a> © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved<br>Contains information licensed under the <a href="https://opendata.vancouver.ca/pages/licence/">Open Government Licence – Vancouver</a>';
const HOUR = '<div class="av-hour sg-ui" data-v5 hidden><div class="sg-bar" role="group" aria-label="Hour and weather"><div class="sg-grp"><div class="sg-seg"><button type="button" class="sg-btn" value="dawn"><span>Dawn</span></button><button type="button" class="sg-btn" value="noon"><span>Noon</span></button><button type="button" class="sg-btn" value="golden"><span>Golden</span></button><button type="button" class="sg-btn" value="dusk"><span>Dusk</span></button><button type="button" class="sg-btn" value="night"><span>Night</span></button></div></div><div class="sg-grp"><label class="sg-slider"><span>Hour <output></output></span><input type="range" min="0" max="23.99" step="0.01" aria-label="Hour of the day"></label></div><div class="sg-grp"><div class="av-sky sg-seg" role="group" aria-label="Weather"><button type="button" class="sg-btn" value="clear"><span>Clear</span></button><button type="button" class="sg-btn" value="clouds"><span>Clouds</span></button><button type="button" class="sg-btn" value="fog"><span>Fog</span></button><button type="button" class="sg-btn" value="rain"><span>Rain</span></button></div></div></div></div>';

/** Builds the View in root and draws its first picture. root is an empty element that has a size.
 * show(false) stops all drawing; show(true) goes on. */
export async function openAlley(root, query = new URLSearchParams(location.search)) {
  root.classList.add('av');
  root.innerHTML = `<canvas aria-label="An East Van back alley in spring, with downtown Vancouver and the mountains behind"></canvas><div class="av-credit">${CREDITS}</div><div class="av-dev sg-ui" hidden></div>${HOUR}`;
  const { renderer, backend } = await startRenderer(GPU.WebGPURenderer, { canvas: root.querySelector('canvas'), antialias: false, reversedDepthBuffer: true, trackTimestamp: query.has('bench') });
  const canvas = renderer.domElement;
  renderer.toneMapping = GPU.NoToneMapping;
  renderer.shadowMap.enabled = true;
  const surfaces = fxValues(SURFACES_FX, 'eastvan');
  const began = performance.now(), alley = await makeAlley(renderer, new URL('./data/alley.bin.gz', import.meta.url), { surfaces, spot: query.has('spot') ? +query.get('spot') : null });
  // The shared grade holds the AgX curve and a dither, so the sky shows no bands.
  const grade = makeGrade(TSL, GPU, { look: { curve: 7, dither: 1 }, changed: () => ask() });
  // Screen light gives the soft shade and smooths the edges over frames. The grade goes on top.
  const D = 'three/addons/tsl/display/', NODES = { ssgi: 'SSGINode', ao: 'GTAONode', ssr: 'SSRNode', traa: 'TRAANode', denoise: 'DenoiseNode', temporalReproject: 'TemporalReprojectNode', recurrentDenoise: 'RecurrentDenoiseNode' };
  const nodes = Object.fromEntries(await Promise.all(Object.entries(NODES).map(async ([k, n]) => [k, (await import(`${D}${n}.js`))[k]])));
  const screen = makeScreenLight(TSL, GPU, renderer, alley.scene, alley.cam, nodes), { pipe } = screen;
  const shade = fxValues(GI_FX, 'eastvan'), mirror = { ...SSR_FX.defaults, res: 0.5, reach: 25, quality: 0.2, denoise: 0 }, rings = { ringSize: 0.2 };
  // The fog lies on the finished light, and the rain falls in front of it.
  const farCam = alley.cam.clone(), inlet = makeInletFog(GPU, TSL, renderer, alley.scene, farCam, alley.hazy, alley.u);
  const rain = makeRain(GPU, TSL, alley.head.places['lamp street 0']);
  let joined = null;
  const reshade = () => {
    // The mirror stays in the graph: to add it later builds every material again.
    // On a dry lane its rays have no length and add no light.
    const { wet } = env.now;
    screen.set({ gi: 'gtao', ssr: 'mirror' }, shade, wet > 0.02 ? { ...mirror, amount: mirror.amount * wet } : { ...mirror, amount: 0, quality: 0, reach: 0, res: 0.25 });
    // A new graph loses the air and the grade, so they join it again.
    if (pipe.outputNode === joined) return;
    const seen = inlet.over(TSL.convertToTexture(pipe.outputNode));
    joined = pipe.outputNode = grade.node(TSL.convertToTexture(TSL.vec4(seen.rgb.add(TSL.pass(rain.scene, alley.cam).rgb), 1)));
    pipe.outputColorTransform = false;
    pipe.needsUpdate = true;
  };
  const { head } = alley, num = (k, d) => (query.has(k) ? +query.get(k) : d);
  const pov = { bearing: num('bearing', head.bearing), pitch: num('pitch', head.pitch), lens: num('lens', head.lens), side: 0, lift: 0 };
  const light = { haze: num('haze', 0.006), hazeKm: 0.9, air: num('air', 0.045), fill: num('fill', 2.2), exposure: num('ev', -0.9), contrast: num('con', 1.16), sat: num('sat', 1.1), temp: num('temp', -52), tint: num('tint', 8) }, drag = { turn: 0, tilt: 0 };
  // Each render starts three.js's own frame callback, which then runs without end.
  const rest = () => renderer._animation.stop();
  // The smoothing settles in about 48 frames; then the page rests.
  const SETTLE = 48;
  let shown = true, queued = 0, frames = 0, left = 0, then = performance.now(), awake = 0, seconds = 40, stale = false, moving = 'rest', due = true;
  // The shared clock eases the hour. The place gives its own sun and moon, and the system hands them on.
  const time = { ...DAYTIME_FX.defaults, hour: STOPS[query.get('hour')] ?? num('hour', STOPS.golden) };
  let clock = dayClock({ hour: time.hour, tau: time.tau });
  let d = dayOver(clock.hour);
  // One state holds the storm, the fog, the wind and the wet ground. The picture eases to a new sky.
  const sky = { ...WEATHER_FX.defaults, ...(SKIES[query.get('sky')] ?? SKIES.clear) }, wx = makeWeather(query.get('sky'));
  const clouds = { ...CLOUDDECK_FX.defaults, base: 1.1, top: 3.2, dens: 11, pattern: 3 }, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const env = makeSkyWeather({ day: { at: () => d }, weather: wx });
  env.join({
    clouddeck: ({ cover, time: at, cloudTravel: travel }) => { alley.deck.set({ ...clouds, cover, high: wx.air.high }); alley.deck.move(at, travel); },
    precip: (now, dt) => rain.take(now, dt),
    fog: (now, dt) => { inlet.set(inletFog(now.fog)); inlet.flow(now.windDirection.x, now.windDirection.z); inlet.move(dt * 4); },
  });
  /** Lights the picture for the clock's hour. The rows of Light set the golden hour; each other hour moves from there. */
  function relight() {
    d = dayOver(clock.hour);
    env.to(seconds);
    const { now } = env, { air } = wx, k = lookAt(d), dark = now.night * k.screen, w = weatherLook(air, now.day, d.height), town = dark * 0.085, moonlight = now.key === now.sun ? null : now.keyColour.map(c => c * now.keyLevel * k.screen * 7);
    alley.u.cloud.value = air.clouds > 0 ? 1 : 0;
    alley.u.disc.value = w.disc;
    // The sun lights high cloud from under the horizon; then the moon takes over.
    const late = d.height < -7;
    alley.deck.light({ dir: late ? now.moon : now.sun, gain: late ? 0.2 * Math.max(...(moonlight ?? [0])) : 20 * Math.min(1, Math.max(0, (d.height + 7) / 1.5)), night: [0.014 * 0.7 * dark + town * 0.9, 0.024 * 0.7 * dark + town * 0.56, 0.05 * 0.7 * dark + town * 0.34], haze: light.haze, hazeKm: light.hazeKm });
    // A dark sky brings the lamps on early.
    const lamp = k.screen * photocell(Math.min(1, now.lamps + w.dark), 0.55, time.cell), drops = k.screen * (0.05 + 0.5 * now.day);
    rain.u.sky.value.set(drops * 0.9, drops * 0.97, drops);
    alley.light({
      ...light, air: light.air + air.murk, fill: light.fill * k.fill * w.fill, dir: now.sun, moon: now.moon, key: now.key, moonlight,
      night: dark * 0.7, stars: now.stars * k.screen * 0.35, town, glow: k.screen * k.glow, lamp,
    });
    rain.u.lamp.value.set(1, 0.76, 0.5).multiplyScalar(lamp * 150);
    wetten();
    grade.set({ ev: light.exposure + k.ev + w.ev, contrast: light.contrast * k.contrast * w.contrast, sat: light.sat * w.sat, temp: light.temp + k.temp + w.temp, tint: light.tint + k.tint });
  }
  /** Rain fills the low middle of the lane, and its asphalt goes dark. */
  function wetten() {
    const { wet } = env.now;
    alley.paints.set({ ...surfaces, lit: surfaces.lit * lookAt(d).windows, pools: Math.max(surfaces.pools, wet * 0.86), fade: surfaces.fade * (1 - 0.85 * wet) });
    alley.u.rain.value = wx.air.air;
    alley.u.ring.value = rings.ringSize;
    reshade();
  }
  function draw() {
    queued = 0;
    if (!shown) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 2 || h < 2) return;
    const at = performance.now(), dt = Math.min(0.05, (at - then) / 1000), run = live(), stir = run && stirs();
    then = at;
    if (run) alley.u.time.value = seconds += dt;
    // Moving weather draws fewer pixels, so it stays smooth; at rest the picture is sharp again.
    const pace = stir ? 'weather' : run ? 'traffic' : 'rest';
    if (pace !== moving) { moving = pace; fit(); left = SETTLE; }
    if (run) alley.traffic.run(dt); else alley.traffic.show();
    // The storm and the fog ease to the sky that was picked.
    const easing = Math.abs(wx.storm - sky.storm) + Math.abs(wx.fog - sky.fog) > 0.002;
    if (easing) { const k = calm.matches ? 1 : 1 - Math.exp(-dt / 0.9); wx.set({ storm: wx.storm + (sky.storm - wx.storm) * k, fog: wx.fog + (sky.fog - wx.fog) * k }); }
    else if (wx.storm !== sky.storm || wx.fog !== sky.fog) wx.set(sky);
    // With reduced motion nothing runs, so the ground is wet or dry at once.
    if (easing && calm.matches) wx.set({ wet: soak(wx.air.air) });
    if (clock.moving) { clock.step(dt); if (!clock.moving) clock.snap(); showHour(); stale = true; }
    if (easing || stale) { relight(); left = SETTLE; stale = false; due = true; }
    else if (stir) { env.to(seconds); if (frames % 6 === 0) wetten(); if (frames % 45 === 0 && wx.air.clouds > 0) alley.fill(); }
    alley.look({ ...pov, bearing: pov.bearing + drag.turn, pitch: pov.pitch + drag.tilt }, w, h);
    if (alley.u.cloud.value && (run || !alley.deck.settled())) { alley.deck.view(alley.cam, canvas.width, canvas.height); }
    // The fill light takes the new clouds once their small map of the sky stands.
    if (due && alley.u.cloud.value && alley.deck.domeSettled()) { alley.fill(); due = false; }
    rain.view(alley.cam);
    farCam.copy(alley.cam);
    inlet.render(dt);
    screen.render();
    frames++;
    if (--left > 0 || run) queued = requestAnimationFrame(draw); else rest();
    const i = renderer.info.render, read = root.querySelector('.av-read');
    if (read && !query.has('bench')) read.textContent = `${backend} · ${i.drawCalls} calls · ${(i.triangles / 1000).toFixed(0)}k triangles with shadows`;
  }
  const ask = () => { left = SETTLE; awake = performance.now() + 60000; if (queued || !shown) return; then = performance.now(); queued = requestAnimationFrame(draw); };
  // The traffic and the weather move for a minute after the last touch; then the page rests.
  const live = () => !calm.matches && performance.now() < awake, stirs = () => wx.air.clouds > 0 || wx.fog > 0 || wx.wet > 0.01;
  // With traffic alone, only a large window draws fewer pixels.
  const fit = () => { renderer.setPixelRatio(Math.min({ weather: 1.4, traffic: Math.max(1.4, Math.sqrt(3.4e6 / (canvas.clientWidth * canvas.clientHeight || 1))), rest: 2 }[moving], 2, devicePixelRatio)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); };
  // The Hour control: five named hours, and the whole day on a slider.
  const bar = root.querySelector('.av-hour'), slide = bar.querySelector('input'), said = bar.querySelector('output'), names = [...bar.querySelectorAll('.sg-grp:first-child button')], skies = [...bar.querySelectorAll('.av-sky button')];
  function showHour() {
    const h = clock.moving ? clock.target : clock.hour;
    slide.value = time.hour = h;
    slide.parentElement.style.setProperty('--v', `${h / 24 * 100}%`);
    slide.setAttribute('aria-valuetext', said.textContent = clockText(h));
    for (const b of names) b.setAttribute('aria-pressed', String(Math.abs(STOPS[b.value] - h) < 0.01));
  }
  const goTo = (h, jump = calm.matches) => { clock.to(h); if (jump) { clock.snap(); stale = true; } showHour(); ask(); };
  for (const b of names) b.addEventListener('click', () => goTo(STOPS[b.value]));
  slide.addEventListener('input', () => goTo(+slide.value, true));
  const showSky = () => { for (const b of skies) b.setAttribute('aria-pressed', String(SKIES[b.value].storm === sky.storm && SKIES[b.value].fog === sky.fog)); };
  const setSky = next => { Object.assign(sky, next); showSky(); ask(); };
  for (const b of skies) b.addEventListener('click', () => setSky(SKIES[b.value]));
  showHour(); showSky(); bar.hidden = false;
  relight(); reshade(); fit(); draw(); ask();
  new ResizeObserver(() => { fit(); ask(); }).observe(canvas);

  // The drag is a small look round, never a walk.
  let from = null;
  const clamp = (v, m) => Math.min(m, Math.max(-m, v));
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); from = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointermove', e => {
    if (!from) return;
    const k = alley.cam.fov / canvas.clientHeight;
    drag.turn = clamp(drag.turn - (e.clientX - from[0]) * k, 9);
    drag.tilt = clamp(drag.tilt + (e.clientY - from[1]) * k, 2);
    from = [e.clientX, e.clientY];
    ask();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, () => { from = null; });

  if (query.has('dev') || query.has('bench')) {
    const dev = root.querySelector('.av-dev');
    const rows = [[pov, 'bearing', 'Bearing', 280, 304, 0.5, '°'], [pov, 'pitch', 'Pitch', -4, 6, 0.1, '°'], [pov, 'lens', 'Lens', 24, 60, 1, ' mm'], [pov, 'side', 'Side step', -0.6, 0.6, 0.05, ' m'], [pov, 'lift', 'Eye lift', -0.2, 0.2, 0.02, ' m'], [light, 'exposure', 'Exposure', -4, 3, 0.1, ' EV'], [light, 'contrast', 'Contrast', 0.7, 1.8, 0.02, '×'], [light, 'sat', 'Saturation', 0, 2, 0.05, '×'], [light, 'temp', 'Warmth', -120, 120, 5, ' mired'], [light, 'fill', 'Sky light', 0, 4, 0.1, '×'], [light, 'haze', 'Haze in the sky', 0, 0.06, 0.002, ' per km'], [light, 'air', 'Low air', 0, 0.2, 0.005, ' per km']];
    for (const [key, label, min, max, step, , tip] of DAYTIME_FX.rows) rows.push([time, key, label, min, max, step, DAYTIME_FX.units[key] ?? '', tip]);
    for (const [key, label, min, max, step, , tip] of WEATHER_FX.rows) rows.push([sky, key, label, min, max, step, WEATHER_FX.units[key], tip]);
    // The weather sets the cover and the high cloud.
    for (const [key, label, min, max, step, , tip] of CLOUDDECK_FX.rows) if (key !== 'cover' && key !== 'high') rows.push([clouds, key, label, min, max, step, CLOUDDECK_FX.units[key] ?? '', tip]);
    for (const [key, label, min, max, step, unit, tip] of FLOW_ROWS) rows.push([FLOW, key, label, min, max, step, unit, tip]);
    for (const [key, label, min, max, step] of TRAFFIC_ROWS) rows.push([TRAFFIC, key, label, min, max, step, '', '']);
    // The shared module's own rows, with its own labels, ranges and units.
    for (const [key, label, min, max, step, , tip] of SURFACES_FX.rows) rows.push([surfaces, key, label, min, max, step, SURFACES_FX.units[key], tip]);
    // The rows of the shade model in use. AO falloff does nothing since three.js r186.
    const HEAD = new Map([[pov, 'Camera'], [light, 'Light'], [time, DAYTIME_FX.group], [sky, WEATHER_FX.group], [clouds, CLOUDDECK_FX.group], [FLOW, 'Traffic'], [TRAFFIC, 'Drivers'], [surfaces, SURFACES_FX.group], [shade, GI_FX.group], [mirror, SSR_FX.group], [rings, WATER_FX.group]]);
    for (const [key, label, min, max, step, , tip, model] of GI_FX.rows) if ((model ?? 'gtao') === 'gtao' && key !== 'gFalloff') rows.push([shade, key, label, min, max, step, GI_FX.names[key] ?? GI_FX.units[key] ?? '', tip]);
    for (const [key, label, min, max, step, , tip, model] of SSR_FX.rows) if ((model ?? 'mirror') === 'mirror') rows.push([mirror, key, label, min, max, step, SSR_FX.names[key] ?? SSR_FX.units[key] ?? '', tip]);
    for (const [key, label, min, max, step, , tip] of WATER_FX.rows) if (key in rings) rows.push([rings, key, label, min, max, step, WATER_FX.units[key], tip]);
    let group = null;
    for (const [bag, key, label, min, max, step, unit, tip = ''] of query.has('dev') ? rows : []) {
      if (bag !== group) dev.append(Object.assign(document.createElement('h2'), { textContent: HEAD.get(bag) }));
      group = bag;
      const el = document.createElement('label'), input = document.createElement('input'), out = document.createElement('output');
      Object.assign(input, { type: 'range', min, max, step, value: bag[key] });
      const show = () => { out.textContent = !Array.isArray(unit) ? bag[key] + unit : typeof unit[0] === 'string' ? unit[bag[key]] : (bag[key] * unit[0]).toFixed(unit[2]) + unit[1]; };
      input.addEventListener('input', () => { bag[key] = +input.value; show(); if (bag === light) relight(); if (key === 'cell') relight(); if (key === 'hour') goTo(time.hour, true); if (key === 'tau') clock = dayClock({ hour: clock.target, tau: time.tau }); if (bag === surfaces || bag === clouds || bag === rings) stale = true; if (bag === sky) showSky(); if (bag === shade || bag === mirror) reshade(); ask(); });
      el.append(Object.assign(document.createElement('span'), { textContent: label, title: tip }), input, out);
      dev.append(el); show();
    }
    dev.append(Object.assign(document.createElement('span'), { className: 'av-read' }));
    dev.hidden = false;
    window.alley = { rest() { awake = 0; }, wx, sky, setSky, rain, inlet, get clock() { return clock; }, goTo, env, alley, grade, screen, shade, reshade, renderer, pov, light, drag, draw, relight, backend, loaded: performance.now() - began };
  }
  if (query.has('bench')) {
    // The graphics card's own time for one still frame. A hidden pane cannot spoil it.
    const card = [];
    for (let i = 0; i < 30; i++) {
      // A pass draws once for each screen frame.
      await new Promise(requestAnimationFrame);
      draw();
      await renderer.resolveTimestampsAsync('render');
      card.push(renderer.info.render.timestamp);
    }
    window.alley.card = card;
    const read = root.querySelector('.av-read'), gaps = [];
    let last = 0;
    const run = t => {
      if (last) gaps.push(t - last);
      last = t;
      draw();
      if (gaps.length === 120) {
        gaps.sort((a, b) => a - b);
        const said = `${backend} · ${canvas.width}×${canvas.height} · median ${gaps[60].toFixed(1)} ms · slow frame ${gaps[113].toFixed(1)} ms`;
        read.textContent = window.alley.bench = said;
        gaps.length = 0;
      }
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }
  // Under clouds the ground stays black until their map of the sky stands, so the View waits for it.
  for (let i = 0; i < 40 && due && alley.u.cloud.value; i++) await new Promise(done => setTimeout(done, 50));
  // The first picture is ready when the graphics card has drawn it.
  await renderer.backend.device?.queue.onSubmittedWorkDone();
  return {
    /** Starts or stops the drawing. */
    show(on) {
      shown = on;
      if (on) return ask();
      cancelAnimationFrame(queued);
      queued = 0;
      rest();
    },
  };
}
