// Draws the sleeping cat on its carrier.
// catshape.ts has the shape, cat.ts has the carrier and the sleep.
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, Quaternion, Vector3, type PerspectiveCamera, type Scene } from 'three';
import { paint } from '../scene/tex.ts';
import { catAt, catWay, sleepAt, type Sleep } from './cat.ts';
import { EARS, FACE, catBody, catEar, type Shape } from './catshape.ts';

/** What the Dev sheet can edit. */
export const PET = { size: 1 };
const HAIRS = 26000;
// Past this distance the hair is smaller than a pixel.
const FAR = 22;

const sleep: Sleep = { breath: 0, ears: [0, 0], tail: 0 };
const uniforms = { uBreath: { value: 0 }, uTail: { value: new Vector3() } };
// The sheen lights the rim, so black hair shows on a black belt at night.
const coat = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, specularIntensity: 0.55, sheen: 1, sheenColor: 0x54555e, sheenRoughness: 0.42 });
// The coat has its own look, so the shared surfaces leave it alone.
coat.userData.skin = 'own';
coat.onBeforeCompile = shader => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 aMove;\nuniform float uBreath;\nuniform vec3 uTail;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += aMove.xyz * uBreath + uTail * aMove.w * aMove.w;');
};
coat.customProgramCacheKey = () => 'hub-cat';

function solid(s: Shape) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(s.position, 3));
  g.setAttribute('normal', new BufferAttribute(s.normal, 3));
  g.setAttribute('color', new BufferAttribute(s.color, 3));
  g.setAttribute('aMove', new BufferAttribute(s.move, 4));
  g.setIndex(new BufferAttribute(s.index, 1));
  g.userData.skin = s.skin;
  const mesh = new Mesh(g, coat);
  mesh.receiveShadow = true;
  return mesh;
}

// The spot is the carrier's own frame; the cat in it faces the way it rides.
const spotOf = new Group(), cat = new Group(), rests: Quaternion[] = [];
let ears: Mesh[] = [], furry: Mesh[] = [];
export function buildCat(scene: Scene) {
  const body = solid(catBody(HAIRS)), shape = catEar();
  const head = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(...[FACE.x, FACE.y, FACE.z].map(v => new Vector3(...v)) as [Vector3, Vector3, Vector3]));
  ears = EARS.map(({ at, lean, open }) => {
    const ear = solid(shape);
    ear.position.set(...at);
    ear.quaternion.copy(head).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), lean)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), open));
    rests.push(ear.quaternion.clone());
    return ear;
  });
  furry = [body, ...ears];
  // The hub's shadow map is still, so the cat brings its own soft shadow.
  const blot = paint(128, 128, g => {
    g.clearRect(0, 0, 128, 128);
    g.filter = 'blur(11px)'; g.fillStyle = '#000'; g.beginPath(); g.ellipse(64, 64, 41, 41, 0, 0, 7); g.fill();
  });
  const shade = new Mesh(new PlaneGeometry(0.78, 0.8).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: blot, color: 0x000000, transparent: true, opacity: 0.8, depthWrite: false }));
  shade.position.y = 0.002;
  cat.add(shade, ...furry);
  cat.rotation.y = Math.PI;
  spotOf.add(cat);
  scene.add(spotOf);
}

const twist = new Quaternion(), axis = new Vector3(0.25, 1, 0.5).normalize();
/** Puts the cat at the run of the belt, t seconds into its sleep. */
export function runCat(run: number, t: number, calm: boolean, camera: PerspectiveCamera) {
  const at = catAt(catWay(run));
  spotOf.position.set(at.x, at.y, at.z);
  spotOf.rotation.y = at.yaw;
  cat.scale.setScalar(PET.size);
  sleepAt(t, calm, sleep);
  uniforms.uBreath.value = sleep.breath;
  uniforms.uTail.value.set(0.012, 0.03, 0.014).multiplyScalar(sleep.tail);
  ears.forEach((e, i) => e.quaternion.copy(rests[i]).multiply(twist.setFromAxisAngle(axis, sleep.ears[i] * (i ? -0.5 : 0.5))));
  const near = camera.position.distanceTo(spotOf.position) < FAR;
  for (const m of furry) m.geometry.setDrawRange(0, near ? Infinity : m.geometry.userData.skin);
}
