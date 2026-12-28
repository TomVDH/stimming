// Night catapult: the ship's navigation lights, its deck edge lights and its catapult track lights.
// Each light is one sprite with a TSL material: a hot core, a soft skirt, and its sector.
// Ship space: metres, the flight deck at y 0, the bow toward +x, starboard toward +z.
import * as THREE from 'three/webgpu';
import { uv, uniform, cameraPosition, smoothstep, float, instancedBufferAttribute, max, vec3 } from 'three/tsl';

// at: the lamp's place. dir: the middle of its sector. arc: the sector's full angle in degrees.
type Lamp = { name: string, at: [number, number, number], dir: [number, number, number], arc: number, rgb: [number, number, number], size: number };

// The rules' sectors: a masthead light shows over 225 degrees, a sidelight 112.5, a stern light 135.
// The island's mast top stands at x -45.6, y 54.9, z 26.4 on this model.
// A long lens makes a lamp large; uLens holds its floor size steady.
// uLens is tan(half the lens angle) over tan(27.5 degrees).
const uLens = uniform(1);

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
      const lens = Math.tan(((camera as THREE.PerspectiveCamera).fov ?? 55) * Math.PI / 360) / Math.tan(27.5 * Math.PI / 180);
      uLens.value = lens;
      for (const { s, size } of sprites) s.scale.setScalar(Math.max(size, eye.distanceTo(s.position) * MIN_K * lens) * 6);
    },
  };
}

/* ---------- the deck edge lights ---------- */
// The deck plate's outline on this model: x, the port edge's z, the starboard edge's z.
// The plate stands at y 1.28.
const DECK: [number, number, number][] = [
  [-170, -18, 10], [-162, -19, 24.5], [-154, -20, 22.5], [-146, -29.5, 21], [-138, -30, 19], [-130, -40, 18.5],
  [-122, -37.5, 30.5], [-106, -37.5, 30.5], [-98, -38, 36], [-90, -38.5, 35.5], [6, -39.5, 35.5], [14, -42.5, 35.5],
  [22, -43.5, 35], [30, -38.5, 35], [46, -40, 34.5], [54, -32.5, 28.5], [62, -21, 22.5], [70, -20, 16.5],
  [94, -18, 14.5], [118, -16, 12], [150, -13.5, 9], [152, -12, 8],
];
// One lamp every EDGE_STEP metres, EDGE_IN metres in from the edge.
const EDGE_STEP = 9, EDGE_IN = 0.7, EDGE_Y = 1.38;
// Deck edge lights are dim blue: they mark the edge and do not blind the crew.
const EDGE_RGB: [number, number, number] = [0.1, 0.32, 1.0];
const EDGE_GAIN = 8, EDGE_SIZE = 0.18, EDGE_MIN_K = 0.0022;

// Walks the outline as one loop: up the port edge, across the bow, down the starboard edge, across the stern.
function edgePoints() {
  const mid = (d: [number, number, number]) => (d[1] + d[2]) / 2;
  const loop: [number, number][] = [
    ...DECK.map(d => [d[0], d[1] + EDGE_IN * Math.sign(mid(d) - d[1])] as [number, number]),
    ...[...DECK].reverse().map(d => [d[0], d[2] + EDGE_IN * Math.sign(mid(d) - d[2])] as [number, number]),
  ];
  loop.push(loop[0]);
  const out: number[] = [];
  let carry = 0;
  for (let i = 0; i + 1 < loop.length; i++) {
    const [ax, az] = loop[i], [bx, bz] = loop[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    let t = carry;
    for (; t < len; t += EDGE_STEP) out.push(ax + (bx - ax) * t / len, EDGE_Y, az + (bz - az) * t / len);
    carry = t - len;
  }
  return new Float32Array(out);
}

// A row of like lamps draws as one instanced sprite.
function lampRow(name: string, points: Float32Array, rgb: [number, number, number], gain: number, size: number, minK: number) {
  const at = new THREE.InstancedBufferAttribute(points, 3);
  const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pos = instancedBufferAttribute<'vec3'>(at);
  const d = uv().sub(0.5).length().mul(2);
  m.positionNode = pos;
  // A lamp holds a few pixels at any distance.
  // A long lens also takes the near lamps down, or they fill the frame.
  m.scaleNode = max(float(size).mul(uLens.sqrt()), cameraPosition.sub(pos).length().mul(minK).mul(uLens)).mul(6);
  m.colorNode = vec3(...rgb).mul(gain);
  m.opacityNode = d.mul(d).mul(-60).exp().add(d.mul(d).mul(-6).exp().mul(0.1)).mul(float(1).sub(smoothstep(0.8, 1.0, d)));
  const s = new THREE.Sprite(m);
  // three 0.186 draws a sprite count times; the pinned types do not list it.
  (s as unknown as { count: number }).count = at.count;
  s.frustumCulled = false;
  s.name = name;
  return s;
}

export function makeDeckLights() {
  return lampRow('deck edge lights', edgePoints(), EDGE_RGB, EDGE_GAIN, EDGE_SIZE, EDGE_MIN_K);
}

/* ---------- the catapult track lights ---------- */
// Small warm white lamps flank the catapult's slot.
// The deck plate by the track stands at y 1.28 on this model.
// One pair every TRACK_STEP metres, TRACK_OFF metres either side of the slot.
const TRACK_STEP = 4, TRACK_OFF = 1.1, TRACK_Y = 1.38;
const TRACK_RGB: [number, number, number] = [1.0, 0.9, 0.72];
const TRACK_GAIN = 3, TRACK_SIZE = 0.11, TRACK_MIN_K = 0.0009;

/** from, to: the track's ends along the deck; z: the slot's place across it. */
export function makeTrackLights(from: number, to: number, z: number) {
  const out: number[] = [];
  for (let x = from; x <= to; x += TRACK_STEP) for (const s of [-1, 1]) out.push(x, TRACK_Y, z + s * TRACK_OFF);
  return lampRow('catapult track lights', new Float32Array(out), TRACK_RGB, TRACK_GAIN, TRACK_SIZE, TRACK_MIN_K);
}
