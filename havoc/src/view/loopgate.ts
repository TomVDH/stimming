// Loop gate: decides whether a render loop runs this animation frame.
// A hidden page always pauses; an unfocused window pauses on request.
// A frame cap skips frames to hold a lower rate.
// A village left alone drifts at a low rate, then sleeps.

// Frame caps the System tab offers; 0 means no cap.
export const FRAME_CAPS = [0, 60, 120];
// The rate while the village drifts, in frames per second.
export const DRIFT_FPS = 30;
// A frame this early still counts as on time.
const EARLY_MS = 1.5;

// Paces frames to a cap from animation frame timestamps.
export function createPacer() {
  let next: number | null = null;
  return {
    // True when the frame at `now` should run under `cap` frames per second.
    due(now: number, cap: number) {
      if (!(cap > 0)) { next = null; return true; }
      const step = 1000 / cap;
      if (next !== null && now < next - EARLY_MS) return false;
      // Whole steps advance the target, so the mean rate holds the cap.
      // A long gap restarts the cadence and never bursts frames.
      next = next === null || now - next > step ? now + step : next + step;
      return true;
    },
    // The next frame runs at once.
    reset() { next = null; },
  };
}

// The sim step for a frame, in seconds.
// A resumed frame steps zero, so the clock never leaps.
export function frameDelta(raw: number, resumed: boolean, max = 1 / 15) {
  if (resumed || !(raw > 0)) return 0;
  return Math.min(raw, max);
}

// Pause and cap state for one render loop.
// Options: cap in frames per second, and pauseOnBlur.
export function createLoopGate({ cap = 0, pauseOnBlur = false } = {}) {
  const pacer = createPacer();
  const s = { cap, pauseOnBlur, hidden: false, blurred: false, asleep: false, drift: false, paused: false, resumed: false };
  const gate = {
    get cap() { return s.cap; },
    set cap(v) { s.cap = Number(v) || 0; pacer.reset(); },
    get pauseOnBlur() { return s.pauseOnBlur; },
    set pauseOnBlur(v) { s.pauseOnBlur = !!v; },
    get paused() { return s.hidden || s.asleep || (s.pauseOnBlur && s.blurred); },
    get drift() { return s.drift; },
    set drift(v) { if (s.drift !== !!v) { s.drift = !!v; pacer.reset(); } },
    get asleep() { return s.asleep; },
    // Sleep stops the caller's loop, so no frame comes to note the pause.
    setAsleep(v: boolean) { s.asleep = !!v; if (v) s.paused = true; },
    setHidden(v: boolean) { s.hidden = !!v; },
    setBlurred(v: boolean) { s.blurred = !!v; },
    // Returns { run, resumed } for the animation frame at `now`.
    // Resumed is true on the first frame that runs after a pause.
    frame(now: number) {
      if (gate.paused) {
        s.paused = true;
        return { run: false, resumed: false };
      }
      if (s.paused) {
        s.paused = false;
        s.resumed = true;
        pacer.reset();
      }
      const cap = s.drift ? Math.min(s.cap || DRIFT_FPS, DRIFT_FPS) : s.cap;
      if (!pacer.due(now, cap)) return { run: false, resumed: false };
      const resumed = s.resumed;
      s.resumed = false;
      return { run: true, resumed };
    },
    // Follows page visibility and window focus.
    // Returns the undo.
    attach(win = globalThis.window, doc = globalThis.document) {
      const vis = () => gate.setHidden(doc.hidden);
      const blur = () => gate.setBlurred(true);
      const focus = () => gate.setBlurred(false);
      vis();
      gate.setBlurred(typeof doc.hasFocus === 'function' ? !doc.hasFocus() : false);
      doc.addEventListener('visibilitychange', vis);
      win.addEventListener('blur', blur);
      win.addEventListener('focus', focus);
      return () => {
        doc.removeEventListener('visibilitychange', vis);
        win.removeEventListener('blur', blur);
        win.removeEventListener('focus', focus);
      };
    },
  };
  return gate;
}

export type LoopGate = ReturnType<typeof createLoopGate>;
