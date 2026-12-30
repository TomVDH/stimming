// The Shader bench's Surfaces card: shared/surfaces.js on one sample under a clear sky, three 0.186.1.
// Each surface has the shape that shows it: a wall, a floor, a post, a branch or a tower. It draws on change.
import { forceGL } from '../shared/backend.js';
import { SURFACES_FX } from '../shared/surfaces-fx.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', RAD = Math.PI / 180;
/** Each surface's shape. */
const SHAPE = { concrete: 'wall', pavers: 'floor', metal: 'wall', steel: 'wall', paint: 'wall', siding: 'wall', shakes: 'wall', brick: 'wall', planks: 'wall', pole: 'post', timber: 'post', zinc: 'post', enamel: 'can', roof: 'floor', asphalt: 'floor', gravel: 'floor', turf: 'floor', leaves: 'branch', leafCard: 'spray', leafCrown: 'crown', tower: 'tower' };
/** What the camera looks at, how far back it stands, and its first tilt, in metres and degrees. */
const VIEW = { wall: [1.5, 7, 4], floor: [0, 7.5, 24], post: [1.5, 3.4, 2], can: [0.5, 2.2, 6], branch: [1.5, 3.4, 4], spray: [1.5, 3.4, 4], crown: [1.6, 5, 4], tower: [26, 80, 4] };
/** The colours to try, in linear light. */
const COLOURS = [[0.20, 0.035, 0.028], [0.035, 0.13, 0.14], [0.58, 0.51, 0.38], [0.24, 0.17, 0.11], [0.24, 0.26, 0.28]];

/** @param {HTMLCanvasElement} canvas @param {{ view(v: Record<string, number>): void }} ctx */
export async function make(canvas, ctx) {
  const [THREE, TSL, { makeSurfaces }, { makeSkyBake }, { shingleMaps, leafMap }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/surfaces.js'), import('../shared/atmosphere-tsl.js'), import('../shared/surfaces-outdoor.js'),
  ]);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: ctx.backend === 'webgl2' || forceGL(location.search, navigator.userAgent) });
  await renderer.init();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const { Fn, abs, cameraViewMatrix, float, max, min, mix, normalWorld, normalize, positionWorld, smoothstep, step, transformNormalToView, uniform, uv, vec2, vec3, vec4 } = TSL;
  const S = makeSurfaces(THREE, TSL, renderer), sky = makeSkyBake(THREE, TSL, renderer);
  const colour = uniform(new THREE.Vector3(...COLOURS[0])), sunDir = uniform(new THREE.Vector3(0, 1, 0)), sunC = uniform(new THREE.Vector3());

  /* ---------- the light ---------- */
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 400), sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const dome = (ground, far) => {
    const m = new THREE.NodeMaterial();
    m.side = THREE.BackSide; m.depthWrite = false;
    m.fragmentNode = Fn(() => {
      const d = normalize(positionWorld).toVar(), up = sky.at(normalize(vec3(d.x, max(d.y, 0.005), d.z)));
      return vec4(mix(ground.mul(sunC.mul(max(sunDir.y, 0)).mul(0.3).add(sky.at(vec3(0, 1, 0)))), up, smoothstep(-0.03, 0.01, d.y)), 1);
    })();
    return new THREE.Mesh(new THREE.SphereGeometry(far, 48, 24), m);
  };
  const room = new THREE.Scene(), back = dome(vec3(0.3), 300), pmrem = new THREE.PMREMGenerator(renderer);
  room.add(dome(vec3(0.5), 10));
  back.frustumCulled = false; back.renderOrder = -1;
  scene.add(back);
  let env = null, lit = '';
  const light = v => {
    const key = `${v.sun}:${v.turn}`;
    if (key === lit) return;
    lit = key;
    const e = v.sun * RAD, a = v.turn * RAD, dir = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
    sky.render({ dir, sunE: 4.2, haze: 0.004, hazeKm: 0.9 });
    const c = sky.sunShare(dir[1]).map(k => k * 4.2), top = Math.max(...c, 1e-6);
    sunDir.value.set(...dir); sunC.value.set(...c);
    sun.color.setRGB(c[0] / top, c[1] / top, c[2] / top); sun.intensity = top;
    env?.dispose(); env = pmrem.fromScene(room, 0, 0.1, 100); scene.environment = env.texture; scene.environmentIntensity = 1.5;
  };

  /* ---------- the samples ---------- */
  // A box with a uv in metres on each face.
  const block = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), t = g.getAttribute('uv'), size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < t.count; i++) { const [a, b] = size[i >> 2]; t.setXY(i, t.getX(i) * a, t.getY(i) * b); }
    return g;
  };
  // A round post with a uv in metres: round it, and up.
  const round = (top, foot, h) => {
    const g = new THREE.CylinderGeometry(top, foot, h, 48).translate(0, h / 2, 0), t = g.getAttribute('uv');
    for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * Math.PI * (top + foot), t.getY(i) * h);
    return g;
  };
  const branch = () => {
    const pos = [], nor = [], index = [];
    // One seed, so the branch is the same at each visit.
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const a = r() * 6.283, b = Math.acos(2 * r() - 1), k = Math.cbrt(r()), at = new THREE.Vector3(Math.cos(a) * Math.sin(b) * k * 0.95, 1.5 + Math.cos(b) * k * 0.7, Math.sin(a) * Math.sin(b) * k * 0.95);
      const n = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), u = new THREE.Vector3(n.y, -n.x, 0.2).cross(n).normalize(), w = u.clone().cross(n), q = 0.05 + r() * 0.05, base = pos.length / 3;
      for (let j = 0; j < 5; j++) { const p = at.clone().addScaledVector(u, Math.cos(j * 1.2566) * q).addScaledVector(w, Math.sin(j * 1.2566) * q); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(index);
    return g;
  };
  const SHAPES = { wall: () => block(4, 3, 0.8), floor: () => block(12, 0.05, 12), post: () => round(0.16, 0.18, 3), can: () => round(0.25, 0.25, 0.9), branch, tower: () => block(26, 52, 18) };
  const [roof, twig, sprigs] = await Promise.all([shingleMaps(THREE, TSL, renderer), leafMap(THREE, TSL), leafMap(THREE, TSL, 'sprigs')]);
  // Seventy pairs of cards round one middle. Their normals point out from it.
  SHAPES.crown = () => {
    const pos = [], nor = [], at = [], index = [], mid = new THREE.Vector3(0, 1.6, 0);
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 140; i++) {
      const k = i >> 1, y = 1 - 2 * (k + 0.5) / 70, a = k * 2.399963, out = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
      const here = mid.clone().addScaledVector(out, 0.55 + 0.35 * ((k * 0.618) % 1)), side = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(out).normalize();
      // One card faces out, the other stands across it.
      const up = i & 1 ? out : side.clone().cross(out), tile = (i & 1) * 2 + (r() < 0.5 ? 0 : 1), base = pos.length / 3;
      for (const [x, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = here.clone().addScaledVector(side, x * 0.42).addScaledVector(up, v * 0.42), n = p.clone().sub(mid).normalize();
        pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); at.push((tile % 2) / 2 + (x + 1) / 4, (tile >> 1) / 2 + (v + 1) / 4);
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(index);
    return g;
  };
  SHAPES.spray = () => new THREE.PlaneGeometry(1.36, 1.58).translate(0, 1.5, 0);
  const p = positionWorld, n = normalWorld, paint = { p, uv: uv(), color: colour };
  const MADE = {
    concrete: () => S.paintedConcrete({ p, n }), pavers: () => S.pavers({ p, n }), metal: () => S.paintedMetal({ p, n, color: colour }), steel: () => S.satinSteel({ p, n }),
    paint: () => S.wornPaint({ ...paint, scale: 0.8, bump: 0.7 }), siding: () => S.siding({ ...paint, wear: 0.35 }), shakes: () => S.shakes(paint), brick: () => S.brick(paint), planks: () => S.planks(paint),
    pole: () => S.poleWood({ p }), timber: () => S.poleTimber({ q: uv().add(vec2(0, 4)) }), zinc: () => S.zinc({ p }), enamel: () => S.enamel({ q: uv() }), roof: () => S.shingles({ uv: uv(), maps: roof }), asphalt: () => S.asphalt({ p, off: abs(p.x) }), gravel: () => S.gravel({ p }), turf: () => S.turf({ p }),
    leaves: () => S.leaves({ color: colour, sun: cameraViewMatrix.mul(vec4(sunDir, 0)).xyz }),
    leafCard: () => S.leafCard({ map: twig, uv: uv(), key: sunDir, color: vec3(0.08, 0.19, 0.035) }),
    leafCrown: () => S.leafCard({ map: sprigs, uv: uv(), key: sunDir, color: vec3(0.10, 0.20, 0.048), crown: true }),
    tower: () => S.towerWall({ uv: uv(), wall: colour.mul(0.4).add(0.15), glass: vec3(0.035, 0.075, 0.08), grid: vec2(3, 2.9), hole: vec4(0.05, 0.97, 0.14, 1), slab: float(0.14), lit: 0.05, key: 3 }),
  };
  const meshes = {};
  const sample = id => (meshes[id] ??= (() => {
    const c = MADE[id](), m = new THREE.MeshPhysicalNodeMaterial();
    m.side = id === 'leaves' || c.mask ? THREE.DoubleSide : THREE.FrontSide;
    if (c.mask) m.maskNode = c.mask;
    m.colorNode = c.color; m.roughnessNode = c.roughness ?? float(0.8);
    if (c.normal) m.normalNode = transformNormalToView(c.normal);
    if (c.bump) m.normalNode = c.bump;
    if (c.ao) m.aoNode = c.ao;
    if (c.coat) { m.clearcoatNode = c.coat; m.clearcoatRoughnessNode = float(0.08); }
    if (c.specular) m.specularIntensityNode = c.specular;
    if (c.emissive) m.emissiveNode = c.emissive;
    if (id === 'steel') m.metalnessNode = float(1);
    if (c.metalness) m.metalnessNode = c.metalness;
    const mesh = new THREE.Mesh(SHAPES[SHAPE[id]](), m);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  })());
  const floor = new THREE.Mesh(new THREE.CircleGeometry(200, 64).rotateX(-Math.PI / 2).translate(0, -0.001, 0), new THREE.MeshStandardNodeMaterial({ color: 0x6d6b67, roughness: 0.95 }));
  floor.receiveShadow = true;
  scene.add(floor);

  /* ---------- the card ---------- */
  let v = { ...SURFACES_FX.defaults, call: 'siding', colour: 0, sun: 32, turn: 48, yaw: 24, pitch: 0, zoom: 1 }, shown = false;
  const look = () => {
    const shape = SHAPE[v.call] ?? 'wall', [high, far, tilt] = VIEW[shape], d = far / v.zoom, a = v.yaw * RAD, e = Math.max(0.5, tilt + v.pitch) * RAD;
    for (const id in meshes) meshes[id].visible = false;
    sample(v.call).visible = true;
    cam.position.set(Math.sin(a) * Math.cos(e) * d, high + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d);
    cam.lookAt(0, high, 0);
    const wide = shape === 'tower' ? 50 : shape === 'floor' ? 9 : 4;
    Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: 1, far: 300 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(0, high, 0);
    sun.position.copy(sun.target.position).addScaledVector(sunDir.value, 140);
  };
  const draw = () => renderer.render(scene, cam);
  let queued = 0;
  const ask = () => { if (shown) queued ||= requestAnimationFrame(() => { queued = 0; draw(); }); };
  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((v.yaw - e.movementX * 0.3 + 540) % 360) - 180, pitch = Math.max(-20, Math.min(60, v.pitch + e.movementY * 0.2));
    Object.assign(v, { yaw, pitch }); ctx.view({ yaw, pitch }); look(); ask();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });
  light(v); look();
  return {
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      if (shown) draw();
    },
    set(next) { v = { ...v, ...next }; S.set(v); colour.value.set(...(COLOURS[Math.round(v.colour)] ?? COLOURS[0])); light(v); look(); if (shown) draw(); },
    show(on) { shown = on; if (on) draw(); },
    dispose() {
      for (const m of [...Object.values(meshes), floor, back]) { m.geometry.dispose(); m.material.dispose(); }
      env?.dispose(); pmrem.dispose(); sky.dispose(); S.dispose(); roof.dispose(); twig.value.dispose(); sprigs.value.dispose(); renderer.dispose();
    },
  };
}
