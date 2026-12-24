// The Toy's loader: Havoc's named phases on Stimming's own load screen.
// It keeps the step, show, finish and fail calls that app.js makes.
import { toyLoad } from '../../../shared/stim.js';

// The browser's resize notice is no fault: it delivers the rest a frame later.
// The shell counts any window error during a load as a failed load, so this one stops here.
window.addEventListener('error', (e) => {
  if (!/^ResizeObserver loop/.test(e.message)) return;
  e.stopImmediatePropagation();
  e.preventDefault();
}, true);

// The phases of a first load, in order.
export const PHASES = ['Waking the graphics card', 'Raising the land', 'Planting the village', 'Mixing the paints', 'First light'];

// A software renderer can need a minute for the shaders.
const STALL_MS = 90000;

export function createLoader() {
  const load = toyLoad({ steps: PHASES, stall: STALL_MS });
  // Milliseconds per phase, for the perf readout and tests.
  const timings: Record<string, number> = {};
  let opened = false, release: (() => void) | null = null;
  return {
    timings,
    // A rebuild during play shows the progress cursor, not the load screen.
    show() { release?.(); load.busy(new Promise<void>((r) => { release = r; })); },
    async step<T>(name: string, _to: number, fn: () => T | Promise<T>): Promise<T> {
      await load.breathe();
      const t = performance.now();
      const out = await fn();
      timings[name] = Math.round(performance.now() - t);
      if (!opened) load.step();
      return out;
    },
    finish() {
      if (!opened) console.info('[emmerich] load phases (ms)', JSON.stringify(timings));
      opened = true;
      load.ready();
      release?.();
      release = null;
    },
    fail(err: unknown) {
      release?.();
      release = null;
      load.fail(err, 'The village could not start. It needs WebGPU or WebGL 2.');
    },
  };
}

export type Loader = ReturnType<typeof createLoader>;
