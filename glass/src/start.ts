/* ---------- start: WebGL setup in idle slices ---------- */
import { type RoomEnvironment as RoomEnvironmentT } from 'three/addons/environments/RoomEnvironment.js';
import { type RoundedBoxGeometry as RoundedBoxGeometryT } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { type EffectComposer as EffectComposerT } from 'three/addons/postprocessing/EffectComposer.js';
import { type RenderPass as RenderPassT } from 'three/addons/postprocessing/RenderPass.js';
import { type UnrealBloomPass as UnrealBloomPassT } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { type OutputPass as OutputPassT } from 'three/addons/postprocessing/OutputPass.js';
import { stage, idle } from '../../shared/stim.js';
import { type Vec3 } from './types.ts';
import { BX, BY, BZ, HOLES } from './tools.ts';
import { game } from './state.ts';
import { changeView } from './render/views.ts';
import { BACK_FS, BACK_VS, BOKEH_FS, CRACK_FS, CRACK_VS, FLASH_FS, FLASH_VS, FLOOR_FS, frameShader, GLASS_FS, HOLE_FS, HOLE_VS, NCELL, PANE_VS, SHARD_VS, WORLD_VS } from './render/shaders.ts';
import { CAPS, CLEAR, flashS, flashU, FOV, seamU, WALLZ } from './render/rendering.ts';
import { applyLook } from './pane.ts';
import { backdrop, BOKEH_VS, goldCanvas, panel, WALL_FS } from './main.ts';
import { draw, stir } from './loop.ts';
import { createExtras } from './crack/impact.ts';
import { T } from './crack/cracks.ts';
import { city, fitRenderer, lin, onSize, renderBack, renderCracks } from './city.ts';
export function failed() {
  (panel.querySelector('.fail') as HTMLElement).hidden = false;
}
export async function start() {
  let RoomEnvironment: typeof RoomEnvironmentT, RoundedBoxGeometry: typeof RoundedBoxGeometryT, EffectComposer: typeof EffectComposerT, RenderPass: typeof RenderPassT, UnrealBloomPass: typeof UnrealBloomPassT, OutputPass: typeof OutputPassT;
  try {
    game.THREE = await import('three');
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
    ({ RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js'));
    [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('../../shared/flashguard-three.js').then(() => import('three/addons/postprocessing/UnrealBloomPass.js')), import('three/addons/postprocessing/OutputPass.js'),
    ]);
  } catch (err) {
    console.error(err);
    return failed();
  }
  stage('build');
  try {
    game.renderer = new game.THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return failed();
  }
  game.renderer.toneMapping = game.THREE.NeutralToneMapping;
  game.renderer.setClearColor(CLEAR);
  const canvas = game.renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  game.scene = new game.THREE.Scene();
  game.camera = new game.THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 100);
  game.ray = new game.THREE.Raycaster();
  game.ndc = new game.THREE.Vector2();
  game.hitV = new game.THREE.Vector3();
  game.tmpV = new game.THREE.Vector3();
  game.dbs = new game.THREE.Vector2();
  game.paneP = new game.THREE.Plane(new game.THREE.Vector3(0, 0, 1), -T / 2);
  game.floorP = new game.THREE.Plane(new game.THREE.Vector3(0, 1, 0), 0);
  await idle();

  // The room lights the frame and mirrors in the glass.
  const room = new RoomEnvironment();
  const pm = new game.THREE.PMREMGenerator(game.renderer);
  game.scene.environment = pm.fromScene(room, 0.04).texture;
  const cubeRT = new game.THREE.WebGLCubeRenderTarget(128, { type: game.THREE.HalfFloatType });
  new game.THREE.CubeCamera(0.1, 100, cubeRT).update(game.renderer, room);
  room.dispose();
  pm.dispose();
  await idle();

  const V3 = (c: Vec3) => new game.THREE.Vector3(...c), town = city();
  // Jewel tones for stained glass, as transmission colours.
  const PAL = [lin(0.7, 0.2, 25), lin(0.64, 0.17, 262), lin(0.78, 0.16, 150), lin(0.88, 0.15, 82), lin(0.66, 0.17, 310), lin(0.96, 0.025, 95)];
  game.wallMat = new game.THREE.ShaderMaterial({
    vertexShader: WORLD_VS, fragmentShader: WALL_FS,
    uniforms: {
      tView:{value:null},uViewSize:{value:new game.THREE.Vector2()},
      uSkyTop: { value: V3(lin(0.12, 0.024, 272)) }, uSkyLow: { value: V3(lin(0.2, 0.035, 292)) }, uHaze: { value: V3(lin(0.5, 0.075, 58, 0.6)) },
      uFar: { value: V3(lin(0.21, 0.03, 285)) }, uMid: { value: V3(lin(0.16, 0.024, 282)) }, uNear: { value: V3(lin(0.115, 0.016, 278)) },
      uWinA: { value: V3(lin(0.84, 0.09, 75, 0.32)) }, uWinB: { value: V3(lin(0.86, 0.04, 222, 0.26)) }, uWinC: { value: V3(lin(0.9, 0.02, 100, 0.3)) },
      uFarR: { value: town.far }, uMidR: { value: town.mid }, uNearR: { value: town.near },
    },
  });
  game.wall = new game.THREE.Mesh(new game.THREE.PlaneGeometry(400, 200), game.wallMat);
  game.wall.position.z = WALLZ;
  game.floorMat = new game.THREE.ShaderMaterial({
    vertexShader: WORLD_VS, fragmentShader: FLOOR_FS,
    uniforms: {
      uBase: { value: V3(lin(0.15, 0.012, 280)) }, uPool: { value: V3(lin(0.27, 0.02, 285)) }, uSpill: { value: V3(lin(0.36, 0.08, 40, 0.8)) },
      uPoolC: { value: new game.THREE.Vector2() }, uPoolR: { value: 1 }, uWallZ: { value: WALLZ },
    },
  });
  game.floor = new game.THREE.Mesh(new game.THREE.PlaneGeometry(400, 400), game.floorMat);
  game.floor.rotation.x = -Math.PI / 2;
  game.floor.position.z = WALLZ + 200;
  // The city's lights: one instanced quad per light.
  const quad = new game.THREE.PlaneGeometry(2, 2), bg = new game.THREE.InstancedBufferGeometry();
  bg.setIndex(quad.index);
  bg.setAttribute('position', quad.getAttribute('position'));
  bg.setAttribute('aA', new game.THREE.InstancedBufferAttribute(new Float32Array(town.A), 4));
  bg.setAttribute('aB', new game.THREE.InstancedBufferAttribute(new Float32Array(town.B), 4));
  bg.setAttribute('aTw', new game.THREE.InstancedBufferAttribute(new Float32Array(town.TW), 1));
  bg.instanceCount = town.TW.length;
  game.bokehMat = new game.THREE.ShaderMaterial({
    vertexShader: BOKEH_VS, fragmentShader: BOKEH_FS, uniforms: { uT: { value: 0 } },
    transparent: true, depthWrite: false, blending: game.THREE.AdditiveBlending,
  });
  game.bokeh = new game.THREE.Mesh(bg, game.bokehMat);
  game.bokeh.frustumCulled = false;
  game.frameMat = new game.THREE.MeshPhysicalMaterial({ roughness: 0.46, clearcoat: 0.4, clearcoatRoughness: 0.32, envMapIntensity: 0.8 });
  game.beadMat = new game.THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.7 });
  frameShader(game.frameMat, seamU);
  frameShader(game.beadMat, seamU);
  game.frameG = new game.THREE.Group();
  // A key light from the upper left; the city glow rims the frame from behind.
  const key = new game.THREE.DirectionalLight(new game.THREE.Color(...lin(0.97, 0.02, 85)), 1.7);
  key.position.set(-0.45, 0.75, 0.5);
  const back = new game.THREE.DirectionalLight(new game.THREE.Color(...lin(0.8, 0.09, 60)), 0.9);
  back.position.set(0.25, 0.35, -1);
  game.scene.add(game.wall, game.floor, game.bokeh, game.frameG, key, back);

  game.backRT = new game.THREE.WebGLRenderTarget(1, 1, { type: game.THREE.HalfFloatType });
  // The screen shows the backdrop target on one quad behind the glass.
  game.bgMat = new game.THREE.ShaderMaterial({
    vertexShader: BACK_VS, fragmentShader: BACK_FS, depthTest: false, depthWrite: false,
    uniforms: { tBack: { value: game.backRT.texture }, uRes: { value: new game.THREE.Vector2(1, 1) } },
  });
  game.bgQuad = new game.THREE.Mesh(quad, game.bgMat);
  game.bgQuad.frustumCulled = false;
  game.bgQuad.renderOrder = -1;
  game.scene.add(game.bgQuad);
  game.crackRT = new game.THREE.WebGLRenderTarget(256, 144, { depthBuffer: false });
  flashU.value = new game.THREE.Vector4(0, 0, 0, 0);
  flashS.value = new game.THREE.Vector2(0.02, 0);
  game.goldMap = new game.THREE.CanvasTexture(goldCanvas);
  createExtras();
  const glassU = () => ({
    uFinish:{value:0},uStretch:{value:0},tGold:{value:game.goldMap},uWave:{value:new game.THREE.Vector3(0,0,9)},
    tBack: { value: game.backRT.texture }, tCrack: { value: game.crackRT.texture }, tEnv: { value: cubeRT.texture },
    uRes: { value: new game.THREE.Vector2(1, 1) }, uTexel: { value: new game.THREE.Vector2(1 / 256, 1 / 144) }, uPane: { value: new game.THREE.Vector2(game.PW, game.PH) },
    uRefr: { value: 0.25 }, uOpacity: { value: 1 }, uCrackK: { value: 1 }, uEdge: { value: 1 }, uEnvI: { value: 0.4 },
    uWallZ: { value: WALLZ }, uLine: { value: 1 }, uDisp: { value: 0.18 }, uBend: { value: 0.7 },
    uAbs: { value: new game.THREE.Vector3(0.07, 0.016, 0.05) }, uQuench: { value: 0 }, uReed: { value: 0 }, uDich: { value: 0 }, uArmor: { value: 0 },
    uStain: { value: 0 }, uRice: { value: 0 }, uCells: { value: Array.from({ length: NCELL }, () => new game.THREE.Vector3(99, 99, 0)) }, uPal: { value: PAL.map(c => V3(c)) },
    uFlash: flashU, uFlashS: flashS, uFlashC: { value: V3(lin(0.96, 0.035, 80, 1)) },
    uBoxA: { value: new game.THREE.Vector4() }, uBoxB: { value: new game.THREE.Vector4() }, uKey: { value: V3(lin(0.97, 0.025, 80, 0.6)) },
  });
  game.paneMat = new game.THREE.ShaderMaterial({ vertexShader: PANE_VS, fragmentShader: GLASS_FS, transparent: true, uniforms: {
    ...glassU(), uFlex: { value: new game.THREE.Vector4(0, 0, 0, 1) }, uSag: { value: 0 },
    uDent: { value: Array.from({ length: 8 }, () => new game.THREE.Vector4(0, 0, 0, 1)) },
  } });
  game.pane = new game.THREE.Mesh(new game.THREE.BufferGeometry(), game.paneMat);
  game.xfTex = new game.THREE.DataTexture(new Float32Array(CAPS * 3 * 8), CAPS * 3 * 2, 1, game.THREE.RGBAFormat, game.THREE.FloatType);
  game.xfTex.needsUpdate = true;
  game.shardMat = new game.THREE.ShaderMaterial({ vertexShader: SHARD_VS, fragmentShader: GLASS_FS, transparent: true, uniforms: { ...glassU(), tXf: { value: game.xfTex } } });
  game.shardMat.uniforms.uRefr.value = 0.07;
  game.shardMat.uniforms.uEdge.value = 0;
  game.shardMat.uniforms.uLine.value = 0.6;
  game.shardMat.uniforms.uDisp.value = 0.12;
  game.shardMat.uniforms.uBend.value = 0.25;
  // One stand-in triangle lets the shard shader compile up front.
  const stand = new game.THREE.BufferGeometry();
  stand.setAttribute('position', new game.THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0], 3));
  stand.setAttribute('normal', new game.THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  stand.setAttribute('aPuv', new game.THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  stand.setAttribute('aSid', new game.THREE.Float32BufferAttribute([0, 0, 0], 1));
  stand.setAttribute('aSide', new game.THREE.Float32BufferAttribute([0, 0, 0], 1));
  game.shardMesh = new game.THREE.Mesh(stand, game.shardMat);
  game.shardMesh.frustumCulled = game.pane.frustumCulled = false;
  // The keyboard aim ring keeps the dark-theme focus colour.
  game.mark = new game.THREE.Mesh(new game.THREE.RingGeometry(0.028, 0.038, 40), new game.THREE.MeshBasicMaterial({ color: 0x40e2f3, toneMapped: false, depthTest: false, transparent: true }));
  game.mark.renderOrder = 2;
  game.mark.visible = false;
  game.scene.add(game.pane, game.shardMesh, game.mark);
  game.crackScene = new game.THREE.Scene();
  game.crackCam = new game.THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  game.crackMat = new game.THREE.ShaderMaterial({
    vertexShader: CRACK_VS, fragmentShader: CRACK_FS, uniforms: { uTime: { value: 0 } },
    depthTest: false, depthWrite: false,
    blending: game.THREE.CustomBlending, blendEquation: game.THREE.MaxEquation, blendSrc: game.THREE.OneFactor, blendDst: game.THREE.OneFactor,
  });
  game.crackMesh = new game.THREE.Mesh(new game.THREE.BufferGeometry(), game.crackMat);
  game.crackMesh.frustumCulled = false;
  const hg = new game.THREE.InstancedBufferGeometry();
  hg.setIndex(quad.index);
  hg.setAttribute('position', quad.getAttribute('position'));
  hg.setAttribute('aHole', new game.THREE.InstancedBufferAttribute(new Float32Array(HOLES * 4), 4).setUsage(game.THREE.DynamicDrawUsage));
  hg.instanceCount = 0;
  game.holeMesh = new game.THREE.Mesh(hg, new game.THREE.ShaderMaterial({
    vertexShader: HOLE_VS, fragmentShader: HOLE_FS, uniforms: { uTime: game.crackMat.uniforms.uTime },
    depthTest: false, depthWrite: false,
    blending: game.THREE.CustomBlending, blendEquation: game.THREE.MaxEquation, blendSrc: game.THREE.OneFactor, blendDst: game.THREE.OneFactor,
  }));
  game.holeMesh.frustumCulled = false;
  game.crackScene.add(game.crackMesh, game.holeMesh);
  // A plain clay brick with mottled colour.
  const brickMat = new game.THREE.MeshStandardMaterial({ color: new game.THREE.Color(...lin(0.44, 0.08, 36)), roughness: 0.92 });
  brickMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <color_fragment>', `#include <color_fragment>
  vec3 c = floor(vLoc * 140.0);
  diffuseColor.rgb *= 0.8 + 0.3 * fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);`);
  };
  game.brickMesh = new game.THREE.Mesh(new RoundedBoxGeometry(BX, BY, BZ, 2, 0.008), brickMat);
  game.brickMesh.visible = false;
  // The flash sits between the eye and the pane and lights the frame.
  const add = { transparent: true, depthTest: false, depthWrite: false, blending: game.THREE.AdditiveBlending };
  const plane = new game.THREE.PlaneGeometry(1, 1);
  game.flashCore = new game.THREE.Mesh(plane, new game.THREE.ShaderMaterial({
    vertexShader: FLASH_VS, fragmentShader: FLASH_FS, ...add,
    uniforms: { uSeed: { value: 0 }, uK: { value: 1 }, uCore: { value: new game.THREE.Color(...lin(0.99, 0.06, 100, 4)) }, uRay: { value: new game.THREE.Color(...lin(0.9, 0.15, 90, 3)) } },
  }));
  game.flashMesh = new game.THREE.Group();
  game.flashMesh.add(game.flashCore);
  game.flashMesh.children.forEach(m => { m.renderOrder = 3; m.frustumCulled = false; });
  game.flashMesh.visible = false;
  game.flashLight = new game.THREE.PointLight(new game.THREE.Color(...lin(0.96, 0.03, 80)), 0, 0, 2);
  game.scene.add(game.brickMesh, game.flashMesh, game.flashLight);

  panel.prepend(canvas);
  // The backdrop draws only into its target.
  game.wall.visible = game.floor.visible = game.bokeh.visible = false;
  // The scene renders linear, then bloom, then tone mapping on output.
  // Only highlights above the threshold bloom: speculars, the flash, lit cracks.
  game.composer = new EffectComposer(game.renderer, new game.THREE.WebGLRenderTarget(1, 1, { type: game.THREE.HalfFloatType, samples: 4 }));
  game.composer.addPass(new RenderPass(game.scene, game.camera));
  game.bloom = new UnrealBloomPass(new game.THREE.Vector2(1, 1), 0.6, 0.42, 0.72);
  game.composer.addPass(game.bloom);
  game.composer.addPass(new OutputPass());
  fitRenderer(game.renderer, panel, 2, onSize, 4.2e6);
  // A panel with no size yet still gets a frame.
  if (!game.built) onSize(16, 9);
  await idle();
  game.shardMesh.visible = game.brickMesh.visible = game.flashMesh.visible = game.mark.visible = true;
  // Async compile keeps the shader builds off the main thread.
  // Each scene compiles for its own target, so the first tap compiles nothing.
  game.renderer.setRenderTarget(game.composer.readBuffer);
  const warm = game.renderer.compileAsync(game.scene, game.camera);
  game.renderer.setRenderTarget(game.crackRT);
  const warmCracks = game.renderer.compileAsync(game.crackScene, game.crackCam);
  game.renderer.setRenderTarget(null);
  await Promise.all([warm, warmCracks]);
  // One hidden draw takes each program's first-use cost before the canvas shows.
  renderBack();
  game.composer.render();
  renderCracks();
  game.shardMesh.visible = game.brickMesh.visible = game.flashMesh.visible = game.mark.visible = false;
  applyLook();
  renderCracks();
  game.ready = true;
  if (backdrop!=='city') changeView();
  draw();
  stir();
  requestAnimationFrame(() => { canvas.classList.add('on'); stage('first-frame'); });
}
