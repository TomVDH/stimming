// K: copied from cauldron/src/backend.ts. A toy never imports from another toy.
// Which backend the renderer takes.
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
