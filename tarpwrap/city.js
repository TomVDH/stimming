// Tarp wrap: the far city.
// The next streets are real boxes. Past them, every building is a card:
// a picture of a full model from the bench, baked once at load.
import {
  Group, Mesh, InstancedMesh, BoxGeometry, PlaneGeometry, InstancedBufferGeometry, ShaderMaterial, MeshLambertMaterial, InstancedBufferAttribute,
  Matrix4, Quaternion, Vector3, Euler, Box3, Scene, OrthographicCamera, HemisphereLight, DirectionalLight, WebGLRenderTarget, Color,
  HalfFloatType, UnsignedByteType, LinearFilter, LinearMipmapLinearFilter, NoBlending, DynamicDrawUsage,
} from 'three';
import { makeTower, TOWERS } from './models.js';
import { makeMidrise, MIDRISES } from './midrises.js';
import { makeGiant, GIANTS } from './giants.js';
import { makeWorks, WORKS } from './works.js';

const FLOOR = 3.6;
// The city fans out behind the block, round the camera's line of sight.
const AHEAD = [0.6, -0.8], RIGHT = [0.8, 0.6];
// Part kinds: 0 dark mass, 1 a wall with windows, 2 a lit wrap, 3 a lamp.
const MASS = 0, WALLK = 1, LAMP = 3;
const SODIUM = [1, 0.5, 0.14];
// The atlas is 8 by 8 cells; a model takes one, two or four.
const SIZE = 2048, CELL = 256, PAD = 5;
// Each model to bake: its class, its cells, its maker, its yaw on the card.
const T = (v, yaw) => ({ cls: 'tower', cw: 1, ch: 2, make: makeTower, opt: TOWERS[v], yaw });
const G = (v, cw, ch, yaw, crop = 0) => ({ cls: v, cw, ch, make: makeGiant, opt: GIANTS[v], yaw, crop });
const M = v => ({ cls: 'mid', cw: 1, ch: 1, make: makeMidrise, opt: MIDRISES[v], yaw: 0.5 });
const W = v => ({ cls: 'mid', cw: 1, ch: 1, make: makeWorks, opt: WORKS[v], yaw: 0.4 });
const ITEMS = [
  M('slipform'), M('steel'), M('topdown'), M('modular'), M('frame'), W('chimney'), W('silo'), W('gasholder'), W('watertower'),
  T('megatall', 0.5), T('stepped', -0.6), T('tapered', 0.7), T('needle', 0.4), T('diagrid', -0.5), T('core', 0.6), T('trio', 0.25), T('stalled', -0.7),
  G('legged', 1, 2, 0.5), G('ziggurat', 2, 2, 0.6), G('helix', 1, 2, 0.3), G('stack', 2, 1, 0.3), G('wall', 2, 1, 0.25), G('ring', 2, 2, 0.4),
  G('gate', 2, 2, 0.3), G('cube', 2, 2, 0.55), G('tripod', 2, 2, 0.2), G('spire', 1, 2, 0.3, 400), G('mastfarm', 2, 2, 0.4),
];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const VS = /* glsl */`
attribute vec4 aTint;
varying vec3 vP;
varying vec3 vN;
varying vec4 vTint;
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vN = normalize(mat3(instanceMatrix) * normal);
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FS = /* glsl */`
uniform vec3 uFogC, uSky, uCam;
uniform float uCityFog, uLampK, uWinK, uWrapK, uCloud;
varying vec3 vP;
varying vec3 vN;
varying vec4 vTint;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 N = normalize(vN);
  float kind = vTint.a;
  // At night a far building is a dark mass under the lit cloud.
  vec3 c = uSky * (0.22 + 0.3 * max(N.y, 0.0));
  vec3 em = vec3(0.0);
  if (kind > 2.5) {
    em = vTint.rgb * uLampK;
  } else if (kind > 1.5) {
    // A wrapped floor glows unevenly; each slab edge draws a dark line.
    float n = h2(vec2(floor((vP.x + vP.z) / 9.0), 3.0));
    em = vTint.rgb * uWrapK * (0.78 + 0.22 * n) * (0.72 + 0.28 * step(0.14, fract(vP.y / ${FLOOR.toFixed(1)})));
  } else if (kind > 0.5 && N.y < 0.5) {
    // Windows: a grid on the wall; tint.r is the lit share.
    float u = abs(N.x) > abs(N.z) ? vP.z : vP.x;
    vec2 g = vec2(u / 3.0, vP.y / ${FLOOR.toFixed(1)}), cell = floor(g), f = fract(g);
    float r = h2(cell + vTint.g * 31.0);
    float lit = step(1.0 - vTint.r, r) * step(0.18, f.x) * step(f.x, 0.82) * step(0.3, f.y) * step(f.y, 0.78);
    vec2 fw = fwidth(g);
    // Far off, the grid goes to its mean light.
    float fine = clamp(1.6 - max(fw.x, fw.y) * 2.4, 0.0, 1.0);
    vec3 tone = mix(vec3(1.0, 0.66, 0.34), vec3(0.62, 0.8, 1.0), step(0.8, fract(r * 7.3)));
    em = tone * 0.3 * uWinK * mix(vTint.r * 0.4, lit, fine);
    c += uSky * 0.25 * f.y * fine;
  }
  float dist = length(vP - uCam);
  // The fog stops short of all, so a giant still shows as a ghost.
  float fog = 0.93 * (1.0 - exp(-uCityFog * dist));
  // Lamps reach through the haze further than dark walls do.
  vec3 col = mix(c, uFogC, fog) + em * (1.0 - fog * 0.8);
  // The cloud deck takes what stands above it.
  float a = 1.0 - smoothstep(uCloud, uCloud + 1100.0, vP.y);
  gl_FragColor = vec4(col, a);
}`;

const CARD_VS = /* glsl */`
attribute vec3 aPos;
attribute vec4 aBox;
attribute vec4 aUV;
varying vec3 vP;
varying vec2 vUv;
void main() {
  // aBox holds the card's right vector, then its width and height.
  vec3 p = aPos + vec3(aBox.x, 0.0, aBox.y) * (position.x * aBox.z) + vec3(0.0, position.y * aBox.w, 0.0);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vP = w.xyz;
  vUv = aUV.xy + uv * aUV.zw;
  gl_Position = projectionMatrix * viewMatrix * w;
  // The Distance dial can push a card past the far plane; it must still draw.
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);
}`;

const CARD_FS = /* glsl */`
uniform sampler2D tBody, tEm;
uniform vec3 uFogC, uSky, uCam;
uniform float uCityFog, uLampK, uWinK, uWrapK, uCloud, uClip;
varying vec3 vP;
varying vec2 vUv;
void main() {
  // tBody: a clay shade and the coverage. tEm: the model's own light.
  vec4 b = texture2D(tBody, vUv);
  if (b.a < 0.004) discard;
  vec3 e = texture2D(tEm, vUv).rgb;
  vec3 body = uSky * (0.1 + 0.42 * b.r / b.a);
  float m = max(e.r, max(e.g, e.b)) / b.a;
  // Bright texels are lamps; faint ones are lit sheeting; the rest are windows.
  float lamp = smoothstep(mix(1.3, 0.9, uClip), mix(2.6, 1.0, uClip), m), wrap = 1.0 - smoothstep(0.04, 0.12, m);
  vec3 em = e * 2.0 * (lamp * uLampK * (1.0 + 3.0 * uClip) + (1.0 - lamp) * mix(uWinK, uWrapK, wrap));
  float dist = length(vP - uCam);
  // The cards stand far off; the haze is thinner for them, so they still show.
  float fog = 0.9 * (1.0 - exp(-uCityFog * 0.42 * dist));
  vec3 col = mix(body, uFogC, fog) * b.a + em * (1.0 - fog * 0.8);
  // The cloud deck takes what stands above it.
  float a = 1.0 - smoothstep(uCloud, uCloud + 1100.0, vP.y);
  gl_FragColor = vec4(col * a, b.a * a);
}`;

/**
 * Builds the city.
 * `update` is kept for the page; the cards do not move.
 * @param {Record<string, { value: any }>} U The scene's shared uniforms.
 * @param {(o: any) => any} keep Marks a geometry, material or target for disposal.
 */
export function makeCity(U, keep) {
  const r = rng(90210);
  const mats = [], tints = [];
  const M4 = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = new Vector3(), S = new Vector3();
  // A box by its base centre.
  const box = (x, y0, z, sx, sy, sz, tint, kind, yaw = 0) => {
    Q.setFromEuler(E.set(0, yaw, 0, 'YXZ'));
    M4.compose(P.set(x, y0 + sy / 2, z), Q, S.set(sx, sy, sz));
    mats.push(...M4.elements);
    tints.push(tint[0], tint[1], tint[2], kind);
  };
  const at = (dist, bearing) => {
    const c = Math.cos(bearing), s = Math.sin(bearing);
    return [dist * (c * AHEAD[0] + s * RIGHT[0]), dist * (c * AHEAD[1] + s * RIGHT[1])];
  };
  const DARK = [0, 0, 0];
  const glow = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // Layer 0: the next streets. Low houses, poles, sodium lamps.
  for (let i = 0; i < 46; i++) {
    const [x, z] = at(120 + r() * 130, (r() - 0.5) * 2.1);
    const w = 8 + r() * 9, h = FLOOR * (2 + Math.floor(r() * 2.4));
    box(x, 0, z, w, h, 9 + r() * 6, [0.02 + r() * 0.05, r(), 0], WALLK, (r() - 0.5) * 0.3 + 0.93);
  }
  for (let i = 0; i < 13; i++) {
    const [x, z] = at(62 + (i % 3) * 38, (i / 12 - 0.5) * 1.9 + (r() - 0.5) * 0.1);
    box(x, 0, z, 0.28, 9.5, 0.28, DARK, MASS);
    box(x, 8.6, z, 2.4, 0.16, 0.16, DARK, MASS, 0.93);
    if (i % 2) box(x + 1, 8.1, z, 0.7, 0.22, 0.4, glow(SODIUM, 5), LAMP, 0.93);
  }
  // In between: a few street lamps, out to the first cards.
  for (let i = 0; i < 18; i++) {
    const [x, z] = at(330 + r() * 620, (r() - 0.5) * 2.0);
    box(x, 9, z, 1.6, 0.6, 1.6, glow(SODIUM, 4), LAMP);
  }
  const shared = { uFogC: U.uFogC, uSky: U.uSky, uCam: U.uCam, uCityFog: { value: 0.0011 }, uLampK: { value: 1 }, uWinK: { value: 1 }, uWrapK: { value: 1 }, uCloud: { value: 1300 } };
  const boxGeo = keep(new BoxGeometry(1, 1, 1));
  boxGeo.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(tints), 4));
  const near = new InstancedMesh(boxGeo, keep(new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, uniforms: shared })), mats.length / 16);
  near.instanceMatrix.array.set(mats);
  near.frustumCulled = false;

  /* ---------- the cards ---------- */
  // Each card: a place, a height, and the baked model it shows.
  const cards = [];
  const pick = cls => { const list = ITEMS.filter(it => it.cls === cls); return list[Math.floor(r() * list.length)]; };
  const card = (it, dist, bearing, tall) => { const [x, z] = at(dist, bearing); cards.push({ it, x, z, dist, tall, flip: r() < 0.5 }); };
  // The city leans to the right: it is tallest there, and thin on the left.
  const lean = b => 0.4 + 0.8 * Math.exp(-(((b - 0.22) / 0.34) ** 2));
  const side = () => -0.9 + 1.8 * Math.pow(r(), 0.6);
  // Mid-rises and works, from the next streets out to two kilometres.
  for (let i = 0; i < 48; i++) { const d = 420 + r() * r() * 1700; card(pick('mid'), d, (r() - 0.5) * 2.1, 36 + r() * 44 + d * 0.045); }
  // Towers going up, three kilometres off.
  for (let i = 0; i < 14; i++) { const b = side(); card(pick('tower'), 2600 + r() * 1200, b, (380 + r() * 380) * lean(b)); }
  // Downtown: far, tall and close-packed.
  for (let i = 0; i < 36; i++) { const b = side(), big = i % 8 === 3; card(pick('tower'), big ? 5200 + r() * 1800 : 4200 + r() * 2600, b, (big ? 1100 + r() * 500 : 520 + r() * r() * 700) * lean(b)); }
  // The giants: ghosts at the back, more of them to the right.
  for (const [v, dist, b, tall] of [['legged', 9000, 0.2, 3400], ['ziggurat', 8200, 0.44, 2300], ['helix', 8800, 0.02, 2700], ['stack', 7600, -0.86, 1300], ['wall', 9800, -0.32, 1100], ['ring', 10500, -0.5, 2000], ['gate', 11000, 0.66, 2600], ['cube', 10800, 0.92, 1900], ['tripod', 11800, 0.3, 3000], ['spire', 12000, -0.1, 3800], ['mastfarm', 12500, 0.56, 3200]]) card(ITEMS.find(it => it.cls === v), dist, b, tall * 1.45);
  // Far cards draw first, so near ones lie over them.
  cards.sort((a, b) => b.dist - a.dist);

  const N = cards.length, aPos = new Float32Array(N * 3), aBox = new Float32Array(N * 4), aUV = new Float32Array(N * 4);
  cards.forEach((c, i) => {
    aPos.set([c.x, -2, c.z], i * 3);
    // A card faces the block: its right vector is square to its bearing.
    aBox.set([-c.z / c.dist, c.x / c.dist, 0, c.tall], i * 4);
  });
  const plane = new PlaneGeometry(1, 1).translate(0, 0.5, 0), geo = keep(new InstancedBufferGeometry());
  geo.index = plane.index; geo.setAttribute('position', plane.getAttribute('position')); geo.setAttribute('uv', plane.getAttribute('uv'));
  const boxAttr = new InstancedBufferAttribute(aBox, 4), uvAttr = new InstancedBufferAttribute(aUV, 4);
  boxAttr.setUsage(DynamicDrawUsage); uvAttr.setUsage(DynamicDrawUsage);
  geo.setAttribute('aPos', new InstancedBufferAttribute(aPos, 3)); geo.setAttribute('aBox', boxAttr); geo.setAttribute('aUV', uvAttr);
  geo.instanceCount = N;

  // Two atlases: the shaded clay with its coverage, and the light.
  const target = type => { const t = keep(new WebGLRenderTarget(SIZE, SIZE, { type, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })); t.scissorTest = true; return t; };
  const body = target(UnsignedByteType);
  let em = null, temp = null;
  const cardMat = keep(new ShaderMaterial({
    vertexShader: CARD_VS, fragmentShader: CARD_FS, transparent: true, premultipliedAlpha: true, depthWrite: false,
    uniforms: { ...shared, tBody: { value: body.texture }, tEm: { value: null }, uClip: { value: 0 } },
  }));
  const sheet = new Mesh(geo, cardMat);
  sheet.frustumCulled = false;
  sheet.renderOrder = -1;

  // The bake stage: one model, a flat camera, a clay light.
  const stage = new Scene(), cam = new OrthographicCamera(), hemi = new HemisphereLight(0xffffff, 0x222222, 1), sun = new DirectionalLight(0xffffff, 1.2);
  sun.position.set(-0.6, 0.8, 0.5);
  stage.add(hemi, sun);
  const clay = keep(new MeshLambertMaterial({ color: 0x999999 }));
  // A second stage copies the oversized render down into its cell.
  const copy = new Scene(), copyCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const copyMat = keep(new ShaderMaterial({ depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { tMap: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D tMap; varying vec2 vUv; void main() { gl_FragColor = texture2D(tMap, vUv); }' }));
  copy.add(new Mesh(keep(new PlaneGeometry(2, 2)), copyMat));
  // Cells fill shelf by shelf; the tall ones go first.
  let sx = 0, sy = 0, shelf = 0;
  for (const it of [...ITEMS].sort((a, b) => b.ch - a.ch || b.cw - a.cw)) {
    if (sx + it.cw > SIZE / CELL) { sx = 0; sy += shelf; shelf = 0; }
    it.cx = sx; it.cy = sy; sx += it.cw; shelf = Math.max(shelf, it.ch);
  }
  const bounds = new Box3(), black = new Color(0, 0, 0), was = new Color();
  let next = 0;

  // Bakes one model into its cell, then gives its cards their size.
  function bake(renderer, it) {
    const trash = [], local = o => { trash.push(o); return o; };
    const m = it.make(local, { ...it.opt });
    m.top.rotation.y = 0.7;
    m.group.rotation.y = it.yaw;
    stage.add(m.group);
    m.group.updateMatrixWorld(true);
    bounds.setFromObject(m.group);
    const x0 = it.crop ? Math.max(bounds.min.x, -it.crop) : bounds.min.x, x1 = it.crop ? Math.min(bounds.max.x, it.crop) : bounds.max.x, wide = x1 - x0, tall = bounds.max.y;
    cam.left = x0; cam.right = x1; cam.bottom = 0; cam.top = tall; cam.near = 1; cam.far = bounds.max.z - bounds.min.z + 20;
    cam.position.set(0, 0, bounds.max.z + 10);
    cam.updateProjectionMatrix();
    // The model keeps its shape inside the cell, and stands on its floor.
    const cw = it.cw * CELL - PAD * 2, ch = it.ch * CELL - PAD * 2, k = Math.min(cw / wide, ch / tall), pw = Math.max(2, Math.round(wide * k)), ph = Math.max(2, Math.round(tall * k));
    const px = it.cx * CELL + PAD + Math.floor((cw - pw) / 2), py = it.cy * CELL + PAD;
    temp.setSize(pw * 2, ph * 2);
    for (const [atlas, lit] of [[body, true], [em, false]]) {
      // Lit and in clay for the shade; unlit and in its own materials for the light.
      stage.overrideMaterial = lit ? clay : null;
      hemi.visible = sun.visible = lit;
      renderer.setRenderTarget(temp);
      renderer.clear();
      renderer.render(stage, cam);
      copyMat.uniforms.tMap.value = temp.texture;
      atlas.viewport.set(px, py, pw, ph); atlas.scissor.set(px, py, pw, ph);
      renderer.setRenderTarget(atlas);
      renderer.render(copy, copyCam);
    }
    stage.remove(m.group);
    trash.forEach(o => o.dispose());
    cards.forEach((c, i) => {
      if (c.it !== it) return;
      aBox[i * 4 + 2] = c.tall * wide / tall;
      aUV.set(c.flip ? [(px + pw) / SIZE, py / SIZE, -pw / SIZE, ph / SIZE] : [px / SIZE, py / SIZE, pw / SIZE, ph / SIZE], i * 4);
    });
    boxAttr.needsUpdate = uvAttr.needsUpdate = true;
  }

  // The bake runs inside the page's own draw: one model each frame.
  sheet.onBeforeRender = renderer => {
    if (next >= ITEMS.length) return;
    if (!em) {
      // A float atlas holds the lamps at full strength; a byte atlas clips them.
      const float = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
      em = target(float ? HalfFloatType : UnsignedByteType);
      temp = keep(new WebGLRenderTarget(4, 4, { type: float ? HalfFloatType : UnsignedByteType, samples: 4 }));
      cardMat.uniforms.tEm.value = em.texture;
      cardMat.uniforms.uClip.value = float ? 0 : 1;
    }
    const rt = renderer.getRenderTarget(), auto = renderer.autoClear, alpha = renderer.getClearAlpha();
    renderer.getClearColor(was);
    renderer.setClearColor(black, 0);
    renderer.autoClear = false;
    bake(renderer, ITEMS[next++]);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(was, alpha);
    renderer.autoClear = auto;
    if (next >= ITEMS.length) temp.dispose();
  };

  const group = new Group();
  group.add(near, sheet);
  return { group, u: shared, update() {}, count: mats.length / 16 + N };
}
