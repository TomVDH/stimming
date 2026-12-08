// FX lab's Jet exhaust card: shared/jet.js on its own WebGPU canvas.
// After Jet hover's exhaust bench (jethover/bench.js, stage 5, the look Tom approved on 2026-11-30): one jet over a board.
// The drawn cone of that bench is left out: it was there for comparison only.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
import { createJet } from '../shared/jet.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// Resolution: cell size in metres and the volume's march steps.
const RES = { low: [0.15, 36], med: [0.1, 48], high: [0.075, 60] };
// Motion: noise size (per metre), speed and strength.
const MOTIONS = { fast: [3.5, 2.0, 1.0], slow: [1.0, 0.45, 1.3], steady: [1.5, 0.3, 0.2] };
// The gas box round the jet, in metres.
const SIZE = [5, 11, 5];
const GAS_DT = 1 / 60;
const EASED = ['thr', 'len', 'r0', 'spread', 'feather', 'bright', 'dia', 'turb', 'speed', 'freq', 'bend'];

/**
 * Builds the Jet exhaust card on a new canvas, placed after the bench canvas.
 * Resolves to null when the browser has no WebGPU.
 * @param {HTMLElement} after
 */
export async function jetBench(after) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL, curl, { gaussianBlur }, { bloom }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'),
    import(R + 'build/three.tsl.min.js'),
    import(R + 'examples/jsm/tsl/math/curlNoise.js'),
    import(R + 'examples/jsm/tsl/display/GaussianBlurNode.js'),
    import(R + 'examples/jsm/tsl/display/BloomNode.js'),
  ]);
  const { Fn, vec2, vec3, vec4, float, uniform, uv, pass, smoothstep, exp, min, max, abs, fract, mix, screenUV, renderOutput } = TSL;
  const renderer = new THREE.WebGPURenderer({ antialias: true });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 200);
  camera.position.set(0, 3, 16);
  camera.lookAt(0, 3, 0);

  // The bench's values, at the approved look; set() overwrites them.
  const tune = { thr: 1, call: 'fast', len: 3.8, r0: 0.8, spread: 0, feather: 0.45, bright: 1, dia: 5, turb: 0.5, speed: 3, board: 'sky',
    bend: 1, flicker: 1, showHeat: false, soot: true, res: 'high', sAmount: 2.45, sDark: 1, sLife: 1.5, sSpeed: 1, sLit: 1 };
  const U = {
    flowT: uniform(0), thr: uniform(0.5), len: uniform(5), r0: uniform(0.4), spread: uniform(0.08),
    feather: uniform(0.5), bright: uniform(1), dia: uniform(1), turb: uniform(1), speed: uniform(1), freq: uniform(3.5),
    board: uniform(0), bend: uniform(1), showHeat: uniform(0), soot: uniform(1), sSpeed: uniform(1),
    res: uniform(new THREE.Vector2(1, 1)),
    // The nozzle sits here and points straight down.
    noz: uniform(new THREE.Vector3(0, 6, 0)),
  };

  // The board: fine lines show any bend in the air in front of them.
  const boardMat = new THREE.MeshBasicNodeMaterial();
  boardMat.colorNode = Fn(() => {
    const p = uv().mul(vec2(80, 48));
    const g = abs(fract(p).sub(0.5));
    const line = float(1.0).sub(smoothstep(0.008, 0.025, min(g.x, g.y)));
    const diag = float(1.0).sub(smoothstep(0.008, 0.02, abs(fract(p.x.add(p.y).mul(0.25)).sub(0.5))));
    const lines = mix(vec3(0.16, 0.16, 0.18), vec3(0.75, 0.74, 0.7), max(line, diag.mul(0.5)));
    const sky = mix(vec3(0.62, 0.6, 0.58), vec3(0.42, 0.45, 0.52), uv().y);
    const dark = vec3(0.03, 0.03, 0.04);
    return vec4(mix(mix(lines, dark, U.board.equal(1).select(1, 0)), sky, U.board.equal(2).select(1, 0)), 1);
  })();
  // Twice the bench's board, at the same line spacing, so a square view stays covered.
  const board = new THREE.Mesh(new THREE.PlaneGeometry(60, 36), boardMat);
  board.position.set(0, 3, -6);
  scene.add(board);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshBasicNodeMaterial({ color: 0x2a2826 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 4;
  scene.add(floor);

  /* ---------- the gas ---------- */
  // The heat pass holds only the gas's own heat and smoke sums.
  const heatScene = new THREE.Scene();
  const volScene = new THREE.Scene();
  const sootLamp = new THREE.PointLight(0xff7a30, 6, 30, 2);
  volScene.add(sootLamp);
  // The volume model runs only with a light in the scene.
  heatScene.add(new THREE.PointLight(0x000000, 0, 1, 2));
  let gas = null, gu = null, vol = null, building = false, builtRes = '';
  // Targets: every eased value moves toward these each frame.
  const goal = {};
  // Builds the gas at a resolution; a change of resolution builds it again.
  async function build(level) {
    const [cell, steps] = RES[level] || RES.med;
    building = true;
    builtRes = level;
    if (gas) { volScene.remove(vol.mesh); heatScene.remove(vol.heatMesh); gas.dispose(); }
    gas = createJet({ THREE, TSL, curl, renderer, grid: SIZE.map(m => Math.round(m / cell)), size: SIZE, center: [0, 5.5, 0], pressure: 8, emitMax: 1 });
    gu = gas.u;
    // No point emitter: its gas piles up at the nozzle.
    gu.emitTemperature.value = 0; gu.emitDensity.value = 0; gu.emitGain.value = 0;
    gu.feed.value.set(0, 0);
    // Little lift: the soot rushes down with the jet, not up its sides.
    gu.buoyancy.value = 0.15; gu.weight.value = 0.05;
    // The jet runs free past its drive and pulls the still air in.
    gu.freeJet.value = 1; gu.entrain.value = 0.6;
    gu.turbulence.value = 1.5; gu.turbFrequency.value = 10.0; gu.vorticity.value = 4.0;
    gu.velDamping.value = 0.25;
    gu.skyShadow.value = 1.2;
    // A low heat cap: the flame runs from pale to orange to dark red.
    gu.tMax.value = 1.2;
    gu.intensity.value = 10.0; gu.glowSpread.value = 5.0; gu.glowGain.value = 1.0; gu.glowAge.value = 0.5;
    gu.startColor.value.setRGB(1.0, 0.86, 0.62); gu.midColor.value.setRGB(1.0, 0.42, 0.1); gu.endColor.value.setRGB(0.22, 0.05, 0.05);
    gu.smokeTint.value.setRGB(0.22, 0.2, 0.19);
    gu.ambient.value.setRGB(0.05, 0.05, 0.06);
    gu.shadowAbsorption.value = 2.2; gu.shadowAmbient.value = 0.15; gu.asymmetry.value = 0.35;
    // The gas's heat makes the bend: fine cells that run down with the jet.
    gu.heatGain.value = 1; gu.shimSize.value = 0.25;
    gu.occMin.value = 0.06; gu.occFloor.value = 1;
    // Only the main jet drives the gas; the other slots stay off.
    for (let j = 1; j < 3; j++) { gu.jetP[j].value.set(0, -100, 0); gu.jetK[j].value.set(0, 0, 0, 0.4); }
    vol = gas.volume({ steps, lift: 0 });
    volScene.add(vol.mesh);
    heatScene.add(vol.heatMesh);
    await gas.compile();
    building = false;
    apply();
  }
  await build(tune.res);

  const emitM = new THREE.Matrix4();
  let gasAcc = 0, gasClock = 0;
  function stepGas(dt) {
    if (building) return;
    const n = U.noz.value, L = U.len.value, thr = U.thr.value;
    gu.jetP[0].value.copy(n);
    gu.origin.value.set(n.x, 0, 0);
    vol.mesh.position.x = vol.heatMesh.position.x = n.x;
    gu.jetA[0].value.set(0, -1, 0, Math.min(L * 0.8, n.y));
    // Past 24 m/s the gas skips cells in one step and breaks into puffs.
    const speed = Math.min(24, 16 * (0.35 + 0.75 * thr) * tune.speed);
    gu.jetSpread.value = U.spread.value;
    gu.dia.value.set(12 * U.dia.value * (0.3 + 0.7 * thr), U.r0.value * 2.2 * (thr * 0.6 + 0.7), U.r0.value);
    gu.turbulence.value = 1.5 * U.turb.value; gu.vorticity.value = 4.0 * U.turb.value;
    gu.turbFrequency.value = 10 * U.freq.value / 3.5;
    gu.glowSpread.value = 5.5 - 2.5 * U.feather.value;
    gu.jetK[0].value.set(speed, 6 + 26 * thr, 0, U.r0.value);
    gu.sootWin.value.set(0.05, 0.9); gu.sootR.value.set(0.3, 0.85);
    gu.coreHeat.value = 60 * (0.5 + 0.6 * thr);
    // The gas cools over the flame's length, so the flame ends near its tail.
    gu.cooling.value = (0.55 + 0.5 * U.feather.value) * speed / L;
    gu.sourcePosition.value.copy(n);
    gu.emitMatrix.value.copy(emitM.makeTranslation(n.x, n.y, n.z));
    gu.lightPos.value.set(n.x, n.y - L * 0.5, n.z + 0.5);
    sootLamp.position.copy(gu.lightPos.value);
    sootLamp.intensity = (0.1 + 0.4 * thr) * tune.sLit;
    // One gas step a frame at most; a slow frame takes one longer step.
    gasAcc += dt * U.sSpeed.value;
    if (gasAcc >= GAS_DT) {
      const h = Math.min(gasAcc, 1 / 30);
      gasAcc = 0;
      gasClock = (gasClock + h) % 1000;
      gu.time.value = gasClock;
      gas.step(h);
    }
  }

  function apply() {
    if (!gu) return;
    for (const k of ['thr', 'len', 'r0', 'spread', 'feather', 'bright', 'dia', 'turb', 'speed', 'bend']) goal[k] = tune[k];
    gu.shimSpeed.value = -6 * tune.flicker;
    U.showHeat.value = tune.showHeat ? 1 : 0;
    U.soot.value = tune.soot ? 1 : 0; U.sSpeed.value = tune.sSpeed;
    gu.tailSoot.value = 0; gu.sideSoot.value = 0;
    gu.coreSoot.value = tune.soot ? 2400 * tune.sAmount : 0;
    gu.dissipation.value = 1.1 / tune.sLife;
    gu.occGain.value = 7 * tune.sDark;
    const [fq, sp, tb] = MOTIONS[tune.call] || MOTIONS.fast;
    goal.freq = fq; goal.speed = sp * tune.speed; goal.turb = tb * tune.turb;
    U.board.value = tune.board === 'dark' ? 1 : tune.board === 'sky' ? 2 : 0;
  }
  apply();
  for (const k of EASED) U[k].value = goal[k];
  function ease(dt) {
    // The engine spools up in about 0.4 s and down in about 0.8 s; the rest eases over about half a second.
    const tau = goal.thr > U.thr.value ? 0.4 : 0.8;
    U.thr.value += (goal.thr - U.thr.value) * (1 - Math.exp(-dt / tau));
    for (const k of EASED) if (k !== 'thr') U[k].value += (goal[k] - U[k].value) * (1 - Math.exp(-dt / 0.25));
    U.flowT.value += dt * U.speed.value * (U.thr.value * 6 + 3);
    stepGas(dt);
  }

  /* ---------- post: heat bend, soot over the board, bloom ---------- */
  const pipe = new THREE.RenderPipeline(renderer);
  const sp = pass(scene, camera);
  const hp = pass(heatScene, camera);
  hp.setResolutionScale(0.5);
  const heat = gaussianBlur(hp, 1.0, 2).getTextureNode();
  // The board bends along the slope of the summed heat, capped at 10 px times the strength.
  const bentUV = Fn(() => {
    const px = vec2(1.5).div(U.res);
    const gx = heat.sample(screenUV.add(vec2(px.x, 0))).r.sub(heat.sample(screenUV.sub(vec2(px.x, 0))).r);
    const gy = heat.sample(screenUV.add(vec2(0, px.y))).r.sub(heat.sample(screenUV.sub(vec2(0, px.y))).r);
    const off = vec2(gx, gy).mul(U.bend).mul(320.0).toVar();
    off.mulAssign(min(1.0, U.bend.mul(10.0).max(0.01).div(off.length().add(1e-4))));
    return screenUV.add(off.div(U.res));
  })();
  const vp = pass(volScene, camera);
  vp.setResolutionScale(0.5);
  const volCol = gaussianBlur(vp, 0.5, 2).getTextureNode().sample(bentUV).rgb.mul(U.bright);
  const behind = exp(heat.sample(screenUV).b.mul(0.6).mul(U.soot).negate());
  const col = vec4(sp.getTextureNode().sample(bentUV).rgb.mul(behind).add(volCol), 1);
  const shown = vec3(heat.sample(screenUV).r.abs().mul(6.0).mul(U.showHeat), 0, 0);
  pipe.outputNode = renderOutput(col.add(bloom(col, 0.5, 0.5, 0.8)).add(shown));
  pipe.outputColorTransform = false;

  /* ---------- drag: the jet follows the pointer ---------- */
  // The nozzle moves in the plane z = 0: 4 m each side, 1 m to 10 m up.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let dragging = false;
  const moveTo = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    U.noz.value.set(Math.max(-4, Math.min(4, hit.x)), Math.max(1, Math.min(10, hit.y)), 0);
    if (!playing) draw();
  };
  canvas.style.cursor = 'grab';
  canvas.title = 'Drag to move the jet.';
  canvas.addEventListener('pointerdown', e => { dragging = true; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; moveTo(e); });
  canvas.addEventListener('pointermove', e => { if (dragging) moveTo(e); });
  canvas.addEventListener('pointerup', () => { dragging = false; canvas.style.cursor = 'grab'; });

  /* ---------- loop: only on Play, while the card shows ---------- */
  const draw = () => { if (shown_) pipe.render(); };
  let raf = 0, playing = false, shown_ = false, last = 0;
  const run = now => {
    raf = 0;
    if (!playing || !shown_ || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    ease(dt);
    pipe.render();
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown_ && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(U.res.value);
      camera.aspect = w / h;
      // A narrow view widens the lens, so the jet and its trail stay in frame.
      camera.fov = Math.min(60, Math.max(32, Math.atan(Math.tan(16 * Math.PI / 180) * 1.6 / camera.aspect) * 360 / Math.PI));
      camera.updateProjectionMatrix();
      draw();
    },
    /** Sets the card's values: the knobs, the Motion pick (call), board, soot, showHeat and res. */
    set(v) {
      for (const k of Object.keys(tune)) if (v[k] !== undefined) tune[k] = v[k];
      if (tune.res !== builtRes && !building) build(tune.res).then(draw);
      apply();
      // Paused, the eased values jump to their goals, so a knob shows at once.
      if (!playing) { for (const k of EASED) U[k].value = goal[k]; draw(); }
    },
    show(on) { const was = shown_; shown_ = on; canvas.style.display = on ? '' : 'none'; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    get playing() { return playing; },
    /** Runs n frames of the sim with no drawing between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) ease(GAS_DT); draw(); },
    clear() { gas?.clear(); draw(); },
  };
}
