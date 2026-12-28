import * as G from 'three/webgpu';
import { createNoise2D } from 'simplex-noise';
import { OIL, RIM } from './explosion-directed.js';
import { ease } from './explosion-shot.js';

const TAU = Math.PI * 2, up = new G.Vector3(0, 1, 0);
const steel = 0x626975, light = 0xb4b2a9, iron = 0x333338, rust = 0x9a492a, safety = 0xdf931e;
const seed = n => () => ((n = (1664525 * n + 1013904223) >>> 0) / 4294967296);

// Vertical runoff on the shell plating. The pads use the same aggregate at a finer scale.
function finish(shell) {
  const random = seed(43), n = createNoise2D(random);
  const w = 1024, h = shell ? 128 : 1024, data = new Uint8Array(w * h * 4);
  for (let x = 0; x < w; x++) {
    const stain = shell ? random() ** 6 * 0.29 + (x % 32 === 0 ? 0.19 : 0) : 0;
    for (let y = 0; y < h; y++) {
      const a = (y * w + x) * 4, v = y / h;
      const pits = n(x / 4, y / (shell ? 64 : 4));
      const cloud = n(x / 84, y / 84);
      const base = shell ? 222 + 14 * cloud + 10 * pits : 164 + 37 * cloud + 22 * pits;
      const value = base - (shell ? 16 : 47) * random();
      const dirt = stain * v + (shell ? 0.29 * Math.exp(-v * 20) : 0);
      data[a] = value * (1 - dirt * 0.67);
      data[a + 1] = value * (1 - dirt * 0.89);
      data[a + 2] = value * (1 - dirt);
      data[a + 3] = 255;
    }
  }
  const map = new G.DataTexture(data, w, h);
  map.wrapS = map.wrapT = G.RepeatWrapping;
  if (!shell) map.repeat.setScalar(34);
  map.generateMipmaps = true;
  map.minFilter = G.LinearMipmapLinearFilter;
  map.magFilter = G.LinearFilter;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

// One draw per profile. Coordinates of fittings are in the tank's frame.
export function parts(scene) {
  const batches = new Map(), pose = new G.Object3D();
  const add = (name, c, x, y, z, w, h, d, axis) => {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    if (axis) pose.quaternion.setFromUnitVectors(up, axis);
    else pose.quaternion.identity();
    pose.updateMatrix();
    if (!batches.has(name)) batches.set(name, []);
    batches.get(name).push([pose.matrix.clone(), new G.Color(c)]);
  };
  const box = (x, y, z, w, h, d, c) => add('box', c, x, y, z, w, h, d);
  const drum = (x, y, z, r, h, c) => add('drum', c, x, y, z, r, h, r);
  const lamp = (x, y, z, r = 4, c = 0xffb76b, k = 8) => add('lamp', new G.Color(c).multiplyScalar(k), x, y, z, r, r, r);
  const pipe = (a, b, r, c = steel) => {
    const mid = new G.Vector3(...a).lerp(new G.Vector3(...b), 0.5);
    const dir = new G.Vector3(...b).sub(new G.Vector3(...a));
    add('pipe', c, ...mid.toArray(), r, dir.length(), r, dir.normalize());
  };
  function build() {
    const profiles = {
      box: () => new G.BoxGeometry(), drum: () => new G.CylinderGeometry(1, 1, 1, 96),
      pipe: () => new G.CylinderGeometry(1, 1, 1, 10), lamp: () => new G.IcosahedronGeometry(1, 1),
    };
    for (const [name, list] of batches) {
      const lit = name !== 'lamp';
      const material = lit ? new G.MeshStandardMaterial({
        map: name === 'drum' ? finish(true) : null,
        roughness: name === 'drum' ? 0.54 : 0.72, metalness: name === 'pipe' ? 0.25 : 0.08,
      }) : new G.MeshBasicMaterial();
      const mesh = new G.InstancedMesh(profiles[name](), material, list.length);
      mesh.castShadow = mesh.receiveShadow = lit;
      list.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c); });
      scene.add(mesh);
    }
    batches.clear();
  }
  return { box, drum, lamp, pipe, build };
}

export function basin(scene) {
  const n = createNoise2D(seed(308));
  const geo = new G.PlaneGeometry(60000, 60000, 448, 448).rotateX(-Math.PI / 2);
  const p = geo.attributes.position, colors = new Float32Array(p.count * 3);
  const c = new G.Color(), rock = new G.Color(0x323841);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let ridge = 0;
    for (let f = 1 / 13500, a = 0.55; a > 0.004; f *= 2.12, a *= 0.46) {
      ridge += a * (1 - Math.abs(n(x * f, z * f)));
    }
    const wall = ease(7100, 17400, Math.hypot(x, z)) * (1 - ease(1200, 8000, z));
    p.setY(i, -0.5 + wall * (500 + 1450 * ridge ** 2));
    c.set(0x635850).lerp(rock, wall).multiplyScalar(0.8 + n(x / 920, z / 920) * 0.17).toArray(colors, i * 3);
  }
  geo.setAttribute('color', new G.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const land = new G.Mesh(geo, new G.MeshStandardMaterial({ map: finish(false), vertexColors: true, roughness: 0.98 }));
  land.receiveShadow = true;
  scene.add(land);
}

function tank({ drum, pipe, lamp }, x, z, r, h, paint, stair, open = false) {
  const at = (a, y, offset = 0) => [x + Math.sin(a) * (r + offset), y, z + Math.cos(a) * (r + offset)];
  drum(x, 6, z, r + 19, 12, 0x867c70);
  for (let i = 0; i < 7; i++) {
    const y = 12 + (h - 12) * i / 7, dy = (h - 12) / 7;
    const coat = new G.Color(paint).multiplyScalar(open ? 1 - i * 0.145 : 1 - 0.045 * (i % 3));
    drum(x, y + dy / 2, z, r, dy, coat);
    drum(x, y, z, r + 1, 1.8, steel);
  }
  drum(x, h - 44, z, r + 1.6, 12, open ? iron : rust);
  drum(x, h, z, r + 6, 5, steel);
  drum(x, h + 3, z, r - 3, 2, open ? 0x1d1714 : 0x8b8984);
  for (let i = 0; i < 56; i++) {
    const a = i * TAU / 56, b = (i + 1) * TAU / 56;
    if (open && (i < 6 || i > 44)) continue;
    pipe(at(a, h), at(a, h + 24), 1.2);
    pipe(at(a, h + 24), at(b, h + 24), 1.4, safety);
    pipe(at(a, h + 12), at(b, h + 12), 1);
    if (!open && !(i % 7)) pipe(at(a, h + 5, -8), [x, h + 5, z], 2.5);
  }
  // The stair and its handrail follow the same helix.
  const point = (i, lift, out) => at(stair - 1.53 * (1 - i / 56), 12 + (h - 12) * i / 56 + lift, out);
  for (let i = 0; i < 56; i++) {
    pipe(point(i, 0, 2), point(i, 0, 26), 4.2, steel);
    pipe(point(i, 0, 25), point(i + 1, 0, 25), 3, iron);
    pipe(point(i, 23, 25), point(i + 1, 23, 25), 1.6, safety);
    if (!(i % 4)) pipe(point(i, 0, 25), point(i, 23, 25), 1.5);
  }
  for (const a of [stair + 0.26, stair + 0.34, stair + 2.4]) {
    pipe(at(a, 14, 14), at(a, h + 13, 14), 6, light);
    pipe(at(a, h + 13, 20), at(a, h + 13, -21), 6, light);
    for (let y = 24; y < h; y += 61) pipe(at(a, y, 14), at(a, y + 4, 14), 9, iron);
  }
  if (!open) lamp(...at(stair, h + 27, 25));
}

function stills(kit, random) {
  const { box, drum, lamp, pipe } = kit;
  for (const [cx, cz, high] of [[-2440, -2980, 1420], [-980, -4650, 820], [1310, -3370, 1220], [3570, -2480, 990], [5460, -3980, 1740]]) {
    for (let i = 0; i < 7; i++) {
      const x = cx + (i % 4) * 246, z = cz - Math.floor(i / 4) * 435 + 80 * random();
      const h = high * (i ? 0.18 + 0.72 * random() : 1), r = 32 + random() * 55;
      drum(x, h / 2, z, r, h, i % 3 ? steel : 0x918982);
      drum(x, h + 11, z, r * 0.88, 22, steel);
      for (let y = h - 35; y > 0; y -= 130) {
        drum(x, y, z, r + 24, 9, iron);
        drum(x, y + 19, z, r + 23, 2, steel);
        lamp(x, y + 13, z + r + 20, 3);
      }
      for (const side of [-1, 1]) pipe([x + side * (r + 8), 0, z], [x + side * (r + 8), h, z], 7, light);
      if (i < 2) lamp(x, h + 27, z, 7, 0xff2810, 14);
    }
    const x = cx - 233;
    for (let j = 0; j < 9; j++) {
      const y = 110 * j;
      box(x, y + 110, cz, 168, 8, 155, iron);
      for (const sign of [-1, 1]) {
        const a = [x + sign * 72, y, cz + 68];
        pipe(a, [a[0], y + 110, a[2]], 6);
        pipe(a, [x - sign * 72, y + 110, a[2]], 3);
      }
      if (!(j % 2)) lamp(x + 72, y + 122, cz + 71);
    }
    pipe([x, 0, cz], [x, 1260, cz], 24, iron);
    lamp(x, 1264, cz, 6, 0xff3612, 12);
  }
  for (let i = 0; i < 45; i++) {
    const x = i * 390 - 8500, z = -5500 - 1300 * random(), h = 90 + 220 * random();
    box(x, h / 2, z, 363, h, 300, iron);
    box(x, h + 6, z, 376, 12, 320, steel);
    const stack = 110 + random() ** 2 * 490;
    for (const offset of [-94, 0, 94]) {
      drum(x + offset, h + stack / 2, z, 32, stack, steel);
      drum(x + offset, h + stack - 24, z, 34, 24, iron);
      lamp(x + offset, h - 24, z + 154, 5);
    }
    if (stack > 380) lamp(x, h + stack + 4, z, 5, 0xff2117);
  }
}

function manifold({ box, drum, pipe, lamp }, x, z) {
  box(x, 6, z, 288, 12, 210, steel);
  for (const dx of [-95, -31, 33, 97]) {
    const a = x + dx;
    box(a, 24, z, 38, 24, 152, iron);
    pipe([a, 52, z - 67], [a, 52, z + 67], 19, steel);
    for (let i = -3; i <= 3; i++) pipe([a, 52, z + 14 * i], [a, 52, z + 14 * i + 4], 22, iron);
    pipe([a, 52, z + 65], [a, 52, z + 124], 10, rust);
    pipe([a, 52, z + 124], [a, 4, z + 124], 10, rust);
    drum(a, 91, z - 54, 7, 61, light);
    drum(a, 119, z - 54, 15, 5, safety);
  }
  for (const dx of [-142, 142]) for (const dz of [-101, 101]) box(x + dx, 88, z + dz, 7, 176, 7, steel);
  box(x, 178, z, 314, 9, 237, 0x545866);
  lamp(x, 166, z + 91, 7);
}

function pipeRacks({ box, pipe, lamp }) {
  for (const [z, h] of [[718, 49], [1810, 127], [-1600, 215]]) {
    for (let x = -5100; x <= 5100; x += 255) {
      for (const side of [-1, 1]) {
        const a = z + side * 72;
        box(x, h / 2, a, 13, h, 13, iron);
        box(x, 6, a, 36, 12, 36, steel);
        if (h > 60 && !(x % 510)) pipe([x, 10, a], [x + 255, h, a], 4, steel);
      }
      box(x, h, z, 18, 12, 170, steel);
      if (!(x % 1020)) {
        const y = h + 130;
        pipe([x, 0, z - 90], [x, y, z - 90], 3, iron);
        pipe([x, y, z - 90], [x, y, z - 44], 3);
        box(x, y, z - 44, 18, 7, 24, iron);
        lamp(x, y - 6, z - 44, 6);
      }
    }
    for (let i = -2; i <= 2; i++) {
      const y = h + 18, a = z + i * 32;
      pipe([-5100, y, a], [5100, y, a], 12, i === 1 ? rust : light);
      for (let x = -4700; x <= 4700; x += 391) pipe([x, y, a], [x + 7, y, a], 15, iron);
    }
  }
  for (const x of [-2340, -580, 580, 2320, 3140]) {
    for (let i = 0; i < 3; i++) {
      const a = x + i * 33;
      pipe([a, 67, 718], [a, 67, 982], 12, i ? steel : rust);
      pipe([a, 67, 982], [a, 144, 982], 12, i ? steel : rust);
      pipe([a, 144, 982], [a, 144, 1810], 12, i ? steel : rust);
    }
    box(x + 33, 65, 1288, 117, 130, 22, iron);
  }
}

export function makeRefinery() {
  const scene = new G.Scene(), kit = parts(scene);
  basin(scene);
  tank(kit, 0, 0, 354, RIM, 0x786055, 0.17, true);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      tank(kit, side * (1000 + i * 831), 94 - i * 108, 302, 272, i % 2 ? 0xaaa498 : 0xe5e1d4, 0.36 - side * 0.42);
      tank(kit, side * (1250 + i * 943), -940, 381, 370, 0x998d7d, 0.74);
    }
  }
  stills(kit, seed(4207));
  for (const x of [-1490, -520, 523, 1510, 2350]) manifold(kit, x, 226);
  pipeRacks(kit);
  kit.build();
  scene.fog = new G.Fog(new G.Color(0.32, 0.265, 0.26), 8350, 26400);
  const key = new G.DirectionalLight(new G.Color(...OIL.direct), 2.05);
  key.position.fromArray(OIL.sun).setLength(10000);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -4900, right: 4900, bottom: -3700, top: 3700, near: 500, far: 18600 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.normalBias = 2;
  key.shadow.bias = -0.00008;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  const fire = new G.PointLight(0xff8737, 0, 4400);
  const pool = new G.PointLight(0xff5815, 0, 2450);
  pool.position.set(0, RIM + 104, 0);
  scene.add(key, fire, pool, new G.HemisphereLight(new G.Color(...OIL.fill), 0x231e21, 1.6));
  return {
    scene,
    update(t, light, calm) {
      const ripple = calm ? 1 : 1 + 0.09 * Math.sin(t * 4.7) + 0.06 * Math.cos(t * 7.9);
      fire.position.fromArray(light.at);
      fire.intensity = (light.heat + 2 * light.flash) * 2.25e6;
      pool.intensity = Math.min(1, light.heat) * ripple * 2e6;
    },
    dispose() {
      key.shadow.dispose();
      scene.traverse(m => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
        if (m.isInstancedMesh) m.dispose();
      });
    },
  };
}
