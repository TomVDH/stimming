// The Shader bench's test room for the screen light cards: a closed box lit through a window.
// Coloured walls show bounce; boxes in corners show shade; a glossy floor and a chrome ball show reflections.
// A scene for these cards returns { group, background, views, movables, light(), floorLook() }.
// A new stage with the same shape drops in.
// Units are metres. The room is 8 wide, 5 high and 12 deep; the front stays open for the camera.

/** Builds the room from three's namespace, so one builder serves WebGPU and WebGL2. */
export function buildRoom(THREE) {
  const group = new THREE.Group();
  // The back wall stands at z = -4, the open front at z = 8.
  const W = 8, H = 5, D = 12, ZC = 2, BACK = ZC - D / 2, FRONT = ZC + D / 2;
  // Walls cast from both sides, so the sun enters only through the window.
  const mat = (color, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, shadowSide: THREE.DoubleSide });
  const plane = (m, w, h, pos, rot) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.set(...pos); p.rotation.set(...rot); p.castShadow = p.receiveShadow = true; group.add(p); return p;
  };
  const white = mat(0xe8e4dc);
  // Floor: a pale glossy stone, so screen reflections read.
  const floor = plane(mat(0xb8b2a8, 0.08), W, D, [0, 0, ZC], [-Math.PI / 2, 0, 0]);
  plane(white, W, D, [0, H, ZC], [Math.PI / 2, 0, 0]);
  plane(white, W, H, [0, H / 2, BACK], [0, 0, 0]);
  // Red and green side walls throw their colour onto the floor and boxes.
  plane(mat(0xb3261e), D, H, [-W / 2, H / 2, ZC], [0, Math.PI / 2, 0]);
  // The green wall has a window: four panels round a 3 x 2.4 m gap.
  const green = mat(0x2f8a3a);
  const wx = W / 2, wy = 2.6, wz = 0, ww = 3, wh = 2.4;
  const z0 = wz - ww / 2, z1 = wz + ww / 2;
  plane(green, D, wy - wh / 2, [wx, (wy - wh / 2) / 2, ZC], [0, -Math.PI / 2, 0]);
  plane(green, D, H - wy - wh / 2, [wx, (H + wy + wh / 2) / 2, ZC], [0, -Math.PI / 2, 0]);
  plane(green, z0 - BACK, wh, [wx, wy, (BACK + z0) / 2], [0, -Math.PI / 2, 0]);
  plane(green, FRONT - z1, wh, [wx, wy, (z1 + FRONT) / 2], [0, -Math.PI / 2, 0]);
  const movables = [];
  const solid = (geo, m, pos, ry = 0, move = true) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...pos); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; group.add(o);
    if (move) movables.push(o);
    return o;
  };
  // A tall box in the back left corner, a short box to the right.
  solid(new THREE.BoxGeometry(1.6, 3.2, 1.6), white, [-2.2, 1.6, -2.4], 0.35);
  solid(new THREE.BoxGeometry(1.4, 1.4, 1.4), white, [1.6, 0.7, -0.8], -0.3);
  // A chrome ball and a matte blue ball on the floor.
  solid(new THREE.SphereGeometry(0.7, 64, 32), mat(0xffffff, 0.05, 1), [1.4, 0.7, 2.2]);
  solid(new THREE.SphereGeometry(0.5, 48, 24), mat(0x2a4fb0, 0.6), [-2.6, 0.5, 0.4]);
  // A low shelf against the back wall: a thin slot for contact shade.
  solid(new THREE.BoxGeometry(3, 0.12, 0.6), white, [0.8, 1.6, BACK + 0.3], 0, false);

  // The sun through the window lands on the floor; a dim lamp fills the room.
  const sun = new THREE.DirectionalLight(0xfff1dc, 9);
  sun.position.set(10.9, 7, -1.2);
  sun.target.position.set(-0.6, 0, 0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 34 });
  // Normal bias keeps the two-sided walls free of shadow acne.
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  const lamp = new THREE.PointLight(0xffd9a8, 6, 0, 2);
  lamp.position.set(-1, H - 0.4, 0.5);
  lamp.castShadow = true;
  lamp.shadow.bias = -0.002;
  lamp.shadow.normalBias = 0.04;
  group.add(sun, sun.target, lamp, new THREE.AmbientLight(0x8090a8, 0.05));
  const sky = new THREE.Color(0x9cc0e8);
  return {
    group, floor, background: sky, movables,
    // Things drag inside the walls, with this margin in metres.
    bounds: { x0: -W / 2 + 0.4, x1: W / 2 - 0.4, z0: BACK + 0.4, z1: FRONT - 0.4 },
    views: {
      gi: { eye: new THREE.Vector3(0.6, 2.3, 6.6), target: new THREE.Vector3(-0.3, 1.3, -2), fov: 62 },
      ssr: { eye: new THREE.Vector3(-0.8, 1.4, 6.4), target: new THREE.Vector3(-0.5, 0.5, -2), fov: 62 },
    },
    /** Sets the floor's metalness and roughness. Mirror SSR weights by metalness. */
    floorLook(metal, rough) { floor.material.metalness = metal; floor.material.roughness = rough; },
    /** Sets the sun and the lamp; 1 is the default for each. */
    light(sunK, lampK) { sun.intensity = 9 * sunK; lamp.intensity = 6 * lampK; },
  };
}
