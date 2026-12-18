// @ts-check
// Sonder trial: the view through a wet window, with ?pane=sim.
// The drops are shared/wetglass-sim.js, Rain on glass's Simulated pane.
// The pass sits after the grade, so the pane gets linear light.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { reduced } from '../shared/stim.js';
import { createWetGlassSim } from '../shared/wetglass-sim.js';

const Q = new URLSearchParams(location.search).get('pane');
// sim puts the rain on the tower's windows; lens puts it on the camera.
export const WET_PANE = Q === 'lens';
export const WET_GLASS = Q === 'sim';

/** Live values for the Dev rows: the drops' size and the fog's cap. */
export const PANE = { grow: 3, fog: 0.15, rain: 1, tile: 1.5, bend: 1, slant: 1.5 };

const COPY_FS = /* glsl */`
uniform sampler2D tSrc;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  // Four taps a texel apart soften the small copy a little more.
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c * 0.25, 1.0);
}`;

/**
 * The wet window as a composer pass.
 * @param {() => { rain: number, wind: number, fog: number }} drive The weather now: rain 0 to 1, wind in m/s, fog 0 to 1.
 */
export function wetPanePass(drive) {
  const pane = createWetGlassSim({ haze: [0.02, 0.018, 0.024] });
  const opt = { type: THREE.HalfFloatType, depthBuffer: false };
  const softRT = new THREE.WebGLRenderTarget(1, 1, opt);
  const copy = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: COPY_FS, depthTest: false, depthWrite: false,
  }));
  /** @param {THREE.WebGLRenderer} r @param {object} o */
  const raw = (r, o) => /** @type {any} */ (r.properties.get(o));
  let gl = null, pw = 0, ph = 0, grown = 0, seeded = false, last = 0;
  const pass = new Pass();
  pass.needsSwap = true;
  /**
   * @param {THREE.WebGLRenderer} r
   * @param {THREE.WebGLRenderTarget} write
   * @param {THREE.WebGLRenderTarget} read
   */
  pass.render = (r, write, read) => {
    const now = performance.now() / 1000, dt = last ? Math.min(0.1, now - last) : 0;
    last = now;
    const w = drive(), still = reduced();
    const d = { rain: w.rain * PANE.rain * 45, mist: w.rain * PANE.rain * 320, wind: Math.min(1.6, w.wind / 15), reduce: still, fog: PANE.fog * (0.4 + w.fog), side: 1 };
    if (!gl) {
      gl = r.getContext();
      pane.init(gl);
      pane.finish();
      r.resetState();
    }
    const W = read.width, H = read.height;
    if (W !== pw || H !== ph || grown !== PANE.grow) {
      pw = W; ph = H; grown = PANE.grow;
      softRT.setSize(Math.ceil(W / 4), Math.ceil(H / 4));
      const css = r.domElement.clientHeight || H, dpr = H / css;
      // A larger layout makes the drops smaller on the screen.
      pane.layout(W / dpr * PANE.grow, H / dpr * PANE.grow);
      pane.setPixelRatio(1 / PANE.grow * dpr);
      pane.alloc(W, H);
      if (!seeded) { pane.seed(d); seeded = true; }
      r.resetState();
    }
    copy.material.uniforms.tSrc.value = read.texture;
    copy.material.uniforms.uTexel.value.set(1 / W, 1 / H);
    r.setRenderTarget(softRT);
    copy.render(r);
    r.setRenderTarget(write);
    pane.advance(dt, d);
    // The pane needs depth, culling and scissor off.
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.colorMask(true, true, true, true);
    const out = { fb: raw(r, write).__webglFramebuffer ?? null, w: W, h: H, linear: true };
    pane.render(raw(r, read.texture).__webglTexture ?? null, raw(r, softRT.texture).__webglTexture ?? null, dt, out);
    r.resetState();
  };
  pass.setSize = () => {};
  return pass;
}

const RAMP_FS = /* glsl */`
varying vec2 vUv;
// The ramp the shader decodes: rg is the place, b the light.
void main() { gl_FragColor = vec4(0.05 + 0.3 * vUv, 0.35, 1.0); }`;

/**
 * The rain on the tower's glass: the pane runs on a ramp into one tile.
 * The room shader reads the bend and the light from the tile.
 * @param {(t: THREE.Texture) => void} use Gets the tile once it exists.
 */
export function wetTile(use) {
  const N = 512;
  const pane = createWetGlassSim({ haze: [0, 0, 0] });
  const opt = { type: THREE.HalfFloatType, depthBuffer: false };
  const ramp = new THREE.WebGLRenderTarget(N, N, opt), tile = new THREE.WebGLRenderTarget(N, N, { ...opt, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: RAMP_FS, depthTest: false, depthWrite: false,
  }));
  /** @param {THREE.WebGLRenderer} r @param {object} o */
  const raw = (r, o) => /** @type {any} */ (r.properties.get(o));
  let gl = null, grown = 0, last = 0;
  /**
   * Steps the pane and draws the tile. Call it once a frame.
   * @param {THREE.WebGLRenderer} r
   * @param {{ rain: number, wind: number, fog: number }} w
   */
  return (r, w) => {
    const now = performance.now() / 1000, dt = last ? Math.min(0.1, now - last) : 0;
    last = now;
    // The runs fall straight here; the room shader slants them per face.
    const d = { rain: w.rain * PANE.rain * 45, mist: w.rain * PANE.rain * 320, wind: 0, reduce: reduced(), fog: 0, side: 1 };
    if (!gl) {
      gl = r.getContext();
      pane.init(gl);
      pane.finish();
      r.setRenderTarget(ramp);
      quad.render(r);
      r.initRenderTarget(tile);
      r.setRenderTarget(null);
      r.resetState();
      use(tile.texture);
    }
    if (grown !== PANE.grow) {
      grown = PANE.grow;
      // A larger layout makes the drops smaller on the glass.
      pane.layout(N * PANE.grow, N * PANE.grow);
      pane.setPixelRatio(1 / PANE.grow);
      pane.alloc(N, N);
      pane.seed(d);
      r.resetState();
    }
    pane.advance(dt, d);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.colorMask(true, true, true, true);
    const t = raw(r, ramp.texture).__webglTexture ?? null;
    pane.render(t, t, dt, { fb: raw(r, tile).__webglFramebuffer ?? null, w: N, h: N, linear: true });
    r.resetState();
  };
}
