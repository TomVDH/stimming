import { createWetGlassSim, type WetDrive } from '../../shared/wetglass-sim.js';
import { target } from '../../shared/gl.js';
import { goboRenderer, goboSun } from '../../shared/gobo.js';

// Keep the water in pane coordinates when the observer turns.
export const PW = 960, PH = 500;
export const PANE = /* glsl */`
const vec2 INB = vec2(0.410, 0.213);
const vec2 GLASS = INB;
const float DEPTH = 0.123;`;

// The simulated pane expects linear light near display exposure.
export const PORT_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene;
uniform vec3 uEye;
uniform mat3 uLook;
uniform vec2 uTan;
uniform float uPortGain;
${PANE}
void main() {
  vec3 ray = (vec3((vUv*2.0-1.0)*GLASS,-DEPTH) - uEye) * uLook;
  vec2 uv = 0.5 + 0.5*ray.xy / (max(0.01,-ray.z)*uTan);
  o = vec4(texture(uScene,clamp(uv,0.001,0.999)).rgb*uPortGain,1.0);
}`;

export interface RainFrame extends WetDrive { dt: number; active: boolean; scale: number }

// The aft slit scales this 28 by 3 cm mask.
// Bake the shared gobo once on the pane's GL context.
export async function slitMask(gl: WebGL2RenderingContext) {
  const plate = (x: number, y: number, length: number, half: number) =>
    [x, y, length, 0, 0, 0, 0, 0, 1.2, half, half, 0];
  const data = new Float32Array([
    ...plate(-0.6, 0.315, 1.2, 0.3), ...plate(-0.6, -0.315, 1.2, 0.3),
    ...plate(-0.6, 0, 0.46, 0.6), ...plate(0.14, 0, 0.46, 0.6),
  ]);
  const mask = await goboRenderer(gl, {
    tree: { branches: [], layers: [{ data, count: 4 }] },
    layers: [{ d: 0.22, scale: 1, taps: 48 }], sun: goboSun(27, 32, 6),
  });
  // The renderer adds a 16 cm margin at each edge.
  mask.resize({ x: -0.34, y: -0.34, w: 0.68, h: 0.68 }, 1/384);
  mask.render({ br: new Float32Array(4), pt: 0, pf: 0 });
  return mask;
}

// The GL fallback uses the same simulation as the Three.js pane.
export function makePort(gl: WebGL2RenderingContext) {
  const model = createWetGlassSim({ haze: [0.075, 0.095, 0.1] });
  model.layout(PW, PH);
  const programs = model.init(gl);
  const sharp = target(gl, PW, PH, { format: gl.RGBA8 });
  const soft = target(gl, PW / 8, Math.round(PH / 8), { format: gl.RGBA8 });
  const wet = target(gl, PW, PH, { format: gl.RGBA8 });
  let scale = 0;
  return {
    sharp, wet,
    finish() {
      for (const { p } of programs) {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'Wet pane link failed');
      }
      model.finish();
      // Start with clear glass above the first cloud deck.
      model.advance(7, { rain: 0, mist: 0, wind: 0, fog: 0, reduce: true });
      // The initial spray covers one pane, independent of bead size.
      model.setPixelRatio(1);
      model.alloc(PW, PH);
    },
    draw(rain: RainFrame) {
      if (!scale) model.seed(rain);
      if (scale !== rain.scale) {
        scale = rain.scale;
        // A larger simulated surface puts finer beads on the same glass.
        const ratio = scale * Math.sqrt(PW * PH) / (870 * 1.2);
        model.layout(PW / ratio, PH / ratio);
        model.setPixelRatio(ratio);
      }
      if (rain.dt > 0) {
        // Compensate for the larger catchment at fine scales.
        model.advance(rain.dt, { ...rain, rain: rain.rain * scale, mist: rain.mist * scale * scale });
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sharp.fb);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, soft.fb);
      gl.blitFramebuffer(0, 0, PW, PH, 0, 0, soft.w, soft.h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      model.render(sharp.tex, soft.tex, rain.dt, { fb: wet.fb, w: PW, h: PH, linear: true });
    },
  };
}
