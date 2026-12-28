// Sea v35b. Wind bands, gust drift and slope filtering after Swash.
// Reference: https://github.com/Zicore/swash/tree/339d120/src/ocean
// Keep the swell. Steer the short gravity waves and ripples separately.
import { OCEAN_BITS, OCEAN_M as N, oceanDraws } from './ocean.js';
import { SPIKE_CASCADES } from './ocean-recipe.js';
import { SEA_WIND, offshoreWind } from './weather.js';

const TAU = Math.PI * 2;
let noise: Float32Array[] | undefined;
// Leave three samples per wavelength at the fine end.
export const WIND_BANDS = SPIKE_CASCADES.slice(2).map(({ size, kMin, kMax }) =>
  ({ size, kMin, kMax: Math.min(kMax, TAU * N / (3 * size)) }));

/** The angle is relative to the prevailing swell, in degrees. */
export function seaWind(weather: number, gain: number, turn: number, calm = 1) {
  const angle = Math.atan2(SEA_WIND.z, SEA_WIND.x) + turn * TAU / 360;
  return { x: Math.cos(angle), z: Math.sin(angle), speed: offshoreWind(weather, calm) * gain };
}

/** Fixed random phases. Return the realised total mean square slope. */
export function windSpectrum(out: Float32Array, band: 0 | 1, wind: ReturnType<typeof seaWind>) {
  out.fill(0);
  if (wind.speed <= 0) return 0;
  const { size, kMin, kMax } = WIND_BANDS[band];
  const dk = TAU / size, draws = (noise ??= oceanDraws(2, 3502))[band];
  const peak = 9.81 / Math.max(0.01, wind.speed ** 2);
  // A saturated k^-4 tail. The long end falls in light winds.
  const power = (band ? 0.009 : 0.012) * (1 - Math.exp(-wind.speed / 11));
  let variance = 0;
  for (let z = 0; z < N; ++z) for (let x = 0; x < N; ++x) {
    const kx = (x < N / 2 ? x : x - N) * dk;
    const kz = (z < N / 2 ? z : z - N) * dk;
    const k = Math.hypot(kx, kz);
    if (k < kMin || k >= kMax) continue;
    // cos^4 on the forward half-plane integrates to 3 pi / 8.
    const along = Math.max(0, (kx * wind.x + kz * wind.z) / k);
    const density = power * 8 / (3 * Math.PI) * (along / k) ** 4 * Math.exp(-1.25 * (peak / k) ** 2);
    const i = z * N + x, amp = 0.5 * dk * Math.sqrt(density);
    const a = out[4 * i] = draws[2 * i] * amp;
    const b = out[4 * i + 1] = draws[2 * i + 1] * amp;
    variance += 2 * k * k * (a * a + b * b);
  }
  return variance;
}

// Each workgroup transforms one line. RG packs dx + i dz.
// BA carries |k| h, the linear compression at a pinched crest.
const code = (format: GPUTextureFormat) => /* wgsl */`
const N = ${N}u;
const tau = 6.28318530718;
@group(0) @binding(0) var<storage, read> seed: array<vec4f>;
@group(0) @binding(1) var<storage, read_write> scratch: array<vec4f>;
@group(0) @binding(2) var<uniform> time: f32;
@group(0) @binding(3) var rippleMap: texture_storage_2d<${format}, write>;
var<workgroup> line: array<vec4f, N>;

fn transform(i: u32, input: vec4f) -> vec4f {
  line[reverseBits(i) >> ${32 - OCEAN_BITS}u] = input;
  workgroupBarrier();
  for (var span = 1u; span < N; span *= 2u) {
    let j = i % span;
    let lo = i - (i & span);
    let a = line[lo];
    let b = line[lo + span];
    let angle = tau * f32(j) / f32(2u * span);
    let t = b * cos(angle) + b.yxwz * vec4f(-1, 1, -1, 1) * sin(angle);
    workgroupBarrier();
    line[i] = select(a - t, a + t, lo == i);
    workgroupBarrier();
  }
  return line[i];
}

@compute @workgroup_size(${N})
fn rows(@builtin(local_invocation_index) x: u32, @builtin(workgroup_id) group: vec3u) {
  let z = group.x;
  let m = vec2u(x, z);
  let k = (vec2f(m) - select(vec2f(0), vec2f(f32(N)), m >= vec2u(N / 2u))) * (tau / ${WIND_BANDS[1].size});
  let a = seed[z * N + x].xy;
  let b = seed[((N - z) % N) * N + (N - x) % N].xy;
  let ph = -sqrt(9.81 * length(k)) * time;
  let h = vec2f((a.x + b.x) * cos(ph) - (a.y + b.y) * sin(ph),
                (a.x - b.x) * sin(ph) + (a.y - b.y) * cos(ph));
  let slopes = vec2f(-k.x * h.y - k.y * h.x, k.x * h.x - k.y * h.y);
  scratch[x * N + z] = transform(x, vec4f(slopes, length(k) * h));
}

@compute @workgroup_size(${N})
fn columns(@builtin(local_invocation_index) z: u32, @builtin(workgroup_id) group: vec3u) {
  let x = group.x;
  let v = transform(z, scratch[x * N + z]);
  textureStore(rippleMap, vec2u(x, z), vec4f(v.xyz + 128.0 / 255.0, 1.0));
}`;

/** A small opaque canvas transfers the slopes without a CPU readback. */
export async function makeWindFFT(lost: () => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const context = canvas.getContext('webgpu');
  if (!context) return null;
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) return null;
  const bgra = navigator.gpu.getPreferredCanvasFormat() === 'bgra8unorm' && adapter.features.has('bgra8unorm-storage');
  const format = bgra ? 'bgra8unorm' : 'rgba8unorm';
  const device = await adapter.requestDevice({ requiredFeatures: bgra ? ['bgra8unorm-storage'] : [] });
  try {
    context.configure({ device, format, alphaMode: 'opaque',
      usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
    const module = device.createShaderModule({ code: code(format) });
    const [rows, columns] = await Promise.all(['rows', 'columns'].map(entryPoint =>
      device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint } })));
    const size = N * N * 16;
    const seed = device.createBuffer({ size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    const scratch = device.createBuffer({ size, usage: GPUBufferUsage.STORAGE });
    const time = device.createBuffer({ size: 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const clock = new Float32Array(1);
    const rowGroup = device.createBindGroup({ layout: rows.getBindGroupLayout(0),
      entries: [seed, scratch, time].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    device.lost.then(info => { if (info.reason !== 'destroyed') lost(); });
    return {
      canvas,
      fill(values: Float32Array<ArrayBuffer>) { device.queue.writeBuffer(seed, 0, values); },
      run(t: number) {
        clock[0] = t;
        device.queue.writeBuffer(time, 0, clock);
        const columnGroup = device.createBindGroup({ layout: columns.getBindGroupLayout(0), entries: [
          { binding: 1, resource: { buffer: scratch } },
          { binding: 3, resource: context.getCurrentTexture().createView() },
        ] });
        const encoder = device.createCommandEncoder(), pass = encoder.beginComputePass();
        pass.setPipeline(rows);
        pass.setBindGroup(0, rowGroup);
        pass.dispatchWorkgroups(N);
        pass.setPipeline(columns);
        pass.setBindGroup(0, columnGroup);
        pass.dispatchWorkgroups(N);
        pass.end();
        device.queue.submit([encoder.finish()]);
      },
      dispose() { context.unconfigure(); device.destroy(); },
    };
  } catch (error) {
    context.unconfigure();
    device.destroy();
    throw error;
  }
}
