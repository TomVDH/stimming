// The shared fluid runs on a small WebGL2 canvas. Both street renderers read it as a texture.
import { CanvasTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, type Scene } from 'three/webgpu';
import { TRI_VS, program, uniforms } from '../../../shared/gl.js';
import { SMOKE, SM_FIRE } from '../../../shared/smoke.js';
import { createSmoke2D, setSmoke2D, SMOKE2D_GLSL } from '../../../shared/smoke2d.js';
import { fxPreset } from '../../../shared/fx-presets.js';
import { LEVEL } from '../light.ts';
import { FLUE } from '../measures.ts';
import { WAY } from '../snow/weather.ts';

export const SMOKEV = { ...SM_FIRE, ...fxPreset('depanneur', 'smoke') };

// The solver's lengths are for cooling towers. The flue uses 14 of its metres per metre.
const SCALE = 14, STEP = 1 / 20;
const DRAW = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 pixel;
uniform float smAbsorb, smAmbient, smPowder, smMulti, smG;
${SMOKE}
${SMOKE2D_GLSL}
void main() {
  vec4 s = smoke2d(uSm2Origin + uSm2Dom * vUv, normalize(vec3(.7, .35, -.55)));
  vec2 edge = min(vUv, 1.0 - vUv);
  float fade = smoothstep(0., .16, edge.x) * smoothstep(0., .32, 1. - vUv.y);
  pixel = vec4(s.rgb / max(.001, s.a), s.a * fade);
}`;

export function chimney(scene: Scene, still: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 288; canvas.height = 192;
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, antialias: false, depth: false });
  if (!gl?.getExtension('EXT_color_buffer_float')) return;
  const smoke = createSmoke2D(gl, {
    width: 144, height: 96, origin: [-36, -4], domain: [144, 96], windHeight: 25, jacobi: 12,
  });
  smoke.sources = [{ x: 0, top: 0, mouth: FLUE.radius * SCALE, rate: .29, speed: 12, heat: 1.5, fine: .92, churn: 1.2, soot: .13, surge: .7 }];
  const draw = uniforms(gl, program(gl, TRI_VS, DRAW));
  const map = new CanvasTexture(canvas);
  map.generateMipmaps = false;
  map.minFilter = LinearFilter;
  const plane = new Mesh(new PlaneGeometry(144 / SCALE, 96 / SCALE).translate(36 / SCALE, 44 / SCALE, 0),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: .55 }));
  plane.position.set(FLUE.x, FLUE.y, FLUE.z);
  plane.rotation.y = Math.atan2(-WAY[1], WAY[0]);
  // The fog depth pass must not treat the whole plane as a wall.
  plane.layers.set(2);
  scene.add(plane);
  // Above the lamps the flue gets only reflected street light and cloud cover.
  const light = { sun: [0, 0, 0], sky: [0, 0, 0] };
  function relight() {
    light.sun = [.078, .094, .092].map(v => v * LEVEL.street.value);
    light.sky = [.048, .044, .047].map(v => v * LEVEL.sky.value);
    dirty = true;
  }
  let due = 0, first = true, dirty = true;
  relight();
  return {
    relight,
    step(dt: number, wind: number) {
      smoke.wind = wind * 2.5;
      if (first) { smoke.warm(3, STEP); first = false; }
      if (!still) due += dt;
      if (due >= STEP) { smoke.step(STEP); due %= STEP; dirty = true; }
      if (!dirty) return;
      dirty = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(draw.p);
      setSmoke2D(gl, draw, smoke, light);
      gl.uniform1f(draw.u.smAbsorb, SMOKEV.absorb);
      gl.uniform1f(draw.u.smAmbient, SMOKEV.ambient);
      gl.uniform1f(draw.u.smPowder, SMOKEV.powder);
      gl.uniform1f(draw.u.smMulti, SMOKEV.multi);
      gl.uniform1f(draw.u.smG, SMOKEV.g);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      map.needsUpdate = true;
    },
  };
}
