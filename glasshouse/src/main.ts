import {
  CanvasTexture, Color, DepthTexture, DirectionalLight, Fog, HalfFloatType, HemisphereLight,
  InstancedMesh, LinearMipmapLinearFilter, NearestFilter, NoColorSpace, PerspectiveCamera,
  Raycaster, Scene, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import '../../shared/flashguard-three.js';
import { bloomPass, bokehPass } from '../../shared/three-post.js';
import { initPage, pageReady, onQuality, pixelRatio, stage, type SettingRow } from '../../shared/stim.js';
import { moduleRows, readRows } from '../../shared/devrows.js';
import { intro } from '../../shared/intro.js';
import { town } from './town.ts';

const host = document.querySelector<HTMLElement>('#stage')!;
stage('libs');
void intro({ ready: pageReady() });
stage('build');

function start() {
  const renderer = new WebGLRenderer();
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const scene = new Scene();
  scene.background = new Color(0x52638c);
  scene.fog = new Fog(0x60739f, 305, 535);
  const moon = new DirectionalLight(0xffccbf, 1.08);
  moon.position.set(-1, 1, -.8);
  scene.add(moon, new HemisphereLight(0xb7ccff, 0x826084, 1.25));
  const ranges = town(scene);
  const camera = new PerspectiveCamera(25, 1, 5, 900);
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  const pipeline = new EffectComposer(renderer, target);
  // The lens reads depth while writing to the other target.
  pipeline.readBuffer.depthTexture = new DepthTexture(1, 1);
  pipeline.writeBuffer.depthTexture = new DepthTexture(1, 1);
  const lens = bokehPass({ DepthTexture, HalfFloatType, ShaderMaterial, Vector2, WebGLRenderTarget,
    LinearMipmapLinearFilter, NearestFilter }, { Pass, FullScreenQuad }, camera);
  const glow = { strength: .6, threshold: .32 };
  const focus = { focus: 310, blades: 0 };
  const bloom = bloomPass({ CanvasTexture, NoColorSpace, Vector2 }, UnrealBloomPass,
    { ...glow, radius: .72, renderer, knee: .5, dirt: 0 });
  for (const pass of [new RenderPass(scene, camera), lens, bloom, new OutputPass()]) pipeline.addPass(pass);

  let angle = .49, elevation = .53, aperture = .026;
  let frame = 0;
  function draw() {
    frame = 0;
    camera.position.set(Math.sin(angle) * Math.cos(elevation), Math.sin(elevation),
      Math.cos(angle) * Math.cos(elevation)).multiplyScalar(310);
    camera.lookAt(0, 0, 0);
    lens.set(focus.focus, aperture);
    lens.look(focus.blades, 1);
    lens.enabled = aperture > 0;
    Object.assign(bloom, glow);
    pipeline.render();
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const toggle = (i: number) => {
    const house = ranges[i];
    if (!house) return;
    house.set(!house.on);
    wake();
  };
  const ui = initPage({ id: 'glasshouse', silent: true, bar: {
    actions: [{ verb: 'lights', label: 'Lights', key: 'L', onPress: () => {
      const on = !ranges.some(r => r.on);
      for (const r of ranges) r.set(on);
      wake();
    } }],
    slider: { label: 'Miniature', min: 0, max: .06, step: .001, value: aperture,
      onInput: (v: number) => { aperture = v; wake(); } },
    help: [['Click', 'Switch a greenhouse'], ['Drag', 'Turn the view'], ['1–5', 'Switch one section'], ['L', 'Switch all lights']],
    quality: true,
    reset: () => {
      ranges.forEach(r => r.set(r.initial));
      angle = .49;
      elevation = .53;
      ui.slider?.set(.026, true);
      wake();
    },
    dev: [
      ...moduleRows('glow', glow, wake, { only: ['strength', 'threshold'] }),
      ...moduleRows('bokeh', focus, wake, { only: ['focus', 'blades'], range: { focus: [220, 430, 1] } }),
    ] as SettingRow[],
  } });
  readRows(ui, 'glow', glow);
  readRows(ui, 'bokeh', focus);
  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = Math.min(50, Math.max(25, 34 / camera.aspect));
    camera.updateProjectionMatrix();
    const ratio = pixelRatio(w, h);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    pipeline.setPixelRatio(ratio);
    pipeline.setSize(w, h);
  }
  const resize = () => { size(); wake(); };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  onQuality(resize);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(frame); frame = 0; });
  canvas.addEventListener('webglcontextrestored', resize);
  const ray = new Raycaster();
  let press: { x: number; y: number; a: number; e: number; moved: boolean } | null = null;
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    host.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    press = { x: e.clientX, y: e.clientY, a: angle, e: elevation, moved: false };
  };
  canvas.onpointermove = e => {
    if (!press || !e.isPrimary) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (!press.moved && Math.hypot(dx, dy) < 5) return;
    press.moved = true;
    angle = press.a - dx * .004;
    elevation = Math.max(.36, Math.min(1.1, press.e + dy * .003));
    wake();
  };
  canvas.onpointercancel = () => { press = null; };
  canvas.onpointerup = e => {
    if (!press || !e.isPrimary) return;
    const tap = !press.moved;
    press = null;
    if (!tap) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2((e.clientX - r.left) * 2 / r.width - 1, 1 - (e.clientY - r.top) * 2 / r.height), camera);
    const hit = ray.intersectObjects(ranges.map(h => h.mesh), false)[0];
    if (hit) toggle(ranges.findIndex(h => h.mesh === hit.object));
  };
  host.onkeydown = e => { if (!e.repeat && /^[1-5]$/.test(e.key)) toggle(Number(e.key) - 1); };
  window.addEventListener('pagehide', e => {
    if (e.persisted) return;
    observer.disconnect();
    cancelAnimationFrame(frame);
    scene.traverse(node => {
      if (node instanceof InstancedMesh) {
        node.geometry.dispose();
        node.material.dispose();
        node.dispose();
      }
    });
    pipeline.passes.forEach(pass => pass.dispose());
    pipeline.dispose();
    renderer.dispose();
  });
  size();
  draw();
  canvas.classList.add('on');
}

try { start(); }
catch (error) {
  host.querySelector<HTMLElement>('.fail')!.hidden = false;
  console.error(error);
} finally { stage('first-frame'); }
