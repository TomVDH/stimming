// Deep Field: galaxies and larger things, seen from Earth. The entry point.
import { pageReady, stage as mark, buildSteps, reduced } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { Quaternion, Vector3 } from 'three/webgpu';
import { createView, FOV } from './view/view.ts';
import { breathe } from './build.ts';
import { createZoom, frameAt, follow, clamp, CLOSE, LONG, WIDE, FULL, OUT, EDGE, MIRROR, BEYOND, type Frame } from './view/zoom.ts';
import { makeRail } from '../../shared/catalog/rail.js';
import { makeSwitch } from '../../shared/catalog/switch.js';
import { bakeNoise } from './objects/noise.ts';
import { createGalaxy, type Galaxy } from './objects/galaxy.ts';
import { createSky } from './objects/sky.ts';
import { createStars, type Stars } from './objects/stars.ts';
import { createElliptical, type Elliptical } from './objects/elliptical.ts';
import { createWeb } from './objects/web.ts';
import { createEdge } from './objects/edge.ts';
import { createMirror } from './objects/mirror.ts';
import { createBeyond } from './objects/beyond.ts';
import { OBJECTS, byId, type Disc, type Ell, type Obj, type Web } from './objects.ts';
import { createBar, RATES } from './ui/bar.ts';
import { probeRows } from '../../shared/probeui.js';
import type { ToyFilm } from '../../shared/film-tsl.js';
import { lensLights } from '../../shared/lenslights.js';
import { supernovae } from './events/supernova.ts';
import type { Site } from './events/nova.ts';
import { makeInfo } from './ui/info.ts';
import { barTint, colourOf } from './ui/tint.ts';
import { createSound } from './sound.ts';

mark('libs');
// The intro plays on the full page; it holds until the first frame.
const introDone: Promise<unknown> = document.querySelector('.intro') ? playIntro({ ready: pageReady(15000) }) : Promise.resolve();
mark('build');

const TAU = Math.PI * 2;
// At x1 one base turn takes 900 s, so x10 turns once in 90 s.
const BASE_S = 900;
// Real time: the Milky Way turns once in about 230 million years.
const REAL_S = 230e6 * 3.156e7;
// A flow phase lasts 0.15 of a base turn, then resets unseen.
const FLOW_P = 0.15;
// The drag tilts the web up to 18 degrees each way.
const TILT_MAX = 18 * Math.PI / 180;
// A galaxy swivels 90 degrees each way: to edge-on and past it.
const SWIVEL_MAX = Math.PI / 2;
// The long lens sways by half a percent of the view.
const SWAY = 0.005;
const Y_AXIS = new Vector3(0, 1, 0);
// The web's band ends at this part of the eye's distance to the aim point, up to BAND_MAX Mpc.
const BAND = 1.3, BAND_MAX = 1350;
// An elliptical's exposure falls as the frame's width to this power.
const EXPO_K = 0.8;

const KEY = 'stimming.deepfield.';
const load = (k: string, d: string) => { try { return localStorage.getItem(KEY + k) ?? d; } catch { return d; } };
const save = (k: string, v: string) => { try { localStorage.setItem(KEY + k, v); } catch { /* Storage may be off. */ } };

const stageEl = document.getElementById('stage') as HTMLElement;
const canvas = document.getElementById('view') as HTMLCanvasElement;
// With no stored Detail, the site's Quality High reads High.
const siteHigh = () => { try { return localStorage.getItem('stimming.quality') === 'high'; } catch { return false; } };
const st = {
  id: OBJECTS.some(o => o.id === load('object', '')) ? load('object', '') : 'milkyway',
  rate: RATES.some(r => r[0] === load('rate', '')) ? load('rate', '') : 'x10',
  look: load('look', 'lively'),
  // An old Motion Calm pick fills an unset saver.
  saver: load('saver', load('motion', '') === 'calm' ? '1' : '') === '1',
  detail: load('detail', siteHigh() ? 'high' : 'std'),
};
const calm = () => reduced();
// The battery saver holds the ambient motion at 0.4.
const ambient = () => (st.saver ? 0.4 : 1);

const H = { clock: () => {}, pick: (_id: string) => {}, poke: () => {}, info: () => {}, card: () => {}, look: () => {}, resize: () => {}, film: (): ToyFilm | null => null };
const flares = lensLights(() => H.film(), 'deepfield');
// The probe camera and the filter; the view applies them once it stands.
let applyProbe = () => {};
const probe = probeRows('deepfield', () => applyProbe());
const bar = createBar({
  probe, flares,
  objects: OBJECTS, get: () => st.id, pick: id => H.pick(id), rate: () => st.rate,
  cycleRate: () => { const i = RATES.findIndex(r => r[0] === st.rate); st.rate = RATES[(i + 1) % RATES.length][0]; save('rate', st.rate); H.poke(); H.clock(); },
  saver: st.saver, onSaver: on => { st.saver = on; H.poke(); },
  detail: st.detail, onDetail: v => { st.detail = v; H.resize(); },
  look: st.look, onLook: v => { st.look = v; H.look(); }, film: () => H.film(), poke: () => H.poke(),
  info: () => H.info(), card: () => H.card(),
});
// The card and the article, from the catalog kit.
const info = makeInfo({ stage: stageEl, style: () => String(bar.ui.setting('cardStyle')?.value ?? 'intro'), shade: () => bar.ui.setting('cardShade')?.value === 'on' });

try {
  const view = await createView(canvas, st);
  // The space rumble; muted until the sound button turns it on.
  const snd = createSound(stageEl);
  const steps = buildSteps(6, ['Baking the dust', 'Baking the dust', 'Baking the dust', 'Baking the dust', 'Building the galaxies', 'Compiling the light']);
  const noise = await bakeNoise(() => steps());
  const sky = createSky();
  view.scene.backgroundNode = sky.node;
  const galaxies = new Map<string, Galaxy>(), stars = new Map<string, Stars>();
  // WebGL2 draws fewer stars.
  const gl = !(view.renderer.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend;
  const webObj = OBJECTS.find(o => o.spec.kind === 'web')!, R_EDGE = (webObj.spec as Web).edge;
  const nWeb = gl ? 800000 : 2400000;
  // The web draws up to three million sprites on WebGPU.
  const web = createWeb(webObj.spec as Web, nWeb, 777, gl ? 1000000 : 3000000);
  view.scene.add(web.group);
  const edge = createEdge((webObj.spec as Web).edge, noise);
  const mirror = createMirror((webObj.spec as Web).edge, noise, (webObj.spec as Web).view);
  view.scene.add(edge.mesh, mirror.sprite);
  // ?beyond=<id> holds one threshold, for checks.
  const beyond = await createBeyond({ R: R_EDGE, S: mirror.reach, basis: mirror.basis, noise },
    { load: () => load('beyond', ''), save: v => save('beyond', v) }, new URLSearchParams(location.search).get('beyond'));
  view.scene.add(beyond.group);
  for (const [i, o] of OBJECTS.filter(o => o.spec.kind === 'disc').entries()) {
    await breathe();
    // Each galaxy bakes on its first pick, not at load.
    const g = await createGalaxy(o.spec as Disc, noise);
    await breathe();
    const s = createStars(o.spec as Disc, noise, g, gl ? 60000 : 160000, 101 + i * 7919);
    galaxies.set(o.id, g);
    stars.set(o.id, s);
    view.scene.add(g.mesh, s.sprite);
  }
  // Ellipticals need no bake.
  const ells = new Map<string, Elliptical>();
  for (const [i, o] of OBJECTS.filter(o => o.spec.kind === 'ell').entries()) {
    await breathe();
    const e = createElliptical(o.spec as Ell, gl ? 30000 : 80000, 307 + i * 7919, noise);
    ells.set(o.id, e);
    view.scene.add(e.group);
  }
  await breathe();
  steps();
  // A galaxy stays hidden until its dust bake lands; the texture is empty before.
  const baked = new Set<string>(), baking = new Set<string>();
  const bakeOf = (id: string) => {
    const g = galaxies.get(id);
    if (!g || baking.has(id)) return;
    baking.add(id);
    g.bake(view.renderer).then(() => {
      baked.add(id);
      if (st.id !== id) return;
      g.mesh.visible = true;
      const s = stars.get(id);
      if (s) s.sprite.visible = true;
      view.poke();
    });
  };
  // The first galaxy bakes before the compile; a galaxy compiles only after its bake starts.
  bakeOf(st.id);
  for (const [k, g] of galaxies) g.mesh.visible = baking.has(k);
  web.group.visible = edge.mesh.visible = mirror.sprite.visible = true;
  for (const s of stars.values()) s.sprite.visible = true;
  beyond.showAll(true);
  await view.start();
  beyond.showAll(false);
  steps();

  // tau: the turn so far, in base turns at the half-light radius.
  // beyT: the threshold's clock; reduced motion and the saver slow it.
  let obj: Obj = byId(st.id), tau = 0, swayT = 0, beyT = 0;
  // Only the web goes on past x32.
  const zoom = createZoom({ calm, max: () => (obj.spec.kind === 'web' ? BEYOND : OUT) });
  const tilt = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, held: false };
  const novae = supernovae(view, flares);
  type Pointer = { x: number; y: number };
  let hover: Pointer | null = null, press: Pointer | null = null;
  let pending: { at: Site; turn: number; wait: number } | null = null;
  const target = (p?: Pointer) => {
    if (info.article.isOpen() || zoom.cam.glide || (obj.spec.kind === 'disc' && !baked.has(obj.id))) return null;
    if (!p) return novae.pick(obj.spec, zoom.cam.z, 0, 0);
    const r = canvas.getBoundingClientRect();
    return novae.pick(obj.spec, zoom.cam.z, (p.x - r.left) * 2 / r.width - 1, 1 - (p.y - r.top) * 2 / r.height);
  };
  const ignite = (at: Site, turn: number) => {
    if (cardT) { clearTimeout(cardT); cardT = 0; }
    carded = obj.id;
    info.card.fade();
    novae.fire(at, turn);
  };

  // The zoom rail, as Star Chart and Planetarium: the close half left, the full view at the pip.
  // The rail counts from CLOSE; the web's rail reaches on to the threshold.
  const cover = () => (bar.ui as { cover?: () => { top: number; bottom: number } }).cover?.() ?? { top: 0, bottom: 0 };
  const frameEl = (stageEl.closest('.stim-frame') || stageEl.parentElement) as HTMLElement;
  const zText = (z: number) => z < LONG - 0.05 ? `close ×${(2 ** (LONG - z)).toFixed(1)}`
    : z <= FULL + 0.02 ? ['long', 'wide', 'full'][Math.round(clamp(z, LONG, FULL))] : `full ×${Math.round(2 ** (z - FULL))}`;
  const railOf = (max: number, marks: number[]) => makeRail({
    frame: frameEl, mid: FULL - CLOSE, max: max - CLOSE, notches: marks.map(z => z - CLOSE),
    text: r => zText(r + CLOSE), cover, onPick: r => { zoom.springTo(r + CLOSE); view.poke(); },
  });
  // The web's rail marks its catches: x32, the edge, the mirrors.
  const rails = { disc: railOf(OUT, [LONG, WIDE]), web: railOf(BEYOND, [LONG, WIDE, OUT, EDGE, MIRROR]) };
  const railFor = () => (obj.spec.kind === 'web' ? rails.web : rails.disc);

  // The card for the view at z: the object at the full view.
  // Past it, the web's edge, its mirrors and its threshold have short cards.
  const cardAt = (z: number): string | null => {
    if (Math.abs(z - FULL) < 0.02) return obj.id;
    if (obj.id !== webObj.id) return null;
    if (z > EDGE - 0.7 && z < EDGE + 0.3) return 'edge';
    if (z > EDGE + 0.8 && z < MIRROR + 0.2) return 'mirror';
    if (z > MIRROR + 1.3) return beyond.current();
    return null;
  };
  // carded: the view whose card has played at this rest.
  let carded: string | null = null, cardT: ReturnType<typeof setTimeout> | 0 = 0;
  const show = (id: string, glide = true) => {
    pending = press = hover = null;
    novae.clear();
    obj = byId(id);
    info.clear();
    carded = null;
    st.id = obj.id;
    save('object', obj.id);
    bakeOf(obj.id);
    (obj.spec.kind === 'web' ? rails.disc : rails.web).hide();
    for (const [k, g] of galaxies) g.mesh.visible = k === obj.id && baked.has(k);
    for (const [k, s] of stars) s.sprite.visible = k === obj.id && baked.has(k);
    for (const [k, e] of ells) e.group.visible = k === obj.id;
    web.group.visible = edge.mesh.visible = mirror.sprite.visible = obj.id === webObj.id;
    tilt.x = tilt.y = tilt.vx = tilt.vy = tilt.tx = tilt.ty = 0;
    if (glide) zoom.glideIn();
    bar.refresh();
    barTint(stageEl, colourOf(obj.id, obj.colour));
    view.poke();
  };
  // A pick fades to black and swaps the object at black, as the sisters do.
  const swit = makeSwitch({ canvas, now: () => obj.id, swap: id => show(id), calm, wake: () => view.poke() });
  H.pick = id => swit.to(id);
  H.poke = () => view.poke();
  H.resize = () => { view.resize(); view.poke(); };
  H.film = () => view.post.film;
  H.look = () => { view.post.film.set(st.look === 'film' ? view.post.film.look : null); view.poke(); };
  H.look();
  applyProbe = () => { view.post.probe(probe.probeNow()); view.post.band(probe.bandNow()); view.poke(); };
  applyProbe();
  H.info = () => info.press(cardAt(zoom.cam.z) ?? obj.id);
  H.card = () => info.show(cardAt(zoom.cam.z) ?? obj.id);
  // The turn clock: one base turn stands for the Milky Way's 230 million years.
  // The web keeps no time, so it shows no clock.
  let clockOn = false;
  const clockState = () => {
    if (obj.spec.kind === 'web') return null;
    const mult = RATES.find(r => r[0] === st.rate)?.[2] ?? 10;
    // The clock names the picked speed, not the eased one.
    return { rate: mult > 0 ? mult / BASE_S * REAL_S : 1, t: tau * REAL_S, phase: tau % 1 };
  };
  H.clock = () => { info.clock.show(obj.id, clockState()); clockOn = true; view.poke(); };

  // The arm pattern's angle in turns; the long lens and wide stops ride with it.
  const patOf = () => {
    const g = galaxies.get(obj.id);
    return g ? (g.omegaP * tau) % 1 : 0;
  };
  const turnAt = (f: Frame, a: number): Frame => {
    const c = Math.cos(a), s = Math.sin(a), [x, y, z] = f.at;
    return { at: [x * c - z * s, y, x * s + z * c], hw: f.hw };
  };

  const d = new Vector3(), u = new Vector3(), rt = new Vector3(), at = new Vector3(), q = new Quaternion();
  const place = () => {
    const spec = obj.spec, a = patOf() * TAU;
    view.post.volume.set(galaxies.get(obj.id), zoom.cam.z, st.detail);
    const stops = { long: turnAt(spec.stops.long, a), wide: turnAt(spec.stops.wide, a), full: spec.stops.full };
    const f = frameAt(zoom.cam.z, stops);
    const inc = spec.view.inc * Math.PI / 180, pa = spec.view.pa * Math.PI / 180;
    // From the object toward the eye; up runs along the sky's north.
    d.set(0, Math.cos(inc), Math.sin(inc));
    u.set(0, Math.sin(inc), -Math.cos(inc));
    const yaw = 'yaw' in spec.view ? spec.view.yaw * Math.PI / 180 : 0;
    if (yaw) { q.setFromAxisAngle(Y_AXIS, yaw); d.applyQuaternion(q); u.applyQuaternion(q); }
    // The drag turns the eye round the object: yaw about up, then pitch about right.
    // A galaxy pitches first, then turns about its own axis.
    const disc = spec.kind === 'disc';
    if (!disc) { q.setFromAxisAngle(u, tilt.x); d.applyQuaternion(q); }
    rt.crossVectors(u, d).normalize();
    q.setFromAxisAngle(rt, tilt.y); d.applyQuaternion(q); u.applyQuaternion(q);
    if (disc) { q.setFromAxisAngle(Y_AXIS, tilt.x); d.applyQuaternion(q); u.applyQuaternion(q); }
    q.setFromAxisAngle(d, pa); u.applyQuaternion(q);
    rt.crossVectors(u, d).normalize();
    at.set(...f.at);
    // The long lens sways a little; reduced motion keeps it still.
    const sw = calm() ? 0 : clamp(1 - zoom.cam.z) * SWAY * f.hw;
    at.addScaledVector(rt, sw * (0.6 * Math.sin(swayT / 13.7) + 0.4 * Math.sin(swayT / 7.9 + 1.3)));
    at.addScaledVector(u, sw * (0.6 * Math.sin(swayT / 11.3 + 0.7) + 0.4 * Math.sin(swayT / 6.1 + 2.1)));
    // The frame's half width fits the shorter side of the stage.
    const half = Math.tan(FOV * Math.PI / 360), fit = Math.min(half, half * view.camera.aspect);
    const dist = f.hw / fit;
    view.camera.position.copy(at).addScaledVector(d, dist);
    view.camera.up.copy(u);
    view.camera.lookAt(at);
    view.camera.near = dist * 0.01;
    view.camera.far = dist * 50;
    view.camera.updateProjectionMatrix();
    const s = stars.get(obj.id);
    if (s) {
      view.camera.getWorldDirection(s.fwd);
      s.U.px.value = 2 * half / Math.max(1, canvas.clientHeight);
      s.U.zoomK.value = clamp(1 - zoom.cam.z / FULL);
      s.U.fade.value = clamp((FULL + 1.5 - zoom.cam.z) / 1.2);
    }
    const el = ells.get(obj.id);
    if (el) {
      el.U.px.value = 2 * half / Math.max(1, canvas.clientHeight);
      el.U.zoomK.value = clamp(1 - zoom.cam.z / FULL);
      el.U.fade.value = clamp((FULL + 1.5 - zoom.cam.z) / 1.2);
      // Closer in, the exposure falls with the frame, so the core never burns white.
      el.U.expo.value = Math.min(1, (f.hw / spec.stops.full.hw) ** EXPO_K);
      if (el.jet) { el.jet.U.px.value = el.U.px.value; el.jet.U.time.value = beyT; }
    }
    const out = clamp((zoom.cam.z - FULL) / (OUT - FULL));
    const isWeb = obj.id === webObj.id;
    // The eye flies out through the edge near x16: first light washes round it.
    const camR = view.camera.position.length(), camOut = isWeb ? (camR - R_EDGE) / R_EDGE : -1;
    // The ball's radius on screen, in half frames.
    const onScreen = camOut > 0 ? Math.tan(Math.asin(R_EDGE / camR)) / fit : Infinity;
    // The ball's foam fades in once the ball nearly fits the frame, so no wall fills the screen.
    const ball = clamp((1.4 - onScreen) / 0.5);
    if (isWeb) {
      // The points fill all space out to the edge; a band in front of the eye shows them.
      // Galaxies fade in as they pass the eye, and fade out before the far web turns to noise.
      web.U.fade.value = 1 - ball;
      const d3 = Math.min(BAND * dist, BAND_MAX);
      web.update(view.camera, { d1: 0.08 * d3, d2: 0.7 * d3, d3 }, 2 * half / Math.max(1, canvas.clientHeight));
    }
    edge.U.fade.value = ball;
    sky.U.veil.value = isWeb ? Math.exp(-((camOut / 0.04) ** 2)) : 0;
    // Past the edge the ball repeats on every side, each copy turned.
    // Past the mirrors a threshold shows, picked at random.
    view.camera.updateMatrixWorld();
    // deep: the zoom past the threshold's arrival, to the far stop; some scenes fly on.
    const by = isWeb ? clamp((zoom.cam.z - MIRROR - 0.2) / 1.3) : 0, deep = isWeb ? clamp((zoom.cam.z - MIRROR - 1.5) / 1.5) : 0;
    beyond.set(by, beyT, 2 * half / Math.max(1, canvas.clientHeight), view.camera, deep);
    edge.U.dip.value = isWeb ? clamp((zoom.cam.z - EDGE) / 0.6) : 0;
    // Some thresholds take the hall's place; the hall gives way to them.
    mirror.U.fade.value = edge.U.dip.value * (beyond.hidesMirror() ? 1 - clamp(by / 0.2) : 1);
    sky.U.pxDeg.value = view.pxDeg;
    // Far out the web turns to an even speckle of galaxies.
    // The web fills its own sky; the galaxies have the deep field.
    sky.U.deep.value = isWeb ? 0 : 0.35 + 0.65 * out;
    sky.U.stars.value = isWeb ? 0 : 1;
    sky.U.even.value = 0;
  };

  // The turn: each galaxy's own spin; two flow phases carry the dust.
  const turn = (dt: number) => {
    const mult = RATES.find(r => r[0] === st.rate)?.[2] ?? 10;
    const rate = mult > 0 ? mult / BASE_S : 1 / REAL_S;
    tau += dt * rate * view.awake() * ambient();
    const el = ells.get(obj.id);
    if (el) el.U.tau.value = tau % 600;
    const g = galaxies.get(obj.id);
    if (!g) return;
    const c = tau / FLOW_P, fA = c % 1, fB = (c + 0.5) % 1;
    g.U.pat.value = patOf();
    const s = stars.get(obj.id);
    if (s) { s.U.pat.value = g.U.pat.value; s.U.tau.value = tau % 600; s.U.dustK.value = g.U.dustK.value; }
    g.U.tA.value = fA * FLOW_P;
    g.U.tB.value = fB * FLOW_P;
    g.U.wA.value = 1 - Math.abs(2 * fA - 1);
    g.U.offA.value = (Math.floor(c) * 0.618034) % 1;
    g.U.offB.value = (Math.floor(c + 0.5) * 0.618034 + 0.5) % 1;
  };

  view.setLively(() => clockOn || novae.count > 0 || !!pending || zoom.cam.moving || tilt.held || Math.abs(tilt.x - tilt.tx) + Math.abs(tilt.y - tilt.ty) > 1e-4);
  view.onFrame(dt => {
    if (zoom.step(dt)) railFor().show(zoom.cam.z - CLOSE, zoom.cam.to - CLOSE);
    // The card plays 2 s after the zoom rests on a view with a card.
    const here = zoom.cam.moving ? null : cardAt(zoom.cam.z);
    if (here && carded !== here && !cardT) cardT = setTimeout(() => { cardT = 0; carded = here; info.show(here); H.clock(); }, 2000);
    else if (!here && cardT) { clearTimeout(cardT); cardT = 0; }
    // A zoom away from the card's view fades the card; a return replays it.
    if (zoom.cam.moving && carded && cardAt(zoom.cam.to) !== carded) { info.card.fade(); carded = null; }
    const cv = zoom.cam.z < LONG + 0.5 ? 'long' : zoom.cam.z < WIDE + 0.5 ? 'wide' : zoom.cam.z < FULL + 0.5 ? 'full' : 'far';
    info.card.setView(cv);
    info.article.setView(cv);
    const T = tilt.held ? 0.08 : 0.45;
    [tilt.x, tilt.vx] = follow(tilt.x, tilt.tx, tilt.vx, T, dt);
    [tilt.y, tilt.vy] = follow(tilt.y, tilt.ty, tilt.vy, T, dt);
    swayT += dt * view.awake() * ambient();
    beyT += dt * view.awake() * (calm() ? 0.25 : ambient());
    turn(dt);
    if (clockOn) clockOn = info.clock.tick(obj.id, clockState());
    place();
    if (pending && (pending.wait -= dt) <= 0) {
      if (!info.article.isOpen()) ignite(pending.at, pending.turn);
      pending = null;
    }
    novae.preview(hover ? target(hover) : null, !!press, dt);
    novae.step(dt, tau, zoom.cam.z, obj.spec, galaxies.get(obj.id));
    snd.mix(zoom.cam.z);
  });

  /* ---------- input ---------- */
  const zoomBy = (dz: number) => { zoom.zoomBy(dz); view.poke(); };
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    zoomBy(-clamp(e.deltaY * px, -120, 120) * 0.0025);
  }, { passive: false });
  // One pointer tilts; two pinch the zoom.
  const pts = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    hover = press = pts.size === 1 && target({ x: e.clientX, y: e.clientY }) ? { x: e.clientX, y: e.clientY } : null;
    if (pts.size === 2) { pinch = spread(); tilt.held = false; if (obj.spec.kind !== 'disc') tilt.tx = tilt.ty = 0; }
    else if (pts.size === 1) { tilt.held = true; stageEl.classList.add('is-tilting'); }
    view.poke();
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) {
      if (!pts.size && e.pointerType !== 'touch') { hover = { x: e.clientX, y: e.clientY }; view.poke(); }
      return;
    }
    const r = canvas.getBoundingClientRect();
    let dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (press) {
      dx = p.x - press.x; dy = p.y - press.y;
      if (Math.hypot(dx, dy) < 8) return;
      press = hover = null;
    }
    if (pts.size === 2) {
      const s = spread();
      if (pinch > 0 && s > 0) zoomBy(Math.log2(pinch / s));
      pinch = s;
    } else if (tilt.held) {
      // A drag across the stage's short side swivels a galaxy half a turn.
      const disc = obj.spec.kind === 'disc', lim = disc ? SWIVEL_MAX : TILT_MAX;
      const k = (disc ? Math.PI : 2.2 * TILT_MAX) / Math.min(r.width, r.height);
      tilt.tx = disc ? tilt.tx - dx * k : clamp(tilt.tx - dx * k, -TILT_MAX, TILT_MAX);
      tilt.ty = clamp(tilt.ty - dy * k, -lim, lim);
    }
    view.poke();
  });
  const up = (e: PointerEvent) => {
    if (!pts.delete(e.pointerId)) return;
    if (press && e.type === 'pointerup' && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8) {
      const at = target(press);
      // Leave a double click free to restore the catalogue view.
      if (at && e.pointerType === 'mouse') pending = { at, turn: tau, wait: 0.26 };
      else if (at) ignite(at, tau);
    }
    press = hover = null;
    if (pts.size < 2) pinch = 0;
    if (pts.size === 0) {
      // The web's tilt eases home in about 2 s; a galaxy stays where it is left.
      tilt.held = false;
      if (obj.spec.kind !== 'disc') tilt.tx = tilt.ty = 0;
      stageEl.classList.remove('is-tilting');
    }
    view.poke();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);
  canvas.addEventListener('pointerleave', () => { if (hover && !press) { hover = null; view.poke(); } });
  // A double click eases a galaxy back to its catalog view.
  canvas.addEventListener('dblclick', () => { pending = null; tilt.tx = tilt.ty = 0; view.poke(); });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea, select')) return;
    const step = (k: number) => { const i = OBJECTS.findIndex(o => o.id === swit.at()); swit.to(OBJECTS[(i + k + OBJECTS.length) % OBJECTS.length].id); };
    if (e.key === ' ') {
      if (e.repeat || e.defaultPrevented || info.article.isOpen() || bar.ui.action('object')?.tray?.isOpen ||
          (e.target as HTMLElement)?.closest?.('button, a, [contenteditable], .sg-sheet') || document.querySelector('.intro.is-gated')) return;
      const at = target();
      if (at) ignite(at, tau);
    }
    else if (e.key === '-' || e.key === '_') zoomBy(0.25);
    else if (e.key === '=' || e.key === '+') zoomBy(-0.25);
    else if (e.key === 'l' || e.key === 'L') { zoom.toggleLens(); view.poke(); }
    else if (e.key === '[') step(-1);
    else if (e.key === ']') step(1);
    else if (e.key === 'Escape' && info.article.isOpen()) info.article.close();
    else return;
    e.preventDefault();
  });

  // Test hooks for ?dev: the view, the galaxies, the sky and the zoom.
  if (new URLSearchParams(location.search).has('dev')) Object.assign(globalThis, { deepfield: { view, galaxies, stars, ells, web, edge, mirror, beyond, sky, zoom, st, novae } });
  // The first view waits at x32 until the intro has gone, then glides in.
  show(obj.id, false);
  canvas.classList.add('on');
  mark('first-frame');
  await introDone;
  setTimeout(() => { zoom.glideIn(); view.poke(); }, 400);
  // The article text loads off the cold load.
  setTimeout(() => { void info.article.load(); }, 1500);
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  stageEl.querySelector('.fail')?.removeAttribute('hidden');
}
