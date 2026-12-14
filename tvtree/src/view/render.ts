import { DirectionalLight, HalfFloatType, HemisphereLight, Mesh, NeutralToneMapping, PMREMGenerator, PlaneGeometry, Scene, Vector2, WebGLRenderTarget, WebGLRenderer, type Material } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { onQuality, pixelRatio } from '../../../shared/stim.js';
import { PAL, col3 } from '../colour.ts';
import { FINAL_FS, FINAL_VS } from '../shaders/final.ts';
import { state } from '../state.ts';
import { camera, fit } from './camera.ts';
import { atlasCam, atlasMats, drawAtlas } from './atlas.ts';
import { step, wake } from '../loop.ts';
import { drawLoopback } from '../play/loopback.ts';

/* ---------- rendering: renderer, lights, bloom and the last pass ---------- */
export const scene = new Scene();
export let renderer: WebGLRenderer, canvas: HTMLCanvasElement, composer: EffectComposer;
let bloom: UnrealBloomPass, fin: ShaderPass;
export let sized = false;

// The scene renders into a half-float target.
export function initRenderer() {
  try {
    renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return false;
  }
  if (!renderer.capabilities.isWebGL2 || (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float'))) {
    renderer.dispose();
    return false;
  }
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  return true;
}
// A soft room lights the lacquer and the chrome.
export function initEnvironment() {
  const pm = new PMREMGenerator(renderer), room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  room.dispose();
  pm.dispose();
}
// The night light is low; the screens do most of the lighting.
export function initLights() {
  scene.add(new HemisphereLight(col3(PAL.sky), col3(PAL.ground), 0.08));
  const key = new DirectionalLight(col3(PAL.key), 0.12);
  key.position.set(-2.5, 4, 5);
  // The moon sits behind the tree and rims the sets in blue.
  const rim = new DirectionalLight(col3(PAL.rim), 1.3);
  rim.position.set(2.5, 3, -4);
  scene.add(key, rim);
}
export function initPost() {
  const rt = new WebGLRenderTarget(16, 9, { type: HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // A faint bloom lifts only what passes full white: the screens.
  bloom = new UnrealBloomPass(new Vector2(16, 9), 0.32, 0.55, 0.95);
  composer.addPass(bloom);
  fin = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: FINAL_VS, fragmentShader: FINAL_FS });
  composer.addPass(fin);
}
// Async compile keeps the shader builds off the main thread.
// Programs match their targets: offscreen first, then the screen.
export async function compileAll() {
  const quad = new PlaneGeometry(2, 2), pre = (mats: Material[]) => { const s = new Scene(); mats.forEach(m => s.add(new Mesh(quad, m))); return s; };
  renderer.setRenderTarget(composer.readBuffer);
  await renderer.compileAsync(scene, camera);
  await renderer.compileAsync(pre(atlasMats), atlasCam);
  renderer.setRenderTarget(null);
  await renderer.compileAsync(pre([bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]), camera);
  await renderer.compileAsync(pre([fin.material]), camera);
}

// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
export function fitRenderer(renderer: WebGLRenderer, panel: HTMLElement, cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
  const apply = () => {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(pixelRatio(w, h, { maxDpr: cap, budget, low: state.lowDpr }));
    renderer.setSize(w, h, false);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(panel);
  addEventListener('perf-low', apply);
  // A new quality setting clears the slow-frame step and re-fits the renderer.
  onQuality(() => { state.lowDpr = false; state.slow = 0; apply(); });
  apply();
}
export function onSize(w: number, h: number) {
  sized = true;
  fit(w, h);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  if (state.ready) { step(0, performance.now()); draw(); wake(); }
}
// The atlas first, then the scene through bloom and the last pass.
export function draw() {
  drawAtlas();
  drawLoopback();
  composer.render();
}
