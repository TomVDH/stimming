/* ---------- start: WebGL setup in idle slices ---------- */
import { type RoomEnvironment as RoomEnvironmentT } from 'three/addons/environments/RoomEnvironment.js';
import { stage as loadStage, idle } from '../../shared/stim.js';
import { game } from './state.ts';
import { shavingGeometry } from './shavings.ts';
import { bladeGeometry, CLEAR_MIN, fit, fitRenderer, FOV, matMaterials, SW } from './scene.ts';
import { BD, BT, BW } from './pieces.ts';
import { makeStage, resetBar } from './newbar.ts';
import { nowS, panel, reduce, ui } from './main.ts';
import { wake } from './loop.ts';
export function failed() {
  (panel.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls?.();
}
export async function start() {
  let RoomEnvironment: typeof RoomEnvironmentT;
  try {
    game.THREE = await import('three');
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
  } catch (err) {
    console.error(err);
    return failed();
  }
  loadStage('build');
  try {
    game.renderer = new game.THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    return failed();
  }
  game.renderer.setClearColor(0x000000, 0);
  game.renderer.toneMapping = game.THREE.NeutralToneMapping;
  const canvas = game.renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  game.scene = new game.THREE.Scene();
  game.camera = new game.THREE.PerspectiveCamera(FOV, 16 / 9, 1, 500);
  game.ray = new game.THREE.Raycaster();
  game.ndc = new game.THREE.Vector2();
  game.vtmp = new game.THREE.Vector3();
  game.tgt = new game.THREE.Vector3(0, 2.4, 0.6);
  await idle();

  // Soft studio light for the wax and the steel.
  const pm = new game.THREE.PMREMGenerator(game.renderer);
  game.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  game.scene.environmentIntensity = 0.55;
  // The key light comes from the left, grazing the front face.
  const key = new game.THREE.DirectionalLight(0xfff3e6, 2.5);
  key.position.set(-26, 40, 8);
  game.scene.add(key, key.target);
  // The mat is a square slab; the cut grid covers its top only.
  const { top, edge } = matMaterials();
  const boardMesh = new game.THREE.Mesh(new game.THREE.BoxGeometry(BW, BT, BD), [edge, edge, top, edge, edge, edge]);
  boardMesh.position.y = -BT / 2;
  game.scene.add(boardMesh);
  game.blade = new game.THREE.Mesh(bladeGeometry(), new game.THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.2, envMapIntensity: 2.2 }));
  game.blade.matrixAutoUpdate = false;
  game.scene.add(game.blade);
  game.pvMat = new game.THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: game.THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  game.pv = new game.THREE.Mesh(new game.THREE.BufferGeometry(), game.pvMat);
  game.pv.matrixAutoUpdate = false;
  game.pv.renderOrder = 2;
  game.pv.visible = false;
  game.pv.frustumCulled = false;
  game.scene.add(game.pv);
  makeStage();
  await idle();
  resetBar();
  game.stage.position.x = reduce ? 0 : SW;

  panel.prepend(canvas);
  fitRenderer(1.5, (w, h) => {
    fit(w, h);
    if (game.ready) { game.renderer.render(game.scene, game.camera); wake(); }
  }, 1.4e6);
  // Bar v3 mounts after the first fit, and a bar may wrap to more rows.
  ui.onCover(() => {
    const c = ui.cover(), w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h || (Math.max(CLEAR_MIN, c.top) === game.clearTop && Math.max(CLEAR_MIN, c.bottom) === game.clearFoot)) return;
    fit(w, h);
    if (game.ready) { game.renderer.render(game.scene, game.camera); wake(); }
  });
  if (!game.camera.aspect) fit(16, 9);
  await idle();
  // Async compile keeps the shader build off the main thread.
  const probe = new game.THREE.Mesh(shavingGeometry(), game.shaveMat);
  probe.position.y = -60;
  game.scene.add(probe);
  game.blade.matrix.makeTranslation(0, -60, 0);
  game.blade.visible = true;
  try { await game.renderer.compileAsync(game.scene, game.camera); } catch (err) { /* first render compiles instead */ }
  probe.removeFromParent();
  probe.geometry.dispose();
  game.blade.visible = false;
  game.ready = true;
  game.sweep = { t0: nowS(), old: null, mats: [], dur: reduce ? 0.01 : 0.9, inAt: 0 };
  game.renderer.render(game.scene, game.camera);
  requestAnimationFrame(() => { canvas.classList.add('on'); loadStage('first-frame'); });
  wake();
}
