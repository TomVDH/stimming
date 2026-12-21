import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry,
  InstancedMesh, Material, MeshBasicMaterial, MeshLambertMaterial, Object3D, PointLight, Scene,
} from 'three';

// Each batch shares a material and one unit shape.
function batch(scene: Scene, geometry: BufferGeometry, material: Material) {
  const items: { transform: Object3D; colour: Color }[] = [];
  function put(x: number, y: number, z: number, w: number, h: number, d: number,
    colour: number | Color, roll = 0, yaw = 0, pitch = 0) {
    const transform = new Object3D();
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(pitch, yaw, roll);
    transform.updateMatrix();
    items.push({ transform, colour: new Color(colour) });
  }
  function finish() {
    const mesh = new InstancedMesh(geometry, material, items.length);
    items.forEach(({ transform, colour }, i) => {
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, colour);
    });
    items.length = 0;
    scene.add(mesh);
    return mesh;
  }
  return { put, finish };
}

export function town(scene: Scene) {
  let seed = 208;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = (list: number[]) => list[Math.floor(rand() * list.length)];
  const stone = new MeshLambertMaterial();
  const cube = new BoxGeometry();
  const blocks = batch(scene, cube, stone);
  const lamps = batch(scene, cube, new MeshBasicMaterial());
  const foliage = batch(scene, new DodecahedronGeometry(.5), stone);
  const spires = batch(scene, new ConeGeometry(.7, 1, 4), stone);
  const tanks = batch(scene, new CylinderGeometry(.5, .5, 1, 24), stone);
  const box = blocks.put, lit = lamps.put;
  const amber = new Color(6, 2.2, .47), iron = 0x252536;
  const dark = 0x121828;
  box(0, -1, 0, 1000, 2, 1000, 0x374744);
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = i * 47, z = j * 37;
    box(x, .01, z, 46, .02, 36, pick([0x424640, 0x2f4242, 0x494337, 0x263c39]));
    if (Math.abs(x) < 155 && Math.abs(z) < 165)
      for (let k = -21; k <= 21; k += 1.4) box(x + k, .035, z, .38, .03, 35, 0x303736);
  }

  function tree(x: number, z: number, h: number) {
    box(x, h * .33, z, .32, h * .66, .32, iron);
    for (let k = 0; k < 3; k++) {
      foliage.put(x + rand() - .5, h * (.56 + .12 * k), z + rand() - .5,
        2 + rand(), h * .54, 2 + rand(), pick([0x182824, 0x27352c, 0x373126]), rand() * .35);
    }
  }

  function home(x: number, z: number, w: number, front: number) {
    const h = rand() < .72 ? 5.9 : 3.6;
    const d = 7 + rand() * 3, roof = pick([0x463942, 0x262936, 0x814734, 0x523a34]);
    const brick = pick([0xb58063, 0x974e39, 0xa9a59b, 0x733d32, 0xc3ac94, 0x824636]);
    box(x, h / 2, z, w, h, d, brick);
    const slope = .61;
    for (const s of [-1, 1]) {
      const ridge = d * Math.tan(slope) / 2;
      box(x, h + ridge / 2, z + s * d / 4, w + .38, .32, (d / 2 + .5) / Math.cos(slope),
        roof, 0, 0, s * slope);
      // The ridge follows the street.
      const steps = 9;
      if (s === 1) for (let i = 0; i < steps; i++)
        box(x, h + ridge * (i + .5) / steps, z, w, ridge / steps, d * (1 - (i + 1) / steps) + .05, brick);
      for (let i = 0; i < 3; i++) for (let y = 1.7; y < h; y += 2.8) {
        const wx = x + (i - 1) * w * .31;
        const wz = z + s * (d / 2 + .05);
        const door = i === 0 && y < 2 && s === front;
        box(wx, door ? 1.25 : y, wz, 1.56, door ? 2.5 : 1.65, .14, iron);
        if (!door && rand() < .39) {
          lit(wx, y, wz + s * .09, 1.28, 1.35, .06, amber.clone().multiplyScalar(.08 + rand() * .44));
          box(wx, y, wz + s * .14, .1, 1.35, .05, iron);
        }
      }
    }
    box(x - w * .28, h + 2, z, .85, 5, .85, brick);
    box(x, 1.45, z - front * (d / 2 + 2), w * .72, 2.9, 4, brick);
    box(x, 3, z - front * (d / 2 + 2), w * .75, .22, 4.3, iron);
    box(x - w * .5, .68, z - front * 10, .78, 1.36, 11, 0x213328);
    if (rand() < .65) tree(x + w * .3, z - front * 12, 5 + rand() * 6);
  }

  for (const z of [-147, -85, 35, 112]) {
    box(0, .07, z, 560, .1, 9, 0x61606a);
    box(0, .13, z, 560, .06, 6.5, 0x282d39);
    for (let x = -246; x < 246; x += 7) box(x, .17, z, 2.8, .02, .13, 0xbbb8a7);
    for (const s of [-1, 1]) {
      for (let x = -205; x < 205;) {
        const w = 6.4 + rand() * 4;
        if (Math.abs(x + 41) > 11 && !(z === 35 && s < 0 && x > -96 && x < 85)
          && !(z === -85 && s > 0 && x > -25 && x < 110) && rand() < .85)
          home(x, z + s * (10 + rand() * 2), w, -s);
        x += w + 1 + rand() * 4;
      }
    }
    for (let x = -163; x < 170; x += 18) {
      box(x, 3.2, z + 3.6, .17, 6.4, .17, iron);
      box(x, 6.4, z + 3, .18, .2, 1.45, iron);
      lit(x, 6.3, z + 2.4, .5, .24, 1, amber);
    }
  }
  box(-41, .2, 0, 7, .06, 450, 0x41444d);
  for (let z = -145; z <= 130; z += 8) {
    if ([-147, -85, 35, 82, 112].every(r => Math.abs(r - z) > 7)) tree(-46, z, 8 + rand() * 7);
  }
  for (let i = 0; i < 140; i++) tree(rand() * 375 - 184, -108 + rand() * 12, 5 + rand() * 10);
  for (let x = -150; x < 145; x += 8) tree(x, 72, rand() * 6 + 10);
  box(0, .1, 82, 650, .08, 14, 0x42464d);
  box(0, .16, 82, 650, .04, 11, 0x455f79);
  // The church marks the bend into the village.
  const cx = -66;
  box(cx, .09, -9, 26, .1, 44, 0x384238);
  box(cx, .16, 19, 3.8, .08, 24, 0x73685e);
  for (const s of [-1, 1]) {
    box(cx + 12 * s, .7, -9, 1, 1.4, 43, 0x26392d);
    box(cx + 7 * s, .7, 12, 9, 1.4, 1, 0x26392d);
    for (let z = -28; z < 10; z += 6) {
      box(cx + s * 9.5, .5, z, 1, .9, .35, 0x958d87);
      box(cx + s * 9.5, .26, z + 1, 1, .3, 2, 0x676062);
    }
  }
  box(cx, 5, -13, 13, 10, 29, 0x927564);
  for (const s of [-1, 1]) {
    box(cx + 3.3 * s, 13, -13, 9.6, .6, 30, iron, -s * .74);
    for (let z = -25; z < 0; z += 4) {
      box(cx + s * 6.6, 4.6, z, 1, 9.2, .8, 0x958470);
      lit(cx + s * 6.55, 6.1, z + 2, .2, 5, 1.2, 0xf69b54);
    }
  }
  box(cx, 11.5, 3, 8, 23, 8, 0x967461);
  box(cx, 2.4, 7.1, 3.5, 4.8, .36, 0xb59a87);
  box(cx, 2.1, 7.35, 2.8, 4.2, .2, 0x312536);
  box(cx, 13, 7.1, 2.9, 2.9, .25, iron);
  lit(cx, 13, 7.3, .14, 2, .1, 0xffcb82);
  lit(cx + .36, 13, 7.3, .8, .14, .1, 0xffcb82);
  for (const y of [10, 16, 22]) box(cx, y, 3, 8.7, .48, 8.7, 0xb1a08d);
  for (const offset of [-1.4, 1.4]) {
    box(cx + offset, 19, 7, 1.4, 3.8, .25, dark);
    box(cx + 4, 19, 3 + offset, .25, 3.8, 1.4, dark);
  }
  spires.put(cx, 32, 3, 9.4, 19, 9.4, iron, 0, Math.PI / 4);
  box(cx, 42, 3, .24, 3, .24, iron);
  box(cx, 42.5, 3, 1.6, .2, .2, iron);

  function range(x: number, z: number, n: number, length: number, tint: Color, on = true) {
    const glass = new MeshBasicMaterial();
    const panes = batch(scene, cube, glass);
    const width = n * 5;
    for (let i = 0; i < n; i++) {
      const a = x - width / 2 + 2.5 + i * 5;
      for (const s of [-1, 1]) {
        const pitch = -s * .43;
        const px = a + 1.25 * s;
        panes.put(px, 5.05, z, 2.76, .12, length, new Color().setScalar(s > 0 ? .85 : .44), pitch);
        for (let j = -length / 2; j <= length / 2; j += 2)
          box(px, 5.15, z + j, 2.8, .105, .078, 0x59485b, pitch);
        box(px, 5.14, z, .07, .09, length, 0x675568);
        for (let k = 0; k < 5; k++)
          panes.put(a, 4.45 + k * .23, z + s * length / 2, 4.92 - k, .24, .12, 0xdddddd);
        for (let k = -2; k <= 2; k++)
          box(a + k, 2.28, z + s * (length / 2 + .15), .09, 4.55, .1, iron);
      }
      box(a, 5.67, z, .13, .12, length, 0x85667b);
      box(a - 2.5, 4.56, z, .24, .26, length, iron);
      panes.put(a, 2.35, z, 4.96, 4.18, length, new Color().setScalar(.47 + rand() * .32));
    }
    for (const sign of [-1, 1]) {
      for (let j = -length / 2; j <= length / 2; j += 2)
        box(x + sign * width / 2, 2.4, z + j, .2, 4.55, .14, iron);
      for (const y of [.35, 3.5, 4.42]) box(x, y, z + sign * (length / 2 + .2), width, .17, .11, iron);
    }
    const mesh = panes.finish();
    const spill = new PointLight(tint, 0, 48, 1.5);
    spill.position.set(x, 9, z + length * .35);
    scene.add(spill);
    function set(active: boolean) {
      on = active;
      glass.color.copy(active ? tint : new Color(0x334566));
      spill.intensity = active ? 72 : 0;
    }
    set(on);
    return { mesh, set, get on() { return on; }, initial: on };
  }
  const ranges = [
    range(-17, -5, 6, 48, new Color(1.65, .105, .54)),
    range(10, -5, 4, 48, new Color(2, .33, .58)),
    range(35, -5, 5, 48, new Color(1.42, .076, .57)),
    range(10, -49, 9, 30, new Color(1.6, .48, .09)),
    range(59, -49, 9, 30, new Color(1.65, .14, .42), false),
  ];
  box(20, .1, 23, 111, .12, 7, 0x615760);
  box(50, .11, -1, 4, .12, 65, 0x615760);
  box(-36, .11, -4, 5, .12, 59, 0x615760);
  for (let x = 53; x <= 71; x += 4) {
    box(x, 6.38, -10, .18, .2, 30, 0x534b59);
    box(x, 6.42, -14, 2.7, .28, 10, 0x485263);
    lit(x, 5.4, 5.1, 2.8, .32, .18, 0xffba68);
  }
  for (const x of [57, 67]) tanks.put(x, 2, 12, 9, 4, 9, 0x647388);
  box(63, 3, -10, 21, 6, 30, 0x637081);
  box(63, 6, -10, 22, .6, 31, 0x9195a2);
  for (let x = 56; x <= 70; x += 6) box(x, 2, 5, 4, 4, .24, 0x323849);
  for (const group of [blocks, lamps, foliage, spires, tanks]) group.finish();
  return ranges;
}
