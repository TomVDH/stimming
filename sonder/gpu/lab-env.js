// @ts-check
// Sonder lab: the sky, the ground and the rain as TSL beside their WebGL twin.
// One file runs twice: on the page with three 0.186.1, and in a frame with three 0.170.0 for the twin.
// Query: ?m=sky|shore|precip (default sky), ?gl forces WebGL2 on the TSL side, ?size=256.
// ?out=direct|post: the picture as the page draws it (ACES 1.5, sRGB). The twin runs a linear target, then ACES.
// direct tone maps each fragment before it blends; post draws through PostProcessing in linear.
// Precip: the drops use one seeded random run, so both sides draw the same crowd.
// Shore: ?storm=<0 to 1 weather>, ?t=<seconds>.
// Sky: ?hour=<clock hour>, ?n=<0 to 1 night>, ?cover=<0 to 1>, ?t=<seconds>.
const twin = /** @type {any} */ (globalThis).__twin, q = new URLSearchParams(twin?.search ?? location.search);
const size = Number(q.get('size') ?? 256), mod = q.get('m') ?? 'sky';
const MODS = ['sky', 'shore', 'precip'];
const num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);

// Where the eye stands and looks, per module: position, yaw and pitch in degrees, lens in degrees.
const VIEWS = {
  sky: {
    horizon: { at: [0, 42, 0], yaw: 0, pitch: 6, fov: 70 },
    high: { at: [0, 42, 0], yaw: 40, pitch: 50, fov: 70 },
    moon: { at: [0, 42, 0], yaw: 35, pitch: 20, fov: 20 },
    down: { at: [0, 42, 0], yaw: 0, pitch: -12, fov: 70 },
  },
  precip: {
    rain: { at: [0, 42, 130], yaw: 0, pitch: 0, fov: 6, dist: 190, rain: 1, snow: 0, wind: 0 },
    rainWide: { at: [0, 42, 10], yaw: 0, pitch: 0, fov: 30, dist: 70, rain: 1, snow: 0, wind: 4 },
    snow: { at: [0, 42, 130], yaw: 0, pitch: 0, fov: 6, dist: 190, rain: 0, snow: 1, wind: 0 },
    snowWide: { at: [0, 42, 10], yaw: 0, pitch: 0, fov: 30, dist: 70, rain: 0, snow: 1, wind: 2 },
  },
  shore: {
    mountains: { at: [0, 42, 0], yaw: 0, pitch: 5, fov: 45 },
    inlet: { at: [0, 42, 0], yaw: -6, pitch: 1.5, fov: 14 },
    ground: { at: [0, 90, 0], yaw: 0, pitch: -22, fov: 60 },
    lights: { at: [0, 42, 0], yaw: 5, pitch: 3, fov: 8 },
  },
};
// ?fov= and ?wind= override every view.
const viewsOf = () => Object.entries(VIEWS[mod] ?? {}).map(([k, v]) => [k, { ...v, ...(q.has('fov') ? { fov: num('fov', 30) } : {}), ...(q.has('wind') ? { wind: num('wind', 0) } : {}) }]);

/** The scene each module builds, given the namespaces. Both sides call the same shape. */
const BUILD = {
  /** @param {{ THREE: any, TSL: any | null }} P */
  async sky({ THREE, TSL }) {
    const scene = new THREE.Scene(), n = num('n', 0.5), hour = q.has('hour') ? num('hour', 21) : undefined;
    const look = { glow: 1, stars: 1, cover: num('cover', 0.5), cloudGlow: 1 };
    const fogC = new THREE.Vector3();
    let sky;
    if (TSL) {
      const { makeSky } = await import('./sky.js');
      sky = makeSky(THREE, TSL, { uFogC: TSL.uniform(fogC) });
      scene.add(sky.object);
      sky.uniforms.uT.value = num('t', 7);
      const s = sky.set(n, look, hour), glow = sky.uniforms.uGlow.value;
      fogC.fromArray(s.anti).multiplyScalar(0.9).add(glow.clone().multiplyScalar(0.7));
    } else {
      const { makeSky } = await import('../sky.js');
      sky = makeSky(o => o, { uFogC: { value: fogC } });
      scene.add(sky.mesh);
      sky.u.uT.value = num('t', 7);
      const s = sky.set(n, look, hour), glow = sky.u.uGlow.value;
      fogC.fromArray(s.anti).multiplyScalar(0.9).add(glow.clone().multiplyScalar(0.7));
    }
    return { scene };
  },
  /** @param {{ THREE: any, TSL: any | null }} P */
  async precip({ THREE, TSL }) {
    const scene = new THREE.Scene(), hero = { x: 0, z: -60 };
    // Both sides get the same crowd: the lab writes the seeds and phases itself.
    // (three 0.170 draws its object ids from Math.random, so the builders' own runs differ.)
    let seed = 12345;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const crowd = (group, phaseOf) => {
      const A = Array.from({ length: 2600 * 3 }, rnd), B = Array.from({ length: 2600 * 2 }, rnd);
      group.children.forEach(m => {
        m.geometry.getAttribute('aSeed').array.set(A);
        m.geometry.getAttribute('aSeed2').array.set(B);
        phaseOf(m).set(rnd(), rnd(), rnd());
      });
    };
    const fogC = new THREE.Vector3(0.047, 0.031, 0.038);
    // ?res=<k> tells the GPU module a picture k times the real one, as a page that forgets the pixel ratio does.
    const res = TSL ? num('res', 1) : 1;
    let step;
    if (TSL) {
      const { makePrecip } = await import('./precip.js');
      const precip = makePrecip(THREE, TSL, { uFogC: TSL.uniform(fogC), uHazeD: TSL.uniform(0.0013) });
      scene.add(precip.group);
      crowd(precip.group, m => m.userData.phase);
      step = (dt, t, v) => precip.step(dt, t, v);
    } else {
      const { makePrecip } = await import('../precip.js');
      const precip = makePrecip(o => o, { uFogC: { value: fogC }, uHazeD: { value: 0.0013 } });
      scene.add(precip.group);
      crowd(precip.group, m => m.material.uniforms.uPhase.value);
      step = (dt, t, v) => precip.step(dt, t, v);
    }
    // ?only=<0 to 15> draws one box of the sixteen.
    return { scene, prepare: (v, cam) => {
      step(0, 3, { camera: cam, dist: v.dist, hero, rain: v.rain, snow: v.snow, wind: v.wind, w: size * res, h: size * res });
      if (q.has('only')) scene.children[0].children.forEach((m, i) => { if (i !== num('only', 0)) m.visible = false; });
    } };
  },
  /** @param {{ THREE: any, TSL: any | null }} P */
  async shore({ THREE, TSL }) {
    const scene = new THREE.Scene(), T = num('t', 7), hero = { x: 0, z: -60 };
    const { weather } = await import('../../shared/weather.js');
    const w = weather(num('storm', 0));
    // The look at 9:48 p.m.: the haze colour, the sky light and the haze.
    const fogC = [0.047, 0.031, 0.038], amb = [0.06, 0.05, 0.07];
    if (TSL) {
      const { makeShore } = await import('./shore.js');
      const U = { uFogC: TSL.uniform(new THREE.Vector3(...fogC)), uAmb: TSL.uniform(new THREE.Vector3(...amb)), uHazeD: TSL.uniform(0.0013), uHazeH: TSL.uniform(180), uRoomT: TSL.uniform(T) };
      const shore = makeShore(THREE, TSL, U, { hero });
      shore.water(w);
      scene.add(shore.object);
    } else {
      const { makeNorthShore } = await import('../northshore.js');
      const { SKY } = await import('../../shared/sky.js');
      const U = { uFogC: { value: new THREE.Vector3(...fogC) }, uAmb: { value: new THREE.Vector3(...amb) }, uHazeD: { value: 0.0013 }, uHazeH: { value: 180 }, uRoomT: { value: T } };
      const shore = makeNorthShore(U, o => o, hero);
      shore.water(w);
      scene.add(shore.land, shore.lights);
      // The city ground, as field.js writes it: a copy for the twin only.
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(14000, 7000 - (shore.shoreZ - hero.z)), new THREE.ShaderMaterial({
        fog: false,
        uniforms: { uFogC: U.uFogC, uAmb: U.uAmb, uHazeD: U.uHazeD, uHazeH: U.uHazeH },
        vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `uniform vec3 uFogC, uAmb;
uniform float uHazeD, uHazeH;
varying vec3 vW;
${SKY}
void main() {
  vec3 c = vec3(0.012, 0.013, 0.015) + uAmb * 0.08;
  vec2 q = vW.xz / 90.0, fw = fwidth(q);
  vec2 g = 1.0 - smoothstep(vec2(0.0), fw * 3.0 + 0.04, 1.0 - abs(fract(q) - 0.5) * 2.0);
  float street = max(g.x, g.y) * clamp(0.06 / max(fw.x, fw.y), 0.0, 1.0);
  street *= smoothstep(400.0, 900.0, length(vW.xz - cameraPosition.xz));
  c += vec3(1.0, 0.62, 0.3) * street * 0.05;
  c = mix(c, uFogC, skHaze(cameraPosition, vW, uHazeD, uHazeH));
  gl_FragColor = vec4(c, 1.0);
}`,
      }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.z = hero.z + (7000 + (shore.shoreZ - hero.z)) / 2;
      scene.add(ground);
    }
    return { scene };
  },
};

/** A camera for a view. */
function camera(THREE, v, c = new THREE.PerspectiveCamera(v.fov, 1, 10, 12000)) {
  c.fov = v.fov;
  c.updateProjectionMatrix();
  c.position.set(...v.at);
  c.rotation.order = 'YXZ';
  c.rotation.set(v.pitch * Math.PI / 180, -v.yaw * Math.PI / 180, 0);
  c.updateMatrixWorld(true);
  return c;
}
/** Copies a canvas: the next view draws over it. */
const copy = from => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')?.drawImage(from, 0, 0); return c; };

if (twin) {
  const THREE = /** @type {any} */ (await import('three'));
  const built = await BUILD[mod]({ THREE, TSL: null });
  const renderer = new THREE.WebGLRenderer({ canvas: twin.canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  let draw = (scene, cam) => renderer.render(scene, cam);
  if (q.has('out')) {
    // The page's chain: a linear half-float target, then the output pass (ACES 1.5, sRGB).
    const { FullScreenQuad } = await import('three/addons/postprocessing/Pass.js');
    const { OUTPUT } = await import('../../shared/output.js');
    const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType });
    const quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: rt.texture } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;\n${OUTPUT}\nvoid main() { gl_FragColor = vec4(ouSrgb(ouAcesFit(max(texture2D(tDiffuse, vUv).rgb, 0.0) * 1.5 / 0.6)), 1.0); }`,
    }));
    draw = (scene, cam) => { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); quad.render(renderer); };
  }
  const t0 = performance.now();
  const shots = viewsOf().map(([, v]) => { const cam = camera(THREE, v); built.prepare?.(v, cam); draw(built.scene, cam); return copy(twin.canvas); });
  twin.done({ ms: performance.now() - t0, shots });
} else {
  const $ = id => /** @type {any} */ (document.getElementById(id)), say = t => { $('say').textContent = t; };
  const views = viewsOf();
  for (const id of 'abd') { $(id).width = size; $(id).height = size * views.length; }
  for (const m of MODS) {
    const u = new URLSearchParams(location.search), a = document.createElement('a');
    u.set('m', m);
    a.href = `?${u}`;
    a.textContent = m;
    if (m === mod) a.setAttribute('aria-current', 'true');
    $('nav').append(a);
  }
  const errors = [];
  for (const k of ['error', 'warn']) { const was = console[k]; console[k] = (...a) => { errors.push(a.map(String).join(' ').slice(0, 1500)); was.apply(console, a); }; }
  /** Draws the twin in its own frame: a page holds one importmap. */
  const drawTwin = () => new Promise((yes, no) => {
    const frame = document.createElement('iframe');
    frame.id = 'twin';
    frame.srcdoc = `<!doctype html><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</${'script'}><canvas id="c"></canvas><script>const p=parent.__lab;window.__twin={search:p.search,canvas:document.getElementById('c'),done:p.done};addEventListener('error',e=>p.fail(e.message));addEventListener('unhandledrejection',e=>p.fail(e.reason&&e.reason.stack||e.reason));</${'script'}><script type="module" src="${new URL('./lab-env.js', import.meta.url)}"></${'script'}>`;
    /** @type {any} */ (globalThis).__lab = { search: location.search, done: r => yes(r), fail: m => no(new Error(`twin: ${m}`)) };
    document.body.append(frame);
  });
  /** Shows a canvas with a display curve; the diff reads the raw pixels. */
  const show = (ctx, y) => {
    const im = ctx.getImageData(0, y, size, size), d = im.data;
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = 255 * (d[i + k] / 255) ** (1 / 2.2);
    ctx.putImageData(im, 0, y);
  };
  try {
    const [THREE, TSL] = await Promise.all([import('three/webgpu'), import('three/tsl')]);
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.has('gl') });
    // Raw linear light, as the WebGL twin writes it; ?out gives the page's ACES 1.5 and sRGB.
    const out = q.get('out');
    renderer.toneMapping = out ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.5;
    renderer.outputColorSpace = out ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
    await renderer.init();
    renderer.setSize(size, size, false);
    const backend = /** @type {any} */ (renderer.backend).isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    $('capA').textContent = `TSL on ${backend}`;
    const built = await BUILD[mod]({ THREE, TSL });
    const cam0 = camera(THREE, views[0][1]);
    let post = null;
    if (out === 'post') { post = new THREE.PostProcessing(renderer); post.outputNode = TSL.pass(built.scene, cam0); }
    const t0 = performance.now();
    built.prepare?.(views[0][1], cam0);
    await renderer.compileAsync(built.scene, cam0);
    const t1 = performance.now();
    const A = $('a').getContext('2d', { willReadFrequently: true }), B = $('b').getContext('2d', { willReadFrequently: true });
    views.forEach(([, v], i) => { const cam = camera(THREE, v, cam0); built.prepare?.(v, cam); if (post) post.render(); else renderer.render(built.scene, cam); A.drawImage(canvas, 0, i * size); });
    const t2 = performance.now();
    say(`Drawn. The twin follows.\n${errors.join('\n')}`);
    const b = await drawTwin();
    b.shots.forEach((c, i) => B.drawImage(c, 0, i * size));
    const D = $('d').getContext('2d'), raw = [];
    const rows = views.map(([name], n) => {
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
      raw.push(n);
      return { view: name, mean: +(sum / (size * size * 3)).toFixed(3), over2: +(100 * over / (size * size)).toFixed(2), most };
    });
    if (!out) raw.forEach(n => { show(A, n * size); show(B, n * size); });
    const result = { backend, module: mod, rows, compileMs: Math.round(t1 - t0), drawMs: Math.round(t2 - t1), twinMs: Math.round(b.ms), errors };
    /** @type {any} */ (globalThis).__result = result;
    say(`${backend}, ${mod}\n${rows.map(r => `${r.view}: mean difference ${r.mean} of 255; ${r.over2}% of pixels differ by more than 2; the most is ${r.most}`).join('\n')}\nCompile ${result.compileMs} ms, draws ${result.drawMs} ms. Twin: ${result.twinMs} ms.\n${errors.join('\n')}`);
  } catch (e) {
    /** @type {any} */ (globalThis).__result = { error: String(/** @type {any} */ (e).stack ?? e), errors };
    say(`Failed: ${/** @type {any} */ (e).stack ?? e}\n${errors.join('\n')}`);
  }
}
