import * as G from 'three/webgpu';
import { basin, parts } from './explosion-refinery.js';
import { LAUNCH, RUPTURE, SECTIONS, sectionAt } from './explosion-directed.js';
import { ease } from './explosion-shot.js';

const red = 0xb74325, paint = 0xe8e7df, metal = 0x7b8389, dark = 0x272e36, yellow = 0xe8a331;
const tau = 2 * Math.PI;
const polar = (r, a, y) => [r * Math.sin(a), y, r * Math.cos(a)];

// Each moving part has its origin at the centre of the section it carries.
function vehicle(scene) {
  const pieces = SECTIONS.map(section => {
    const { x, y } = section;
    const pivot = new G.Group(), body = new G.Group();
    pivot.position.set(x, y, 0);
    body.position.y = -y;
    pivot.add(body);
    scene.add(pivot);
    return { pivot, body, section };
  });
  const part = name => pieces.find(p => p.section.name === name).body;
  function shell(parent, profile, color) {
    const geo = new G.LatheGeometry(profile.map(([r, y]) => new G.Vector2(r, y)), 96);
    const skin = new G.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.12, side: G.DoubleSide });
    const m = new G.Mesh(geo, skin);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
  }
  const lower = part('lower'), upper = part('upper');
  const low = parts(lower), top = parts(upper);
  shell(lower, [[0, 190], [78, 190], [95, 233], [95, 832], [89, 853], [0, 853]], paint);
  shell(upper, [[95, 853], [95, 1180], [113, 1223], [113, 1340], [111, 1376],
    [104, 1413], [90, 1451], [66, 1491], [30, 1531], [10, 1546], [0, 1549]], paint);
  for (const [y, h, c] of [[238, 32, dark], [280, 6, metal], [711, 9, metal], [785, 87, dark], [844, 16, red]]) {
    low.drum(0, y, 0, 96, h, c);
  }
  shell(upper, [[95, 853], [96, 854], [96, 888], [95, 889]], dark);
  shell(upper, [[0, 897], [90, 897], [90, 856], [94, 856]], dark);
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6;
    top.pipe(polar(38, a, 896), polar(38, a, 859), 16, metal);
    top.pipe(polar(38, a, 863), polar(38, a, 858), 13, dark);
  }
  for (const [y, h, r, c] of [[904, 5, 96, metal], [1156, 14, 96, red],
    [1232, 14, 114, dark], [1251, 4, 114, metal], [1332, 2, 114, metal]]) top.drum(0, y, 0, r, h, c);
  for (let i = 0; i < 48; i++) {
    const a = tau * i / 48;
    low.pipe(polar(95, a, 741), polar(95, a, 830), 1.65, i % 6 < 3 ? dark : metal);
    if (!(i % 6)) {
      low.pipe(polar(95, a, 287), polar(95, a, 710), 2.1, lightGrey(i));
      top.pipe(polar(95, a, 905), polar(95, a, 1152), 1.6, metal);
      top.pipe(polar(113, a, 1236), polar(113, a, 1332), 1.2, lightGrey(i));
    }
  }
  low.box(0, 495, 96, 17, 468, 7, red);
  low.box(0, 495, 100, 5, 468, 2, paint);
  top.box(0, 1048, 95, 20, 104, 4, red);
  top.box(0, 1048, 98, 21, 12, 3, paint);
  for (const side of [-1, 1]) {
    const booster = part(side < 0 ? 'left' : 'right');
    const kit = parts(booster);
    shell(booster, [[0, 146], [34, 146], [44, 207], [44, 802], [42, 828], [33, 869], [15, 917], [0, 942]], paint);
    for (const y of [219, 405, 599, 790]) {
      kit.drum(0, y, 0, 45, y === 790 ? 27 : 8, y === 790 ? red : dark);
      kit.drum(0, y + 18, 0, 44.7, 3, metal);
    }
    kit.pipe([0, 231, 44], [0, 774, 44], 3.8, metal);
    for (const y of [252, 678]) kit.box(-side * 46, y, 0, 16, 35, 28, dark);
    kit.build();
    low.drum(side * 40, 167, 0, 34, 46, dark);
  }
  low.build();
  top.build();
  for (const { pivot } of pieces) pivot.traverse(m => {
    if (m.material) m.userData.paint = m.material.color.clone();
  });
  return t => {
    const scorch = 1 - 0.82 * ease(RUPTURE + 0.09, RUPTURE + 1.28, t);
    for (const { pivot, section } of pieces) {
      const { x, y, z, tilt, yaw } = sectionAt(section, t);
      pivot.position.set(x, y, z);
      pivot.rotation.set(0, yaw, tilt, 'YXZ');
      pivot.traverse(m => {
        if (m.material) m.material.color.copy(m.userData.paint).multiplyScalar(scorch);
      });
    }
  };
}

function lightGrey(i) { return i % 12 ? 0xa2a5a6 : 0xc6c7c0; }

function tower({ box, pipe, lamp }, x, z, w, height, floors, service = false) {
  const thick = service ? 8 : 4.7;
  const corner = (i, y) => [x + (i === 1 || i === 2 ? 1 : -1) * w / 2, y, z + (i < 2 ? -1 : 1) * w / 2];
  for (let j = 0; j < floors; j++) {
    const below = j * height / floors, y = (j + 1) * height / floors;
    const c = service ? red : j % 6 < 3 ? paint : red;
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      pipe(corner(i, below), corner(i, y), thick, c);
      pipe(corner(i, y), corner(next, y), thick * 0.68, c);
      pipe(corner(i, below), corner(next, y), thick * 0.51, c);
      pipe(corner(i, y), corner(next, below), thick * 0.51, c);
    }
    if (service) {
      box(x, y, z, w + 45, 12, w + 42, dark);
      box(x, y - 5, z + w / 2 + 21, w + 45, 7, 4, paint);
      for (let i = -3; i <= 3; i++) {
        const a = [x + i * 35, y, z + w / 2 + 20];
        pipe(a, [a[0], y + 25, a[2]], 1.45, yellow);
      }
      box(x, y + 25, z + w / 2 + 20, 210, 3, 3, yellow);
      lamp(x - w / 2, y - 13, z + w / 2, 4.2);
    }
  }
  if (service) {
    box(x - 34, height / 2, z, 68, height, 80, steelGrey);
    for (let i = 0; i < 4; i++) pipe([x - 111, 0, z + i * 18], [x - 111, height, z + i * 18], 6, i % 2 ? metal : paint);
    for (const y of [362, 730, 1004, 1268]) {
      const end = y > 1200 ? -106 : -90;
      box((end + x + 90) / 2, y, -33, end - x - 90, 17, 58, dark);
      for (const a of [-57, -9]) {
        pipe([x + 89, y - 80, a], [end, y, a], 5.2, red);
        pipe([x + 89, y + 24, a], [end, y + 24, a], 2, yellow);
        for (let k = end; k > x + 90; k -= 30) pipe([k, y, a], [k, y + 24, a], 1.4, yellow);
      }
    }
    box(x, height + 34, z, 148, 62, 133, paint);
    box(x, height + 42, z + 67, 130, 18, 2, dark);
    box(x, height + 69, z, 159, 9, 141, dark);
  }
  pipe([x, height, z], [x, height + 163, z], 4.8, paint);
  lamp(x, height + 164, z, 7, 0xff2912, 19);
}

const steelGrey = 0x535c63;
function pad(kit) {
  const { box, pipe, drum, lamp } = kit;
  tower(kit, -321, -74, 178, 1380, 12, true);
  for (const x of [-1260, 1260]) {
    tower(kit, x, -910, 80, 1804, 18);
    for (const sign of [-1, 1]) pipe([x, 1430, -910], [x + sign * 593, 0, -1270], 1.3, dark);
  }
  const line = v => [1260 * v, 1967 - (1 - v * v) * 83, -910];
  for (let i = -32; i < 32; i++) pipe(line(i / 32), line((i + 1) / 32), 1.3, dark);
  box(-87, 129, -42, 725, 29, 461, dark);
  for (let i = -3; i <= 2; i++) {
    const x = i * 116 - 24;
    box(x, 59, -42, 56, 118, 391, steelGrey);
    pipe([x, 15, 161], [x + 91, 113, 161], 7, metal);
    lamp(x, 136, 191, 4, 0xffda98);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 25; i++) {
      const x = -87 + side * (375 + i * 25), h = (25 - i) * 4.7;
      box(x, h / 2, -42, 25, h, 392, 0x767474);
    }
    for (let i = 0; i < 10; i++) {
      const x = side * (689 + i * 162);
      box(x, 38, 248, 16, 76, 109, dark);
      for (let j = 0; j < 3; j++) pipe([x, 85, 212 + j * 36], [x + side * 162, 85, 212 + j * 36], 11, j ? metal : paint);
    }
    for (let i = 0; i < 34; i++) {
      const z = 385 + i * 151;
      box(side * 240, 2, z, 7, 3, 82, yellow);
      lamp(side * 267, 8, z, 4, 0xffd69c, 4);
    }
    for (let i = 0; i < (side < 0 ? 3 : 5); i++) {
      const x = side * (1700 + i * 316), h = i === 0 && side < 0 ? 643 : 298 + 83 * (i % 2);
      const z = -1700 - i * 119;
      drum(x, h / 2, z, 115, h, paint);
      for (let j = 1; j < 5; j++) drum(x, j * h / 5, z, 117, 5, metal);
      drum(x, h, z, 119, 13, dark);
      for (const dx of [-29, 29]) {
        pipe([x + dx, 0, z + 115], [x + dx, h + 19, z + 115], 5, metal);
        pipe([x + dx, h + 19, z + 115], [x + dx, h + 19, z + 22], 5, metal);
      }
      lamp(x, h + 12, z, 6, 0xff2810);
    }
    for (let i = 0; i < 21; i++) {
      const x = side * (1300 + i * 114);
      box(x, 49, -1360, 6, 98, 6, metal);
      for (const y of [52, 88]) pipe([x, y, -1360], [x + side * 114, y, -1360], 1.8, dark);
      if (i % 4 === 0) {
        pipe([x, 0, -1370], [x, 230, -1370], 4, metal);
        box(x, 230, -1370, 60, 12, 16, dark);
        for (const dx of [-20, 0, 20]) lamp(x + dx, 225, -1360, 5, 0xffd6a1);
      }
    }
    for (let i = 0; i < 15; i++) {
      const z = 1900 + i * 164;
      box(side * 556, 26, z, 32, 52, 158, 0x766e61);
      box(side * 556, 55, z, 27, 6, 158, 0xa09789);
      if (!(i % 3)) box(side * 556, 56, z, 29, 8, 40, yellow);
    }
  }
  box(0, 0, 2960, 611, 2, 5600, 0x404248);
  for (let i = 0; i < 23; i++) {
    box(0, 1.5, 388 + i * 227, 593, 1, 3, dark);
    box(0, 1.5, 462 + i * 227, 7, 1, 101, 0xbcb699);
  }
  for (let i = 0; i < 24; i++) {
    const x = i * 541 - 6100, y = 98 + (1 + Math.sin(i * 41)) * 70;
    box(x, y / 2, -4300, 490, y, 834, 0xa0a6a7);
    box(x, y, -4300, 510, 11, 856, steelGrey);
    for (let k = -3; k <= 3; k++) box(x + k * 63, y - 31, -3880, 49, 20, 6, dark);
  }
}

// A deterministic spray of tumbling sheet metal. Each piece follows its own arc on seek.
function fragments(scene) {
  const mesh = new G.InstancedMesh(new G.BoxGeometry(), new G.MeshStandardMaterial({ roughness: 0.47, metalness: 0.35 }), 410);
  const pose = new G.Object3D();
  let seed = 8264;
  const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const pieces = Array.from({ length: mesh.count }, (_, i) => {
    const a = rand() * tau, v = 190 + 880 * rand() ** 2;
    mesh.setColorAt(i, new G.Color([paint, dark, metal, red][i % 4]));
    return { vx: v * Math.sin(a), vz: v * Math.cos(a), vy: rand() * 950 - 25,
      y: 300 + rand() * 682, size: 3 + 29 * rand() ** 4, delay: 0.4 * rand(), spin: 1.3 + 5 * rand() };
  });
  mesh.instanceMatrix.setUsage(G.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return t => {
    mesh.visible = t >= RUPTURE && t < RUPTURE + 7;
    if (!mesh.visible) return;
    pieces.forEach(({ vx, vy, vz, y, size, delay, spin }, i) => {
      const u = Math.max(0, t - RUPTURE - delay), k = (1 - Math.exp(-0.42 * u)) / 0.42;
      pose.position.set(vx * k, y + vy * k - 101 * u * u, vz * k);
      pose.rotation.set(spin * u, i + u, spin * u * 1.3);
      pose.scale.set(size, size * 0.33, size * 0.087);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

export function makePad() {
  const scene = new G.Scene(), kit = parts(scene);
  basin(scene);
  pad(kit);
  kit.build();
  const ship = vehicle(scene), debris = fragments(scene);
  scene.fog = new G.Fog(new G.Color(0.34, 0.44, 0.57), 7630, 22900);
  const key = new G.DirectionalLight(new G.Color(...LAUNCH.direct), 2.25);
  key.position.fromArray(LAUNCH.sun).setLength(10000);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -3300, right: 3300, bottom: -2900, top: 2900, near: 500, far: 18000 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.normalBias = 1.9;
  key.shadow.bias = -0.00006;
  key.shadow.autoUpdate = false;
  const fire = new G.PointLight(0xff9137, 0, 4210);
  scene.add(key, fire, new G.HemisphereLight(new G.Color(...LAUNCH.fill), 0x373537, 2.1));
  let last;
  return {
    scene,
    update(t, light) {
      ship(t);
      debris(t);
      const phase = Math.min(5, Math.max(0, t - RUPTURE));
      if (last !== phase) key.shadow.needsUpdate = true;
      last = phase;
      fire.position.fromArray(light.at);
      fire.intensity = (light.heat + light.flash * 2) * (0.19 + 2.1 * ease(RUPTURE, RUPTURE + 0.18, t)) * 1e6;
    },
    dispose() {
      key.shadow.dispose();
      scene.traverse(m => {
        m.material?.map?.dispose();
        m.geometry?.dispose();
        m.material?.dispose();
        if (m.isInstancedMesh) m.dispose();
      });
    },
  };
}
