// The lamps: one strip lamp a bay on each floor of each row, at a beam beside the row.
// Hundreds of real lights cost too much, so each pixel takes the two strips nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, PointLight, ShaderChunk, ShaderLib } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { B, F, R } from '../park.ts';
import { APART, BAY, bayX, floorY, LINES, rowZ, tall, X0, zf } from './dims.ts';
import { box, painted, weld } from './steel.ts';
import { fill, key, rim, scene } from './world.ts';

/** The light's levels; the Dev sheet (?dev) edits them. */
export const LIGHT = { hour: 23, key: 4, fill: 1.4, lamp: 3.6, bounce: 0.22, fade: 0.5 };
const WARM = new Color(0xffecd2);

// A strip's half length, and its height over the floor line.
const HALF = 1.2, HIGH = BAY.H - 0.335;
export const STRIP = { half: HALF, high: HIGH };
// Two rows share a lit beam line, so the light has no step where two rows meet.
// On an inner line the strip hangs beside the beam, clear of a crossing car.
const HUNG = Array.from({ length: R }, (_, r) => {
  const line = r % 2 ? r + 1 : r, inner = line % R > 0;
  return { z: LINES[line] + (r % 2 ? 1 : -1) * (inner ? 0.14 : 0.03), top: BAY.H - (inner ? 0.12 : 0.26) };
});

// Two carriers hand the lamp values to every lit material as uniforms.
// The patched chunk below puts the light in its real places.
export const strip = new PointLight(WARM, 0, 7, 1);
const bounce = new PointLight(WARM, 0);
scene.add(strip, bounce);

// How far each strip is on, 0 to 1: bay b on floor f in row r is at ( r * F + f ) * B + b.
// The shader reads four levels a vector, to stay under the uniform limit.
const LAMPS = B * F * R, FOURS = Math.ceil(LAMPS / 4);
export const ON = new Float32Array(4 * FOURS).fill(1);
// three.js shares a typed array between materials; it copies a plain one.
ShaderLib.physical.uniforms.lampOn = { value: ON };
// How much of the indoor light the lamps give, by the hour.
const SHARE = new Float32Array(1);
ShaderLib.physical.uniforms.lampShare = { value: SHARE };
/** How far the car lamps are on at this hour, 0 to 1. */
export const night = () => SHARE[0];

const n = (v: number) => v.toFixed(4);
/** GLSL: the strips' levels and depths, and the smooth mix of the levels at a point. */
export const LAMP_ON = /* glsl */`
uniform vec4 lampOn[ ${FOURS} ];
const float lampZ[ ${R} ] = float[ ${R} ]( ${HUNG.map(h => n(h.z)).join(', ')} );
int lampRow( float z ) { return int( clamp( floor( ( ${n(rowZ(0) + APART / 2)} - z ) / ${n(APART)} ), 0.0, ${n(R - 1)} ) ); }
float lampOf( int i ) { return lampOn[ i >> 2 ][ i & 3 ]; }
// Strip i counts the bays and floors of one row; z gives the row.
// Two rows meet at the same level on their border.
float lampAt( int i, float z ) {
  int row = lampRow( z );
  float off = ${n(rowZ(0))} - float( row ) * ${n(APART)} - z;
  int beside = clamp( row + ( off > 0.0 ? 1 : -1 ), 0, ${R - 1} );
  return mix( lampOf( row * ${B * F} + i ), lampOf( beside * ${B * F} + i ), smoothstep( -0.8, 0.8, abs( off ) - ${n(APART / 2)} ) );
}
float lampLevel( vec3 p ) {
  float at = clamp( ( p.x - ${n(X0)} ) / ${n(BAY.L)}, 0.0, ${n(B - 0.001)} ), b = floor( at ), off = at - b - 0.5;
  int row = int( clamp( floor( p.y / ${n(BAY.H)} ), 0.0, ${n(F - 1)} ) ) * ${B};
  float beside = clamp( b + ( off > 0.0 ? 1.0 : -1.0 ), 0.0, ${n(B - 1)} );
  // Two bays meet at the same level on their border.
  return mix( lampAt( row + int( b ), p.z ), lampAt( row + int( beside ), p.z ), 0.5 * smoothstep( 0.0, 0.5, abs( off ) ) );
}
`;
ShaderChunk.lights_pars_begin = `uniform float lampShare[ 1 ];\n${LAMP_ON}` + ShaderChunk.lights_pars_begin;
const GLOW = /* glsl */`
#if ( NUM_POINT_LIGHTS > 1 ) && defined( RE_Direct )
  PointLight pointLight;
  // The view matrix only turns and moves, so its transpose turns back.
  vec3 lampP = cameraPosition - vViewPosition * mat3( viewMatrix );
  // The walls, the roof and the open faces bound the light.
  float lampIn = smoothstep( ${n(X0 - 0.28)}, ${n(X0 - 0.1)}, lampP.x ) * smoothstep( ${n(-X0 + 0.28)}, ${n(-X0 + 0.1)}, lampP.x ) * step( lampP.y, ${n(tall + 0.005)} );
  if ( lampIn > 0.0 ) {
    float lampF = clamp( floor( lampP.y / ${n(BAY.H)} ), 0.0, ${n(F - 1)} ), lampY = lampF * ${n(BAY.H)} + ${n(HIGH)};
    float lampB = clamp( floor( ( lampP.x - ${n(X0)} ) / ${n(BAY.L)} ), 0.0, ${n(B - 1)} );
    float lampS = lampP.x > ${n(X0)} + ( lampB + 0.5 ) * ${n(BAY.L)} ? 1.0 : -1.0;
    for ( int i = 0; i < 2; i ++ ) {
      float b = lampB + float( i ) * lampS;
      if ( b < 0.0 || b > ${n(B - 1)} ) continue;
      float on = lampAt( int( lampF * ${n(B)} + b ), lampP.z );
      if ( on == 0.0 ) continue;
      float c = ${n(X0)} + ( b + 0.5 ) * ${n(BAY.L)};
      // The nearest point of the strip stands for all of it.
      vec3 q = vec3( clamp( lampP.x, c - ${n(HALF)}, c + ${n(HALF)} ), lampY, lampZ[ lampRow( lampP.z ) ] );
      pointLight = pointLights[ 0 ];
      pointLight.position = ( viewMatrix * vec4( q, 1.0 ) ).xyz;
      getPointLightInfo( pointLight, geometryPosition, directLight );
      // The housing keeps most light from going up.
      float down = mix( 0.25, 1.0, clamp( normalize( q - lampP ).y * 2.0 + 0.4, 0.0, 1.0 ) );
      directLight.color *= on * lampIn * down * smoothstep( ${n(BAY.L)}, ${n(BAY.L * 0.6)}, abs( lampP.x - c ) );
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
  }
#endif

`;
const SPOTS = '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', AMBIENT = 'getAmbientLightIrradiance( ambientLightColor );';
const chunk = ShaderChunk.lights_fragment_begin;
const from = chunk.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )'), to = chunk.indexOf(SPOTS);
if (from < 0 || to < from || !chunk.includes(AMBIENT)) throw new Error('lamps: the light chunk has changed');
ShaderChunk.lights_fragment_begin = (chunk.slice(0, from) + GLOW + chunk.slice(to))
  // Light that the walls and the pallets send back.
  .replace(AMBIENT, `${AMBIENT}
  #if ( NUM_POINT_LIGHTS > 1 ) && defined( RE_Direct )
    irradiance += pointLights[ 1 ].color * lampIn * lampLevel( lampP ) * smoothstep( ${n(zf + 0.2)}, ${n(zf - 0.3)}, abs( lampP.z ) );
  #endif`);

// A dark box has no bright room to mirror.
ShaderChunk.lights_fragment_end = /* glsl */`
#if ( NUM_POINT_LIGHTS > 1 ) && defined( RE_IndirectSpecular )
  float lampRoom = mix( 1.0, 0.12 + 0.88 * lampLevel( lampP ), lampIn * lampShare[ 0 ] );
  radiance *= lampRoom;
  iblIrradiance *= lampRoom;
  #ifdef USE_CLEARCOAT
    clearcoatRadiance *= lampRoom;
  #endif
#endif
` + ShaderChunk.lights_fragment_end;

// The housings and the tubes.
const housing: BufferGeometry[] = [];
const tubes = new InstancedMesh(new BoxGeometry(2 * HALF, 0.035, 0.055), new MeshBasicMaterial(), LAMPS);
for (let r = 0; r < R; r++) for (let y = 0; y < F; y++) for (let b = 0; b < B; b++) {
  const x = bayX(b), z = HUNG[r].z, top = floorY(y) + HUNG[r].top;
  box(housing, 2 * HALF + 0.1, 0.05, 0.1, x, top - 0.025, z);
  tubes.setMatrixAt((r * F + y) * B + b, new Matrix4().makeTranslation(x, top - 0.0675, z));
}
weld(housing, painted);
scene.add(tubes);

// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color();
function showTubes() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, hue.copy(WARM).multiplyScalar(0.12 + full * ON[i]));
  tubes.instanceColor!.needsUpdate = true;
}

/**
 * Fades the strips by dt seconds. Returns true while one still changes.
 * With a car at bay x, floor y and row z, only its own box stays lit.
 */
export function stepLamps(dt: number, x = -1, y = -1, z = 0): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  let busy = false;
  for (let i = 0; i < LAMPS; i++) {
    // Between two boxes, both strips light the car.
    const near = Math.max(0, 1 - Math.abs(x - i % B)) * Math.max(0, 1 - Math.abs(y - Math.floor(i / B) % F)) * Math.max(0, 1 - Math.abs(z - Math.floor(i / (B * F))));
    const to = x < 0 ? 1 : Math.min(1, 1.6 * near), was = ON[i];
    ON[i] = to > was ? Math.min(to, was + step) : Math.max(to, was - step);
    // The array rounds to 32 bits, so a tiny gap counts as done.
    if (Math.abs(ON[i] - to) > 1e-4) busy = true;
  }
  showTubes();
  return busy;
}

/** Sets every light from the hour and the levels. */
export function setLight() {
  const d = dayAt(LIGHT.hour, { moon: 'high' });
  key.color.setRGB(d.light[0], d.light[1], d.light[2]);
  key.intensity = LIGHT.key * d.level;
  fill.intensity = LIGHT.fill * (0.12 + 0.88 * d.day);
  rim.intensity = 0.5 * (0.2 + 0.8 * d.day);
  strip.intensity = LIGHT.lamp * d.lamps;
  bounce.intensity = LIGHT.bounce * d.lamps;
  SHARE[0] = d.lamps;
  full = 5 * d.lamps * Math.min(1, LIGHT.lamp);
  showTubes();
}
setLight();
