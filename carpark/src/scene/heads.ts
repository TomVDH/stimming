// The lamps of the cars on the street: two headlight beams, lit lenses and red tail lamps.
// Two cars at most drive or wait out there at one time.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, ShaderChunk, SpotLight, Vector3 } from 'three';
import type { Spot } from '../lane.ts';
import './beacon.ts';
import { swayMatrix } from './carkit.js';
import { lampsOf, swayOf } from './cars.ts';
import { STREET } from './dims.ts';
import { night } from './lamps.ts';
import { scene } from './world.ts';

/** The headlights' strength; the Dev sheet (?dev) edits it. */
export const HEADS = { light: 26 };
const CARS = 2, WARM = new Color(0xffe9c8), RED = new Color(0xff2a14);

// Each light carries one car's beams to every lit material as uniforms.
// The lights stay in the scene at zero, so no shader compiles during a run.
const beams = Array.from({ length: CARS }, () => {
  const l = new SpotLight(WARM, 0, 24, 0.62, 0.8, 1.6);
  scene.add(l, l.target);
  return l;
});

// beacon.ts gives beaconOut: the left wall keeps this light out of the tower too.
const GLOW = /* glsl */`
#if ( NUM_SPOT_LIGHTS > ${CARS} ) && defined( RE_Direct )
  if ( beaconOut > 0.0 ) for ( int i = 1; i <= ${CARS}; i ++ ) {
    SpotLight head = spotLights[ i ];
    if ( head.color.r == 0.0 ) continue;
    vec3 off = head.position - geometryPosition;
    // Most pixels lie behind the lamps or out of reach.
    if ( dot( off, head.direction ) < 0.5 * length( off ) || dot( off, off ) > head.distance * head.distance ) continue;
    vec3 headUp = viewMatrix[ 1 ].xyz, across = normalize( cross( head.direction, headUp ) );
    for ( float s = -1.0; s < 2.0; s += 2.0 ) {
      vec3 toHead = head.position + s * 0.6 * across - geometryPosition;
      float headD = length( toHead );
      directLight.direction = toHead / headD;
      float fan = smoothstep( head.coneCos, 0.99, dot( directLight.direction, head.direction ) );
      // A dipped beam is dark above the lamp's own height.
      fan *= mix( 0.06, 1.0, smoothstep( -0.04, 0.03, dot( directLight.direction, headUp ) ) );
      if ( fan < 0.004 || dot( directLight.direction, geometryNormal ) <= 0.0 ) continue;
      directLight.color = head.color * beaconOut * fan * getDistanceAttenuation( max( headD, 0.8 ), head.distance, head.decay );
      directLight.visible = true;
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
  }
#endif

`;
const DIR = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', chunk = ShaderChunk.lights_fragment_begin;
if (!chunk.includes(DIR) || !chunk.includes('beaconOut')) throw new Error('heads: the light chunk has changed');
ShaderChunk.lights_fragment_begin = chunk.replace(DIR, () => GLOW + DIR);

// The lit glass lies on the front of each lamp.
const glass = (n: number) => {
  const o = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), n);
  o.frustumCulled = false;
  o.count = 0;
  scene.add(o);
  return o;
};
const fronts = glass(2 * CARS), rears = glass(2 * CARS);
const at = new Matrix4(), lean = new Matrix4(), part = new Matrix4(), mid = new Vector3(), size = new Vector3(), hue = new Color();

/** A car on the street, its place, and how far its lamps are on. */
export interface Lit { c: number; spot: Spot; level: number }
/** Lights the lamps of these cars, two at most. */
export function setHeads(list: Lit[]) {
  let n = 0;
  for (let i = 0; i < CARS; i++) {
    const l = beams[i], it = list[i], level = it ? it.level * night() : 0;
    l.intensity = HEADS.light * level;
    if (!it || !level) continue;
    const { x, z, h } = it.spot, cos = Math.cos(h), sin = Math.sin(h), { head, tail } = lampsOf(it.c);
    const nose = head.max.x + 0.05, y = STREET + (head.min.y + head.max.y) / 2;
    l.position.set(x + cos * nose, y, z - sin * nose);
    // The beam looks down a little, and follows the nose.
    const sway = swayOf(it.c);
    l.target.position.set(l.position.x + cos, y - 0.05 + sway.pitch, l.position.z - sin);
    at.makeRotationY(h).setPosition(x, STREET, z).multiply(swayMatrix(lean, sway));
    for (const s of [-1, 1]) {
      for (const [o, box, dx, tint, power] of [[fronts, head, 0.012, WARM, 5], [rears, tail, -0.012, RED, 0.9]] as const) {
        box.getCenter(mid);
        box.getSize(size);
        part.makeScale(size.x, size.y * 0.8, size.z * 0.9).setPosition(mid.x + dx, mid.y, s * mid.z);
        o.setMatrixAt(n, part.premultiply(at));
        o.setColorAt(n, hue.copy(tint).multiplyScalar(power * level));
      }
      n++;
    }
  }
  for (const o of [fronts, rears]) {
    o.count = n;
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }
}
