const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function createBoilover() {
  let foam = 0, spill = 0;
  return {
    reset() { foam = spill = 0; },
    step(dt: number, heat: number, thick: number, active: boolean) {
      if (!active) foam = spill = 0;
      const pressure = clamp((heat - 0.74) / 0.24) * clamp((thick - 0.15) / 0.38);
      if (active && spill === 0) {
        foam = clamp(foam + dt * (pressure * 0.24 - (1 - pressure) * 0.42));
        if (foam >= 0.97) spill = dt;
      } else if (active) {
        spill += dt;
        if (spill > 1.3) foam = clamp(foam - dt * (0.28 + (1 - pressure) * 0.2));
        if (spill > 3.6) spill = 0;
      }
      return { foam, spill, rise: 0.122 * foam * foam };
    },
  };
}
