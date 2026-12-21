import { createWetGlassSim, type WetDrive } from '../../shared/wetglass-sim.js';
import { target } from '../../shared/gl.js';
import { goboRenderer, goboSun } from '../../shared/gobo.js';

// Keep the water in pane coordinates when the observer turns.
export const PW = 960, PH = 656;
export const PANE = /* glsl */`
const vec2 INB = vec2(0.368, 0.252);
const vec2 GLASS = vec2(0.378, 0.252);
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

// Four opaque edges leave a 28 by 3 cm side aperture.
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

// Both hosts use the Rain on glass composite, including its ball lenses.
export function makePort(gl: WebGL2RenderingContext, screen = false) {
  const model = createWetGlassSim({ haze: [0.075, 0.095, 0.1] });
  model.layout(PW, PH);
  const programs = model.init(gl);
  const sharp = target(gl, PW, PH, { format: gl.RGBA8 });
  const soft = target(gl, PW / 8, Math.round(PH / 8), { format: gl.RGBA8 });
  const wet = screen ? null : target(gl, PW, PH, { format: gl.RGBA8 });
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
      model.render(sharp.tex, soft.tex, rain.dt, { fb: wet?.fb ?? null, w: PW, h: PH, linear: true });
    },
  };
}

// A fixed-size bridge keeps the native renderer independent of Three.
// Only the projected port crosses APIs during a wet frame.
export function gpuPort(device: GPUDevice) {
  const source = new OffscreenCanvas(PW, PH);
  const dest = new OffscreenCanvas(PW, PH);
  const ctx = source.getContext('webgpu');
  const gl = dest.getContext('webgl2', { antialias: false, alpha: false });
  if (!ctx || !gl) throw Error('Wet pane surface unavailable');
  ctx.configure({ device, format: navigator.gpu.getPreferredCanvasFormat(), alphaMode: 'opaque' });
  const port = makePort(gl, true);
  const wet = device.createTexture({
    size: [PW, PH], format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST,
  });
  return {
    ctx, finish: port.finish, view: wet.createView(),
    async slit() {
      const mask = await slitMask(gl);
      const { fb, w, h } = mask.far;
      const data = new Uint8Array(w * h * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
      mask.dispose();
      const tex = device.createTexture({ size: [w,h], format: 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
      device.queue.writeTexture({ texture: tex }, data, { bytesPerRow: w*4 }, [w,h]);
      return tex.createView();
    },
    draw(rain: RainFrame) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, port.sharp.tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      port.draw(rain);
      device.queue.copyExternalImageToTexture({ source: dest, flipY: true }, { texture: wet }, [PW, PH]);
    },
  };
}
