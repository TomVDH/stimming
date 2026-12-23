import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { starTexture, streakTexture } from '../ways/void.ts';
import { HOP_Z, HOPS } from '../ways/stair.ts';
import { buildHook } from '../ways/regular.ts';
import { buildFlock } from '../ways/pigeons.ts';
import { GRAVE } from '../ways/grave.ts';
import { buildWorks } from '../ways/clockwork.ts';
import { makeBricks, makeField, makePlanet } from '../ways/anime.ts';
import { col, S } from '../util.ts';
import { makeTray } from '../tray.ts';
import { vars } from '../state.ts';
import { TOP } from '../values.ts';
import { bitCoins, CRUMB_PALE, prongs, spots, stage } from '../main.ts';
import { buildMachine } from '../machine.ts';
import { halt, wake } from '../loop.ts';
import { BAG_Z, CAM, LEVER, LOAF_LEN } from '../layout.ts';
import { writeSparks } from '../fx/sparks.ts';
import { makeLoaf, SLICES, T } from '../loaf.ts';
import { addEyes } from '../fx/eyes.ts';
import { writeCrumbs } from '../fx/crumbs.ts';
import { makeFilm } from '../film.ts';
import { ORDER } from '../breads.ts';
import { BOARD, makeBoard } from '../board.ts';
import { makeBag } from '../bag.ts';
export const target = new THREE.Vector3(-0.42, 0.36, 0.12);

export function build() {
  vars.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  vars.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  vars.renderer.toneMappingExposure = 1.05;
  vars.renderer.shadowMap.enabled = true;
  vars.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(vars.renderer.domElement);
  vars.film = makeFilm(vars.renderer);
  // A flat layer over the picture holds the speed lines and the slash.
  vars.fxCanvas = document.createElement('canvas');
  vars.fxCanvas.className = 'on';
  vars.fxCanvas.style.pointerEvents = 'none';
  vars.renderer.domElement.after(vars.fxCanvas);
  vars.fxCtx = vars.fxCanvas.getContext('2d')!;
  // The title card: words over a freeze frame.
  vars.cardEl = document.createElement('div');
  vars.cardEl.className = 'cutcard';
  vars.cardEl.setAttribute('aria-hidden', 'true');
  vars.cardEl.innerHTML = '<span class="slab"></span><b lang="ja"></b><i></i>';
  vars.fxCanvas.after(vars.cardEl);
  vars.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); halt(); });
  vars.renderer.domElement.addEventListener('webglcontextrestored', () => wake());

  vars.scene = new THREE.Scene();
  const ground = col(0.15, 0.015, 60);
  vars.scene.background = ground;
  vars.scene.fog = new THREE.Fog(ground, 4.5, 9);
  // A plain room gives the steel something to mirror.
  const pm = new THREE.PMREMGenerator(vars.renderer);
  vars.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  vars.scene.environmentIntensity = 0.42;
  pm.dispose();
  vars.camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 30);
  vars.scene.add(vars.camera);
  // The backdrop: a flat colour with streaks, fixed to the camera, far behind the loaf.
  vars.streakMap = streakTexture(); vars.starMap = starTexture();
  vars.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: vars.streakMap, fog: false, depthWrite: false }));
  vars.backdrop.position.z = -9;
  vars.backdrop.visible = false;
  vars.camera.add(vars.backdrop);

  // One warm shop lamp from the upper right, and a dim cool fill.
  const key = vars.keyLight = new THREE.DirectionalLight(col(0.93, 0.07, 75), 3.1);
  key.position.set(1.5, 3.8, 2.9);
  key.target.position.set(-0.4, 0.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 9 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  // The glow a hot loaf throws on the machine. It is dark for other breads.
  vars.heatLamp = new THREE.PointLight(col(0.7, 0.2, 50), 0, 1.6, 2);
  vars.scene.add(vars.heatLamp);
  vars.hemiLight = new THREE.HemisphereLight(col(0.75, 0.04, 250), col(0.3, 0.03, 60), 0.5);
  vars.scene.add(key, key.target, vars.hemiLight);
  // A green glow under the saucer, in the saucer scene.
  vars.ufoGlow = new THREE.PointLight(col(0.8, 0.2, 150), 0, 3, 1.6);
  vars.scene.add(vars.ufoGlow);

  const wood = new THREE.MeshStandardMaterial({ color: col(0.3, 0.035, 62), roughness: 0.7 });
  vars.counter = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), wood);
  vars.counter.rotation.x = -Math.PI / 2;
  vars.counter.receiveShadow = true;
  // The counter lies under the board; the board's top is y = 0, where every prop stands.
  vars.counter.position.y = -BOARD.thick;
  vars.boardMesh = makeBoard();
  vars.scene.add(vars.counter, vars.boardMesh);
  vars.fieldMesh = makeField();
  vars.planetMesh = makePlanet();
  vars.brickMesh = makeBricks();
  vars.scene.add(vars.fieldMesh, vars.planetMesh, vars.brickMesh);
  // A one-pixel white map: a flat sky behind the backdrop.
  vars.flatMap = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  vars.flatMap.needsUpdate = true;

  vars.machine = buildMachine(vars.scene, { col, TOP, SLICES, T, LEVER, BAG_Z });
  ({ bankA: vars.bankA, bankB: vars.bankB, pusher: vars.pusher, lever: vars.lever, knobHit: vars.knobHit } = vars.machine);
  // The spotlights: two soft cones from high up that sweep the machine.
  for (const [x, tone] of [[-1.9, col(0.9, 0.08, 250)], [2.1, col(0.92, 0.1, 80)]] as [number, THREE.Color][]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.6, 4.2, 28, 1, true), new THREE.MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    // The cone's tip is the lamp: it turns about that point.
    cone.geometry.translate(0, -2.1, 0);
    cone.position.set(x, TOP + 3.3, 1.3);
    cone.visible = false;
    vars.scene.add(cone);
    spots.push(cone);
  }
  // The top hat: brim up, as a hat is held for a trick. And the wand.
  vars.hat = new THREE.Group();
  const felt = new THREE.MeshStandardMaterial({ color: col(0.14, 0.01, 280), roughness: 0.55, side: THREE.DoubleSide });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.24, 32, 1, true), felt);
  crown.position.y = 0.12;
  const hatBase = new THREE.Mesh(new THREE.CircleGeometry(0.135, 32), felt);
  hatBase.rotation.x = -Math.PI / 2; hatBase.position.y = 0.004;
  const brim = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.25, 40), felt);
  brim.rotation.x = -Math.PI / 2; brim.position.y = 0.24;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.153, 0.15, 0.045, 32, 1, true), new THREE.MeshStandardMaterial({ color: col(0.5, 0.19, 27), roughness: 0.5 }));
  band.position.y = 0.2;
  for (const part of [crown, hatBase, brim, band]) { part.castShadow = part.receiveShadow = true; vars.hat.add(part); }
  vars.hat.position.set(GRAVE.x, 0, GRAVE.z);
  vars.hat.visible = false;
  vars.wandMesh = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 10), new THREE.MeshStandardMaterial({ color: col(0.12, 0.01, 280), roughness: 0.4 }));
  vars.wandMesh.add(stick);
  for (const end of [-1, 1]) {
    const tipMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), new THREE.MeshStandardMaterial({ color: col(0.97, 0.01, 90), roughness: 0.4 }));
    tipMesh.position.y = end * 0.195;
    vars.wandMesh.add(tipMesh);
  }
  vars.wandMesh.visible = false;
  vars.scene.add(vars.hat, vars.wandMesh);
  // The grave: a mound of dark earth and a plain headstone.
  vars.graveSet = new THREE.Group();
  const soilMat = new THREE.MeshStandardMaterial({ color: col(0.4, 0.05, 60), roughness: 1 });
  const stone = new THREE.MeshStandardMaterial({ color: col(0.78, 0.01, 250), roughness: 0.85 });
  const moundMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), soilMat);
  moundMesh.scale.set(0.34, 0.085, 0.42);
  moundMesh.position.set(GRAVE.x, 0, GRAVE.z);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.24, 0.06, 2, 0.012), stone);
  slab.position.set(GRAVE.x, 0.12, GRAVE.z - 0.46);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24, 1, false, 0, Math.PI), stone);
  arch.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  arch.position.set(GRAVE.x, 0.24, GRAVE.z - 0.46);
  for (const part of [moundMesh, slab, arch]) { part.castShadow = part.receiveShadow = true; vars.graveSet.add(part); }
  vars.graveSet.visible = false;
  vars.scene.add(vars.graveSet);
  // The claw: a cable, a hub and three bent prongs.
  vars.claw = new THREE.Group();
  const clawSteel = new THREE.MeshStandardMaterial({ color: col(0.8, 0.008, 250), roughness: 0.25, metalness: 0.95 });
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 6, 8), new THREE.MeshStandardMaterial({ color: col(0.2, 0.01, 260), roughness: 0.6 }));
  cable.position.y = 3.06;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.1, 20), new THREE.MeshStandardMaterial({ color: col(0.5, 0.19, 27), roughness: 0.3 }));
  vars.claw.add(cable, hub);
  for (let i = 0; i < 3; i++) {
    // Each prong hinges at the hub: an arm out and down, then a tip that hooks in.
    const turn = new THREE.Group(), hinge = new THREE.Group();
    turn.rotation.y = i / 3 * Math.PI * 2 + 0.52;
    hinge.position.set(0.06, -0.04, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.03), clawSteel);
    arm.position.set(0.075, -0.1, 0); arm.rotation.z = 0.62;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.17, 0.03), clawSteel);
    tip.position.set(0.118, -0.28, 0); tip.rotation.z = -0.5;
    arm.castShadow = tip.castShadow = true;
    hinge.add(arm, tip);
    turn.add(hinge);
    vars.claw.add(turn);
    prongs.push(hinge);
  }
  vars.claw.visible = false;
  vars.scene.add(vars.claw);
  // The 8-bit set: four brick blocks in a stair, and a coin over each gap.
  vars.bitSet = new THREE.Group();
  const brick = new THREE.MeshStandardMaterial({ color: col(0.56, 0.16, 45), roughness: 0.9 }), capMat = new THREE.MeshStandardMaterial({ color: col(0.72, 0.17, 140), roughness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: col(0.86, 0.17, 95), emissive: col(0.8, 0.17, 90), emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.6 });
  HOPS.slice(0, 4).forEach(([x, y]) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.34), brick);
    block.position.set(x, y - 0.08, HOP_Z);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.34), capMat);
    cap.position.set(x, y - 0.014, HOP_Z);
    block.castShadow = cap.castShadow = true;
    vars.bitSet.add(block, cap);
  });
  for (let i = 0; i < 4; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.018, 16), gold);
    coin.rotation.x = Math.PI / 2;
    coin.position.set((HOPS[i][0] + HOPS[i + 1][0]) / 2, Math.max(HOPS[i][1], HOPS[i + 1][1]) + 0.55, HOP_Z);
    vars.bitSet.add(coin);
    bitCoins.push(coin);
  }
  vars.bitSet.visible = false;
  vars.scene.add(vars.bitSet);
  // The saucer: a chrome disc with a green dome, a ring of lamps and a tractor beam.
  vars.ufo = new THREE.Group();
  const chrome = new THREE.MeshStandardMaterial({ color: col(0.82, 0.01, 250), roughness: 0.18, metalness: 1 });
  const hull = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.07], [0.2, -0.065], [0.42, -0.02], [0.46, 0.005], [0.4, 0.03], [0.2, 0.07], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 40), chrome);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col(0.8, 0.16, 150), emissive: col(0.7, 0.2, 150), emissiveIntensity: 0.7, roughness: 0.1, transparent: true, opacity: 0.85 }));
  dome.position.y = 0.06;
  vars.ufo.add(hull, dome);
  const lampGeo = new THREE.SphereGeometry(0.022, 10, 8);
  for (let i = 0; i < 9; i++) {
    const lamp = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: i % 3 ? 0xfff2a8 : 0xff6a4a }));
    lamp.position.set(Math.cos(i / 9 * Math.PI * 2) * 0.4, -0.012, Math.sin(i / 9 * Math.PI * 2) * 0.4);
    vars.ufo.add(lamp);
  }
  // The beam: a soft cone of light under the hull. It hangs from the saucer and does not turn with it.
  vars.beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 1, 32, 1, true), new THREE.MeshBasicMaterial({ color: col(0.88, 0.16, 150), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  vars.beamMesh.visible = false;
  vars.ufo.visible = false;
  vars.scene.add(vars.ufo, vars.beamMesh);
  buildFlock();
  buildWorks();
  buildHook();
  // The 8-bit coin: a gold disc, flat shaded.
  vars.coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 12), new THREE.MeshStandardMaterial({ color: col(0.84, 0.17, 88), emissive: col(0.6, 0.15, 80), emissiveIntensity: 0.5, flatShading: true }));
  // It stands on edge and spins about the upright axis.
  vars.coinMesh.rotation.order = 'YXZ';
  vars.coinMesh.rotation.x = Math.PI / 2;
  vars.coinMesh.visible = false;
  vars.scene.add(vars.coinMesh);
  vars.scanMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.32), new THREE.MeshBasicMaterial({ color: col(0.88, 0.22, 150), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  vars.scanMesh.rotation.y = Math.PI / 2;
  vars.scanMesh.visible = false;
  vars.scene.add(vars.scanMesh);
  // The tumbleweed: a ball of dry twigs, for the western standoff.
  vars.weed = new THREE.Group();
  const twig = new THREE.LineBasicMaterial({ color: col(0.5, 0.08, 70) });
  for (const [r, turn] of [[0.075, 0], [0.06, 0.7], [0.045, 1.9]]) {
    const ball = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(r, 1)), twig);
    ball.rotation.set(turn, turn * 1.7, 0);
    vars.weed.add(ball);
  }
  vars.weed.visible = false;
  vars.scene.add(vars.weed);
  // The crumb tray: the drawer in the front of the cabinet.
  vars.tray = makeTray({ col, y: vars.machine.drawerY, steel: vars.machine.steel, bright: vars.machine.bright });
  vars.machine.group.add(vars.tray.group);
  vars.scene.add(vars.tray.spill);

  vars.loaves = { tin: makeLoaf('tin'), rye: makeLoaf('rye'), baguette: makeLoaf('baguette'), lava: makeLoaf('lava'), eye: makeLoaf('eye'), party: makeLoaf('party'), ice: makeLoaf('ice'), jelly: makeLoaf('jelly'), balloon: makeLoaf('balloon'), ghost: makeLoaf('ghost'), gold: makeLoaf('gold'), clock: makeLoaf('clock'), moss: makeLoaf('moss'), sponge: makeLoaf('sponge'), magnet: makeLoaf('magnet'), baek: makeLoaf('baek') };
  addEyes(vars.loaves.eye);
  for (const id of ORDER) { vars.loaves[id].group.visible = false; vars.scene.add(vars.loaves[id].group); }
  vars.loaf = vars.loaves[ORDER[vars.breadAt]];
  // Sparks: small bright chips that fly when a hard loaf jams the blades.
  const SN = 90;
  const sm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: col(0.82, 0.19, 62), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), SN);
  sm.frustumCulled = false;
  vars.sparks = { im: sm, n: SN, head: 0, live: 0, p: new Float32Array(SN * 3), v: new Float32Array(SN * 3), life: new Float32Array(SN) };
  vars.scene.add(sm);
  writeSparks();

  vars.bagKit = makeBag(col);
  vars.bag = vars.bagKit.group; vars.clip = vars.bagKit.clip;
  vars.scene.add(vars.bag);

  // Crumbs: one instanced mesh of small chips.
  const N = 180;
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), N);
  im.castShadow = true;
  im.frustumCulled = false;
  vars.crumbs = { im, n: N, head: 0, air: 0, sweep: 1, p: new Float32Array(N * 3), v: new Float32Array(N * 3), s: new Float32Array(N), on: new Uint8Array(N), spin: new Float32Array(N) };
  for (let i = 0; i < N; i++) im.setColorAt(i, CRUMB_PALE);
  vars.scene.add(im);
  writeCrumbs();
}
// The mouth folds shut as the bag closes.
export function shapeBag() { vars.bagKit.shape(S.pinch, S.lead, LOAF_LEN); }
