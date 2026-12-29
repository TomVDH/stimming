// Ray-traced GI for a WebGL2 toy: the light picture's way from WebGPU to WebGL2.
// raygi.ts runs on its own WebGPU device. The toy keeps its WebGL2 context.
// The picture crosses over on an 8-bit canvas, 16 bits a channel in two halves.
// Tiles, left to right: high bytes of the light, low bytes, and the depth.
//
// Use:
//   const device = await rayDevice(lost);                    null when the browser has no WebGPU
//   const gi = await makeRayGI(device, { ... });
//   const pic = await makeRayPicture(gl, device, gi);
//   if (pic.size(w, h)) ...                                  in place of gi.size(); true when the light starts again
//   gi.frame(enc, camera, group); pic.pack(enc); device.queue.submit([enc.finish()]); pic.take();
//   pic.target                                               a WebGL2 target: rgb is the light, a the depth
import { TRI_VS, program, linked, target, free, tri } from './gl.js';
import type { Prog, Target } from './gl.js';
import type { RayGI } from './raygi.js';

/** The brightest light and the farthest surface that the canvas can hold. */
const TOP = 16, DEEP = 64;

const PACK = (gi: string) => `${gi}
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let w = i32(rg.size.x);
  let x = i32(at.x);
  let px = vec2i(x % w, i32(at.y));
  // The root gives the dark surfaces more steps.
  var v = sqrt(clamp(textureLoad(rgLight, px, 0).rgb * rg.gain / ${TOP}.0, vec3f(0.0), vec3f(1.0)));
  if (x >= 2 * w) { v = vec3f(clamp(textureLoad(rgSurface, px, 0).w / ${DEEP}.0, 0.0, 1.0)); }
  let q = floor(v * 65535.0 + 0.5);
  let hi = floor(q / 256.0);
  let lo = q - hi * 256.0;
  if (x < w) { return vec4f(hi / 255.0, 1.0); }
  if (x < 2 * w) { return vec4f(lo / 255.0, 1.0); }
  return vec4f(hi.x / 255.0, lo.x / 255.0, 0.0, 1.0);
}`;
// The canvas's first row is the top; WebGL's is the bottom.
const UNPACK = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 o;
uniform sampler2D uPic;
void main() {
  ivec2 size = textureSize(uPic, 0), px = ivec2(gl_FragCoord.xy);
  int w = size.x / 3;
  px.y = size.y - 1 - px.y;
  vec3 hi = texelFetch(uPic, px, 0).rgb, lo = texelFetch(uPic, px + ivec2(w, 0), 0).rgb;
  vec2 d = texelFetch(uPic, px + ivec2(2 * w, 0), 0).rg;
  vec3 v = floor(vec3(hi * 255.0 + 0.5)) * 256.0 + floor(lo * 255.0 + 0.5);
  v /= 65535.0;
  o = vec4(v * v * ${TOP}.0, dot(floor(d * 255.0 + 0.5), vec2(256.0, 1.0)) / 65535.0 * ${DEEP}.0);
}`;

/**
 * A WebGPU device for the rays, or null when the browser has none.
 * @param lost  Runs when the device goes: the browser took it away, or the host called destroy().
 */
export async function rayDevice(lost: () => void): Promise<GPUDevice | null> {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  if (!adapter) return null;
  const device = await adapter.requestDevice().catch(() => null);
  device?.lost.then(lost);
  device?.addEventListener('uncapturederror', e => console.error(e.error.message));
  return device;
}

/** Null when the browser gives no WebGPU canvas. */
export async function makeRayPicture(gl: WebGL2RenderingContext, device: GPUDevice, gi: RayGI) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('webgpu');
  if (!g) return null;
  const format = navigator.gpu.getPreferredCanvasFormat();
  g.configure({ device, format, alphaMode: 'opaque' });
  const layout = device.createBindGroupLayout({ entries: gi.layoutEntries(0, GPUShaderStage.FRAGMENT) });
  const module = device.createShaderModule({ code: PACK(gi.wgsl(0, 0)) });
  const [pipeline, U] = await Promise.all([
    device.createRenderPipelineAsync({
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), vertex: { module }, fragment: { module, targets: [{ format }] },
    }),
    linked(gl, { unpack: program(gl, TRI_VS, UNPACK) }) as unknown as Promise<{ unpack: Prog }>,
  ]);
  const tex = gl.createTexture(), vao = gl.createVertexArray();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  let out: Target | null = null, group: GPUBindGroup | null = null;

  return {
    get target() { return out; },
    /** Sizes the light picture: the full frame, or the map of surfaces. True when the light starts again. */
    size(w: number, h: number) {
      if (!gi.size(w, h) && group) return false;
      const pw = Math.max(8, Math.round(w * gi.values.res)), ph = Math.max(8, Math.round(h * gi.values.res));
      [canvas.width, canvas.height] = [pw * 3, ph];
      group = device.createBindGroup({ layout, entries: gi.entries(0) });
      free(gl, out);
      out = target(gl, pw, ph) as Target;
      return true;
    },
    /** Writes the light on the canvas, after the last gi.frame(). */
    pack(enc: GPUCommandEncoder) {
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: g.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.draw(3);
      pass.end();
    },
    /** Brings the canvas to WebGL2, after the submit. It takes texture unit 0; blending is off after it. */
    take() {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.useProgram(U.unpack.p);
      gl.uniform1i(U.unpack.u.uPic!, 0);
      gl.disable(gl.BLEND);
      tri(gl, out, vao);
    },
    dispose() {
      free(gl, out);
      gl.deleteTexture(tex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(U.unpack.p);
    },
  };
}
export type RayPicture = NonNullable<Awaited<ReturnType<typeof makeRayPicture>>>;
