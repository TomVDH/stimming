// Distance is relative to the usual working height.
export function createLance() {
  return {
    height: 1, target: 1, pressure: 0, angle: 0, sweep: 0, kick: 0,
    step(dt, trigger, pen, calm) {
      this.height += (this.target - this.height) * -Math.expm1(-dt * 13);
      const demand = trigger ? 0.35 + 0.65 * pen : 0;
      const response = trigger ? 0.105 : 0.058;
      const rise = (demand - this.pressure) * -Math.expm1(-dt / response);
      this.pressure += rise;
      this.kick = calm ? 0 : this.kick * Math.exp(-dt * 14) + Math.max(0, rise) * 0.021;
      this.sweep = calm || !trigger ? 0 : dt * (17 + 32 * this.pressure);
      this.angle = (this.angle + this.sweep) % (Math.PI * 2);
    },
    // A wider cone spreads the same pump output over more ground.
    get spread() { return this.height * (0.81 + 0.19 * this.pressure); },
    get force() { return (0.27 + 0.73 * this.pressure) / this.height; },
  };
}

// Two muddy streams meet. Keep their water and suspended dirt.
export function joinStreams(streams) {
  for (let i = streams.length - 1; i > 0; i--) {
    const a = streams[i];
    for (let j = 0; j < i; j++) {
      const b = streams[j], vol = a.vol + b.vol;
      if (vol > 2.6 || (a.x - b.x) ** 2 + (a.y - b.y) ** 2 > 0.018 ** 2) continue;
      const share = a.vol / vol;
      b.x += (a.x - b.x) * share;
      b.y += (a.y - b.y) * share;
      b.lean += (a.lean - b.lean) * share;
      b.mud += (a.mud - b.mud) * share;
      b.vol = vol;
      streams.splice(i, 1);
      break;
    }
  }
}

// The moving front catches loose leaves even between two slow frames.
export function moveLeaves(leaves, dt, from, to, reach, force, calm) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);
  for (const leaf of leaves) {
    if (!leaf.alpha) continue;
    const t = Math.min(1, Math.max(0, ((leaf.x - from[0]) * dx + (leaf.y - from[1]) * dy) /
      Math.max(1e-8, length * length)));
    const x = leaf.x - from[0] - dx * t, y = leaf.y - from[1] - dy * t;
    const d = Math.hypot(x, y);
    const hit = force * Math.max(0, 1 - d / (reach + 0.065));
    if (hit > 0) {
      if (calm) { leaf.alpha = 0; continue; }
      const kick = Math.min(1.6, 32 * dt * hit);
      const a = d > 0.006 ? Math.atan2(y, x) : leaf.angle;
      leaf.vx += kick * (Math.cos(a) + 0.52 * dx / Math.max(0.01, length));
      leaf.vy += kick * (Math.sin(a) + 0.52 * dy / Math.max(0.01, length));
      leaf.spin += kick * 9 * Math.sin(leaf.angle - a + 0.7);
      leaf.loose = true;
    }
    if (!leaf.loose || calm) continue;
    leaf.x += leaf.vx * dt;
    leaf.y += leaf.vy * dt;
    leaf.angle += leaf.spin * dt;
    leaf.vx *= Math.exp(-dt * 4);
    leaf.vy = (leaf.vy + 0.23) * Math.exp(-dt * 4) - 0.23;
    leaf.spin *= Math.exp(-dt * 2.3);
    leaf.alpha = Math.max(0, leaf.alpha - dt * 0.42);
  }
}
