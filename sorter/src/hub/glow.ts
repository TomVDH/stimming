// The soft glow round the hall's lamps, with the shared bloom.
// Only the lamps feed it, so nothing else can glow.
// The picture under the glow keeps its own tones.
import * as THREE from 'three';
import '../../../shared/flashguard-three.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { fxPreset } from '../../../shared/fx-presets.js';
import { bloomPass } from '../../../shared/three-post.js';
import { THREEPOST_FX } from '../../../shared/threepost-fx.js';
import { skyMats } from '../hall/roof.ts';
import { renderer, TOY } from '../setup.ts';

/** The shared bloom's settings, from shared/fx-presets.js; the Dev sheet (?dev) edits them. */
export const GLOW = { ...THREEPOST_FX.defaults, ...fxPreset(TOY, 'post3') };
// A lamp's light, as the bloom reads it.
const LIGHT = new THREE.Vector3(1, 0.97, 0.91).multiplyScalar(4);

// Lit lamps write alpha 0; all other surfaces write 1.
// The canvas alpha then shows each lamp in view.
const mark = { value: 0 };
skyMats.lamp.onBeforeCompile = shader => {
  shader.uniforms.uMark = mark;
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'uniform float uMark;\nvoid main() {')
    .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a = 1.0 - uMark;');
};
skyMats.lamp.customProgramCacheKey = () => 'sorter-lamp-mark';

let level = 0;
// k: how far the lamps are on, 0 to 1.
export function setGlow(k: number) { level = k; }

const vertexShader = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const flat = { vertexShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false };
const uShot: { value: THREE.FramebufferTexture | null } = { value: null };
const uLight = { value: new THREE.Vector3() };
// Half size: the bloom's first layer is no larger.
const lit = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
const pick = new FullScreenQuad(new THREE.ShaderMaterial({
  ...flat, uniforms: { uShot, uLight },
  fragmentShader: /* glsl */`
uniform sampler2D uShot;
uniform vec3 uLight;
varying vec2 vUv;
void main() { gl_FragColor = vec4(uLight * (1.0 - texture2D(uShot, vUv).a), 1.0); }`,
}));
// A low knee, because the picked light holds lamps only.
const bloom = bloomPass(THREE, UnrealBloomPass, { ...GLOW, renderer, knee: 0.01, halation: false });
const join = new FullScreenQuad(new THREE.ShaderMaterial({
  ...flat, dithering: true, uniforms: { uShot, uGlow: { value: bloom.renderTargetsHorizontal[0].texture } },
  fragmentShader: /* glsl */`
#include <common>
#include <dithering_pars_fragment>
uniform sampler2D uShot, uGlow;
varying vec2 vUv;
void main() {
  vec3 shot = sRGBTransferEOTF(vec4(texelFetch(uShot, ivec2(gl_FragCoord.xy), 0).rgb, 1.0)).rgb;
  // The glow fills only the room that is left up to white.
  vec3 glow = 1.0 - exp(-texture2D(uGlow, vUv).rgb);
  gl_FragColor = vec4(shot + (1.0 - shot) * glow, 1.0);
  #include <colorspace_fragment>
  #include <dithering_fragment>
}`,
}));

const size = new THREE.Vector2();
export function sizeGlow() {
  const { x, y } = renderer.getDrawingBufferSize(size);
  const old = uShot.value;
  if (!old || old.image.width !== x || old.image.height !== y) {
    old?.dispose();
    const shot = new THREE.FramebufferTexture(x, y);
    shot.minFilter = shot.magFilter = THREE.LinearFilter;
    uShot.value = shot;
  }
  lit.setSize(Math.max(1, x >> 1), Math.max(1, y >> 1));
  // The bloom's own size follows the Quality setting too.
  bloom.setSize(x, y);
}

function addGlow() {
  renderer.copyFramebufferToTexture(uShot.value!);
  uLight.value.copy(LIGHT).multiplyScalar(level);
  renderer.setRenderTarget(lit);
  pick.render(renderer);
  Object.assign(bloom, { strength: GLOW.strength, radius: GLOW.radius, threshold: GLOW.threshold });
  bloom.compositeMaterial.uniforms.uDirtK.value = GLOW.dirt;
  bloom.render(renderer, lit, lit, 0, false);
  renderer.setRenderTarget(null);
  join.render(renderer);
}
// A first run behind the intro keeps the change to night smooth.
export const warmGlow = addGlow;

/** Draws one frame. With the lamps off it is a plain draw. */
export function drawHall(scene: THREE.Scene, camera: THREE.Camera) {
  const on = level > 0 && GLOW.strength > 0;
  mark.value = on ? 1 : 0;
  renderer.render(scene, camera);
  if (on) addGlow();
}
