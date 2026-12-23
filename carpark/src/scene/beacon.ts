// The warning beacon: an amber lamp on the exit door's drum box.
// A mirror turns round the bulb and throws a tall, narrow beam.
import { type BufferGeometry, Color, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderChunk, SphereGeometry, SpotLight, Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';
import { rowZ, X0 } from './dims.ts';
import { DRUM_TOP } from './door.ts';
import { painted, weld } from './steel.ts';
import { camera, scene } from './world.ts';

/** The beam's strength, and the time of one turn in seconds. */
export const BEACON = { light: 13, turn: 2 };
const AMBER = new Color(0xffa436);

const X = X0 - 0.51, Z = rowZ(0) + 1.05, R = 0.14, BULB = DRUM_TOP + 0.17;

// One light carries the beam to every lit material as uniforms.
// It stays in the scene at zero, so no shader compiles during a run.
export const beam = new SpotLight(AMBER, 0, 16, 0.55, 0.8, 1.2);
beam.position.set(X, BULB, Z);
scene.add(beam, beam.target);

const n = (v: number) => v.toFixed(4);
const BEAM = /* glsl */`
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
  SpotLight beacon = spotLights[ 0 ];
  // The view matrix only turns and moves, so its transpose turns back.
  float beaconX = cameraPosition.x - ( vViewPosition * mat3( viewMatrix ) ).x;
  // The left wall keeps the beam out of the tower.
  float beaconOut = smoothstep( ${n(X0 - 0.14)}, ${n(X0 - 0.19)}, beaconX );
  if ( beaconOut > 0.0 && beacon.color.r > 0.0 ) {
    vec3 toBeacon = beacon.position - geometryPosition;
    float beaconD = length( toBeacon );
    directLight.direction = toBeacon / beaconD;
    // The beam is narrow in plan and tall in height.
    vec2 ray = normalize( ( toBeacon * mat3( viewMatrix ) ).xz + 1e-5 );
    vec2 aim = normalize( ( beacon.direction * mat3( viewMatrix ) ).xz );
    float fan = smoothstep( beacon.coneCos, beacon.penumbraCos, dot( ray, aim ) );
    // The dome itself gives a weak light all round.
    directLight.color = beacon.color * beaconOut * ( 0.06 + fan ) * getDistanceAttenuation( max( beaconD, 0.9 ), beacon.distance, beacon.decay );
    directLight.visible = true;
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
#endif

`;
const chunk = ShaderChunk.lights_fragment_begin;
const from = chunk.indexOf('#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )'), to = chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');
if (from < 0 || to < from) throw new Error('beacon: the light chunk has changed');
ShaderChunk.lights_fragment_begin = chunk.slice(0, from) + BEAM + chunk.slice(to);

// The base and its collar.
const base: BufferGeometry[] = [
  new CylinderGeometry(R + 0.04, R + 0.05, 0.05, 24).translate(X, DRUM_TOP + 0.025, Z),
  new CylinderGeometry(R + 0.015, R + 0.015, 0.04, 24).translate(X, DRUM_TOP + 0.07, Z),
];
weld(base, painted);

// The mirror and the bulb, inside a clear amber dome.
const mirror = new Mesh(new CylinderGeometry(0.075, 0.075, 0.15, 12, 1, true, Math.PI, Math.PI),
  new MeshStandardMaterial({ color: 0x9a9488, metalness: 0.6, roughness: 0.35, side: DoubleSide }));
const hot = new MeshBasicMaterial();
const bulb = new Mesh(new SphereGeometry(0.035, 12, 8), hot);
mirror.position.set(X, BULB, Z);
bulb.position.copy(mirror.position);
const plastic = new MeshStandardMaterial({ color: 0xa8500c, emissive: AMBER, emissiveIntensity: 0, roughness: 0.22, transparent: true, opacity: 0.72 });
const dome: BufferGeometry[] = [
  new CylinderGeometry(R, R, 0.14, 28, 1, true).translate(X, DRUM_TOP + 0.16, Z),
  new SphereGeometry(R, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(X, DRUM_TOP + 0.23, Z),
];
weld(dome, plastic);
scene.add(mirror, bulb);

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const eye = new Vector3();
// The rest angle points at the street in front of the door.
const REST = -2.5;
let level = 0, angle = REST;

function show() {
  const x = Math.cos(angle), z = -Math.sin(angle);
  beam.target.position.set(X + x, BULB, Z + z);
  beam.intensity = BEACON.light * level;
  mirror.rotation.y = angle;
  // The dome flares as the beam passes the lens.
  eye.copy(camera.position).sub(mirror.position);
  const at = smooth(0.8, 1, (x * eye.x + z * eye.z) / Math.hypot(eye.x, eye.z));
  plastic.emissiveIntensity = level * (0.35 + 3.2 * at);
  hot.color.copy(AMBER).multiplyScalar(0.06 + 6 * level);
}
show();

/** Turns the beacon by dt seconds. Returns true while it gives light. */
export function stepBeacon(dt: number, on: boolean): boolean {
  if (!on && level === 0) return false;
  level = Math.min(1, Math.max(0, level + (on ? dt / 0.3 : -dt / 0.7)));
  // Reduced motion holds the beam still.
  angle = reduced() ? REST : (angle - dt * Math.PI * 2 / BEACON.turn) % (Math.PI * 2);
  show();
  return level > 0;
}
