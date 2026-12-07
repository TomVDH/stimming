// The one desk lamp at the left: brass foot and arm, a green enamel shade.
import { CylinderGeometry, DoubleSide, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, Vector2, Vector3, type BufferGeometry, type Material } from 'three';
import { lamp, scene } from './world.ts';

const brass = new MeshStandardMaterial({ color: 0xb08d4e, metalness: 1, roughness: 0.34 });
const enamel = new MeshPhysicalMaterial({ color: 0x1f4435, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
const inner = new MeshStandardMaterial({ color: 0xcdb48a, emissive: 0xffb454, emissiveIntensity: 0.55, side: DoubleSide });
const bulb = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd59a, emissiveIntensity: 3 });

function add(geo: BufferGeometry, m: Material, at: Vector3) {
  const mesh = new Mesh(geo, m);
  mesh.position.copy(at);
  scene.add(mesh);
  return mesh;
}
const UP = new Vector3(0, 1, 0);
function rod(a: Vector3, b: Vector3, r: number) {
  const mesh = add(new CylinderGeometry(r, r, a.distanceTo(b), 14), brass, a.clone().add(b).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  mesh.castShadow = true;
}

const foot = new Vector3(-11, 0, -5);
const elbow = new Vector3(-11.2, 6.2, -4);
// The light leaves from the bulb, toward the sharpener.
const head = lamp.position;
const aim = lamp.target.position.clone().sub(head).normalize();
const neck = head.clone().addScaledVector(aim, -1.5);

add(new CylinderGeometry(1.8, 2.1, 0.55, 40), brass, foot.clone().setY(0.28)).castShadow = true;
rod(foot.clone().setY(0.5), elbow, 0.24);
rod(elbow, neck, 0.2);
add(new SphereGeometry(0.42, 20, 14), brass, elbow);
add(new SphereGeometry(0.36, 20, 14), brass, neck);

// The shade opens along the aim; it casts no shadow on its own light.
const bell = (k: number) => [[0.35, 0], [0.8, 0.25], [1.35, 0.9], [1.75, 1.9], [1.95, 2.6]].map(([x, y]) => new Vector2(x * k, y));
for (const [k, m] of [[1, enamel], [0.95, inner]] as const) {
  const shade = add(new LatheGeometry(bell(k), 40), m, neck);
  shade.quaternion.setFromUnitVectors(UP, aim);
}
enamel.side = DoubleSide;
add(new SphereGeometry(0.55, 20, 14), bulb, head.clone().addScaledVector(aim, 0.15));
