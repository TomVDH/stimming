// Shader bench diorama stages: a Blender diorama, exported to glTF, under the stage sky (stimming-eop7).
// A diorama stage has the quay's shape: group, views, setHour, dome, fog, environment, light.
// It returns at once; the model joins the group when it loads, and ready resolves.
import { dayAt } from '../shared/daytime.js';
import { buildSky } from './stagesky.js';

/** Each diorama: its file. */
export const DIORAMAS = {
  dockyard: { url: new URL('./diorama/dockyard.glb', import.meta.url).href },
};

// GLTFLoader must come from the same three release as the renderer.
const RELEASE = { 170: '0.170.0', 186: '0.186.1' };
// The exporter turns Blender watts into candela at 683 lm/W.
// Cycles reads one watt as one unit, so this undoes the 683.
const WATT = 1 / 683;

/**
 * Builds a diorama stage.
 * @param {typeof import('three')} THREE The three namespace the caller renders with: 0.170 or 0.186.1.
 * @param {{ hour?: number, id?: keyof typeof DIORAMAS }} [opts]
 */
export function buildDiorama(THREE, { hour = 18.2, id = 'dockyard' } = {}) {
  const group = new THREE.Group();
  // The views sit within 70 m of the origin, so a 110 m dome stays inside a 200 m far plane.
  const skyKit = buildSky(THREE, group, { radius: 110, keyDist: 20, haze: 0.004 });
  const { dome, sky, key, environment, fog } = skyKit;
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = sc.bottom = -11; sc.right = sc.top = 11; sc.near = 1; sc.far = 50;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  const lamps = [], base = new Map(), emits = new Map();
  let d = dayAt(hour), sunK = 1, lampK = 1;
  const apply = () => {
    skyKit.set(d);
    key.intensity *= sunK;
    sky.intensity = 1.2 * sunK;
    for (const l of lamps) l.intensity = base.get(l) * d.lamps * lampK;
    for (const [m, k] of emits) m.emissiveIntensity = k * (0.15 + 0.85 * d.lamps) * lampK;
  };
  apply();

  const ready = (async () => {
    const r = RELEASE[THREE.REVISION.replace(/\D.*/, '')] ?? RELEASE[186];
    const J = `https://cdn.jsdelivr.net/npm/three@${r}/examples/jsm/`;
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import(J + 'loaders/GLTFLoader.js'), import(J + 'libs/meshopt_decoder.module.js'),
    ]);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(DIORAMAS[id].url);
    const model = gltf.scene;
    const drop = [];
    model.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      // The Blender moon gives way to the sky's key, which follows the hour.
      if (o.isDirectionalLight) drop.push(o);
      else if (o.isLight) { o.decay = 2; o.distance = 0; lamps.push(o); base.set(o, o.intensity * WATT); }
      const m = o.material;
      if (m?.emissiveIntensity > 0 && m.emissive.getHex()) emits.set(m, m.emissiveIntensity);
    });
    for (const o of drop) o.removeFromParent();
    group.add(model);
    apply();
  })();
  ready.catch(e => console.error('The diorama did not load.', e));

  const at = (e, t, fov) => ({ eye: new THREE.Vector3(...e), target: new THREE.Vector3(...t), fov });
  // The Blender camera: 85 mm on a 36 mm frame, from the front right.
  const street = at([27.7, 27.8, 45.3], [-0.6, 0.6, 0], 24);
  return {
    group, background: new THREE.Color(0x0c1226), fog, environment, dome, ready,
    /** Moves the sky, the key, the lamps and the window glow to a new hour. */
    setHour(next) { d = dayAt(next); apply(); },
    /** Scales the sky light and key by sun, and every lamp and glow by lamp. */
    light(s = 1, l = 1) { sunK = s; lampK = l; apply(); },
    views: {
      // The whole diorama, as the Cycles still frames it.
      street,
      // Low over the water, toward the lighthouse, the buoys and the boat.
      water: at([6.5, 0.9, 7.5], [-4, 1.2, 2], 55),
      // Down by the lighthouse, out over the harbour mouth: mostly sky.
      sky: at([4, 1.2, 5], [-30, 9, 18], 62),
      // On the quay, across the boat to the lit sheds.
      gi: at([4.5, 2.2, 6.5], [-0.5, 1.6, -3], 50),
      ssr: at([6.5, 0.9, 7.5], [-4, 1.2, 2], 55),
    },
    eye: street.eye, target: street.target, fov: street.fov,
  };
}
