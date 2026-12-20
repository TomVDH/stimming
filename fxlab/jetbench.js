// FX lab's Jet exhaust card: shared/jet.js on its own WebGPU canvas.
// Jet hover's own scene (jethover/scene.js buildScene: sky, plate, apron, craft, lights) at dusk, with the craft's two hot nozzles
// feeding the exhaust (Tom, 2026-12-09: "the scene from jet hover to be the one for jet exhaust").
// The exhaust takes the toy's recipe and Tom's chosen values for the jet (Tom, 2026-12-08: "bring in the chosen values of the jet"):
// jethover/main.js TUNE0 (2026-12-06, "new defaults for jet"), its exhaust gas setup, applyTune and the post chain in fx.js.
// Left out: the pad gas, the first plume and the grade. The page maps three 0.186.1 in a scope and at the top level, for scene.js.
import { createJet, makeNozzleBend } from '../shared/jet.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// Grid: cell size in metres and the volume's march steps.
const RES = { low: [0.15, 14], med: [0.1, 18], high: [0.075, 22] };
// Motion: turbulence size and strength. Fast is the toy's.
const MOTIONS = { fast: [1, 1], slow: [0.29, 1.3], steady: [0.43, 0.2] };
// The gas box round the jet, in metres.
// Cells in the gas box, by grid level; the box fits the two hot nozzles, as the toy's does.
const CELLS = { low: 250000, med: 420000, high: 650000 };
const GAS_DT = 1 / 60;
const EASED = ['thr', 'len', 'r0'];

/**
 * Builds the Jet exhaust card on a new canvas, placed after the bench canvas.
 * Resolves to null when the browser has no WebGPU.
 * @param {HTMLElement} after
 */
export async function jetBench(after) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL, curl, { gaussianBlur }, { bloom }, SC, { loadModels }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'),
    import(R + 'build/three.tsl.min.js'),
    import(R + 'examples/jsm/tsl/math/curlNoise.js'),
    import(R + 'examples/jsm/tsl/display/GaussianBlurNode.js'),
    import(R + 'examples/jsm/tsl/display/BloomNode.js'),
    import('../jethover/scene.js'),
    import('../jethover/models.js'),
  ]);
  const { Fn, vec2, vec3, vec4, float, uniform, pass, exp, min, max, screenUV, renderOutput, perspectiveDepthToViewZ, cameraNear, cameraFar } = TSL;
  const renderer = new THREE.WebGPURenderer({ antialias: false });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);

  // Jet hover's scene, at dusk. The plate may take 8 s at most.
  await loadModels(['harrier']);
  const S = SC.buildScene('jet');
  const nozzle = makeNozzleBend(THREE, TSL);
  const scene = S.scene, V = SC.VEHICLES.jet;
  const kDusk = S.tod(19.3);
  renderer.toneMappingExposure = kDusk.expo;
  await SC.plateReady;
  const camera = new THREE.PerspectiveCamera(9, 16 / 9, 2, 40000);
  const AIM = new THREE.Vector3(0, V.aimY, -1.5);
  camera.position.set(0, SC.EYE, AIM.z + 150);
  camera.lookAt(AIM);
  // The scene pass, and its depth: the gas hides behind the craft.
  const sp = pass(scene, camera);
  const depth = sp.getTextureNode('depth');
  const sceneZ = () => perspectiveDepthToViewZ(depth.sample(screenUV).x, cameraNear, cameraFar);
  const HOVER_Y = V.hoverY, YAW0 = -Math.PI / 2 + 0.32;
  const craft = { x: 0, y: HOVER_Y, tx: 0, ty: HOVER_Y };
  const eye = new THREE.Vector3();

  // The toy's values for the jet; set() overwrites them. Throttle 0.45 is the toy's hover.
  const tune = { thr: 0.45, call: 'fast', res: 'high', soot: true, showHeat: false,
    len: 3, r0: 0.53, spread: 0, feather: 1,
    bright: 1, heat: 1, speed: 6, turb: 0.5, dia: 5,
    sAmount: 1.4, sDark: 0.4, sLife: 4.2, sSpeed: 1.45, sLit: 1, sGlow: 4.3,
    gasK: 1, gasBlur: 1, occK: 1,
    heatK: 5.65, bendK: 2.75, capK: 20, heatBlur: 0.9, hFlow: 1, shimSize: 0.1, flute: 3.2, fluteW: 1, fluteLen: 0.65 };
  const U = {
    thr: uniform(0.45), len: uniform(3), r0: uniform(0.53),
    res: uniform(new THREE.Vector2(1, 1)), amp: uniform(1), bend: uniform(45), cap: uniform(3), tap: uniform(3),
    vol: uniform(0.32), occ: uniform(0.6), heatBlur: uniform(0.9), gasBlur: uniform(1), viewHeat: uniform(0),
  };

  /* ---------- the gas: the toy's exhaust recipe ---------- */
  // The heat pass holds the gas's heat and smoke sums.
  const heatScene = new THREE.Scene();
  const volScene = new THREE.Scene();
  // The toy's lamp under each hot nozzle, and one bounce lamp off the apron; the gas sees them at 0.3, times Lamp light.
  const lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff7a30, 0, 40, 2); volScene.add(l); return l; });
  // The craft stands in the hover: the two hot nozzles' places, and the box that fits them.
  const g = S.craft.grp;
  g.rotation.set(0, YAW0, 0.035, 'YZX');
  const DOWN = new THREE.Vector3(0, -1, 0);
  const jets = [0, 1].map(() => ({ n: new THREE.Vector3(), a: new THREE.Vector3(), c: new THREE.Vector3() }));
  function pose() {
    g.position.set(craft.x, craft.y, 0);
    g.updateMatrixWorld(true);
    S.craft.nozzles.slice(0, 2).forEach((z, i) => {
      jets[i].n.copy(z.exit).applyMatrix4(z.pivot.matrixWorld);
      jets[i].a.copy(DOWN).transformDirection(z.pivot.matrixWorld);
      jets[i].c.copy(jets[i].n).addScaledVector(jets[i].a, jets[i].n.y / Math.max(0.2, -jets[i].a.y));
    });
  }
  pose();
  const SIZE = (() => {
    let ex = 0, ez = 0;
    for (const i of [0, 1]) for (const k of [0, 1]) { const q = jets[i].n.clone().sub(jets[k].n); ex = Math.max(ex, Math.abs(q.x)); ez = Math.max(ez, Math.abs(q.z)); }
    const fh = Math.ceil(HOVER_Y - V.nozDY + 6);
    return [ex + 19 * V.r + 2, fh, ez + 7 * V.r + 2];
  })();
  // The volume model runs only with a light in the scene.
  heatScene.add(new THREE.PointLight(0x000000, 0, 1, 2));
  let gas = null, gu = null, vol = null, building = false, builtRes = '';
  async function build(level) {
    const [, steps] = RES[level] || RES.med;
    const cell = Math.cbrt(SIZE[0] * SIZE[1] * SIZE[2] / (CELLS[level] || CELLS.med));
    building = true;
    builtRes = level;
    if (gas) { volScene.remove(vol.mesh); heatScene.remove(vol.heatMesh); gas.dispose(); }
    gas = createJet({ THREE, TSL, curl, renderer, grid: SIZE.map(m => Math.round(m / cell)), size: SIZE, center: [0, SIZE[1] / 2, 0], pressure: 8, emitMax: 1, diaJets: 2 });
    const f = gu = gas.u;
    // No point emitter: each hot jet feeds heat and smoke inside its driven core.
    f.emitTemperature.value = 0; f.emitDensity.value = 0; f.emitGain.value = 0;
    f.feed.value.set(0, 0);
    f.sootWin.value.set(0.05, 0.9); f.sootR.value.set(0.3, 0.85);
    // The smoke fades in a round column, so no box wall shows.
    f.roundFade.value = 1;
    f.buoyancy.value = 0.15; f.weight.value = 0.05;
    f.freeJet.value = 1; f.entrain.value = 0.6;
    f.turbFrequency.value = 10.0; f.velDamping.value = 0.25;
    f.skyShadow.value = 1.2; f.sunStep.value = 0.3;
    f.tMax.value = 1.2;
    f.glowSpread.value = 4.375; f.glowAge.value = 0.5;
    f.startColor.value.setRGB(1.0, 0.86, 0.62); f.midColor.value.setRGB(1.0, 0.42, 0.1); f.endColor.value.setRGB(0.22, 0.05, 0.05);
    // The toy's smoke light at dusk, times its 1.8 for the exhaust.
    f.ambient.value.setRGB(...kDusk.smoke).multiplyScalar(1.8);
    // The dusk sun lights the gas, as the rim light lights the craft; Sunlight is the toy's 2.
    f.sunDir.value.copy(S.rim.position).normalize();
    f.sunCol.value.copy(S.rim.color).multiplyScalar(S.rim.intensity * 2);
    f.shadowAbsorption.value = 2.2; f.shadowAmbient.value = 0.15; f.asymmetry.value = 0.35;
    f.tailSoot.value = 0; f.sideSoot.value = 0;
    for (let j = 2; j < 4; j++) { f.jetP[j].value.set(0, -100, 0); f.jetK[j].value.set(0, 0, 0, 0.4); }
    vol = gas.volume({ steps, lift: 0, flowHaze: true, sceneZ });
    volScene.add(vol.mesh);
    heatScene.add(vol.heatMesh);
    await gas.compile();
    building = false;
    apply();
  }

  // The toy's applyTune: the values that need no frame.
  function apply() {
    if (!gu) return;
    const f = gu, t = tune;
    U.heatBlur.value = Math.max(0.5, t.heatBlur); U.gasBlur.value = t.gasBlur;
    U.vol.value = 0.32 * t.gasK; U.occ.value = 0.6 * t.occK * (t.soot ? 1 : 0);
    U.bend.value = 45 * t.bendK; U.cap.value = 3 * t.capK;
    U.viewHeat.value = t.showHeat ? 1 : 0;
    f.heatGain.value = 5 * t.heatK; f.shimSize.value = 0.25 * t.shimSize; f.shimSpeed.value = -6;
    f.shimFlow.value = t.hFlow;
    f.flute.value = t.flute; f.fluteW.value = 0.2 * t.fluteW; f.fluteLen.value = t.fluteLen;
    // Soot: pale steam toward black.
    const sd = Math.min(1, 0.75 * t.sDark);
    f.smokeTint.value.setRGB(0.9 + (0.05 - 0.9) * sd, 0.86 + (0.045 - 0.86) * sd, 0.8 + (0.04 - 0.8) * sd);
    f.sunAlbedo.value.setRGB(0.85 + (0.22 - 0.85) * sd, 0.82 + (0.2 - 0.82) * sd, 0.78 + (0.18 - 0.78) * sd);
    f.dissipation.value = 1.1 / t.sLife;
    f.glowGain.value = t.sGlow;
    f.occFloor.value = 1; f.occMin.value = 0.06; f.occGain.value = 7 * t.sDark;
    f.coreSoot.value = t.soot ? 2400 * t.sAmount : 0;
    f.jetSpread.value = t.spread;
    const [fq, tb] = MOTIONS[t.call] || MOTIONS.fast;
    f.turbulence.value = 1.5 * t.turb * tb; f.vorticity.value = 4 * t.turb * tb;
    f.turbFrequency.value = 10 * fq;
    f.glowSpread.value = 5.5 - 2.5 * t.feather;
    f.intensity.value = 31 * t.bright;
  }
  frame(16 / 9);
  await build(tune.res);
  for (const k of EASED) U[k].value = tune[k];

  // The toy's frame: the jet's drive, heat, cooling and diamonds follow the throttle.
  const emitM = new THREE.Matrix4(), tmp = new THREE.Vector3();
  let gasAcc = 0, gasClock = 0;
  function stepGas(dt) {
    if (building) return;
    const f = gu, FL = U.len.value, thr = U.thr.value, JR = U.r0.value;
    const speed = Math.min(40, 16 * (0.35 + 0.75 * thr) * tune.speed);
    pose();
    // Both hot nozzles drive a core down their own axis.
    jets.forEach((j, i) => {
      const lenG = j.n.y / Math.max(0.2, -j.a.y);
      f.jetP[i].value.copy(j.n);
      f.jetA[i].value.set(j.a.x, j.a.y, j.a.z, Math.min(FL * 0.8, lenG));
      f.jetK[i].value.set(speed, 6 + 26 * thr, 0, JR);
      // The apron: a hot pool under each nozzle, and the nozzle's light on the pad.
      S.U.hot[i].value.set(j.c.x, 0, j.c.z, (0.25 + 1.5 * thr * thr) * Math.min(1, Math.max(0.3, 1.4 - j.n.y / 10)));
      S.U.noz[i].value.set(j.n.x, j.n.y, j.n.z, 2 + 6 * thr);
      S.lamps[i].position.copy(j.n).addScaledVector(j.a, 0.7);
      S.lamps[i].intensity = 3 + 16 * thr;
      lamps[i].position.copy(S.lamps[i].position);
      lamps[i].intensity = S.lamps[i].intensity * 0.3 * tune.sLit;
    });
    for (let i = 2; i < 4; i++) { S.U.hot[i].value.set(0, 0, 0, 0); S.U.noz[i].value.set(0, -100, 0, 0); }
    // One bounce lamp off the apron, between the pools.
    const mid = tmp.copy(jets[0].c).add(jets[1].c).multiplyScalar(0.5);
    S.lamps[2].position.set(mid.x, 0.6, mid.z + 0.6);
    S.lamps[2].intensity = 2 + 14 * thr * thr;
    lamps[2].position.copy(S.lamps[2].position);
    lamps[2].intensity = S.lamps[2].intensity * 0.3 * tune.sLit;
    S.craft.uGlow.value = 0.5 + 1.6 * thr;
    f.lightPos.value.set(mid.x, 0.8, mid.z);
    // The box rides with the nozzles, sideways only.
    const nx = (jets[0].n.x + jets[1].n.x) / 2, nz = (jets[0].n.z + jets[1].n.z) / 2;
    f.origin.value.set(nx, 0, nz);
    vol.mesh.position.set(nx, SIZE[1] / 2, nz);
    vol.heatMesh.position.copy(vol.mesh.position);
    f.cooling.value = (0.55 + 0.5 * tune.feather) * speed / FL;
    f.coreHeat.value = 60 * (0.5 + 0.6 * thr) * tune.heat;
    f.dia.value.set(12 * tune.dia * (0.3 + 0.7 * thr), JR * 2.2 * (thr * 0.6 + 0.7), JR);
    f.sourcePosition.value.copy(jets[0].n);
    f.emitMatrix.value.copy(emitM.makeTranslation(jets[0].n.x, jets[0].n.y, jets[0].n.z));
    nozzle.advance(f, dt);
    // One gas step a frame at most; Soot Speed runs the gas clock.
    gasAcc += dt * tune.sSpeed;
    if (gasAcc >= GAS_DT) {
      const h = Math.min(gasAcc, 1 / 30);
      gasAcc = 0;
      gasClock = (gasClock + h) % 1000;
      f.time.value = gasClock;
      gas.step(h);
    }
  }
  function ease(dt) {
    // The engine spools up in about 0.4 s and down in about 0.8 s; the shape eases over about a quarter second.
    const tau = tune.thr > U.thr.value ? 0.4 : 0.8;
    U.thr.value += (tune.thr - U.thr.value) * (1 - Math.exp(-dt / tau));
    for (const k of EASED) if (k !== 'thr') U[k].value += (tune[k] - U[k].value) * (1 - Math.exp(-dt / 0.25));
    // The craft follows the hand on a soft spring.
    const c = 1 - Math.exp(-dt / 0.25);
    craft.x += (craft.tx - craft.x) * c; craft.y += (craft.ty - craft.y) * c;
    stepGas(dt);
  }

  /* ---------- post: the toy's chain, without its grade ---------- */
  const pipe = new THREE.RenderPipeline(renderer);
  pipe.outputColorTransform = false;
  const vp = pass(volScene, camera);
  vp.setResolutionScale(0.5);
  const hp = pass(heatScene, camera);
  hp.setResolutionScale(0.5);
  const heat = gaussianBlur(hp, U.heatBlur, 4).getTextureNode();
  const blurred = gaussianBlur(vp, U.gasBlur, 3);
  // The frame bends along the slope of the summed shimmer, capped at cap px.
  const bentUV = Fn(() => {
    const px = vec2(U.tap).div(U.res);
    const hx = heat.sample(screenUV.add(vec2(px.x, 0.0))).r.sub(heat.sample(screenUV.sub(vec2(px.x, 0.0))).r);
    const hy = heat.sample(screenUV.add(vec2(0.0, px.y))).r.sub(heat.sample(screenUV.sub(vec2(0.0, px.y))).r);
    const off = vec2(hx, hy).mul(U.bend).mul(U.amp).toVar();
    off.addAssign(nozzle.pixels(U.res, depth));
    off.mulAssign(min(1.0, U.amp.mul(U.cap).div(max(off.length(), 1e-4))));
    return screenUV.add(off.div(U.res));
  })();
  const gasCol = blurred.getTextureNode().sample(bentUV).mul(U.vol);
  // Five taps soften the march's dither in the smoke sum.
  const sumAt = Fn(() => {
    const d = vec2(2.5).div(U.res);
    return heat.sample(screenUV).b.mul(0.4)
      .add(heat.sample(screenUV.add(vec2(d.x, 0.0))).b.mul(0.15)).add(heat.sample(screenUV.sub(vec2(d.x, 0.0))).b.mul(0.15))
      .add(heat.sample(screenUV.add(vec2(0.0, d.y))).b.mul(0.15)).add(heat.sample(screenUV.sub(vec2(0.0, d.y))).b.mul(0.15));
  })();
  const behind = exp(sumAt.mul(U.occ).negate());
  // Show heat: the summed heat in red over a frame dimmed to a quarter, as in the toy.
  const view = vec3(heat.sample(screenUV).g.mul(12.0).mul(U.viewHeat), 0.0, 0.0);
  const lit = vec4(sp.getTextureNode().sample(bentUV).rgb.mul(behind).add(gasCol.rgb).mul(float(1.0).sub(U.viewHeat.mul(0.75))).add(view), 1.0);
  pipe.outputNode = renderOutput(lit.add(bloom(lit, 0.55, 0.6, 0.85)));

  /* ---------- drag: the jet follows the pointer ---------- */
  // The craft moves in the plane z = 0: 5 m each side, and 4 m down to 6 m up from its hover.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let dragging = false;
  const moveTo = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    craft.tx = Math.max(-5, Math.min(5, hit.x));
    craft.ty = Math.max(HOVER_Y - 4, Math.min(HOVER_Y + 6, hit.y));
    if (!playing) { craft.x = craft.tx; craft.y = craft.ty; stepGas(0); draw(); }
  };
  canvas.style.cursor = 'grab';
  canvas.title = 'Drag to move the craft.';
  canvas.addEventListener('pointerdown', e => { dragging = true; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; moveTo(e); });
  canvas.addEventListener('pointermove', e => { if (dragging) moveTo(e); });
  canvas.addEventListener('pointerup', () => { dragging = false; canvas.style.cursor = 'grab'; });

  /* ---------- loop: only on Play, while the card shows ---------- */
  let raf = 0, playing = false, shown = false, last = 0;
  const draw = () => { if (shown) { aim(); pipe.render(); } };
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    ease(dt);
    aim();
    pipe.render();
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  // Jet hover's wide shot: a 9 degree lens from 150 m, 17 degrees from 15 m of width on a tall stage.
  function frame(asp) {
    const wide = asp < 1 ? 17 : 9, hHalf = Math.atan(Math.tan(wide * Math.PI / 360) * asp);
    const dist = asp < 1 ? 15 / Math.tan(hHalf) : 150;
    camera.fov = wide;
    camera.aspect = asp;
    camera.updateProjectionMatrix();
    eye.set(AIM.x + dist * 0.05, SC.EYE, AIM.z + dist);
  }
  // The eye follows the craft a little, and aims at it by half.
  function aim() {
    camera.position.set(eye.x + craft.x * 0.2, eye.y, eye.z);
    camera.lookAt(AIM.x + craft.x * 0.7, AIM.y + (craft.y - HOVER_Y) * 0.5, AIM.z);
    nozzle.project(camera, U.res.value, gu, THREE.MathUtils.smoothstep(U.thr.value, 0.06, 0.85) * tune.bendK / 2.75);
  }
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(U.res.value);
      // The toy's bend scale: the pixel ratio, and the view's width against 1280 px.
      U.amp.value = dpr * Math.max(0.6, Math.min(1.4, w / 1280));
      frame(w / h);
      draw();
    },
    /** Sets the card's values: the knobs, the Motion pick (call), soot, showHeat and res. */
    set(v) {
      for (const k of Object.keys(tune)) if (v[k] !== undefined) tune[k] = v[k];
      if (tune.res !== builtRes && !building) build(tune.res).then(draw);
      apply();
      // Paused, the eased values jump to their goals, so a knob shows at once.
      if (!playing) { for (const k of EASED) U[k].value = tune[k]; stepGas(0); draw(); }
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    get playing() { return playing; },
    /** Runs n frames of the sim with no drawing between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) ease(GAS_DT); draw(); },
    clear() { gas?.clear(); draw(); },
  };
}
