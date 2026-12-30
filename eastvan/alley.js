// The alley between Venables and Adanac, for WebGPURenderer.
// eastvan/blender makes the scene; pack.py writes it to data/alley.bin.gz.
// Metres: x east, y up, z south. The eye stands near 0, 0.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { AIR_KM, makeSkyBake } from '../shared/atmosphere-tsl.js';
import { LAMP_COLOURS } from '../shared/farlights-fx.js';
import { farLightKnobs, makeFarLights, makeTwinkle } from '../shared/farlights-tsl.js';
import { makeSkyTSL } from '../shared/sky-tsl.js';
import { makeCloudDeckTSL } from '../shared/clouddeck-tsl.js';
import { leafMap, shingleMaps } from '../shared/surfaces-outdoor.js';
import { makeCar } from '../shared/vehicles/car.js';
import { loadCompact } from '../shared/vehicles/compactnear.js';
import { makeCompact } from '../shared/vehicles/compact-tsl.js';
import { lampLoop, loopLights, softTaps } from '../shared/lightloop-tsl.js';
import { makeReflectionProbe } from '../shared/reflectprobe-tsl.js';
import { makePaints } from './alley-paints.js';
import { makeTraffic } from './alley-traffic.js';
import { sedanMotion } from './sedan-drive.js';

/** Reads the packed scene: its head and a reader for each kind of stream. */
export async function readScene(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The alley did not load: ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const text = new DataView(buf).getUint32(0, true), base = 4 + text;
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, text))), take: (Kind, [at, n]) => new Kind(buf, base + at, n), base, buf };
}

/** Undoes packed() of pack.py: 16 bit steps, high bytes first. */
export function unpack({ buf, base }, { at, n, lo, step }) {
  const c = lo.length, bytes = new Uint8Array(buf, base + at, n * c * 2), out = new Float32Array(n * c);
  for (let k = 0; k < c; k++) {
    for (let i = 0, q = 0; i < n; i++) {
      const j = k * n + i;
      q = (q + (bytes[j] << 8) + bytes[n * c + j]) & 65535;
      out[i * c + k] = lo[k] + q * step[k];
    }
  }
  return out;
}

/** Joins parts of one family into one geometry. Each face keeps its own corners and normal. */
export function joinFaces(data, parts) {
  const all = parts.map(p => ({ pos: unpack(data, p.pos), uv: p.uv && unpack(data, p.uv), mat: data.take(Uint8Array, p.mat), len: data.take(Uint8Array, p.len), tone: p.tone && data.take(Uint8Array, p.tone), round: p.round && data.take(Int8Array, p.round) }));
  const n = all.reduce((s, p) => s + p.pos.length / 3, 0), tris = all.reduce((s, p) => s + p.len.reduce((a, k) => a + k - 2, 0), 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mat = new Float32Array(n), index = new Uint32Array(tris * 3);
  const uv = all[0].uv && new Float32Array(n * 2), tone = all[0].tone && new Float32Array(n * 3);
  let v = 0, t = 0;
  for (const p of all) {
    pos.set(p.pos, v * 3);
    uv?.set(p.uv, v * 2);
    for (let f = 0, a = 0; f < p.len.length; f++) {
      const k = p.len[f], P = p.pos, i = a * 3;
      // Newell's sum holds for a face with a very short edge.
      let x = 0, y = 0, z = 0;
      for (let e = 0; e < k; e++) {
        const q = i + e * 3, r = i + ((e + 1) % k) * 3;
        x += (P[q + 1] - P[r + 1]) * (P[q + 2] + P[r + 2] - 2 * P[i + 2]);
        y += (P[q + 2] - P[r + 2]) * (P[q] + P[r] - 2 * P[i]);
        z += (P[q] - P[r]) * (P[q + 1] + P[r + 1] - 2 * P[i + 1]);
      }
      const d = Math.hypot(x, y, z) || 1;
      for (let e = 0; e < k; e++) {
        // A round part brings its own normals, so its side is smooth.
        const R = p.round, o = i + e * 3, l = R ? Math.hypot(R[o], R[o + 1], R[o + 2]) : 0;
        nor.set(l ? [R[o] / l, R[o + 1] / l, R[o + 2] / l] : [x / d, y / d, z / d], (v + e) * 3);
        mat[v + e] = p.mat[f];
        if (tone) for (let c = 0; c < 3; c++) tone[(v + e) * 3 + c] = (p.tone[f * 3 + c] / 255) ** 2;
      }
      for (let e = 1; e < k - 1; e++) { index[t++] = v; index[t++] = v + e; index[t++] = v + e + 1; }
      a += k; v += k;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('mat', new THREE.BufferAttribute(mat, 1));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (tone) g.setAttribute('tone', new THREE.BufferAttribute(tone, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

/** Joins the wires into flat strips. The paint turns each strip to the eye and gives it its width. */
export function joinLines(data, lines) {
  const pos = [], way = [], side = [], half = [], mat = [], index = [];
  for (const line of lines) {
    const P = unpack(data, line.pos), v = new THREE.Vector3();
    let a = 0;
    for (const n of data.take(Uint8Array, line.len)) {
      for (let k = 0; k < n; k++) {
        const i = (a + k) * 3, before = (a + Math.max(k - 1, 0)) * 3, after = (a + Math.min(k + 1, n - 1)) * 3, at = pos.length / 3;
        v.set(P[after] - P[before], P[after + 1] - P[before + 1], P[after + 2] - P[before + 2]).normalize();
        for (const s of [-1, 1]) { pos.push(P[i], P[i + 1], P[i + 2]); way.push(v.x, v.y, v.z); side.push(s); half.push(line.r); mat.push(line.mat); }
        if (k < n - 1) index.push(at, at + 1, at + 3, at, at + 3, at + 2);
      }
      a += n;
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['way', way, 3], ['side', side, 1], ['thick', half, 1], ['mat', mat, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  // The strips show their own round normal, so this one is a stand-in.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(way, 3));
  g.setIndex(index);
  return g;
}

/** Turns each leaf's normal to the sky by its paint's up, so a lawn takes one even light. */
function turnUp(g, materials) {
  const n = g.attributes.normal, mat = g.attributes.mat, v = new THREE.Vector3(), sky = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n.count; i++) {
    const { up = 0 } = materials[mat.getX(i)];
    if (!up) continue;
    v.fromBufferAttribute(n, i);
    // Both sides of a blade turn the same way.
    if (v.y < 0) v.negate();
    v.lerp(sky, up).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Joins the smooth land parts. Shared corners give smooth normals. */
function joinLand(data, parts) {
  const all = parts.map(p => ({ pos: data.take(Float32Array, p.pos), index: data.take(Uint32Array, p.index), sea: data.take(Uint8Array, p.sea) }));
  const pos = [], index = [], sea = [];
  for (const p of all) {
    const base = pos.length / 3;
    for (const x of p.pos) pos.push(x);
    for (const i of p.index) index.push(i + base);
    for (const s of p.sea) sea.push(s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('sea', new THREE.Float32BufferAttribute(sea, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// The coats of a thirty-year-old pickup.
// Each key is the shared car's own colour.
const AGED = new Map([
  ['body', { color: [0.135, 0.030, 0.026], vary: 0.3, scale: 1.1, rough: 0.52 }],
  [0x0b0f12, { color: [0.014, 0.017, 0.019], vary: 0, rough: 0.1 }],
  [0x141619, { color: [0.026, 0.026, 0.027], vary: 0.25, scale: 4, rough: 0.85 }],
  [0x111213, { color: [0.020, 0.019, 0.018], vary: 0.3, scale: 7, rough: 0.95 }],
  [0x969a9f, { color: [0.19, 0.18, 0.17], vary: 0.35, scale: 9, rough: 0.5, metal: 0.5 }],
  [0x5a0d0a, { color: [0.24, 0.018, 0.013], vary: 0.1, rough: 0.25 }],
  [0xb9b8ae, { color: [0.40, 0.40, 0.37], vary: 0.15, scale: 12, rough: 0.6 }],
]);

/** Stands a car on its place from Blender. */
function stand(group, { at, ahead, up }) {
  const x = new THREE.Vector3(...ahead), y = new THREE.Vector3(...up), z = x.clone().cross(y);
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  group.position.set(...at);
  for (const part of [...group.children]) {
    // The scene shades the ground, so a painted shade goes. The low sedan keeps its own.
    if (part.material.isMeshBasicMaterial) {
      if (group.name === 'compact') part.position.y = 0.02;
      else group.remove(part);
      continue;
    }
    part.castShadow = !part.material.transparent;
    part.receiveShadow = true;
  }
  return group;
}

/** Paints the shared pickup in old coats. */
function agedPickup(coat) {
  const { group, body } = makeCar(o => o, { kind: 'pickup', paint: 0xffffff, seed: 58, round: true }), coats = new Map();
  for (const part of group.children) {
    if (part.material.isMeshBasicMaterial) continue;
    const key = part.material === body ? 'body' : part.material.color.getHex(), look = AGED.get(key);
    if (!look) throw new Error(`The pickup has a new part: ${key.toString(16)}`);
    if (!coats.has(key)) coats.set(key, coat(look));
    part.material = coats.get(key);
  }
  group.name = 'pickup';
  return group;
}

/** The shared compact sedan, with a small contact patch under each tyre. */
function greenSedan(rig) {
  const car = makeCompact(TSL, THREE, { rig }), { group, length, width, wb, track } = car;
  // The patch is thin at its corners, so each tyre gets a small one.
  const pad = group.children.find(m => m.material.isMeshBasicMaterial);
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const patch = new THREE.Mesh(pad.geometry, pad.material);
    patch.position.set(x * wb / 2, y * track / 2, 0.003);
    patch.scale.set(1.05 / (length + 0.5), 0.62 / (width + 0.5), 1);
    patch.renderOrder = -1;
    pad.add(patch);
  }
  group.name = 'compact';
  return car;
}

/** Picks a spot and a way to face by chance.
 * pick names one: twice the spot's number, plus 1 to turn the car round. */
export function pickSpot(places, pick = null) {
  const spots = Object.keys(places).filter(k => k.startsWith('compact ')).map(k => places[k]);
  if (!spots.length) return null;
  const n = pick ?? Math.floor(Math.random() * spots.length * 2), spot = spots[(n >> 1) % spots.length];
  return n & 1 ? { ...spot, ahead: spot.ahead.map(v => -v) } : spot;
}

/** A row of pixels with a colour for each bearing. colour(d) takes a level direction. */
function bearingRow(renderer, colour, width = 1536) {
  const { Fn, atan, uv, texture, vec2, vec3, vec4 } = TSL;
  // The sky map is as wide, so its pixels fall on these.
  const target = new THREE.RenderTarget(width, 1, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  const look = new THREE.NodeMaterial(), quad = new THREE.QuadMesh(look);
  look.fragmentNode = Fn(() => { const a = uv().x.sub(0.5).mul(Math.PI * 2).toVar(); return vec4(colour(vec3(a.sin(), 0, a.cos().negate())), 1); })();
  return {
    at: d => texture(target.texture, vec2(atan(d.x, d.z.negate()).div(Math.PI * 2).add(0.5), 0.5)).level(0).rgb,
    draw() {
      const was = renderer.getRenderTarget(), mrt = renderer.getMRT();
      renderer.setMRT(null);
      renderer.setRenderTarget(target);
      quad.render(renderer);
      renderer.setRenderTarget(was);
      renderer.setMRT(mrt);
    },
  };
}

// The sedan's reflections: the eye's height over the ground, and half the lane, in metres.
const PROBE_UP = 0.9, LANE_HALF = 3.6;

// A lamp's colour, its strength on the screen, its reach in metres and its cone.
const LAMPS = { street: [[1, 0.76, 0.50], 420, 46, 1.12, 0.85], corner: [[1, 0.80, 0.56], 620, 60, 1.15, 0.8], door: [[1, 0.50, 0.20], 46, 16, 1.25, 1] };

/** One real light for each lamp that Blender marks. The nearest street lamp casts shadows. */
function hangLamps(places) {
  return Object.entries(places).filter(([k]) => k.startsWith('lamp ')).map(([name, { at }]) => {
    const [color, power, far, cone, soft] = LAMPS[name.split(' ')[1]], lamp = new THREE.SpotLight(new THREE.Color().setRGB(...color), 0, far, cone, soft, 2);
    lamp.position.set(...at);
    lamp.target.position.set(at[0], at[1] - 1, at[2]);
    lamp.userData.power = power;
    lamp.name = name;
    if (name === 'lamp street 0') {
      lamp.castShadow = true;
      lamp.shadow.mapSize.set(1024, 1024);
      Object.assign(lamp.shadow.camera, { near: 0.4, far: 30 });
      lamp.shadow.bias = -0.0006;
      lamp.shadow.normalBias = 0.03;
      // Nothing moves, so one shadow map serves every hour.
      lamp.shadow.autoUpdate = false;
      lamp.shadow.needsUpdate = true;
    }
    return lamp;
  });
}

/** Builds the scene. light() sets the sun; look() aims the camera. */
export async function makeAlley(renderer, url, { surfaces, spot = null, springs, rig = false } = {}) {
  const { Fn, cameraPosition, dot, exp, float, fog, length, max, mix, normalize, positionWorld, screenUV, smoothstep, uniform, vec3, vec4 } = TSL;
  // Without its model file the sedan keeps a simpler body.
  const [data, shingles, sprigs] = await Promise.all([readScene(url), shingleMaps(THREE, TSL, renderer), leafMap(THREE, TSL, 'sprigs'), loadCompact().catch(() => {})]), { head } = data;
  renderer.lighting = loopLights(THREE);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1.6, 0.1, 90000);
  const vec = () => uniform(new THREE.Vector3(...head.sun));
  // night and stars are levels in scene light, so they hold their place on the screen.
  const u = { low: uniform(0), lowTop: uniform(40), sun: vec(), key: vec(), moon: vec(), sunC: uniform(new THREE.Vector3()), keyC: uniform(new THREE.Vector3()), air: uniform(0.045), night: uniform(0), stars: uniform(0), town: uniform(0), glow: uniform(1), lamp: uniform(0), cloud: uniform(0), disc: uniform(1), rain: uniform(0), time: uniform(0), ring: uniform(0.6) };

  // The shared physical sky, and the sky's own colour for far air.
  const sky = makeSkyBake(THREE, TSL, renderer, { width: 1536, height: 512 });
  // At night the shared night sky and the town's own glow join it. Its full moon stays under the ground.
  const S = makeSkyTSL(TSL), above = d => sky.at(d).add(S.night(d, vec3(0, -1, 0)).mul(u.night)).add(sky.A.city(d, vec3(1, 0.62, 0.36), u.town));
  // The shared cloud deck. cloud is 0 under a clear sky, so the deck then costs no march and changes nothing.
  const deck = makeCloudDeckTSL(THREE, TSL, renderer, { sky, skyAt: d => above(normalize(vec3(d.x, max(d.y, 0.003), d.z))), steps: 30 });
  const under = (c, d) => mix(c, deck.mirror(c, d), u.cloud), cloudy = d => under(above(d), d);
  // Far haze takes the mean of the clouds round it, so no single cloud paints a column.
  const veiled = c => [[-0.4, 0.86], [-0.95, 0.1], [-0.8, -0.55], [-0.2, -0.95], [0.6, -0.7]].reduce((s, [x, z]) => s.add(deck.mirror(c, normalize(vec3(x, 0.3, z)))), vec3(0)).div(5);
  const hazy = d => mix(above(d), veiled(above(d)), u.cloud.mul(0.6)), horizon = d => hazy(normalize(vec3(d.x, 0.012, d.z)));
  // A colour node, not a fragment node: Screen light's pass writes velocity too.
  const dome = new THREE.MeshBasicNodeMaterial();
  dome.side = THREE.BackSide;
  dome.depthWrite = dome.depthTest = dome.fog = false;
  dome.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar();
    const c = above(normalize(vec3(d.x, max(d.y, 0.003), d.z)));
    // The moon is drawn twice its size, so its thin edge shows.
    const near = max(dot(d, u.moon), 0), moon = vec3(1, 0.95, 0.86).mul(sky.A.moon(d, u.moon, u.sun, 0.0093).mul(5).add(near.pow(2200).mul(0.03)));
    const veil = smoothstep(-0.01, 0.12, u.moon.y).mul(u.night);
    const bare = c.add(sky.A.disc(d, u.sun, 0.00465).mul(u.sunC).mul(u.disc).mul(40)).add(S.starField(d, float(0)).mul(u.stars)).add(moon.mul(veil)).toVar();
    return vec4(mix(bare, deck.over(bare, screenUV), u.cloud), 1);
  })();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(60000, 32, 16), dome);
  ball.renderOrder = -1;
  ball.frustumCulled = false;
  scene.add(ball);
  // The sedan stands first, so its shader is written first.
  // K: three.js puts the numbers of the lights in another order in the first shader, and the reflections would build that one again. They leave the sedan out.
  const front = new THREE.Group();
  scene.add(front);
  // Low air between here and the hills, per km. The sky map does not hold it.
  // A second layer lies on the low ground, so streets and rail yards fade before the towers over them.
  const thick = u.air.add((AIR_KM.gas[0] + AIR_KM.gas[1] + AIR_KM.gas[2]) / 3).add(S.hazeMean(cameraPosition, positionWorld, u.lowTop).mul(u.low));
  // K: the horizon's colour changes with the bearing only. One row of pixels holds it, so no material takes seven pictures and the night sky along.
  const row = bearingRow(renderer, horizon);
  scene.fogNode = fog(row.at(positionWorld.sub(cameraPosition)), float(1).sub(exp(length(positionWorld.sub(cameraPosition)).div(-1000).mul(thick))));

  // The fill: the sky above, and pale ground below.
  const room = new THREE.Scene();
  // street is 1 while the room draws what a car mirrors: garages and fences stand in front of the low sky.
  const street = uniform(0), fill = uniform(1);
  const roomLook = (street, gain) => {
    const m = new THREE.NodeMaterial();
    m.side = THREE.BackSide;
    m.fragmentNode = Fn(() => {
      const d = normalize(positionWorld.sub(cameraPosition)).toVar();
      const up = cloudy(normalize(vec3(d.x, max(d.y, 0.01), d.z)));
      const down = horizon(d).mul(0.10).add(u.keyC.mul(max(u.key.y, 0)).mul(0.03));
      // Bright low haze greys the shade: clear sky alone turns it cobalt.
      const c = mix(down, mix(up, down.mul(1.4), smoothstep(0.42, 0.2, d.y).mul(street)), smoothstep(-0.05, 0.02, d.y)).toVar();
      return vec4(mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.4).mul(gain), 1);
    })();
    return m;
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), roomLook(street, 1)));
  const pmrem = new THREE.PMREMGenerator(renderer);

  const lamps = hangLamps(head.places), sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 1, far: 1200 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  softTaps(TSL, sun.shadow, ...lamps.filter(l => l.castShadow).map(l => l.shadow));
  const csm = new CSMShadowNode(sun, { cascades: 3, maxFar: 420, mode: 'practical', lightMargin: 260 });
  sun.shadow.shadowNode = csm;
  // The clouds' own shadow lies on the land.
  sun.colorNode = u.keyC.mul(mix(1, deck.shade(positionWorld), u.cloud));
  scene.add(sun, sun.target);

  // Each light costs time in every pixel, so the far corner lamps light the cross streets only.
  const corners = lamps.filter(l => l.name.startsWith('lamp corner'));
  for (const l of lamps) if (corners.includes(l)) { l.updateMatrixWorld(); l.target.updateMatrixWorld(); } else scene.add(l, l.target);
  // The far lamps and the far windows twinkle in one air.
  const airy = farLightKnobs(TSL), twinkle = makeTwinkle(TSL, airy);
  const paints = makePaints(THREE, TSL, head.materials, u, surfaces, { twinkle, shingles, sprigs }), traffic = makeTraffic(THREE, TSL, scene, head, u);
  const crossLight = lampLoop([sun, ...lamps.filter(l => l.name.startsWith('lamp street')), ...corners, ...traffic.beams]);
  // K: three.js sorts the numbers in a shader by the age of their nodes. The scene's lamps start here too, so the cross street gets the lane's own shaders.
  renderer.lighting.getNode(scene).setLights([sun, ...lamps.filter(l => !corners.includes(l))]);
  // A material's own lights ignore the pass. The pre-pass has its light off, and these lights would still fill its shaders.
  Object.defineProperty(crossLight, 'hasLights', { get: () => renderer.lighting.enabled && crossLight.getLights().length > 0 });
  Object.assign(paints, { road: paints.asphalt.clone(), walk: paints.paint.clone() });
  for (const m of [paints.road, paints.walk, ...traffic.materials]) m.lightsNode = crossLight;
  const put = (g, m, shade = true) => {
    // The leaves that stand still are one copy, so they share the shader of the plants.
    const mesh = m === paints.leaf ? new THREE.InstancedMesh(g, m, 1) : new THREE.Mesh(g, m);
    if (mesh.isInstancedMesh) mesh.setMatrixAt(0, new THREE.Matrix4());
    mesh.castShadow = shade;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  // Each set of parts is a mesh of its own, so the page can hide it.
  const sets = {}, inSet = (set, mesh) => { if (set) (sets[set] ??= []).push(mesh); return mesh; };
  for (const key of new Set(head.still.map(p => `${p.family}/${p.set}`))) {
    const [family, set] = key.split('/');
    inSet(set, put(joinFaces(data, head.still.filter(p => p.family === family && p.set === set)), paints[family])).name = key;
  }
  // A wire is thinner than a shadow texel, so it casts none.
  for (const set of new Set(head.lines.map(l => l.set))) {
    const wires = inSet(set, put(joinLines(data, head.lines.filter(l => l.set === set)), paints.wire, false));
    wires.name = `wires ${set}`;
    // The leaves count as see-through, so the wires go after them.
    wires.renderOrder = 1;
  }
  put(joinLand(data, head.smooth), paints.ground, false).name = 'land';
  const car = greenSedan(rig);
  const sedan = rig ? sedanMotion(car, scene.getObjectByName('asphalt/').geometry, head.lane.ahead, springs) : null;
  scene.add(inSet('pickup', stand(agedPickup(paints.coat), head.places.pickup)));
  // K: the first lit shader of a page is written in an order of its own, so the paint takes that place: no other part shares its shader.
  car.group.traverse(part => { if (part.material === car.body) part.renderOrder = -0.5; });
  front.add(inSet('sedan', sedan?.root ?? stand(car.group, pickSpot(head.places, spot))));
  const { coats } = car;
  // The cabin's lining and dials glow a little to stand for daylight, so the glow follows the sun.
  const cabin = [...coats].filter(m => m.emissive.getHex()).map(m => [m, m.emissiveIntensity]);
  const at = new THREE.Object3D();
  at.rotation.order = 'YXZ';
  for (const p of head.plants) {
    const spots = unpack(data, p.spots), n = spots.length / 5;
    const mesh = new THREE.InstancedMesh(turnUp(joinFaces(data, [p]), head.materials), p.uv ? paints.cards : paints.leaf, n);
    for (let i = 0; i < n; i++) {
      const [x, y, z, turn, size] = spots.subarray(i * 5, i * 5 + 5);
      at.position.set(x, y, z); at.rotation.y = turn; at.scale.setScalar(size); at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
    }
    inSet(p.set, mesh).name = p.name;
    mesh.castShadow = !p.name.includes('sparse');
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // What the sedan mirrors: the lane round it, and the sky as bright as the fill light has it.
  const probe = makeReflectionProbe(TSL, THREE, renderer), skyBall = probe.sky(roomLook(float(0), fill));
  skyBall.material.depthWrite = false;
  probe.see(...scene.children.filter(o => (o.isLight || o.isMesh) && o !== ball && !traffic.materials.includes(o.material)), ...lamps);
  for (const o of sets.pickup ?? []) o.traverse(part => probe.see(part));
  scene.add(skyBall);

  let stood = { key: '' };
  /** Captures the lane from the sedan's place. A parked car looks for the walls beside it. */
  const mirrorLane = () => {
    const { group } = car, turn = group.getWorldQuaternion(new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(turn);
    const at = group.getWorldPosition(new THREE.Vector3()).addScaledVector(up, PROBE_UP);
    const beside = sign => {
      ray.set(at, new THREE.Vector3(0, 0, sign).applyQuaternion(turn));
      ray.far = 9;
      return Math.max(1.2, ray.intersectObjects(solid, false)[0]?.distance ?? 9);
    };
    // The walls beside a parked car stay, so it looks once.
    const key = [...at, ...turn].map(v => v.toFixed(2)).join();
    if (!sedan?.ride && stood.key !== key) stood = { key, left: beside(-1), right: beside(1) };
    const { left, right } = sedan?.ride ? { left: LANE_HALF, right: LANE_HALF } : stood;
    probe.ask(at, { turn, lo: [-30, -PROBE_UP, -left], hi: [30, 40, right] });
  };

  // The walls, the poles and the roofs can hide the sun.
  const ray = new THREE.Raycaster(), solid = scene.children.filter(m => m.isMesh && !m.isInstancedMesh && /^(paint|wall|shingle|polewood|boards|cans|planks)\//.test(m.name));
  let dressed = null;
  const dressCoats = () => {
    // The node holds the sky's level, so the material adds none.
    for (const m of coats) Object.assign(m, { envMap: near.texture, envMapIntensity: 1 });
    probe.dress(coats, (d, level) => TSL.pmremTexture(near.texture, d, level).mul(fill));
    return true;
  };
  // One target for every hour, so no material builds again.
  let env = null, near = null, seen = '', looked = { key: '', clear: true };
  return {
    scene, cam, head, sun, csm, u, sky, deck, hazy, paints, lamps, traffic, sedan,
    selectSedan({ drive, spot }, ahead) {
      if (!sedan) return;
      const replay = drive && sedan.ride;
      sedan.select(drive ? null : group => stand(group, pickSpot(head.places, spot)), ahead);
      // Only the parked sedan casts into the cached maps.
      if (!replay) this.showSet('sedan', sedan.root.visible);
    },
    /** Sets the sun and the moon by their unit directions, the haze and the low air per km, and the sky's fill.
     * key casts the shadows; moonlight is its colour once the sun is down. night, stars, town, glow and lamp are levels in scene light. */
    light({ dir = head.sun, moon = [0, -1, 0], key = dir, moonlight = null, sunShare = 1, night = 0, stars = 0, town = 0, glow = 1, lamp = 0, haze = 0.006, hazeKm = 0.9, air = 0.045, low = 0, lowTop = 40, fill: skyFill = 2.2 } = {}, refresh = true) {
      scene.environmentIntensity = skyFill;
      fill.value = skyFill;
      u.sun.value.set(...dir);
      u.moon.value.set(...moon);
      u.key.value.set(...key);
      Object.entries({ night, stars, town, glow, lamp }).forEach(([k, v]) => { u[k].value = v; });
      for (const l of lamps) l.intensity = l.userData.power * lamp;
      u.air.value = air;
      u.low.value = low;
      u.lowTop.value = lowTop;
      sky.render({ dir, sunE: 20, eyeKm: 0.06, haze, hazeKm });
      const c = sky.sunShare(dir[1]).map(k => k * 20 * sunShare), k = moonlight ?? c, top = Math.max(...k, 1e-6);
      u.sunC.value.set(...c);
      for (const [m, day] of cabin) m.emissiveIntensity = day * Math.min(1, Math.max(...c) / 3);
      u.keyC.value.set(...k);
      sun.color.setRGB(k[0] / top, k[1] / top, k[2] / top);
      sun.intensity = top;
      sun.position.set(...key).multiplyScalar(400);
      if (refresh) this.fill();
    },
    /** True when nothing near stands between the eye and a direction, such as the sun's. It looks again after a move. */
    sees(dir) {
      const key = [...cam.position, dir.x, dir.y, dir.z].map(v => v.toFixed(2)).join();
      if (key === looked.key) return looked.clear;
      ray.set(cam.position, dir);
      ray.far = 400;
      looked = { key, clear: dir.y > -0.02 && !solid.some(m => m.visible && ray.intersectObject(m, false).length) };
      return looked.clear;
    },
    /** Shows or hides a set of parts. Its shadows draw again. */
    showSet(set, on) { for (const mesh of sets[set] ?? []) mesh.visible = on; this.refreshShadows(); },
    refreshShadows() { seen = ''; for (const l of lamps) if (l.castShadow) l.shadow.needsUpdate = true; },
    /** The town's far lamps, as a scene that adds to the picture. depth hides the ones behind a roof. */
    farLamps(depth) {
      const { spots, kind, power } = head.lights, kinds = [LAMP_COLOURS.led, LAMP_COLOURS.sodium, LAMP_COLOURS.flood, LAMP_COLOURS.house, LAMP_COLOURS.beacon];
      const colours = [...data.take(Uint8Array, kind)].flatMap(k => kinds[k]), sorts = [...data.take(Uint8Array, kind)], powers = [...data.take(Uint8Array, power)].map((v, i) => v / 20 * 4 ** (((i * 0.7548776662) % 1) - 0.5)), pulses = sorts.map(k => +(k === 4));
      return makeFarLights(THREE, TSL, { spots: unpack(data, spots), colours, powers, pulses, depth, knobs: airy, peek: 5, gain: 3.2, poolGain: 0.045, through: p => exp(length(p.sub(cameraPosition)).div(-1000).mul(u.air.add(S.hazeMean(cameraPosition, p, u.lowTop).mul(u.low)))) });
    },
    /** Draws the far air's colour again. Call it before each frame. */
    drawHaze: row.draw,
    /** Draws the fill light again, for clouds that moved. */
    fill() {
      env = pmrem.fromScene(room, 0, 0.1, 100, { renderTarget: env });
      scene.environment = env.texture;
      street.value = 1;
      near = pmrem.fromScene(room, 0, 0.1, 100, { renderTarget: near });
      street.value = 0;
      dressed ??= dressCoats();
      mirrorLane();
    },
    probe,
    trialLook: car.set,
    /** Captures the lane again, after a part or the sedan moved. */
    mirrorLane,
    /** pov: bearing and pitch in degrees, lens in mm; metres from the eye down the alley, to its right and up. The eye keeps its height over the asphalt. */
    look({ bearing, pitch, lens, ahead = 0, side = 0, lift = 0 }, w, h) {
      const b = bearing * Math.PI / 180, p = pitch * Math.PI / 180, { ahead: way, z } = head.lane, at = Math.max(0, Math.min(z.length - 1.001, ahead)), i = Math.floor(at), rise = z[i] + (z[i + 1] - z[i]) * (at - i) - z[0];
      cam.position.set(head.eye[0] + way[0] * ahead - way[2] * side, head.eye[1] + lift + rise, head.eye[2] + way[2] * ahead + way[0] * side);
      cam.fov = 2 * Math.atan(12 / lens) * 180 / Math.PI;
      cam.aspect = w / h;
      cam.lookAt(cam.position.x + Math.sin(b) * Math.cos(p), cam.position.y + Math.sin(p), cam.position.z - Math.cos(b) * Math.cos(p));
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      // The scene stands still, so its shadows draw only after a move.
      const now = [...cam.matrixWorld.elements, cam.fov, cam.aspect, ...u.key.value].join();
      if (now === seen) return;
      // The first frame makes the shadow cameras.
      if (!csm.lights.length) return;
      seen = now;
      csm.updateFrustums();
      for (const l of csm.lights) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }
    },
  };
}
