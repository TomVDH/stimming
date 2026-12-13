// Backend choice and start for three.js WebGPURenderer toys (three 0.186.1).
// The toy passes its renderer class; this module imports no three.js code.
// Cauldron's backend.ts is the source; Star Chart is the reference port.

import type { WebGPURenderer } from 'three/webgpu';

// The renderer's own options, as its constructor takes them.
export type RendererOptions = NonNullable<ConstructorParameters<typeof WebGPURenderer>[0]>;

export type Backend = 'webgpu' | 'webgl2';

// Firefox's WebGPU froze Zen on Windows (Tom, 2026-11-29); Firefox takes WebGL2.
// ?gl forces WebGL2 anywhere; ?gpu forces WebGPU anywhere.
export function forceGL(search: string, ua: string): boolean {
  const q = new URLSearchParams(search);
  if (q.has('gpu')) return false;
  if (q.has('gl')) return true;
  return /\bFirefox\//.test(ua);
}

// A start deadline that runs only on drawn frames.
// A hidden tab or pane draws none, so its start can wait.
// next: requestAnimationFrame, or a stand-in for tests.
export function visibleDeadline(ms: number, next: (cb: (t: number) => void) => unknown) {
  let left = ms, last = -1, on = true;
  const promise = new Promise<never>((_, no) => {
    const step = (t: number) => {
      if (!on) return;
      // A long gap is a pause, not time in view.
      if (last >= 0) left -= Math.min(t - last, 100);
      last = t;
      if (left <= 0) { on = false; no(new Error('The renderer did not start.')); return; }
      next(step);
    };
    next(step);
  });
  return { promise, stop: () => { on = false; } };
}

// True when the browser gives a WebGPU adapter.
// A toy whose compute has no WebGL2 path asks this before it builds.
export async function hasWebGPU(gpu: GPU | undefined = navigator.gpu): Promise<boolean> {
  if (!gpu) return false;
  try { return !!(await gpu.requestAdapter()); } catch { return false; }
}

// True when WebGPU can draw: an adapter, and a canvas that takes a context.
// A canvas whose WebGPU context fails takes no WebGL2 context after it.
// So the probe uses a spare canvas, never the toy's own.
export async function canWebGPU(gpu: GPU | undefined = navigator.gpu, spare: () => { getContext(id: 'webgpu'): unknown } = () => document.createElement('canvas')): Promise<boolean> {
  if (!(await hasWebGPU(gpu))) return false;
  try { return spare().getContext('webgpu') != null; } catch { return false; }
}

export interface StartOptions extends RendererOptions {
  // Milliseconds in view that init() may take.
  deadline?: number;
  search?: string;
  ua?: string;
}

// Builds the renderer on the chosen backend and waits for init().
// With no usable context, init() can hang, not throw: the deadline ends it.
// A failed WebGPU start retries on WebGL2 with a fresh canvas.
// The fresh canvas takes the old one's place in the page: read renderer.domElement.
export async function startRenderer<R extends WebGPURenderer>(
  Renderer: new (p: RendererOptions) => R,
  { deadline = 8000, search = location.search, ua = navigator.userAgent, ...params }: StartOptions = {},
): Promise<{ renderer: R; backend: Backend }> {
  let gl = params.forceWebGL ?? forceGL(search, ua);
  // ?gpu skips the probe: WebGPU or nothing.
  const only = new URLSearchParams(search).has('gpu');
  if (!gl && !only) gl = !(await canWebGPU());
  const start = async (p: RendererOptions) => {
    const r = new Renderer(p);
    const dl = visibleDeadline(deadline, cb => requestAnimationFrame(cb));
    try { await Promise.race([r.init(), dl.promise]); } finally { dl.stop(); }
    return r;
  };
  let renderer: R;
  try {
    renderer = await start({ ...params, forceWebGL: gl });
  } catch (err) {
    if (gl || only) throw err;
    // The old canvas may hold a dead WebGPU context, so WebGL2 needs a new one.
    const old = params.canvas instanceof HTMLCanvasElement ? params.canvas : null;
    const fresh = (old?.cloneNode(false) as HTMLCanvasElement | undefined) ?? document.createElement('canvas');
    old?.replaceWith(fresh);
    renderer = await start({ ...params, canvas: fresh, forceWebGL: true });
  }
  const gpu = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
  return { renderer, backend: gpu ? 'webgpu' : 'webgl2' };
}
