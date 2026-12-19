// @ts-check
// Sonder lab: the TSL picture chain beside the WebGL toy's chain.
// One file runs twice: on the page with three 0.186.1, and in a frame with three 0.170.0.
// Row 1 compares three's plain bloom, ACES and SMAA.
// Row 2 compares the toy's whole chain with the TSL twins in shared/three-post-tsl.ts.
// ?grade=0 drops the grade from row 2, on both sides.
// ?ap= and ?focus= set the lens.
// Query: ?gl forces WebGL2 on the TSL side, ?size=512.
// ?m=rain draws the toy's rain through both chains; rain is the level it adds.
const twin = /** @type {any} */ (globalThis).__twin, q = new URLSearchParams(twin?.search ?? location.search);
const size = Number(q.get('size') ?? 512);
const ROWS = ['plain bloom', 'the whole chain'];
const GRADE = q.get('grade') !== '0';
const AP = Number(q.get('ap') ?? 0.012), FOCUS = Number(q.get('focus') ?? 18);
const LOOK = { tint: [0.0006, 0.0008, 0.0016], vig: 0.5, vigIn: 0.4, grain: 0 };
const BLOOM = { strength: 0.45, radius: 0.55, threshold: 1.2 };
const EXPO = 1.5;
const RAIN = q.get('m') === 'rain';

/** A dim wall, lamps far past white, and faint rain streaks. */
function build(THREE) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.012, 0.014, 0.022);
  const quad = (x, y, z, w, h, rgb, extra = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), ...extra }));
    m.position.set(x, y, z);
    scene.add(m);
  };
  quad(0, 0, -2, 14, 14, [0.02, 0.022, 0.03]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const k = (i * 7 + j * 3) % 11;
    quad(-3.4 + i * 1.35, -3.6 + j * 1.2, 0, 0.8, 0.6, k < 4 ? [0.02, 0.02, 0.03] : [0.12 * k, 0.08 * k, 0.04 * k]);
  }
  for (let i = 0; i < 4; i++) quad(-3 + i * 2, 4.2, 0.5, 0.12, 0.12, [3 * (i + 1), 2.2 * (i + 1), 1.4 * (i + 1)]);
  // Additive streaks, as rain blends.
  for (let i = 0; i < 90; i++) {
    const a = 0.02 + 0.1 * ((i * 37) % 10) / 10;
    quad(((i * 73) % 90) / 11 - 4, ((i * 41) % 90) / 11 - 4, 1, 0.015, 0.5, [a, a * 1.05, a * 1.2], { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 100);
  camera.position.set(0, 0, 18);
  camera.updateMatrixWorld(true);
  return { scene, camera };
}
/** Adds the toy's rain, with one seeded crowd for both sides. */
function crowd(group, phaseOf) {
  let seed = 12345;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const A = Array.from({ length: 2600 * 3 }, rnd), B = Array.from({ length: 2600 * 2 }, rnd);
  group.children.forEach(m => {
    m.geometry.getAttribute('aSeed').array.set(A);
    m.geometry.getAttribute('aSeed2').array.set(B);
    phaseOf(m).set(rnd(), rnd(), rnd());
  });
}
const VIEW = { camera: null, dist: 70, hero: { x: 0, z: -52 }, rain: 0.6, snow: 0, wind: 4, w: size, h: size };
const FOG = [0.047, 0.031, 0.038];
/** Copies a canvas: the next row draws over it. */
const copy = from => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')?.drawImage(from, 0, 0); return c; };

if (twin) {
  const THREE = /** @type {any} */ (await import('three'));
  await import('../../shared/flashguard-three.js');
  const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { SMAAPass }, { ShaderPass }, { Pass, FullScreenQuad }] = await Promise.all(
    ['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'SMAAPass', 'ShaderPass', 'Pass'].map(n => import(`three/addons/postprocessing/${n}.js`)));
  const { bloomPass, bokehPass, filmGrade } = await import('../../shared/three-post.js');
  const { OUTPUT } = await import('../../shared/output.js');
  const { scene, camera } = build(THREE);
  const renderer = new THREE.WebGLRenderer({ canvas: twin.canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  const t0 = performance.now();
  let rain = null;
  if (RAIN) {
    const { makePrecip } = await import('../precip.js');
    rain = makePrecip(o => o, { uFogC: { value: new THREE.Vector3(...FOG) }, uHazeD: { value: 0.0013 } });
    scene.add(rain.group);
    crowd(rain.group, m => m.material.uniforms.uPhase.value);
    rain.step(0, 3, { ...VIEW, camera });
  }
  const shoot = () => ROWS.map((_, full) => {
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(size, size) }));
    composer.addPass(new RenderPass(scene, camera));
    if (full) { const dof = bokehPass(THREE, { Pass, FullScreenQuad }, camera); dof.set(FOCUS, AP); dof.look(0, 4); composer.addPass(dof); }
    if (full) composer.addPass(bloomPass(THREE, UnrealBloomPass, { ...BLOOM, renderer, dirt: 0.6 }));
    else { const b = new UnrealBloomPass(new THREE.Vector2(size, size), 0.45, 0.55, 1.2); b.highPassUniforms.smoothWidth.value = 5; composer.addPass(b); }
    if (full && GRADE) { const g = filmGrade(THREE, ShaderPass, LOOK); g.uniforms.uRes.value.set(size, size); composer.addPass(g); }
    composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;\n${OUTPUT}\nvoid main() { gl_FragColor = vec4(ouSrgb(ouAcesFit(max(texture2D(tDiffuse, vUv).rgb, 0.0) * ${EXPO} / 0.6)), 1.0); }` }));
    composer.addPass(new SMAAPass(size, size));
    composer.setSize(size, size);
    composer.render();
    return copy(twin.canvas);
  });
  const shots = shoot();
  if (rain) rain.group.visible = false;
  twin.done({ ms: performance.now() - t0, shots, dry: rain ? shoot() : null });
} else {
  const $ = id => /** @type {any} */ (document.getElementById(id)), say = t => { $('say').textContent = t; };
  for (const id of 'abd') { $(id).width = size; $(id).height = size * ROWS.length; }
  const errors = [];
  for (const k of ['error', 'warn']) { const was = console[k]; console[k] = (...a) => { errors.push(a.map(String).join(' ').slice(0, 1500)); was.apply(console, a); }; }
  /** Draws the twin in its own frame: a page holds one importmap. */
  const drawTwin = () => new Promise((yes, no) => {
    const frame = document.createElement('iframe');
    frame.id = 'twin';
    frame.srcdoc = `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</${'script'}><canvas id="c"></canvas><script>const p=parent.__lab;window.__twin={search:p.search,canvas:document.getElementById('c'),done:p.done};addEventListener('error',e=>p.fail(e.message));addEventListener('unhandledrejection',e=>p.fail(e.reason&&e.reason.stack||e.reason));</${'script'}><script type="module" src="${new URL('./lab-post.js', import.meta.url)}"></${'script'}>`;
    /** @type {any} */ (globalThis).__lab = { search: location.search, done: r => yes(r), fail: m => no(new Error(`twin: ${m}`)) };
    document.body.append(frame);
  });
  try {
    const [THREE, TSL] = await Promise.all([import('three/webgpu'), import('three/tsl')]);
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.has('gl') });
    renderer.toneMappingExposure = EXPO;
    await renderer.init();
    renderer.setSize(size, size, false);
    const backend = /** @type {any} */ (renderer.backend).isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    $('capA').textContent = `TSL on ${backend}`;
    const { scene, camera } = build(THREE);
    const [{ bloom, default: BloomNode }, { smaa }, shared] = await Promise.all([import('three/addons/tsl/display/BloomNode.js'), import('three/addons/tsl/display/SMAANode.js'), import('../../shared/three-post-tsl.js')]);
    const beauty = TSL.pass(scene, camera, { samples: 4 }), color = beauty.getTextureNode(), depth = beauty.getTextureNode('depth');
    const chain = full => {
      let base = color, glow;
      if (full) {
        const dof = shared.bokehPass(THREE, TSL, color, depth, camera);
        dof.set(FOCUS, AP); dof.look(0, 4); dof.setSize(size, size);
        base = TSL.convertToTexture(dof.node);
        glow = shared.bloomPass(THREE, TSL, BloomNode, base, { ...BLOOM, renderer, dirt: 0.6 });
      } else { glow = bloom(color, BLOOM.strength, BLOOM.radius, BLOOM.threshold); glow.smoothWidth.value = 5; }
      let linear = TSL.vec4(base.rgb.add(glow.rgb), 1);
      if (full && GRADE) linear = shared.filmGrade(THREE, TSL, linear, LOOK).node;
      const pipe = new THREE.RenderPipeline(renderer, smaa(TSL.renderOutput(linear, THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace)));
      pipe.outputColorTransform = false;
      return pipe;
    };
    let rain = null;
    if (RAIN) {
      const { makePrecip } = await import('./precip.js');
      rain = makePrecip(THREE, TSL, { uFogC: TSL.uniform(new THREE.Vector3(...FOG)), uHazeD: TSL.uniform(0.0013) });
      scene.add(rain.group);
      crowd(rain.group, m => m.userData.phase);
      rain.step(0, 3, { ...VIEW, camera });
    }
    const pipes = [chain(0), chain(1)];
    const shoot = () => pipes.map(pipe => { renderer._nodes.nodeFrame.update(); pipe.render(); return copy(canvas); });
    const shots = shoot();
    let dry = null;
    if (rain) { rain.group.visible = false; dry = shoot(); }
    /** The mean level of a canvas, 0 to 255. */
    const level = c => { const d = c.getContext('2d').getImageData(0, 0, size, size).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (size * size * 3); };
    const A = $('a').getContext('2d', { willReadFrequently: true }), B = $('b').getContext('2d', { willReadFrequently: true }), D = $('d').getContext('2d');
    const b = await drawTwin();
    const rows = ROWS.map((name, n) => {
      A.drawImage(shots[n], 0, n * size);
      B.drawImage(b.shots[n], 0, n * size);
      const a8 = A.getImageData(0, n * size, size, size).data, b8 = B.getImageData(0, n * size, size, size).data, dd = D.createImageData(size, size);
      let sum = 0, over = 0, most = 0, ma = 0, mb = 0;
      for (let i = 0; i < a8.length; i += 4) {
        let m = 0;
        for (let k = 0; k < 3; k++) { const x = Math.abs(a8[i + k] - b8[i + k]); sum += x; ma += a8[i + k]; mb += b8[i + k]; m = Math.max(m, x); dd.data[i + k] = x * 4; }
        dd.data[i + 3] = 255;
        if (m > 2) over++;
        most = Math.max(most, m);
      }
      D.putImageData(dd, 0, n * size);
      const px = size * size;
      return { row: name, ...(RAIN ? { rain: +(level(shots[n]) - level(dry[n])).toFixed(3), webglRain: +(level(b.shots[n]) - level(b.dry[n])).toFixed(3) } : {}), mean: +(sum / (px * 3)).toFixed(3), over2: +(100 * over / px).toFixed(2), most, level: +(ma / (px * 3)).toFixed(2), webgl: +(mb / (px * 3)).toFixed(2) };
    });
    /** @type {any} */ (globalThis).__result = { backend, rows, errors };
    say(`${backend}\n${rows.map(r => `${r.row}: mean difference ${r.mean} of 255; ${r.over2}% of pixels differ by more than 2; the most is ${r.most}; mean level ${r.level}, WebGL ${r.webgl}${RAIN ? `; rain adds ${r.rain}, WebGL ${r.webglRain}` : ''}`).join('\n')}\n${errors.join('\n')}`);
  } catch (e) {
    /** @type {any} */ (globalThis).__result = { error: String(/** @type {any} */ (e).stack ?? e), errors };
    say(`Failed: ${/** @type {any} */ (e).stack ?? e}\n${errors.join('\n')}`);
  }
}
