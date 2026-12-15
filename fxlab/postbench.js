// FX lab's Three post card: shared/three-post.js on its own three.js 0.170 canvas.
// The chain is Observatory's: render, depth of field, bloom, grade, ACES output.
// It draws on change only.
import * as THREE from 'three';
import '../shared/flashguard-three.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { bloomPass, bokehPass, dofPass, filmGrade } from '../shared/three-post.js';
import { oklchRgb } from '../shared/stim.js';
import { standardStage } from './stages.js';

// Observatory's grade look; the knobs move vignette and grain.
const LOOK = { tint: [0.0008, 0.0009, 0.0016], vig: 0.6, vigIn: 0.38, grain: 0.075 };
// Lamp rows: z of each pair, in metres down the yard.
const ROWS = [-4, -9, -15, -23, -34, -50];

/**
 * Builds the Three post card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export async function postBench(after) {
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);
  const ok = (L, C, h, k = 1) => new THREE.Color().setRGB(...oklchRgb(L, C, h), THREE.SRGBColorSpace).multiplyScalar(k);

  /* ---------- the yard at night ---------- */
  const scene = new THREE.Scene();
  scene.background = ok(0.14, 0.025, 265);
  scene.fog = new THREE.FogExp2(scene.background.getHex(), 0.022);
  scene.add(new THREE.HemisphereLight(ok(0.4, 0.04, 260), ok(0.2, 0.01, 60), 0.25));
  const concrete = new THREE.MeshStandardMaterial({ color: ok(0.42, 0.006, 80), roughness: 0.92 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: ok(0.3, 0.006, 250), roughness: 0.88 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  // Sodium lamps on steel posts: the bulbs run far past the bloom threshold.
  const steel = new THREE.MeshStandardMaterial({ color: ok(0.3, 0.005, 250), roughness: 0.45, metalness: 0.7 });
  const post = new THREE.CylinderGeometry(0.05, 0.065, 3.2, 10), bulb = new THREE.SphereGeometry(0.09, 16, 10);
  const sodium = new THREE.MeshBasicMaterial({ color: ok(0.86, 0.13, 68, 14) });
  for (const z of ROWS) for (const x of [-2.6, 2.6]) {
    const p = new THREE.Mesh(post, steel);
    p.position.set(x, 1.6, z);
    const b = new THREE.Mesh(bulb, sodium);
    b.position.set(x, 3.2, z);
    const l = new THREE.PointLight(ok(0.86, 0.13, 68), 24, 14, 2);
    l.position.set(x, 3.05, z);
    scene.add(p, b, l);
  }
  // Concrete blocks at four depths, for the depth of field.
  for (const [x, z] of [[-0.9, -2.4], [1.0, -6.5], [-0.6, -13], [1.3, -27]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 1.7), concrete);
    b.position.set(x, 0.425, z);
    scene.add(b);
  }
  // Far city lights on the horizon: small hot points, sodium and white.
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ fog: false }), 90);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 90; i++) {
    const a = (i * 0.618034) % 1, z = -140 - ((i * 37) % 40);
    m.makeTranslation((a - 0.5) * 220, 1 + ((i * 13) % 7) * 0.6, z);
    pts.setMatrixAt(i, m);
    pts.setColorAt(i, i % 3 ? ok(0.84, 0.12, 70, 4 + (i % 5) * 3) : ok(0.95, 0.02, 250, 6 + (i % 4) * 4));
  }
  scene.add(pts);
  // A cold moon, high left: the brightest point, so the lens dirt shows.
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16), new THREE.MeshBasicMaterial({ color: ok(0.96, 0.015, 240, 16), fog: false }));
  moon.position.set(-22, 40, -160);
  scene.add(moon);

  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 400);
  camera.position.set(0, 1.5, 2);
  camera.lookAt(0, 1.6, -20);

  /* ---------- Observatory's chain ---------- */
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(2, 2) }));
  composer.setPixelRatio(1);
  composer.addPass(new RenderPass(scene, camera));
  const renderPass = composer.passes[0];
  const dof = dofPass(THREE, { Pass, FullScreenQuad }, camera);
  composer.addPass(dof);
  const bokeh = bokehPass(THREE, { Pass, FullScreenQuad }, camera);
  composer.addPass(bokeh);
  const bloom = bloomPass(THREE, UnrealBloomPass, { strength: 0.5, radius: 0.5, threshold: 2, renderer });
  composer.addPass(bloom);
  const grade = filmGrade(THREE, ShaderPass, LOOK);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  let shown = false;
  // The Scene pick (stimming-l9aj): Standard swaps in the standard stage, Own keeps the yard.
  let stageScene = null, stageSt = null, currentScene = 1;
  const draw = () => {
    // The grain moves with each drawn frame.
    grade.uniforms.uSeed.value = (grade.uniforms.uSeed.value % 997) + 1;
    composer.render();
  };
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const pr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h)));
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      composer.setSize(Math.round(w * pr), Math.round(h * pr));
      grade.uniforms.uRes.value.set(Math.round(w * pr), Math.round(h * pr));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (shown) draw();
    },
    /** Sets the knob values; a lens blur of 0 turns the depth of field off. */
    set(v) {
      if (v.scene !== currentScene) {
        currentScene = v.scene;
        if (v.scene === 0) {
          if (!stageSt) {
            stageSt = standardStage(THREE, { hour: 0 });
            // The diorama loads after the first frame; the frame draws again with it.
            stageSt.ready.then(() => { if (shown) draw(); });
            stageScene = new THREE.Scene();
            stageScene.add(stageSt.group);
            stageScene.background = stageSt.background;
            stageScene.fog = stageSt.fog;
            stageScene.environment = stageSt.environment;
            stageScene.environmentIntensity = 0.4;
          }
          renderPass.scene = stageScene;
          camera.position.copy(stageSt.eye);
          camera.lookAt(stageSt.target);
          camera.fov = stageSt.fov;
        } else {
          renderPass.scene = scene;
          camera.position.set(0, 1.5, 2);
          camera.lookAt(0, 1.6, -20);
          camera.fov = 45;
        }
        camera.updateProjectionMatrix();
      }
      bloom.strength = v.strength; bloom.radius = v.radius; bloom.threshold = v.threshold;
      bloom.compositeMaterial.uniforms.uDirtK.value = v.dirt;
      grade.uniforms.uVig.value = v.vig;
      grade.uniforms.uGrain.value = v.grain;
      bokeh.enabled = v.aperture > 0 && v.bokeh > 0;
      bokeh.set(v.focus, v.aperture);
      dof.enabled = v.aperture > 0 && !bokeh.enabled;
      dof.set(v.focus, v.aperture);
      renderer.toneMappingExposure = v.exposure;
      if (shown) draw();
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) draw(); },
  };
}
