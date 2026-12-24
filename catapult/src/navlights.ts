// Night catapult: the ship's navigation lights.
// Each light is one sprite with a TSL material: a hot core, a soft skirt, and its sector.
// Ship space: metres, the flight deck at y 0, the bow toward +x, starboard toward +z.
import * as THREE from 'three/webgpu';
import { uv, uniform, cameraPosition, smoothstep, float } from 'three/tsl';

// at: the lamp's place. dir: the middle of its sector. arc: the sector's full angle in degrees.
type Lamp = { name: string, at: [number, number, number], dir: [number, number, number], arc: number, rgb: [number, number, number], size: number };

// The rules' sectors: a masthead light shows over 225 degrees, a sidelight 112.5, a stern light 135.
// The island's mast top stands at x -45.6, y 54.9, z 26.4 on this model.
const LAMPS: Lamp[] = [
  { name: 'masthead', at: [-45.2, 48.5, 26.4], dir: [1, 0, 0], arc: 225, rgb: [1.0, 0.96, 0.86], size: 1 },
  { name: 'port', at: [-40, 1.2, -43.6], dir: [0.556, 0, -0.831], arc: 112.5, rgb: [1.0, 0.07, 0.04], size: 0.9 },
  { name: 'starboard', at: [-40, 1.2, 41.2], dir: [0.556, 0, 0.831], arc: 112.5, rgb: [0.05, 1.0, 0.45], size: 0.9 },
  { name: 'stern', at: [-176, 0.5, 1.5], dir: [-1, 0, 0], arc: 135, rgb: [1.0, 0.96, 0.86], size: 0.9 },
  // The mast top carries a red light for aircraft; it shows all round.
  { name: 'mast top', at: [-45.6, 55.3, 26.4], dir: [0, 1, 0], arc: 360, rgb: [1.0, 0.05, 0.03], size: 0.8 },
];

// HDR gain: the core passes the bloom's threshold.
const GAIN = 14;
// A lamp never draws smaller than this share of its distance, so it holds a few pixels.
const MIN_K = 0.0045;

export function makeNavLights() {
  const group = new THREE.Group();
  const eye = new THREE.Vector3();
  const sprites = LAMPS.map(l => {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const d = uv().sub(0.5).length().mul(2);
    // A tight core and a wide, faint skirt.
    const core = d.mul(d).mul(-60).exp().add(d.mul(d).mul(-6).exp().mul(0.12)).mul(float(1).sub(smoothstep(0.8, 1.0, d)));
    // The sector: the lamp shows only where the eye stands inside its arc.
    const toEye = cameraPosition.sub(uniform(new THREE.Vector3(...l.at))).normalize();
    const cut = Math.cos(l.arc * Math.PI / 360);
    const seen = l.arc >= 360 ? float(1) : smoothstep(cut - 0.03, cut + 0.03, toEye.dot(uniform(new THREE.Vector3(...l.dir).normalize())));
    m.colorNode = uniform(new THREE.Color(...l.rgb)).mul(GAIN);
    m.opacityNode = core.mul(seen);
    const s = new THREE.Sprite(m);
    s.position.set(...l.at);
    s.name = l.name;
    group.add(s);
    return { s, size: l.size };
  });
  return {
    group,
    // Sizes each lamp for the eye's distance.
    update(camera: THREE.Camera) {
      camera.getWorldPosition(eye);
      for (const { s, size } of sprites) s.scale.setScalar(Math.max(size, eye.distanceTo(s.position) * MIN_K) * 6);
    },
  };
}
