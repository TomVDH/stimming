// The single track must clear before a return can start.
export function crossing(start: number, end: number, span: number, nose: number, cruise: number, pause: number) {
  const run = {
    s: nose, dir: 1, v: cruise, vNow: cruise, pause,
    t: 6, wait: 0, gone: false, user: false, queued: false, parked: false,
  };
  let moving = true;

  function dispatch() {
    if (run.parked) return;
    if (run.gone) {
      run.wait = 0;
      run.user = true;
    } else if (!moving && !run.user) {
      // Resume a frozen crossing before accepting another train.
      run.user = true;
    } else {
      run.queued = !run.queued;
    }
  }

  function advance(dt: number, pace: number) {
    const step = dt * (run.user || run.queued ? 1 : pace);
    moving = !run.parked && (run.user || run.queued || pace > 0);
    if (step <= 0 || !moving) return;
    if (run.gone) {
      run.wait -= step;
      if (run.wait > 0) return;
      run.gone = false;
      run.dir = -run.dir;
      run.s = run.dir > 0 ? start : end;
      run.t = 0;
      run.user ||= run.queued;
      run.queued = false;
      return;
    }

    run.t += step;
    const remaining = run.dir > 0 ? end + span - run.s : run.s - (start - span);
    // Six seconds to cruise, then circular braking over the last 220 m.
    const x = Math.min(1, run.t / 6);
    const ramp = x ** 3 * (x * (6 * x - 15) + 10);
    const brake = Math.sqrt(1 - Math.max(0, 1 - remaining / 220) ** 2);
    run.vNow = Math.min(run.v, Math.max(0.05, run.v * Math.min(ramp, brake)));
    const distance = run.vNow * step;
    run.s += run.dir * Math.min(distance, remaining);
    if (distance >= remaining) {
      run.gone = true;
      run.wait = run.queued ? 0 : run.pause;
      run.user = false;
      run.vNow = 0;
    }
  }

  function lively() {
    return !run.parked && (run.user || run.queued || (moving && !run.gone));
  }
  return { run, dispatch, advance, lively };
}
