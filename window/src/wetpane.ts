// Rain on the outer pane: the shared Simulated wet pane, in glass space.
// The cabin pass adds the pane's change to its own view, so dry glass stays sharp.
import * as THREE from 'three';
import { createWetGlassSim } from '../../shared/wetglass-sim.js';
import { WETGLASS_FX, wetRates } from '../../shared/glass-fx.js';
import { fxValues } from '../../shared/fxrows.js';

type Vec3 = [number, number, number];
export interface WetView { eye: Vec3; F: Vec3; R: Vec3; U: Vec3; focal: number; W: number; H: number; dpr: number }

// The air blows aft, a little up: fast drops run level, slow drops sag.
export const wetFx = { ...WETGLASS_FX, defaults: { ...WETGLASS_FX.defaults, simWind: 1, simDir: -176 } };
export const wetValues = fxValues(wetFx, 'window');

// Each texel looks from the eye through its own point on the pane.
// The pane clips light above 0.8, so the input stops there.
const VIEW_FS = `precision highp float;
uniform sampler2D uSrc; uniform vec2 uSize, uRes, uSkin; uniform vec3 uEye, uF, uR, uU; uniform float uZ, uFocal, uExpo;
out vec4 o;
void main() {
  vec3 P = vec3((gl_FragCoord.xy / uSize * 2.0 - 1.0) * uSkin, uZ) - uEye;
  vec2 px = uRes * 0.5 + vec2(dot(P, uR), dot(P, uU)) / max(dot(P, uF), 1e-3) * uFocal;
  o = vec4(min(texture(uSrc, px / uRes).rgb * uExpo, 0.8), 1.0);
}`;

// The pane is laid out three times larger, so its drops suit a real window.
const GROW = 3;
type Props = { __webglTexture?: WebGLTexture; __webglFramebuffer?: WebGLFramebuffer };

export function createWetPane(renderer: THREE.WebGLRenderer, skin: number[], zOut: number) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const opt = { type: THREE.HalfFloatType, depthBuffer: false };
  const dry = new THREE.WebGLRenderTarget(1, 1, opt), soft = new THREE.WebGLRenderTarget(1, 1, opt), wet = new THREE.WebGLRenderTarget(1, 1, opt);
  const u: Record<string, THREE.IUniform> = {};
  for (const k of ['uSrc', 'uSize', 'uRes', 'uSkin', 'uEye', 'uF', 'uR', 'uU', 'uZ', 'uFocal', 'uExpo']) u[k] = { value: null };
  u.uSkin.value = skin; u.uZ.value = zOut;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(geo, new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, fragmentShader: VIEW_FS,
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
  }));
  mesh.frustumCulled = false;
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  scene.add(mesh);
  const raw = (o: object) => renderer.properties.get(o) as Props;
  let pane: ReturnType<typeof createWetGlassSim> | null = null, pw = 0, ph = 0, last = 0;
  const draw = (rt: THREE.WebGLRenderTarget) => {
    u.uSize.value = [rt.width, rt.height];
    renderer.setRenderTarget(rt);
    renderer.render(scene, cam);
  };
  const state = {
    /** How much of the rain shows, 0 to 1. Zero means the pane did no work. */
    level: 0,
    dry: dry.texture, wet: wet.texture,
    /** A new context needs a new pane. */
    reset() { pane = null; pw = ph = 0; },
    /** Runs one frame. t is the toy's clock, rain is 0 to 1, expo scales the view to the pane's range. */
    update(src: THREE.Texture, v: WetView, t: number, rain: number, expo: number, reduce: boolean) {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      // Rain wets the glass in about a second; the airflow dries it in about four.
      state.level = Math.min(1, Math.max(0, state.level + (rain > 0 ? dt / 1.2 : -dt / 4)));
      if (!state.level) return;
      const rates = wetRates(wetValues);
      const drive = { ...rates, rain: rates.rain * rain, mist: rates.mist * rain, reduce, fog: 0 };
      const fresh = !pane;
      if (!pane) {
        pane = createWetGlassSim({ haze: [0, 0, 0] });
        pane.init(gl);
        pane.finish();
      }
      // A fixed share of the screen, so a lean never rebuilds the targets.
      const h = Math.max(64, Math.round(Math.min(v.H * 0.85, 1400))), w = Math.max(64, Math.round(h * skin[0] / skin[1]));
      if (w !== pw || h !== ph) {
        pw = w; ph = h;
        dry.setSize(w, h); wet.setSize(w, h); soft.setSize(Math.ceil(w / 8), Math.ceil(h / 8));
        pane.layout(w / v.dpr * GROW, h / v.dpr * GROW);
        pane.setPixelRatio(v.dpr / GROW);
        pane.alloc(w, h);
        if (fresh) pane.seed(drive);
      }
      renderer.resetState();
      renderer.initRenderTarget(wet);
      u.uSrc.value = src; u.uRes.value = [v.W, v.H]; u.uFocal.value = v.focal; u.uExpo.value = expo;
      u.uEye.value = v.eye; u.uF.value = v.F; u.uR.value = v.R; u.uU.value = v.U;
      draw(dry);
      draw(soft);
      renderer.setRenderTarget(null);
      pane.advance(dt, drive);
      // three.js leaves these on; the pane needs them off.
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST);
      gl.colorMask(true, true, true, true);
      pane.render(raw(dry.texture).__webglTexture ?? null, raw(soft.texture).__webglTexture ?? null, dt, { fb: raw(wet).__webglFramebuffer ?? null, w, h, linear: true });
      renderer.resetState();
    },
  };
  return state;
}
