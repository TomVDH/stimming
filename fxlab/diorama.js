// FX lab diorama stage: a Blender diorama, exported to glTF, on three 0.186.1 (stimming-eop7).
// It returns the stage shape: group, background, views, light(sun, lamp).
// The glb holds meshes, point lights, the moon and the camera; Blender area lights come as points.
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/libs/meshopt_decoder.module.js';

/** Each diorama: its file, sky colour and the sky fill that glTF cannot carry. */
export const DIORAMAS = {
  dockyard: { url: new URL('./diorama/dockyard.glb', import.meta.url).href, sky: 0x0c1226, fill: [0x5a7fe6, 0x10141f, 1.2] },
};

// The exporter turns Blender watts into candela at 683 lm/W.
// Cycles reads one watt as one unit, so this undoes the 683.
const WATT = 1 / 683;
// Lamps start at the Cycles render's level; tune here.
const LAMP_K = 1;

/**
 * Loads a diorama and builds the stage shape around it.
 * @param {typeof import('three')} THREE The three namespace the caller renders with.
 * @param {keyof typeof DIORAMAS} [id]
 */
export async function buildDiorama(THREE, id = 'dockyard') {
  const d = DIORAMAS[id];
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(d.url);
  const group = gltf.scene;
  const lamps = [], base = new Map();
  let moon = null;
  group.traverse(o => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    if (o.isDirectionalLight) moon = o;
    else if (o.isLight) lamps.push(o);
    if (o.isLight) base.set(o, o.intensity * WATT);
  });
  for (const l of lamps) { l.decay = 2; l.distance = 0; }
  if (moon) {
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    const c = moon.shadow.camera;
    c.left = c.bottom = -11; c.right = c.top = 11; c.near = 0.5; c.far = 60;
    moon.shadow.bias = -0.0004;
    moon.shadow.normalBias = 0.03;
    // The exported moon aims down its own axis; a target at the origin keeps shadows framed.
    moon.position.set(-9, 9, 3).multiplyScalar(2);
    group.add(moon.target);
  }
  const emits = new Map();
  group.traverse(o => {
    const m = o.material;
    if (m?.emissiveIntensity > 0 && m.emissive.getHex()) emits.set(m, m.emissiveIntensity);
  });
  const [skyC, groundC, fillK] = d.fill;
  const fill = new THREE.HemisphereLight(skyC, groundC, fillK);
  group.add(fill);

  // The Blender camera: 85 mm on a 36 mm square frame, so 23.9 degrees across.
  const cam = gltf.cameras[0];
  cam.updateWorldMatrix(true, false);
  const eye = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  const ahead = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld);
  const target = eye.clone().addScaledVector(ahead, eye.length());
  const diorama = { eye, target, fov: 26 };
  const at = (e, t, fov) => ({ eye: new THREE.Vector3(...e), target: new THREE.Vector3(...t), fov });

  return {
    group,
    background: new THREE.Color(d.sky),
    views: {
      diorama,
      // Down on the quay, across the boat to the warehouses.
      gi: at([4.5, 2.2, 6.5], [-0.5, 1.6, -3], 50),
      // Low over the water, toward the lamps and the lighthouse.
      ssr: at([6.5, 0.9, 7.5], [-4, 1.2, 2], 55),
    },
    /** Scales the moon and fill by sun, and every lamp and glow by lamp. */
    light(sunK = 1, lampK = 1) {
      if (moon) moon.intensity = base.get(moon) * sunK;
      fill.intensity = fillK * sunK;
      for (const l of lamps) l.intensity = base.get(l) * LAMP_K * lampK;
      for (const [m, k] of emits) m.emissiveIntensity = k * lampK;
    },
  };
}
