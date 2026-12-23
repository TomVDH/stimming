// The lamps: one strip lamp a bay on each floor, under the front beam.
// 30 real lights cost too much, so each pixel takes the two strips nearest to it.
import { type BufferGeometry, Color, MeshBasicMaterial, PointLight, ShaderChunk } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { B, F } from '../park.ts';
import { BAY, bayX, floorY, tall, X0, zf } from './dims.ts';
import { box, painted, weld } from './steel.ts';
import { fill, key, rim, scene } from './world.ts';

/** The light's levels; the Dev sheet (?dev) edits them. */
export const LIGHT = { hour: 23, key: 4, fill: 1.4, lamp: 3.6, bounce: 0.22 };
const WARM = new Color(0xffecd2);

// A strip's half length, its height over the floor line, and its depth.
const HALF = 1.2, HIGH = BAY.H - 0.335, DEEP = zf - 0.03;
export const STRIP = { half: HALF, high: HIGH, deep: DEEP };

// Two carriers hand the lamp values to every lit material as uniforms.
// The patched chunk below puts the light in its real places.
export const strip = new PointLight(WARM, 0, 7, 1);
const bounce = new PointLight(WARM, 0);
scene.add(strip, bounce);

const n = (v: number) => v.toFixed(4);
const LAMPS = /* glsl */`
#if ( NUM_POINT_LIGHTS > 1 ) && defined( RE_Direct )
  PointLight pointLight;
  // The view matrix only turns and moves, so its transpose turns back.
  vec3 lampP = cameraPosition - vViewPosition * mat3( viewMatrix );
  // The walls, the roof and the open front bound the light.
  float lampIn = smoothstep( ${n(X0 - 0.28)}, ${n(X0 - 0.1)}, lampP.x ) * smoothstep( ${n(-X0 + 0.28)}, ${n(-X0 + 0.1)}, lampP.x ) * step( lampP.y, ${n(tall)} );
  if ( lampIn > 0.0 ) {
    float lampY = clamp( floor( lampP.y / ${n(BAY.H)} ), 0.0, ${n(F - 1)} ) * ${n(BAY.H)} + ${n(HIGH)};
    float lampB = clamp( floor( ( lampP.x - ${n(X0)} ) / ${n(BAY.L)} ), 0.0, ${n(B - 1)} );
    float lampS = lampP.x > ${n(X0)} + ( lampB + 0.5 ) * ${n(BAY.L)} ? 1.0 : -1.0;
    for ( int i = 0; i < 2; i ++ ) {
      float b = lampB + float( i ) * lampS;
      if ( b < 0.0 || b > ${n(B - 1)} ) continue;
      float c = ${n(X0)} + ( b + 0.5 ) * ${n(BAY.L)};
      // The nearest point of the strip stands for all of it.
      vec3 q = vec3( clamp( lampP.x, c - ${n(HALF)}, c + ${n(HALF)} ), lampY, ${n(DEEP)} );
      pointLight = pointLights[ 0 ];
      pointLight.position = ( viewMatrix * vec4( q, 1.0 ) ).xyz;
      getPointLightInfo( pointLight, geometryPosition, directLight );
      // The housing keeps most light from going up.
      float down = mix( 0.25, 1.0, clamp( normalize( q - lampP ).y * 2.0 + 0.4, 0.0, 1.0 ) );
      directLight.color *= lampIn * down * smoothstep( ${n(BAY.L)}, ${n(BAY.L * 0.6)}, abs( lampP.x - c ) );
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
  }
#endif

`;
const SPOTS = '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', AMBIENT = 'getAmbientLightIrradiance( ambientLightColor );';
const chunk = ShaderChunk.lights_fragment_begin;
const from = chunk.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )'), to = chunk.indexOf(SPOTS);
if (from < 0 || to < from || !chunk.includes(AMBIENT)) throw new Error('lamps: the light chunk has changed');
ShaderChunk.lights_fragment_begin = (chunk.slice(0, from) + LAMPS + chunk.slice(to))
  // Light that the walls and the pallets send back.
  .replace(AMBIENT, `${AMBIENT}
  #if ( NUM_POINT_LIGHTS > 1 ) && defined( RE_Direct )
    irradiance += pointLights[ 1 ].color * lampIn * smoothstep( 1.6, 1.1, lampP.z );
  #endif`);

// The housings and the tubes.
const housing: BufferGeometry[] = [], tubes: BufferGeometry[] = [];
for (let y = 0; y < F; y++) for (let b = 0; b < B; b++) {
  const x = bayX(b), top = floorY(y) + BAY.H - 0.26;
  box(housing, 2 * HALF + 0.1, 0.05, 0.1, x, top - 0.025, DEEP);
  box(tubes, 2 * HALF, 0.035, 0.055, x, top - 0.0675, DEEP);
}
weld(housing, painted);
const glow = new MeshBasicMaterial();
weld(tubes, glow);

/** Sets every light from the hour and the levels. */
export function setLight() {
  const d = dayAt(LIGHT.hour, { moon: 'high' });
  key.color.setRGB(d.light[0], d.light[1], d.light[2]);
  key.intensity = LIGHT.key * d.level;
  fill.intensity = LIGHT.fill * (0.12 + 0.88 * d.day);
  rim.intensity = 0.5 * (0.2 + 0.8 * d.day);
  strip.intensity = LIGHT.lamp * d.lamps;
  bounce.intensity = LIGHT.bounce * d.lamps;
  glow.color.copy(WARM).multiplyScalar(0.12 + 5 * d.lamps * Math.min(1, LIGHT.lamp));
}
setLight();
