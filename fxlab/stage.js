// The standard stage, one builder (stimming-cr34): a street corner at dusk.
// Ground, a wall, a lamp post, a sky. Standard materials and lights only, in linear light.
// It takes three's namespace as an argument, so one builder serves three 0.170 and 0.186.1, WebGL and WebGPU alike.
//
//   const st = buildStage(THREE);
//   scene.add(st.group); scene.background = st.background;
//   camera.position.copy(st.eye); camera.lookAt(st.target);

/**
 * @param {typeof import('three')} THREE
 */
export function buildStage(THREE) {
  const group = new THREE.Group();
  const std = (color, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  // Wet asphalt: dark and a little glossy.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std(0x2a2a2e, 0.55));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  // A plaster wall along the back, with a kerb at its foot.
  const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 8, 0.6), std(0xb9a98f, 0.9));
  wall.position.set(0, 4, -6);
  group.add(wall);
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(24, 0.18, 1.2), std(0x6b6b6b, 0.8));
  kerb.position.set(0, 0.09, -4.9);
  group.add(kerb);
  // A lamp post and its head; the bulb is the light's visible source.
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 12), std(0x151517, 0.5));
  post.position.set(2.6, 2.3, -3.2);
  group.add(post);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb36a, emissiveIntensity: 6, roughness: 1 }));
  head.position.set(2.6, 4.7, -3.2);
  group.add(head);
  // The lamp: warm, and it falls off with the square of the distance. The sky fills the rest from above.
  const lamp = new THREE.PointLight(0xffb36a, 90, 0, 2);
  lamp.position.copy(head.position);
  group.add(lamp);
  const sky = new THREE.HemisphereLight(0x5b7fb5, 0x1a1816, 0.9);
  group.add(sky);
  const dusk = new THREE.DirectionalLight(0xff9a6a, 0.6);
  dusk.position.set(-8, 3, 6);
  group.add(dusk);
  return {
    group, lamp, background: new THREE.Color(0x1d2a45),
    eye: new THREE.Vector3(-2.5, 1.7, 7.5), target: new THREE.Vector3(1, 2.2, -3.5), fov: 48,
  };
}
