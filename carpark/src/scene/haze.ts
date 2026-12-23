// Light haze in the air: the shared rushing fog, lit by the strips and the beacon.
// Each frame marches the haze at half size, against its own depth picture.
// Every material then lays the haze over itself before the tone map.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RUSH, RUSH_FOG, rushUniforms } from '../../../shared/fogvolume.js';
import { SMOKE } from '../../../shared/smoke.js';
import { volTex } from '../../../shared/volnoise.js';
import { reduced } from '../../../shared/stim.js';
import { renderer } from '../setup.ts';
import { B, F } from '../park.ts';
import { beam } from './beacon.ts';
import { BAY, rowZ, STREET, tall, X0, zf } from './dims.ts';
import { LAMP_ON, ON, STRIP, strip } from './lamps.ts';
import { camera, scene } from './world.ts';

/** The haze: its light, its drift in metres a second, and the shared fog's own values. */
export const HAZE = { light: 1.25, drift: 0.12 };
export const RUSHV: typeof RUSH = { ...RUSH, puff: 0.045, drift: 0, curtain: 0, bank: 0, gust: 0, size: 0.4, near: 0, far: 60, tail: 0, steps: 14, tailSteps: 0 };

const n = (v: number) => v.toFixed(4);
const v3 = (x: number, y: number, z: number) => `vec3( ${n(x)}, ${n(y)}, ${n(z)} )`;
const half = (depth: boolean) => new THREE.WebGLRenderTarget(1, 1, {
  type: depth ? THREE.UnsignedByteType : THREE.HalfFloatType, depthBuffer: depth,
  ...(depth ? { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) } : {}),
});
const solid = half(true), raw = half(false), soft = half(false);

const U = {
  uDepth: { value: solid.depthTexture }, uRaw: { value: raw.texture },
  uNoise: { value: volTex(THREE, renderer) },
  uBack: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uSpan: { value: new THREE.Vector2(camera.near, camera.far) },
  lampOn: { value: ON }, uLamp: { value: new THREE.Color() }, uBeam: { value: new THREE.Color() },
  uBeamP: { value: beam.position }, uBeamD: { value: new THREE.Vector3() },
  uRfFlow: { value: new THREE.Vector3(-1, 0, 0.25) }, uRfTravel: { value: 0 },
  ...Object.fromEntries(Object.entries(rushUniforms(RUSHV)).map(([k, value]) => [k, { value }])),
} as Record<string, THREE.IUniform>;
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 1.0, 1.0 ); }';

const march = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: U, vertexShader: VERT, depthTest: false, depthWrite: false,
  fragmentShader: /* glsl */`
precision highp sampler3D;
varying vec2 vUv;
uniform sampler2D uDepth;
uniform sampler3D uNoise;
uniform mat4 uBack;
uniform vec3 uEye, uLamp, uBeam, uBeamP, uBeamD;
${LAMP_ON}
${SMOKE}
${RUSH_FOG}
vec4 rfNoise( vec3 s ) { return textureLod( uNoise, s, 0.0 ); }
float rfGust( float u ) { return 0.0; }
vec3 rfLight( vec3 p, vec3 d, float t, float g, float fine ) {
  if ( p.x < ${n(X0 - 0.19)} ) {
    // Outside: the lens throws a core beam, far brighter than its light on the ground.
    vec3 r = p - uBeamP;
    float far = length( r ), flat_ = length( r.xz ) + 1e-4;
    float fan = smoothstep( 0.9, 0.995, dot( r.xz / flat_, uBeamD.xz ) );
    float level = exp( -pow( r.y / ( 0.16 + 0.22 * flat_ ), 2.0 ) );
    float edge = 1.0 - smoothstep( 6.0, 11.0, far );
    return uBeam * ( 2.8 * fan * level + 0.02 ) * edge / pow( max( far, 0.3 ), 1.2 ) * smPhase( dot( -d, r / far ), 0.35 );
  }
  // Inside: the strip of this bay, floor and row.
  float floorNo = clamp( floor( p.y / ${n(BAY.H)} ), 0.0, ${n(F - 1)} );
  float bay = clamp( floor( ( p.x - ${n(X0)} ) / ${n(BAY.L)} ), 0.0, ${n(B - 1)} );
  float c = ${n(X0)} + ( bay + 0.5 ) * ${n(BAY.L)};
  vec3 q = vec3( clamp( p.x, c - ${n(STRIP.half)}, c + ${n(STRIP.half)} ), floorNo * ${n(BAY.H)} + ${n(STRIP.high)}, lampZ[ lampRow( p.z ) ] ) - p;
  float away = length( q );
  float down = mix( 0.25, 1.0, clamp( q.y / away * 2.0 + 0.4, 0.0, 1.0 ) );
  // The light dies out in front of each open face.
  float front = smoothstep( ${n(zf + 1.5)}, ${n(zf)}, abs( p.z ) );
  float side = mix( smoothstep( ${n(-X0 + 0.1)}, ${n(-X0 - 0.6)}, abs( p.x ) ), 1.0, step( abs( p.z ), ${n(zf)} ) );
  return uLamp * lampLevel( p ) * down * front * side / max( away, 0.3 ) * 0.079577;
}
// The part of the ray inside a box, up to the first surface.
vec2 span( vec3 o, vec3 d, vec3 lo, vec3 hi, float end ) {
  vec3 a = ( lo - o ) / d, b = ( hi - o ) / d, s = min( a, b ), e = max( a, b );
  return vec2( max( max( s.x, s.y ), max( s.z, 0.0 ) ), min( min( e.x, e.y ), min( e.z, end ) ) );
}
void main() {
  vec4 w = uBack * vec4( vUv * 2.0 - 1.0, texture( uDepth, vUv ).r * 2.0 - 1.0, 1.0 );
  vec3 ray = w.xyz / w.w - uEye;
  float end = length( ray );
  vec3 d = ray / end + 1e-6;
  // An ordered 4 x 4 jitter; the blur averages one full set.
  ivec2 k = ivec2( gl_FragCoord.xy ) & 3;
  int m = k.x ^ k.y;
  float jitter = ( float( ( ( m & 1 ) << 3 ) | ( ( k.y & 1 ) << 2 ) | ( m & 2 ) | ( ( k.y & 2 ) >> 1 ) ) + 0.5 ) / 16.0;
  vec4 f = vec4( 0.0, 0.0, 0.0, 1.0 );
  if ( uBeam.r > 0.0 ) {
    vec2 s = span( uEye, d, ${v3(X0 - 11, STREET, rowZ(0) - 10.5)}, ${v3(X0 - 0.2, 7, rowZ(0) + 9.5)}, end );
    // Only the light counts here, so the haze has no edge when the beacon is out.
    if ( s.y > s.x ) f.rgb = rfMarch( uEye + d * s.x, d, s.y - s.x, jitter ).rgb;
  }
  vec2 s = span( uEye, d, ${v3(X0 - 0.19, 0, -zf - 1.5)}, ${v3(-X0 + 0.1, tall, zf + 1.5)}, end );
  if ( s.y > s.x ) { vec4 t = rfMarch( uEye + d * s.x, d, s.y - s.x, jitter ); f.rgb += t.rgb; f.a = t.a; }
  gl_FragColor = f;
}`,
}));

const blur = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: U, vertexShader: VERT, depthTest: false, depthWrite: false,
  fragmentShader: /* glsl */`
uniform sampler2D uRaw, uDepth;
uniform vec2 uSpan;
float away( ivec2 p ) { return uSpan.x * uSpan.y / ( uSpan.y - texelFetch( uDepth, p, 0 ).r * ( uSpan.y - uSpan.x ) ); }
void main() {
  ivec2 p = ivec2( gl_FragCoord.xy ), top = textureSize( uRaw, 0 ) - 1;
  float z = away( p ), sum = 0.0;
  vec4 f = vec4( 0.0 );
  for ( int y = -1; y < 3; y ++ ) for ( int x = -1; x < 3; x ++ ) {
    ivec2 q = clamp( p + ivec2( x, y ), ivec2( 0 ), top );
    // Haze in front of a near surface stays off a far one.
    float k = exp( -min( abs( away( q ) - z ), 8.0 ) );
    f += k * texelFetch( uRaw, q, 0 );
    sum += k;
  }
  gl_FragColor = f / sum;
}`,
}));

const uHaze = { value: soft.texture }, uHazePx = { value: new THREE.Vector2(1, 1) };
const HEAD = 'uniform sampler2D uHaze;\nuniform vec2 uHazePx;\n';
const LAY = 'vec4 hazeAt = textureLod( uHaze, gl_FragCoord.xy * uHazePx, 0.0 );\n';
/** Lays the haze over every material in the scene. Call it once, when all parts are in. */
export function layHaze() {
  const seen = new Set<THREE.Material>();
  scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o === sky) return;
    for (const m of [o.material].flat() as THREE.Material[]) {
      if (seen.has(m)) continue;
      seen.add(m);
      const own = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = (s, r) => {
        own.call(m, s, r);
        Object.assign(s.uniforms, { uHaze, uHazePx });
        s.fragmentShader = HEAD + s.fragmentShader.replace('#include <tonemapping_fragment>',
          `${LAY}gl_FragColor.rgb = gl_FragColor.rgb * hazeAt.a + hazeAt.rgb;\n#include <tonemapping_fragment>`);
      };
      m.customProgramCacheKey = () => `haze ${key}`;
    }
  });
}

// The background is a flat clear, so a far sheet carries the haze over it.
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { uHaze, uHazePx, uSky: { value: scene.background } }, vertexShader: VERT, depthWrite: false,
  fragmentShader: /* glsl */`
${HEAD}uniform vec3 uSky;
void main() {
  ${LAY}
  // With no haze the sheet shows the clear colour itself.
  gl_FragColor = vec4( uSky, 1.0 );
  #ifdef TONE_MAPPING
    gl_FragColor.rgb += toneMapping( uSky + hazeAt.rgb ) - toneMapping( uSky );
  #endif
  #include <colorspace_fragment>
}`,
}));
sky.frustumCulled = false;
sky.renderOrder = -1;
scene.add(sky);

export function setHaze() {
  for (const [k, v] of Object.entries(rushUniforms(RUSHV))) U[k].value = v;
}

/** The depth of the frame, at the haze's size. Film blurs a turn by it. */
export const depthMap = () => (renderer.properties.get(solid.depthTexture!) as { __webglTexture?: WebGLTexture }).__webglTexture ?? null;

/** Drifts the haze by dt seconds. */
export function stepHaze(dt: number) {
  if (!reduced()) U.uRfTravel.value += dt * HAZE.drift;
}

// The haze picture is this many times smaller than the screen.
let coarse = 2;
export const setCoarse = (k: number) => { coarse = k; };

const depthOnly = new THREE.MeshDepthMaterial(), size = new THREE.Vector2();
/** Marches the haze for the frame that comes next. shade: that frame redraws the shadows. */
export function drawHaze(shade: boolean) {
  renderer.getDrawingBufferSize(size);
  uHazePx.value.set(1 / size.x, 1 / size.y);
  const w = Math.max(1, Math.floor(size.x / coarse)), h = Math.max(1, Math.floor(size.y / coarse));
  for (const t of [solid, raw, soft]) t.setSize(w, h);
  camera.updateMatrixWorld();
  U.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  U.uEye.value.copy(camera.position);
  U.uLamp.value.copy(strip.color).multiplyScalar(strip.intensity * HAZE.light);
  U.uBeam.value.copy(beam.color).multiplyScalar(beam.intensity * HAZE.light);
  U.uBeamD.value.copy(beam.target.position).sub(beam.position).normalize();
  // The main draw makes the shadow map, not this one.
  renderer.shadowMap.autoUpdate = false;
  sky.visible = false;
  scene.overrideMaterial = depthOnly;
  try {
    renderer.setRenderTarget(solid);
    renderer.render(scene, camera);
    renderer.setRenderTarget(raw);
    march.render(renderer);
    renderer.setRenderTarget(soft);
    blur.render(renderer);
  } finally {
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    sky.visible = true;
    renderer.shadowMap.autoUpdate = shade;
  }
}
