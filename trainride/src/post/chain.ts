// Load order: ride/ride runs first.
import '../ride/ride.ts';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { renderer } from '../setup.ts';
import { S } from '../ride/ride.ts';
import { drawTable } from '../cabin/table.ts';

/* Post chain: render, half-resolution bloom, grade, output. */
// Only the scene pass takes MSAA; full-screen passes gain nothing from it.
// The composer's ping-pong targets stay plain, so they skip clears and resolves.
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
export const composer = new EffectComposer(renderer, rt);
class ScenePass extends Pass {
  declare rt: THREE.WebGLRenderTarget;
  constructor() {
    super();
    this.needsSwap = false;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false });
  }
  setSize(w: number, h: number) { this.rt.setSize(w, h); }
  render(renderer: THREE.WebGLRenderer) {
    // autoClear clears the target before the scene draws.
    renderer.setRenderTarget(this.rt);
    renderer.render(S.scene, S.camera);
    drawTable(renderer);
  }
}
const scenePass = new ScenePass();
composer.addPass(scenePass);
export const [bS, bR, bT] = S.post.bloom;
// Glow, after Window seat: a bright pass at a quarter size, blurred twice, added back.
// Four bilinear taps average each block, so single bright pixels never turn square.
class GlowPass extends Pass {
  declare strength: number;
  declare radius: number;
  declare threshold: number;
  declare a: THREE.WebGLRenderTarget;
  declare b: THREE.WebGLRenderTarget;
  declare bright: FullScreenQuad;
  declare blur: FullScreenQuad;
  declare add: FullScreenQuad;
  declare w: number;
  declare h: number;
  constructor() {
    super();
    this.strength = bS; this.radius = bR; this.threshold = bT;
    const rt = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.a = rt(); this.b = rt();
    const VSq = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.bright = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: 1 } }, vertexShader: VSq,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThr; varying vec2 vUv;
      void main() {
        vec3 c = vec3(0.0);
        for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) c += texture2D(tSrc, vUv + (vec2(i, j) - 0.5) * uTexel * 2.0).rgb;
        c *= 0.25;
        float l = max(c.r, max(c.g, c.b));
        // A soft knee keeps the edge of the glow from popping.
        float k = clamp((l - uThr) / (uThr + 1e-4), 0.0, 1.0);
        gl_FragColor = vec4(c * k * k, 1.0);
      }` }));
    this.blur = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2() } }, vertexShader: VSq,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel, uDir; varying vec2 vUv;
      void main() {
        // Nine taps, Gaussian weights.
        float w[5]; w[0] = 0.2270; w[1] = 0.1945; w[2] = 0.1216; w[3] = 0.0541; w[4] = 0.0162;
        vec3 c = texture2D(tSrc, vUv).rgb * w[0];
        for (int i = 1; i < 5; i++) { vec2 d = uDir * uTexel * float(i); c += (texture2D(tSrc, vUv + d).rgb + texture2D(tSrc, vUv - d).rgb) * w[i]; }
        gl_FragColor = vec4(c, 1.0);
      }` }));
    this.add = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, tGlow: { value: null }, uK: { value: 0.35 } }, vertexShader: VSq,
      fragmentShader: `uniform sampler2D tSrc, tGlow; uniform float uK; varying vec2 vUv;
      void main() { vec4 c = texture2D(tSrc, vUv); gl_FragColor = vec4(c.rgb + texture2D(tGlow, vUv).rgb * uK, c.a); }` }));
  }
  setSize(w: number, h: number) { this.w = w; this.h = h; const qw = Math.max(1, Math.round(w / 4)), qh = Math.max(1, Math.round(h / 4)); this.a.setSize(qw, qh); this.b.setSize(qw, qh); }
  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget) {
    // The glow reads the scene pass's resolved target, not the composer's buffer.
    const readBuffer = scenePass.rt;
    const bm = this.bright.material as THREE.ShaderMaterial, bl = this.blur.material as THREE.ShaderMaterial, am = this.add.material as THREE.ShaderMaterial;
    bm.uniforms.tSrc.value = readBuffer.texture;
    bm.uniforms.uTexel.value.set(1 / this.w, 1 / this.h);
    bm.uniforms.uThr.value = this.threshold;
    renderer.setRenderTarget(this.a); this.bright.render(renderer);
    bl.uniforms.uTexel.value.set(1 / this.a.width, 1 / this.a.height);
    // Radius widens the blur by stepping the taps further apart.
    const step = 1 + this.radius * 1.5;
    for (let k = 0; k < 2; k++) {
      bl.uniforms.tSrc.value = this.a.texture; bl.uniforms.uDir.value.set(step, 0);
      renderer.setRenderTarget(this.b); this.blur.render(renderer);
      bl.uniforms.tSrc.value = this.b.texture; bl.uniforms.uDir.value.set(0, step);
      renderer.setRenderTarget(this.a); this.blur.render(renderer);
    }
    am.uniforms.tSrc.value = readBuffer.texture; am.uniforms.tGlow.value = this.a.texture; am.uniforms.uK.value = this.strength;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.add.render(renderer);
  }
}
export const bloom = new GlowPass();
composer.addPass(bloom);

// The grade adds a tint, a vignette and fixed grain.
export const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTint: { value: new THREE.Vector3(...S.post.tint) },
    uVig: { value: S.post.vig },
    uVigIn: { value: S.post.vigIn },
    uGrain: { value: S.post.grain },
    uExp: { value: 1 },
    uSat: { value: 1 },
    uCon: { value: 1 },
  },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tDiffuse;
  uniform vec2 uRes;
  uniform vec3 uTint;
  uniform float uVig, uVigIn, uGrain, uExp, uSat, uCon;
  varying vec2 vUv;
  // Interleaved gradient noise: fine grain with no banding.
  float h(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main() {
    vec3 c = texture2D(tDiffuse, vUv).rgb * uExp + uTint;
    // Saturation, then contrast round middle grey, before the ACES curve.
    c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSat);
    c = 0.18 * pow(max(c, 0.0) / 0.18, vec3(uCon));
    float asp = uRes.x / uRes.y;
    vec2 q = (vUv - 0.5) * vec2(asp, 1.0);
    c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= 1.0 + (h(vUv * uRes) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());
