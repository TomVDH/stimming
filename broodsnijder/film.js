// The film finish for the cut shots: 24 pictures a second, each one a blend of sub-frames.
// Sub-frames add up in a float buffer; the blend is the motion blur.
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Adds one sub-frame to the sum.
const ADD = /* glsl */`
uniform sampler2D tMap;
varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(tMap, vUv).rgb, 1.0); }`;

// Shows the mean of the sum: vignette, ACES tone map, display colour, grain.
const OUT = /* glsl */`
uniform sampler2D tMap;
uniform float uInv, uVig, uGrain, uSeed;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
void main() {
  vec3 c = texture2D(tMap, vUv).rgb * uInv;
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q, q) * uVig;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) * uGrain;
}`;

export const FPS = 24;

/**
 * @param {THREE.WebGLRenderer} renderer
 * @returns {{ resize: (w: number, h: number) => void, add: (scene: THREE.Scene, camera: THREE.Camera) => void, show: (seed: number) => boolean, reset: () => void, count: () => number }}
 */
export function makeFilm(renderer) {
  const opts = { type: THREE.HalfFloatType, depthBuffer: true };
  // One buffer takes each sub-frame, with MSAA; one holds the sum.
  const shot = new THREE.WebGLRenderTarget(4, 4, { ...opts, samples: 4 });
  const sum = new THREE.WebGLRenderTarget(4, 4, { ...opts, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(quad);
  const addMat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: ADD, uniforms: { tMap: { value: shot.texture } },
    depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
  });
  const outMat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: OUT, depthTest: false, depthWrite: false,
    uniforms: { tMap: { value: sum.texture }, uInv: { value: 1 }, uVig: { value: 0.55 }, uGrain: { value: 0.028 }, uSeed: { value: 0 } },
  });
  let n = 0, fresh = true;
  const wipe = () => {
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    n = 0; fresh = false;
  };
  return {
    resize(w, h) { shot.setSize(w, h); sum.setSize(w, h); fresh = true; },
    // Draws the scene once and adds it to the sum.
    add(scene, camera) {
      if (fresh) wipe();
      renderer.setRenderTarget(shot);
      renderer.render(scene, camera);
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      quad.material = addMat;
      renderer.setRenderTarget(sum);
      renderer.render(stage, cam);
      renderer.autoClear = auto;
      renderer.setRenderTarget(null);
      n++;
    },
    // Shows the blend on the canvas and starts a new sum. False when the sum is empty.
    show(seed) {
      if (!n) return false;
      outMat.uniforms.uInv.value = 1 / n;
      outMat.uniforms.uSeed.value = seed % 97;
      quad.material = outMat;
      renderer.setRenderTarget(null);
      renderer.render(stage, cam);
      fresh = true; n = 0;
      return true;
    },
    // Drops the sum: a hard cut must not blend two shots.
    reset() { fresh = true; n = 0; },
    count: () => n,
  };
}
