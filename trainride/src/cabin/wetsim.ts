// Train Ride uses the shared Simulated wet pane. Other routes opt in.
import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { createWetGlassSim } from '../../../shared/wetglass-sim.js';
import { TOY, qs } from '../setup.ts';
import { W, WIN } from './window.ts';

const model = qs.get('pane');
export const SIM = model === 'sim' || (TOY === 'trainride' && model !== 'analytic');
const pane = createWetGlassSim({ haze: [0.03, 0.035, 0.04] });
// The pane works in glass space: one texel per point on the glass.
const opt = { type: THREE.HalfFloatType, depthBuffer: false };
const sharpRT = new THREE.WebGLRenderTarget(1, 1, opt), softRT = new THREE.WebGLRenderTarget(1, 1, opt);
const wetRT = new THREE.WebGLRenderTarget(1, 1, opt);
if (SIM) {
  W.uSim.value = 1;
  W.tWet.value = wetRT.texture;
}

// Each glass texel looks out along the ray from the eye through it.
// The outside is far, so the ray's direction picks the screen point.
const GU = { tSrc: { value: null as THREE.Texture | null }, uTan: W.uTan, uYaw: W.uYaw, uEye: W.uEye, uC0: W.uC0, uHalf: W.uHalf, uTable: W.uTable };
const glassScene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
glassScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: GU, depthTest: false, depthWrite: false,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tSrc;
  uniform vec2 uTan, uC0, uHalf;
  uniform float uYaw, uTable;
  uniform vec3 uEye;
  varying vec2 vUv;
  void main() {
    // q is the glass point in window units, from the glass's centre.
    vec2 q = (vUv * 2.0 - 1.0) * (uHalf - ${WIN.FB});
    vec3 D = vec3((q + uC0) * 2.0 * uTan.y - uEye.xy, -(uEye.z + ${WIN.REVEAL}));
    float cy = cos(uYaw), sy = sin(uYaw);
    vec3 d = vec3(cy * D.x - sy * D.z, D.y, sy * D.x + cy * D.z);
    vec2 px = d.xy / max(-d.z, 0.05) / uTan * 0.5 + 0.5;
    // Undo the downward eye shift in the window ray when the table opens.
    px.y += 0.5 * uTable;
    gl_FragColor = vec4(texture2D(tSrc, clamp(px, 0.001, 0.999)).rgb, 1.0);
  }`,
})));

// The pane is laid out three times larger, so drops show smaller.
// The train's window is wide; Rain's drops suit a small pane.
const GROW = 3;
let gl: WebGL2RenderingContext | null = null, pw = 0, ph = 0, last = 0, seeded = false;

type Props = { __webglTexture?: WebGLTexture; __webglFramebuffer?: WebGLFramebuffer };
const raw = (r: THREE.WebGLRenderer, o: object) => r.properties.get(o) as Props;

// Runs the pane once per frame, after the outside and its bokeh.
export function wetPass(r: THREE.WebGLRenderer, sharp: THREE.Texture, soft: THREE.Texture, speed: number) {
  const now = performance.now() / 1000, dt = last ? Math.min(0.1, now - last) : 0;
  last = now;
  // The train's speed is the wind; it blows the drops to the rear, on the left.
  // A warm carriage keeps the fog low.
  const wet = W.uRain.value;
  const drive = { rain: wet * 45, mist: wet * 320, wind: Math.min(1.6, speed / 15), reduce: reduced(), fog: 0.12, side: -1 };
  if (!gl) {
    gl = r.getContext() as WebGL2RenderingContext;
    pane.init(gl);
    pane.finish();
    r.resetState();
  }
  // The glass gets about four fifths of the screen's height in texels.
  const hx = W.uHalf.value.x - WIN.FB, hy = W.uHalf.value.y - WIN.FB;
  const h = Math.max(64, Math.round(W.uRes.value.y * 0.8)), w = Math.max(64, Math.round((h * hx) / hy));
  if (w !== pw || h !== ph) {
    pw = w;
    ph = h;
    sharpRT.setSize(pw, ph);
    softRT.setSize(Math.ceil(pw / 2), Math.ceil(ph / 2));
    wetRT.setSize(pw, ph);
    r.initRenderTarget(wetRT);
    const dpr = W.uRes.value.y / (r.domElement.clientHeight || W.uRes.value.y);
    const lw = (pw / dpr) * GROW, lh = (ph / dpr) * GROW;
    if (lw !== pane.width || lh !== pane.height) pane.layout(lw, lh);
    pane.setPixelRatio(pw / lw);
    pane.alloc(pw, ph);
    if (!seeded) { pane.seed(drive); seeded = true; }
    r.resetState();
  }
  GU.tSrc.value = sharp;
  r.setRenderTarget(sharpRT);
  r.render(glassScene, cam);
  GU.tSrc.value = soft;
  r.setRenderTarget(softRT);
  r.render(glassScene, cam);
  r.setRenderTarget(null);
  pane.advance(dt, drive);
  // three.js leaves depth, culling and scissor on; the pane needs them off.
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.SCISSOR_TEST);
  gl.colorMask(true, true, true, true);
  const out = { fb: raw(r, wetRT).__webglFramebuffer ?? null, w: pw, h: ph, linear: true };
  pane.render(raw(r, sharpRT.texture).__webglTexture ?? null, raw(r, softRT.texture).__webglTexture ?? null, dt, out);
  r.resetState();
}
