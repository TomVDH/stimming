// Planetarium: boot. The bar loads first, so stored picks set the scene.
import { Group, Quaternion, Vector3 } from 'three/webgpu';
import { H, ui, tray, pickWorld, probeNow, bandNow, bandId, probeOf, bandOf, filtersOff } from './ui/bar.ts';
import { onReducedChange, reduced, whenVisible } from '../../shared/stim.js';
import { makeRail } from '../../shared/catalog/rail.js';
import { canvas, fail, introDone, markReady, stage } from './setup.ts';
import { state } from './state.ts';
import { createView, FULL_LENS, PHASE, SUN } from './view/view.ts';
import { earthMaterial, loadEarthMaps, seasonOf } from './world/earth.ts';
import { makeAir } from './world/air.ts';
import { makeAurora } from './world/aurora.ts';
import { makeAirShells, shellFade } from './world/airshell.ts';
import { loadMoonMaps, moonMaterial } from './world/moon.ts';
import { loadMarsMaps, marsMaterial } from './world/mars.ts';
import { loadMercuryMaps, mercuryMaterial } from './world/mercury.ts';
import { makeSaturn } from './world/saturn.ts';
import { makeRingField } from './world/ringfield.ts';
import { makeDaphnis } from './world/daphnis.ts';
import { makeUranus } from './world/uranus.ts';
import { makeNeptune } from './world/neptune.ts';
import { loadPlutoMap, plutoMaterial } from './world/pluto.ts';
import { makeJupiter } from './world/jupiter.ts';
import { makeVenus } from './world/venus.ts';
import { angleOf, moonAngle, moonDir, placeSystem } from './world/system.ts';
import { makeTitan } from './world/titan.ts';
import { makePhobos } from './world/phobos.ts';
import { makeIo } from './world/io.ts';
import { europaMaterial, loadEuropaMap } from './world/europa.ts';
import { ganymedeMaterial, loadGanymedeMap } from './world/ganymede.ts';
import { callistoMaterial, loadCallistoMap } from './world/callisto.ts';
import { rheaMaterial, loadRheaMap } from './world/rhea.ts';
import { dioneMaterial, loadDioneMap } from './world/dione.ts';
import { charonMaterial, loadCharonMap } from './world/charon.ts';
import { mimasMaterial, loadMimasMap } from './world/mimas.ts';
import { tritonMaterial, loadTritonMap } from './world/triton.ts';
import { enceladusMaterial, loadEnceladusMaps, makeEnceladusPlume } from './world/enceladus.ts';
import { OPEN_LIT, noonStepOf, placeMoonGlobes, rideOrbit, turnWorldOf } from './world/moonview.ts';
import { makeSun } from './world/sun.ts';
import { makeFar, starOf } from './world/far.ts';
import { makeRig, type Stops } from './view/rig.ts';
import { glideOf, landOf, makeFirstLight, posed } from './view/firstlight.ts';
import { CUTS, poseOf, type Cut, type ProbeCut } from './view/cuts.ts';
import { makePoints } from './ui/points.ts';
import { SATS, syncPhases } from './world/satellites.ts';
import { bindInput } from './view/input.ts';
import { HOME, NOTCH, Z_MAX, orbitText, zoomText } from './view/zoom.ts';
import { createLoop } from './loop.ts';
import { makeGlobe, type Globe } from './world/globe.ts';
import { WORLDS, axisOf, homeOf, type WorldId } from './world/bodies.ts';
import { speed, spinRate } from './turn.ts';
import { makeInfo } from './ui/info.ts';
import { exposeQA } from './qa.ts';
import { bindRumble } from './sound.ts';

const cover = () => ui.cover?.() ?? { top: 0, bottom: 0 };
const info = makeInfo({ style: () => String(ui.setting('cardStyle').value), layout: () => String(ui.setting('cardLayout').value), shade: () => ui.setting('cardShade').value === 'on', cover });
let cardTimer: ReturnType<typeof setTimeout> | undefined;
const playCard = (ms: number) => { clearTimeout(cardTimer); cardTimer = setTimeout(() => { if (!tray()?.isOpen) info.show(state.world); }, ms); };
H.info = () => info.press(state.world);
H.card = () => info.show(state.world);
H.escape = () => { if (!info.article.isOpen()) return false; info.article.close(); return true; };
H.tray = on => { if (on) { clearTimeout(cardTimer); info.clear(); info.clock.hide(); } };

// The Dev rows set each stop's point of view.
const n = (id: string) => Number(ui.setting(id).value);
const stops = (): Stops => ({
  long: { phase: n('longPhase'), lens: n('longLens'), size: n('longSize'), across: n('longAcross'), up: n('longUp'), sink: 1 },
  wide: { phase: n('widePhase'), lens: n('wideLens'), size: n('wideSize'), across: n('wideAcross'), up: n('wideUp'), sink: n('wideSink') },
  full: { phase: PHASE, lens: FULL_LENS, size: 1, across: 0, up: 0, sink: 0 },
  blade: n('blade'), weight: n('zoomWeight'),
});

try {
  // The maps load while the renderer starts; without them Earth stays grey.
  const mapsP = loadEarthMaps().catch(err => { console.warn('Planetarium: Earth maps', err); return null; });
  const moonP = loadMoonMaps().catch(err => { console.warn('Planetarium: Moon maps', err); return null; });
  const marsP = loadMarsMaps().catch(err => { console.warn('Planetarium: Mars maps', err); return null; });
  const mercuryP = loadMercuryMaps().catch(err => { console.warn('Planetarium: Mercury maps', err); return null; });
  const plutoP = loadPlutoMap().catch(err => { console.warn('Planetarium: Pluto map', err); return null; });
  const charonP = loadCharonMap().catch(err => { console.warn('Planetarium: Charon map', err); return null; });
  const mimasP = loadMimasMap().catch(err => { console.warn('Planetarium: Mimas map', err); return null; });
  const tritonP = loadTritonMap().catch(err => { console.warn('Planetarium: Triton map', err); return null; });
  const enceladusP = loadEnceladusMaps().catch(err => { console.warn('Planetarium: Enceladus maps', err); return null; });
  const dioneP = loadDioneMap().catch(err => { console.warn('Planetarium: Dione map', err); return null; });
  const rheaP = loadRheaMap().catch(err => { console.warn('Planetarium: Rhea map', err); return null; });
  const callistoP = loadCallistoMap().catch(err => { console.warn('Planetarium: Callisto map', err); return null; });
  const ganymedeP = loadGanymedeMap().catch(err => { console.warn('Planetarium: Ganymede map', err); return null; });
  const europaP = loadEuropaMap().catch(err => { console.warn('Planetarium: Europa map', err); return null; });
  const view = await createView(canvas, cover);
  const [maps, moonMaps] = await Promise.all([mapsP, moonP]);
  const earth = maps ? earthMaterial(maps, SUN) : null;
  const moon = moonMaps ? moonMaterial(moonMaps, SUN) : null;
  const marsMaps = await marsP;
  const mars = marsMaps ? marsMaterial(marsMaps, SUN) : null;
  const mercuryMaps = await mercuryP;
  const mercury = mercuryMaps ? mercuryMaterial(mercuryMaps, SUN) : null;
  const plutoMap = await plutoP;
  const pluto = plutoMap ? plutoMaterial(plutoMap, SUN) : null;
  const europaMap = await europaP;
  const europa = europaMap ? europaMaterial(europaMap, SUN) : null;
  const ganymedeMap = await ganymedeP;
  const ganymede = ganymedeMap ? ganymedeMaterial(ganymedeMap, SUN) : null;
  const callistoMap = await callistoP;
  const callisto = callistoMap ? callistoMaterial(callistoMap, SUN) : null;
  const rheaMap = await rheaP;
  const rhea = rheaMap ? rheaMaterial(rheaMap, SUN) : null;
  const dioneMap = await dioneP;
  const dione = dioneMap ? dioneMaterial(dioneMap, SUN) : null;
  const enceladusMaps = await enceladusP;
  const enceladus = enceladusMaps ? enceladusMaterial(enceladusMaps, SUN) : null;
  const enceladusPlume = makeEnceladusPlume(SUN);
  const charonMap = await charonP;
  const charon = charonMap ? charonMaterial(charonMap, SUN) : null;
  const mimasMap = await mimasP;
  const mimas = mimasMap ? mimasMaterial(mimasMap, SUN) : null;
  const tritonMap = await tritonP;
  const triton = tritonMap ? tritonMaterial(tritonMap, SUN) : null;
  // Saturn's clouds need no maps: a fluid paints them.
  const saturn = makeSaturn(SUN, WORLDS.saturn);
  const uranus = makeUranus(Math.sign(WORLDS.uranus.dayH));
  const neptune = makeNeptune(Math.sign(WORLDS.neptune.dayH));
  const venus = makeVenus(Math.sign(WORLDS.venus.dayH), SUN);
  // Titan's haze hides its ground in visible light.
  const titan = makeTitan(SUN);
  // Phobos is a lump: its own shape stands in for the sphere.
  const phobos = makePhobos(SUN);
  // Io: sulphur plains and volcanoes.
  const io = makeIo(SUN);
  // The far worlds glow by their own heat; their stars light them.
  const far = makeFar(SUN);
  const jupiter = makeJupiter();
  // The globes stand ready in one group; the picked world and its moons show.
  const turner = new Group();
  view.scene.add(turner);
  const globes = {} as Record<WorldId, Globe>;
  for (const id of Object.keys(WORLDS) as WorldId[]) {
    globes[id] = makeGlobe(WORLDS[id], id === 'earth' ? earth?.material : id === 'moon' ? moon?.material : id === 'mars' ? mars?.material : id === 'mercury' ? mercury?.material : id === 'titan' ? titan.material : id === 'phobos' ? phobos.material : id === 'io' ? io.material : id === 'europa' ? europa?.material : id === 'ganymede' ? ganymede?.material : id === 'callisto' ? callisto?.material : id === 'rhea' ? rhea?.material : id === 'dione' ? dione?.material : id === 'enceladus' ? enceladus?.material : id === 'triton' ? triton?.material : id === 'mimas' ? mimas?.material : id === 'charon' ? charon?.material : id === 'jupiter' ? jupiter.material : id === 'saturn' ? saturn.material : id === 'uranus' ? uranus.material : id === 'neptune' ? neptune.material : id === 'pluto' ? pluto?.material : id === 'venus' ? venus.material : far.material(id));
    globes[id].group.visible = homeOf(id) === homeOf(state.world);
    turner.add(globes[id].group);
  }
  globes.phobos.spin.geometry = phobos.geometry;
  // Each world's moons start at today's place along their orbits.
  for (const w of Object.keys(SATS) as WorldId[]) {
    const v = SUN.clone().applyQuaternion(globes[w].group.quaternion.clone().invert());
    syncPhases(w, [v.x, v.y, v.z], Date.now());
  }
  globes.io.spin.add(io.plumes);
  globes.enceladus.spin.add(enceladusPlume.group);
  // Saturn's rings lie in its equator plane; they do not turn with the clouds.
  globes.saturn.group.add(saturn.rings.mesh);
  saturn.rings.show(true);
  // Ice blocks round the eye, for the cut inside the A ring.
  const ringField = makeRingField(SUN);
  globes.saturn.group.add(ringField.group);
  // Daphnis in the Keeler gap; the rings take its place for the edge waves.
  makeDaphnis(globes.saturn.group, saturn.rings.mesh, saturn.rings.daphnis, SUN);
  // Saturn's moons show as named points on the pull back.
  const points = makePoints(stage);
  // At boot the eye waits far out; the names wait for the glide in.
  let early = true;
  // Earth's air: the shell holds the limb; Earth's material, the ground.
  const air = makeAir(SUN);
  globes.earth.spin.add(air.mesh);
  if (earth) air.apply(earth.material, earth.cover);
  // The aurora's shell, over the air.
  const aurora = makeAurora(SUN);
  globes.earth.spin.add(aurora.mesh);
  // Thin air on the other worlds: Rayleigh and Mie, one shell each.
  const shells = makeAirShells(SUN);
  for (const [id, s] of shells) globes[id].spin.add(s.mesh);
  far.attach(id => globes[id].group);
  // The Sun and its flare, over the frame.
  const sun = makeSun(SUN, () => view.renderer.domElement.height);
  view.scene.add(sun.mesh);
  view.post.useSun(sun);
  // On a moon, its world behind takes the depth of field.
  view.post.useFocus(() => { const w = WORLDS[state.world].parent; return w ? { moon: globes[state.world].group, world: globes[w].group } : null; });
  const days = () => WORLDS[state.world].dayH / 24;
  // The turn rate eases to a new pick on a log scale, as Star Chart's.
  const target = () => Math.abs(spinRate(days(), state.rate));
  let rate = target();
  // Each world keeps its own true time, in seconds; a moon keeps its world's.
  const time = {} as Record<WorldId, number>;
  for (const id of Object.keys(WORLDS) as WorldId[]) time[id] = 0;
  // A world's moons run ahead of its clock by this much; the glint cut sets it.
  const ahead: Partial<Record<WorldId, number>> = {};
  let clockOn = false;
  const clockState = () => {
    const g = globes[state.world];
    // The clock names the picked speed; the globe eases into it.
    return { rate: speed(days(), state.rate), t: time[homeOf(state.world)], phase: ((g.spin.rotation.y / (2 * Math.PI)) % 1 + 1) % 1 };
  };
  // Some moons open with their world lit behind them: their clock runs ahead.
  const openLit = (id: WorldId) => {
    const spot = OPEN_LIT[id], h = homeOf(id);
    if (spot) ahead[h] = (ahead[h] ?? 0) + noonStepOf(globes, id, spot, SUN, time[h] + (ahead[h] ?? 0));
  };
  // Earth and the Moon stand where today's phase puts them, then move on Earth's clock.
  const day0 = Date.now();
  const lockSystem = () => {
    // Other worlds' moons stand on their orbits, on the world's clock.
    if (homeOf(state.world) !== 'earth') { placeMoonGlobes(globes, homeOf(state.world), state.world, time[homeOf(state.world)] + (ahead[homeOf(state.world)] ?? 0)); return; }
    const a = moonAngle(angleOf([SUN.x, SUN.y, SUN.z]), day0, time.earth);
    const p = placeSystem(state.world === 'moon' ? 'moon' : 'earth', moonDir(a));
    for (const id of ['earth', 'moon'] as const) {
      globes[id].group.position.set(...p[id].at);
      globes[id].group.scale.setScalar(p[id].scale);
    }
    // The Moon keeps one face to Earth.
    globes.moon.spin.rotation.y = a + Math.PI;
  };
  const system = () => {
    lockSystem();
    // A posed moon turns away from its lock for its photo.
    globes[state.world].spin.rotation.y += posed.off;
  };

  const frame = (stage.closest('.stim-frame') || stage.parentElement) as HTMLElement;
  // The plain orbit and zoom, unless the Dev Views row picks the crest views.
  const orbit = () => String(ui.setting('views').value) !== 'crest';
  const rail = makeRail({ frame, mid: NOTCH, max: Z_MAX, notches: [0, 1], text: z => orbit() ? orbitText(z, view.globeRadius() / view.fullRadius()) : zoomText(z), cover, onPick: z => { rig.home(); rig.springTo(z); loop.wake(); } });
  // The long lens and wide notches mark nothing in the plain orbit.
  const notches = () => { for (const el of frame.querySelectorAll<HTMLElement>('.cat-rail-notch')) el.style.display = orbit() ? 'none' : ''; };
  notches();
  // The card plays on the full view: after the glide in, or zoomed out to it.
  let carded: WorldId | null = null;
  const rig = makeRig({
    view, stops, orbit, lens: () => n('lens'),
    axis: () => axisOf(WORLDS[state.world]),
    fullRadius: () => view.fullRadius(),
    onMove: (z, to) => { rail.show(z, to); if (to !== NOTCH && to !== landOf(state.world)) { clearTimeout(cardTimer); info.card.fade(); } },
    onArrive: from => {
      // The glide in lands on the whole disc: the card plays while First light holds its last frame.
      // Tom, 2026-12-07: 'the info card to display when the probe filter has settled on the final image -- but is yet to release'.
      if (rig.cam.to === landOf(state.world) && from > NOTCH) { carded = state.world; playCard(0); return; }
      if (rig.cam.to !== NOTCH) return;
      // From far out or a small wobble, the same world's card does not play again.
      if (from > NOTCH - 0.05 && carded === state.world) return;
      carded = state.world;
      // After the glide in the card waits 2 s.
      playCard(from > NOTCH + 1 ? 2000 : 300);
    },
  });

  // A camera cut holds its shot until L, C or a world change.
  let cut: Cut | ProbeCut | null = null;
  // In a cut a drag swings the eye round the aim; the wheel moves it in and out.
  // y, p: the rig's turn as the cut began; d: the distance's scale.
  const swing = { y: 0, p: 0, d: 1 };
  const swingV = new Vector3(), swingAxis = new Vector3(), swingSide = new Vector3();
  // A probe cut moves the rig; leaving puts its zoom and turn back.
  let held: { cam: Partial<typeof rig.cam>; turn: Partial<typeof rig.turn> } | null = null;
  const unhold = () => {
    if (!held) return;
    first.stop();
    Object.assign(rig.cam, held.cam, { v: 0, va: 0, moving: false });
    Object.assign(rig.turn, held.turn, { vy: 0, vp: 0 });
    held = null;
  };
  const leaveCut = () => {
    if (!cut) return;
    cut = null;
    unhold();
    ringField.at(null);
    for (const w of Object.keys(CUTS)) if (ui.setting(`cut_${w}`).value !== 'free') ui.setting(`cut_${w}`).set('free', false);
    loop.wake();
  };
  // The cut's eye and aim replace the rig's; its body is the Sun or a world.
  const placeCut = (c: Cut) => {
    const p = c.ref && c.ref !== 'sun' ? globes[c.ref].group.position : null, ref = p ?? SUN;
    const pose = poseOf(c, axisOf(WORLDS[state.world]), [ref.x, ref.y, ref.z], p ? [p.x, p.y, p.z] : undefined), at = pose.at;
    // The swing: round the world's axis, then over the aim, then in or out.
    swingAxis.set(...axisOf(WORLDS[state.world]));
    swingV.set(pose.eye[0] - at[0], pose.eye[1] - at[1], pose.eye[2] - at[2]).applyAxisAngle(swingAxis, rig.turn.yaw - swing.y);
    swingSide.crossVectors(swingV, swingAxis).normalize();
    if (swingSide.lengthSq() > 0.5) swingV.applyAxisAngle(swingSide, swing.p - rig.turn.pitch);
    swingV.multiplyScalar(swing.d);
    const eye: [number, number, number] = [at[0] + swingV.x, at[1] + swingV.y, at[2] + swingV.z];
    const { w, open, offset } = view.frame();
    view.place({ eye, lens: c.lens, shift: [(c.across ?? 0) * w / 2, (c.up ?? 0) * open / 2 + offset] });
    // A flipped cut stands the world's south pole up.
    if (c.flip) { const [x, y, z] = axisOf(WORLDS[state.world]); view.camera.up.set(-x, -y, -z); }
    view.camera.lookAt(...at);
    view.camera.up.set(0, 1, 0);
    view.camera.updateMatrixWorld();
    // A cut inside the rings brings the near plane in; the rig puts it back.
    if (c.near) { view.camera.near = c.near; view.camera.updateProjectionMatrix(); }
    ringField.at(c.field ? view.camera.position : null, c.lift);
  };

  // Set once the stage is up; the first frames may come before it.
  let rumble: ReturnType<typeof bindRumble> | null = null;
  // A same-system switch (parent <-> moon) flies the camera smoothly instead of dipping to black.
  const FLY_MS = 1400;
  let shownWorld: WorldId = state.world;
  let fly: { t0: number; ms: number; pos: Vector3; quat: Quaternion; fov: number } | null = null;
  const flyQuat = new Quaternion(), flyPos = new Vector3();

  // The solar storm clock: screen seconds since the last storm, the next storm's wait, its length.
  const storm = { t: 0, next: 40 + Math.random() * 80, len: 20 };
  const step = (dt: number, pace: number) => {
    rate = Math.exp(Math.log(rate) + (Math.log(target()) - Math.log(rate)) * (1 - Math.exp(-dt * 2.5)));
    // The curtains move in screen time; reduced motion holds them.
    aurora.time.value += dt * pace;
    // Quiet curtains most of the time; a storm now and then flares them fiercely (solar weather).
    // Tom, 2026-12-08: 'reduce aurora visibility and make them pop out fiercely every now and then'.
    storm.t += dt * pace;
    if (storm.t > storm.next) { storm.t = 0; storm.next = 60 + Math.random() * 180; storm.len = 12 + Math.random() * 18; }
    const st = storm.t < storm.len ? Math.min(1, storm.t / 2.5) * Math.min(1, (storm.len - storm.t) / 8) : 0;
    aurora.strength.value = n('aurora') * (0.08 + 1.4 * st * st);
    // Io's plumes billow in screen time.
    io.time.value += dt * pace;
    if (globes.enceladus.group.visible) enceladusPlume.time.value += dt * pace;
    // A far world's air shell fades where the depth cannot part it from the ground.
    for (const [id, sh] of shells) {
      const g = globes[id].group;
      if (g.visible) sh.strength.value = shellFade(sh.top * g.scale.x, view.camera.position.distanceTo(g.position), view.camera.near);
    }
    // The flashes run in screen time and fade out with the pace.
    if (earth) { earth.storms.time.value += dt * pace; earth.storms.pace.value = pace; }
    const g = globes[state.world], turn = rate * dt * pace;
    const sec = turn * Math.abs(days()) * 86400 / (2 * Math.PI);
    // Dev › Turn › Globe holds the globe still; its clock and winds run on.
    // First light's pose holds the globe as the photo saw it.
    if (ui.setting('spinHold').value !== 'held' && !posed.on) g.spin.rotation.y += Math.sign(days()) * turn;
    time[homeOf(state.world)] += sec;
    // Saturn's clouds flow on its own true clock.
    if (homeOf(state.world) === 'saturn') saturn.update(view.renderer, time.saturn);
    uranus.update(time.uranus);
    neptune.update(time.neptune);
    if (homeOf(state.world) === 'jupiter') jupiter.update(view.renderer, time.jupiter);
    // Earth's winds carry its clouds on its own true clock.
    if (earth && homeOf(state.world) === 'earth') earth.flow.update(view.renderer, time.earth);
    venus.update(time.venus);
    // A far world's winds blow on its own true clock.
    far.update(state.world, time[state.world]);
    // On a moon, its world turns on in the sky.
    turnWorldOf(globes, state.world, sec);
    // Titan's ground shows through its haze in the near infrared.
    titan.see(bandId());
    // Venus's hot ground glows through its night side in the near infrared.
    venus.see(bandId());
    system();
    clockOn = info.clock.tick(state.world, clockState());
    rig.step(dt, pace);
    rumble?.mix(rig.cam.z, state.world);
    // On a moon the eye rides the orbit, so its world holds its place.
    rideOrbit(view.camera, globes, state.world, orbit() ? rig.cam.tele || n('lens') : FULL_LENS);
    if (fly) {
      if (rig.turn.dragging || rig.cam.moving) { fly = null; }
      else {
        const k = Math.min(1, (performance.now() - fly.t0) / fly.ms);
        const s = k * k * (3 - 2 * k);
        flyPos.copy(view.camera.position);
        flyQuat.copy(view.camera.quaternion);
        view.camera.position.lerpVectors(fly.pos, flyPos, s);
        view.camera.quaternion.slerpQuaternions(fly.quat, flyQuat, s);
        view.camera.fov = fly.fov + (view.camera.fov - fly.fov) * s;
        const d = view.camera.position.length();
        view.camera.near = Math.max(0.02, d / 50, d - 100);
        view.camera.far = Math.max(2000, 2 * d);
        view.camera.updateProjectionMatrix();
        view.camera.updateMatrixWorld();
        if (k >= 1) fly = null;
      }
    }
    // A drag hands the view back from a probe cut.
    if (cut && 'probe' in cut && rig.turn.dragging) leaveCut();
    if (cut && !('probe' in cut)) placeCut(cut);
    const hw = homeOf(state.world), { w, h } = view.frame();
    // The names stay off in a cut and while a visit's intro glides in.
    points.update({ list: WORLDS[state.world].parent ? undefined : SATS[hw], worldKm: WORLDS[hw].rKm, group: globes[hw].group, camera: view.camera, sun: SUN, t: time[hw] + (ahead[hw] ?? 0), z: rig.cam.z, w, h, off: cut !== null || early || rig.cam.glide !== null || fly !== null });
    sun.update(view.camera, g.spin, WORLDS[state.world].au, state.world === 'earth' ? air : null, n('sun'), starOf(state.world));
  };
  const loop = createLoop(view, step, () => rig.busy() || fly !== null, () => clockOn);
  // The glide in shows the world as its first probe saw it.
  const first = makeFirstLight({ post: view.post, probeOf, bandOf, world: () => state.world, spin: id => globes[id].spin, locked: id => !!WORLDS[id].parent, aim: (y, p, r) => { if (rig.turn.dragging) { rig.turn.roll = 0; return false; } Object.assign(rig.turn, { yaw: y, goalY: y, vy: 0, pitch: p, goalP: p, vp: 0, roll: r }); return true; }, lens: deg => { rig.cam.tele = deg; }, open: () => n('lens'), restore: () => H.post(), request: () => loop.request() });
  // A world pick dips to black, swaps at the dark point, then glides in.
  // Tom, 2026-12-07: "just like with star chart -- there is a fade to black".
  const DIP_DOWN = 400, DIP_UP = 1100;
  let dip: ReturnType<typeof setTimeout> | undefined;
  // A cut on another world waits for the swap and takes the intro's place.
  let afterDip: (() => void) | null = null;
  const fadeTo = (on: boolean, ms: number) => {
    canvas.style.transition = `opacity ${ms}ms ${on ? 'ease-out' : 'ease-in'}`;
    canvas.style.opacity = on ? '' : '0';
  };
  H.world = id => {
    if (reduced()) { fly = null; swap(id); return; }
    first.stop();
    if (!dip && homeOf(shownWorld) === homeOf(id)) {
      const target = globes[id].group;
      const fromPos = view.camera.position.clone().sub(target.position).divideScalar(target.scale.x);
      const fromQuat = view.camera.quaternion.clone();
      const fromFov = view.camera.fov;
      swap(id, true);
      filtersOff();
      rig.cam.tele = 0;
      Object.assign(rig.cam, { z: HOME, aim: HOME, to: HOME, v: 0, va: 0, moving: false, glide: null });
      Object.assign(rig.turn, { yaw: 0, goalY: 0, vy: 0, pitch: 0, goalP: 0, vp: 0, roll: 0, moving: false, homing: false });
      fly = { t0: performance.now(), ms: FLY_MS, pos: fromPos, quat: fromQuat, fov: fromFov };
      loop.wake();
      return;
    }
    fly = null;
    fadeTo(false, DIP_DOWN);
    clearTimeout(dip);
    afterDip = null;
    dip = setTimeout(() => {
      dip = undefined;
      swap(state.world);
      // The world's own intro, if any, puts its camera and filter back on.
      filtersOff();
      // The eye starts far out and square, as at boot.
      Object.assign(rig.cam, { z: Z_MAX, aim: Z_MAX, to: Z_MAX, v: 0, va: 0, moving: false, glide: null });
      Object.assign(rig.turn, { yaw: 0, goalY: 0, vy: 0, pitch: 0, goalP: 0, vp: 0, roll: 0, moving: false, homing: false });
      const then = afterDip;
      afterDip = null;
      // A waiting cut leaves to the intro's end, not to far out.
      if (then) { const z = landOf(state.world); Object.assign(rig.cam, { z, aim: z, to: z }); then(); }
      else { const ms = glideOf(state.world); rig.glideIn(ms, landOf(state.world)); first.start(state.world, ms); }
      fadeTo(true, DIP_UP);
      loop.wake();
    }, DIP_DOWN);
  };
  const swap = (id: WorldId, keepClock = false) => {
    shownWorld = id;
    leaveCut();
    first.stop();
    for (const k of Object.keys(globes) as WorldId[]) globes[k].group.visible = homeOf(k) === homeOf(id);
    if (!keepClock) openLit(id);
    system();
    rate = target();
    view.frameOn(id);
    info.clear();
    carded = null;
    // On the full view at rest the card plays now; else when the zoom arrives there.
    if (rig.cam.to === NOTCH && !rig.cam.moving) { carded = id; playCard(700); }
    loop.wake();
  };
  H.rate = () => {
    // Reduced motion keeps the globe still, so no clock counts.
    if (reduced()) return;
    info.clock.show(state.world, clockState());
    clockOn = true;
    loop.wake();
  };
  // In a cut, L goes back to the free view.
  // The view against the world, in First light's Pose terms: yaw, pitch, roll and lens in degrees,
  // lon the longitude that faces the eye, z the zoom stop.
  H.pose = () => {
    const R = 180 / Math.PI, t = rig.turn, s = globes[state.world].spin;
    s.updateWorldMatrix(true, false);
    // The eye's direction in the globe's own frame.
    const e = view.camera.position.clone().applyMatrix4(s.matrixWorld.clone().invert()).normalize();
    const r1 = (v: number) => Math.round(v * 10) / 10;
    const pose = { world: state.world, yaw: r1(t.yaw * R), pitch: r1(t.pitch * R), roll: r1(t.roll * R), lon: r1(Math.atan2(e.z, -e.x) * R), lens: r1(rig.cam.tele || n('lens')), z: Math.round(rig.cam.z * 1000) / 1000 };
    const json = JSON.stringify(pose);
    console.info('planetarium: view', json);
    navigator.clipboard?.writeText(json).catch(() => {});
  };
  H.lens = () => { if (cut) leaveCut(); else rig.lens(); loop.wake(); };
  // A change of views starts again from the full view.
  H.views = () => { leaveCut(); notches(); rig.home(); rig.springTo(NOTCH); loop.wake(); };
  H.zoom = dz => { if (!tray()?.isOpen) { rig.zoomBy(dz); loop.wake(); } };
  H.camera = () => loop.request();
  // A cut of another world goes to that world first.
  H.cut = (w, id) => {
    const c = CUTS[w]?.find(k => k.id === id);
    if (!c) { leaveCut(); return; }
    if (state.world !== w) {
      pickWorld(w);
      ui.setting(`cut_${w}`).set(id, false);
      if (dip !== undefined) { afterDip = () => H.cut(w, id); return; }
    }
    unhold();
    cut = c;
    Object.assign(swing, { y: rig.turn.yaw, p: rig.turn.pitch, d: 1 });
    // A probe cut holds the intro's photo: home zoom, its pose, its probe.
    if ('probe' in c) {
      const { z, aim, to } = rig.cam, { yaw, goalY, pitch, goalP, roll } = rig.turn;
      // Taken during the intro, leaving lands where the intro ends.
      const intro = rig.cam.tele !== 0 || rig.cam.glide !== null;
      held = intro
        ? { cam: { z: landOf(w), aim: landOf(w), to: landOf(w) }, turn: { yaw: 0, goalY: 0, pitch: 0, goalP: 0, roll: 0 } }
        : { cam: { z, aim, to }, turn: { yaw, goalY, pitch, goalP, roll } };
      Object.assign(rig.cam, { z: landOf(w), aim: landOf(w), to: landOf(w), v: 0, va: 0, moving: false, glide: null });
      first.cancel();
      first.prime(w);
      loop.wake();
      return;
    }
    // The glint cut turns the moon till its sea's glint spot reaches noon.
    if (c.noon) ahead[homeOf(w)] = (ahead[homeOf(w)] ?? 0) + noonStepOf(globes, w, c.noon, SUN, time[homeOf(w)] + (ahead[homeOf(w)] ?? 0));
    loop.wake();
  };
  // C steps the shown world's cuts, then back to the free view.
  H.cutStep = () => {
    const list = CUTS[state.world];
    if (!list?.length) return;
    const next = list[(cut ? list.indexOf(cut) : -1) + 1];
    ui.setting(`cut_${state.world}`).set(next ? next.id : 'free', true);
  };
  H.sun = () => loop.request();
  H.post = () => { first.cancel(); view.post.dof.value = n('dof'); view.post.grain.value = n('grain'); view.post.setSplit(n('split')); view.post.hal.value = n('halation'); view.post.setDirt(n('dirt')); view.post.frames.blend = n('frameBlend'); view.post.frames.blur = n('motionBlur'); view.post.probe(probeNow()); view.post.band(bandNow()); loop.request(); };
  H.earth = () => {
    air.strength.value = 3 * n('air');
    aurora.strength.value = n('aurora');
    aurora.mesh.visible = n('aurora') > 0;
    loop.request();
    if (!earth) return;
    const pick = String(ui.setting('season').value);
    earth.season.value = pick === 'jan' ? 0 : pick === 'jul' ? 1 : seasonOf(new Date());
    earth.relief.value = n('relief');
    earth.glint.value = n('glint');
    earth.clouds.amount.value = n('clouds');
    earth.storms.strength.value = n('lightning');
    loop.request();
  };
  H.moon = () => { if (moon) moon.relief.value = n('moonRelief'); loop.request(); };
  H.earth();
  H.moon();
  H.post();
  // First light's picture is on before the first frame.
  first.prime(state.world);
  openLit(state.world);
  system();
  view.frameOn(state.world);
  view.resize();
  rig.step(0, 0);
  await view.renderer.compileAsync(view.scene, view.camera);
  saturn.start(view.renderer);
  jupiter.start(view.renderer);
  earth?.flow.start(view.renderer);
  // A resize rebuilds every render target, so the frames flash while a window is dragged.
  // The last frame stretches under a blur until the size holds still for 200 ms, then draws once.
  // Tom, 2026-12-07: 'pause/mask out with blur upon resize event'.
  let sized = 0, settle = 0;
  let visible = true;
  new ResizeObserver(() => {
    if (!sized++) { view.resize(); rig.step(0, 0); view.render(); loop.request(); return; }
    canvas.style.filter = 'blur(12px)'; loop.show(false);
    clearTimeout(settle);
    settle = window.setTimeout(() => { view.resize(); rig.step(0, 0); view.render(); if (visible) loop.show(true); loop.request(); canvas.style.filter = ''; }, 200);
  }).observe(stage);
  ui.onCover?.(() => { view.resize(); loop.request(); });
  whenVisible(stage, on => { visible = on; loop.show(on); });
  onReducedChange(() => loop.wake());
  bindInput(stage, canvas, rig, () => loop.wake(), () => !!tray()?.isOpen);
  for (const ev of ['pointerdown', 'keydown', 'wheel'] as const) stage.addEventListener(ev, () => loop.wake(), { passive: true });
  // In a cut the wheel moves the eye in or out; a probe cut hands the view back.
  stage.addEventListener('wheel', e => {
    if (!cut) return;
    if ('probe' in cut) { leaveCut(); return; }
    swing.d = Math.min(20, Math.max(0.02, swing.d * Math.exp(e.deltaY * 0.002)));
    loop.wake();
  }, { passive: true });
  // The space rumble, muted until the sound button turns it on.
  rumble = bindRumble(stage);
  exposeQA({ view, globes, loop, info, rig, earth, moon, sun, aurora, rumble, saturn, uranus, neptune, pluto, venus, mars, mercury, shells, jupiter, far });
  loop.wake();
  state.ready = true;
  requestAnimationFrame(() => {
    canvas.classList.add('on');
    markReady();
  });
  // Once the intro has gone, the view glides in from far out.
  // Reduced motion lands on the full view at once; the card plays.
  await introDone;
  setTimeout(() => { early = false; const ms = glideOf(state.world); rig.glideIn(ms, landOf(state.world)); first.start(state.world, reduced() ? 0 : ms); loop.wake(); }, 400);
  // The article text loads off the cold load.
  setTimeout(() => { void info.article.load(); }, 1500);
} catch (err) {
  // No WebGPU and no WebGL 2: the stage says so.
  console.error(err);
  fail();
  markReady();
}
