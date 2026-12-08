// FX lab's Probe camera card: shared/probecam-tsl.js on its own WebGPU canvas.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// The scene is a planet with a moon and stars: the camera reads the frame, the band reads the globes.
import { probeLook, probeUniforms, probeBand, bandUniforms } from '../shared/probecam.js';
import { makeProbeCam, makeBand } from '../shared/probecam-tsl.js';
import { oklchRgb } from '../shared/stim.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// One turn of the planet in 60 s; the moon's orbit in 24 s.
const SPIN = 60, ORBIT = 24;

/**
 * Builds the Probe camera card on a new canvas, placed after the bench canvas.
 * Resolves to null when the browser has no WebGPU.
 * @param {HTMLElement} after
 * @param {(r: { drawn: number }) => void} [onRead] Called twice a second while it plays.
 */
export async function probeBench(after, onRead) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js')]);
  const renderer = new THREE.WebGPURenderer();
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);
  const ok = (L, C, h) => new THREE.Color().setRGB(...oklchRgb(L, C, h), THREE.SRGBColorSpace);
  const { Fn, uniform, uv, vec3, vec4, float, mix, smoothstep, step, normalLocal, mx_noise_float, pass, renderOutput } = TSL;
  // A colour node from OKLCH.
  const tc = (L, C, h) => TSL.color(ok(L, C, h));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);
  // The planet: ocean, land and cloud from noise on the sphere, so a band can part cloud from sea.
  const spin = uniform(0);
  const planetMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0 });
  const surface = Fn(() => {
    const p = normalLocal;
    const land = smoothstep(-0.04, 0.04, mx_noise_float(p.mul(2.1)).add(mx_noise_float(p.mul(5.3)).mul(0.35)));
    const ice = smoothstep(0.78, 0.86, p.y.abs());
    const sea = mix(tc(0.36, 0.09, 250), tc(0.44, 0.09, 230), mx_noise_float(p.mul(6)).mul(0.5).add(0.5));
    const ground = mix(tc(0.55, 0.09, 130), tc(0.66, 0.08, 75), smoothstep(-0.3, 0.4, mx_noise_float(p.mul(7))));
    const base = mix(mix(sea, ground, land), vec3(0.85), ice);
    // Cloud drifts against the ground's turn.
    const q = vec3(p.x.mul(spin.mul(0.3).cos()).sub(p.z.mul(spin.mul(0.3).sin())), p.y, p.z);
    const cloud = smoothstep(0.25, 0.6, mx_noise_float(q.mul(vec3(3, 7, 3))).add(mx_noise_float(q.mul(14)).mul(0.35)));
    return mix(base, vec3(0.92), cloud.mul(0.8));
  });
  planetMat.colorNode = surface();
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), planetMat);
  planet.rotation.z = 0.41;
  scene.add(planet);
  // A grey, cratered moon off to one side: its limb shows a second disc to the band.
  const moonMat = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  moonMat.colorNode = Fn(() => {
    const p = normalLocal;
    const n = mx_noise_float(p.mul(3)).mul(0.5).add(mx_noise_float(p.mul(11)).mul(0.25));
    return vec3(float(0.42).add(n.mul(0.25)));
  })();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.27, 64, 48), moonMat);
  scene.add(moon);
  // Stars far off; they write no depth, so the band's disc mask skips them.
  const starPos = new Float32Array(1800 * 3);
  for (let i = 0, s = 7; i < 1800; i++) {
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const z = r() * 2 - 1, a = r() * Math.PI * 2, k = Math.sqrt(1 - z * z);
    starPos.set([Math.cos(a) * k * 80, Math.sin(a) * k * 80, z * 80], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1, sizeAttenuation: false, depthWrite: false })));
  const sun = new THREE.DirectionalLight(0xfff4e6, 3.2);
  sun.position.set(-4, 1.2, 2.2);
  scene.add(sun, new THREE.AmbientLight(0x404a60, 0.04));
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 200);
  camera.position.set(0, 0.3, 7.5);
  camera.lookAt(0.55, 0.1, 0);

  // The finished frame in display colour, through the band; the camera reads it.
  const scenePass = pass(scene, camera);
  const depth = scenePass.getTextureNode('depth');
  const band = makeBand(TSL, THREE);
  const cut = uniform(0), clean = uniform(0);
  const out = Fn(() => {
    const u = uv();
    const c = renderOutput(scenePass.getTextureNode().sample(u)).rgb;
    // A disc band reads the globes from the depth: space is 1.
    const maskAt = d => float(1).sub(step(1, depth.sample(u.add(d)).r));
    const b = band.node(c, maskAt);
    // Left of the split shows the clean frame.
    return vec4(mix(b, c, step(u.x, cut).mul(clean)), 1);
  })();
  const pipe = new THREE.RenderPipeline(renderer, out);
  pipe.outputColorTransform = false;
  // The clean frame alone, drawn over the camera's left side.
  const cleanPipe = new THREE.RenderPipeline(renderer, vec4(renderOutput(scenePass.getTextureNode().sample(uv())).rgb, 1));
  cleanPipe.outputColorTransform = false;
  const cam = makeProbeCam(TSL, THREE, renderer);
  const buf = new THREE.Vector2(), camSize = new THREE.Vector2();

  /** @type {ReturnType<typeof probeUniforms> | null} */
  let look = null;
  let versusClean = false, at = 0.5, simT = 0, raf = 0, playing = false, shown = false, lastNow = 0, drawn = 0, since = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pose = () => {
    planet.rotation.y = simT * Math.PI * 2 / SPIN;
    spin.value = simT * Math.PI * 2 / SPIN;
    const a = simT * Math.PI * 2 / ORBIT;
    moon.position.set(1.85 + Math.cos(a) * 0.25, 0.55 + Math.sin(a) * 0.12, -0.6 + Math.sin(a) * 0.4);
    moon.rotation.y = a;
  };
  // One frame: the camera draws when due; between its frames the held frame shows.
  const draw = (now, force) => {
    pose();
    cut.value = versusClean ? at : 0;
    clean.value = versusClean ? 1 : 0;
    if (!look) { pipe.render(); drawn++; return; }
    renderer.getDrawingBufferSize(buf);
    if (!buf.equals(camSize)) { camSize.copy(buf); cam.setSize(buf.x, buf.y); }
    const t = now / 1000;
    if (!force && !cam.due(t)) cam.present();
    else {
      renderer.setRenderTarget(cam.input);
      pipe.render();
      renderer.setRenderTarget(null);
      cam.render(t, reduced.matches);
      drawn++;
    }
    // The clean frame covers the left of the split.
    if (versusClean && at > 0) {
      // No clear: the camera's frame stays on the right.
      const keep = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, Math.round(at * canvas.clientWidth), canvas.clientHeight);
      cleanPipe.render();
      renderer.setScissorTest(false);
      renderer.autoClear = keep;
    }
  };
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) { lastNow = 0; return; }
    simT += lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 0;
    lastNow = now;
    draw(now, false);
    if (!since) since = now;
    if (now - since >= 500) { onRead?.({ drawn: drawn * 1000 / (now - since) }); drawn = 0; since = now; }
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  document.addEventListener('visibilitychange', kick);
  const still = () => { if (shown && !playing) draw(performance.now(), true); };
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      still();
    },
    /**
     * Sets the camera and the band from the card's values.
     * v.call is the camera id ('off' for none); v.filter is the band id; band rows are keyed 'band.<row>'.
     * @param {Record<string, any>} v
     * @param {boolean} vsClean The clean frame on the left of the split.
     * @param {number} split 0 to 1.
     */
    set(v, vsClean, split) {
      const l = v.call && v.call !== 'off' ? probeLook(v.call) : null;
      const knobs = Object.fromEntries(Object.entries(v).filter(([k, x]) => typeof x === 'number' && !k.startsWith('band.')));
      look = l ? probeUniforms(l, knobs) : null;
      if (look) cam.set(look);
      const b = v.filter && v.filter !== 'off' ? probeBand(v.filter) : null;
      const bk = Object.fromEntries(Object.entries(v).filter(([k]) => k.startsWith('band.')).map(([k, x]) => [k.slice(5), x]));
      band.set(b ? bandUniforms(b, bk) : null);
      versusClean = vsClean;
      at = split;
      still();
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) { lastNow = 0; still(); } kick(); },
    play(on) { playing = on; lastNow = 0; since = 0; drawn = 0; kick(); },
    get playing() { return playing; },
    /** The camera's own frame rate now, or null with no camera. */
    get fps() { return look ? look.fps : null; },
    get lines() { return look ? look.lines : null; },
  };
}
