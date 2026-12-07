// The signal's clock: seconds of visible time since load.
// A hidden tab stops the clock, so the cycle resumes where it was.
let hiddenMs = 0, hideAt = 0;
const t0 = performance.now();

export const signalTime = (now = performance.now()) => (now - t0 - hiddenMs) / 1000;
export function pauseClock(now = performance.now()) { if (!hideAt) hideAt = now; }
export function resumeClock(now = performance.now()) {
  if (hideAt) hiddenMs += now - hideAt;
  hideAt = 0;
}
