// Seconds after the boat settles. A recall runs the same ladder backwards.
export const ON_WATCH = 7.8;

export function ease(a, b, t) {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

// The forward scope clears the bridge first.
const lift = [2.8, 2.1, 1.4, 0.85, 0.45, 0];
export function extension(i, t) {
  return ease(lift[i], lift[i] + (i === 3 ? 3 : 1.9), t);
}

export function watchPose(t) {
  return {
    lid: ease(0.8, 1.65, t),
    first: ease(1.7, 3.25, t),
    forward: ease(2.95, 4.75, t),
    second: ease(3.95, 5.65, t),
    aft: ease(5.35, 6.85, t),
    glasses: ease(6.85, ON_WATCH, t),
    lamp: ease(3.1, 3.55, t),
  };
}

export function advanceWatch(t, dt, recall, reduced) {
  if (reduced) return recall ? 0 : ON_WATCH;
  return recall ? Math.max(0, t - dt * 2.9) : Math.min(ON_WATCH, t + dt);
}
