// The scene, the camera, the lights and a grey block-out of the lathe.
// The spin axis is the x axis; the headstock stands at -x.
import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, PerspectiveCamera, Scene,
} from 'three';

// The blank: length and start radius in scene units.
export const LEN = 3;
export const R0 = 0.42;
// The tool rest: the height of its top under the axis, and its distance in front.
export const REST_Y = -0.11;
export const REST_Z = R0 + 0.14;

export const scene = new Scene();
scene.background = new Color(0x15120f);
export const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 60);

// A soft fill and one key from above and in front.
scene.add(new HemisphereLight(0xdcd6cc, 0x2a241e, 0.9));
const key = new DirectionalLight(0xfff1dc, 2.4);
key.position.set(-2.5, 5, 4);
scene.add(key);
const rim = new DirectionalLight(0xbcd0ff, 0.6);
rim.position.set(3, 2, -4);
scene.add(rim);

const iron = new MeshStandardMaterial({ color: 0x4a4d50, roughness: 0.55, metalness: 0.4 });
const steel = new MeshStandardMaterial({ color: 0x8b8f93, roughness: 0.35, metalness: 0.8 });
const box = (w: number, h: number, d: number, x: number, y: number, z: number, m = iron) => {
  const o = new Mesh(new BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  scene.add(o);
  return o;
};

// The bed, the headstock and the tailstock.
box(5.2, 0.22, 0.7, 0, -1.0, 0);
box(0.9, 1.2, 0.9, -2.15, -0.35, 0);
box(0.6, 0.95, 0.6, 2.05, -0.45, 0);
// The tool rest: a post on the bed and a bar along the piece.
box(0.14, 0.72, 0.14, 0, -0.53, REST_Z + 0.04);
box(LEN + 0.2, 0.06, 0.07, 0, REST_Y - 0.03, REST_Z + 0.04, steel);

// The parts that turn with the piece.
export const spinning = new Group();
scene.add(spinning);
const axial = (geo: CylinderGeometry | ConeGeometry, x: number, m = steel) => {
  const o = new Mesh(geo, m);
  o.rotation.z = Math.PI / 2;
  o.position.x = x;
  spinning.add(o);
  return o;
};
// The spindle and the spur plate at the headstock.
axial(new CylinderGeometry(0.13, 0.13, 0.25, 24), -LEN / 2 - 0.2);
axial(new CylinderGeometry(0.26, 0.26, 0.05, 6), -LEN / 2 - 0.05);
// The tailstock quill and the live centre.
const quill = new Mesh(new CylinderGeometry(0.09, 0.09, 0.3, 20), steel);
quill.rotation.z = Math.PI / 2;
quill.position.x = LEN / 2 + 0.35;
scene.add(quill);
axial(new ConeGeometry(0.1, 0.18, 20), LEN / 2 + 0.11).rotation.z = Math.PI / 2;
