// Only circular strokes wind the funnel. Reversing unwinds it first.
export function createVortex() {
  let spin = 0;
  return {
    reset() { spin = 0; },
    step(dt: number, torque: number, thick: number) {
      const target = Math.max(-1, Math.min(1, torque / 1.05));
      spin += (target - spin) * -Math.expm1(-dt * (target ? 1.25 : 0.81 + thick));
      return spin * spin * (1 - 0.32 * thick);
    },
  };
}
