// Film skips display ticks. Only count frames the View actually drew.
export function viewResolution() {
  let scale = 1, warm = 4000, elapsed = 0, count = 0, steady = 0;
  let wait = 4, probing = false;
  function clear(ms) {
    warm = ms;
    elapsed = count = steady = 0;
  }
  return {
    get scale() { return scale; },
    reset() { scale = 1; wait = 4; probing = false; clear(4000); },
    pause() { clear(1000); },
    frame(ms, fps, full) {
      if (!(ms > 0) || ms > 500) return false;
      if (warm > 0) { warm -= ms; return false; }
      const budget = 1000 / Math.min(30, fps);
      // One compilation stall should not soften the next shot.
      elapsed += Math.min(ms, 3 * budget);
      count++;
      if (elapsed < 2000) return false;
      const cost = elapsed / (count * budget);
      elapsed = count = 0;
      // Browser zoom can put native resolution below one.
      const floor = Math.min(1, 1 / full);
      let next = scale;
      if (cost > 1.09) {
        next = Math.max(floor, scale - 0.125);
        // A failed step up waits longer before trying again.
        if (probing) wait = Math.min(16, wait * 2);
        probing = false;
        steady = 0;
      } else {
        if (cost <= 1.035) probing = false;
        steady = cost <= 1.035 ? steady + 1 : 0;
        if (scale < 1 && steady >= wait) {
          next = Math.min(1, scale + 0.125);
          probing = true;
        }
      }
      if (next === scale) return false;
      scale = next;
      clear(1000);
      return true;
    },
  };
}
