// A wake remembers the angle and load at each blade passage.
export const LENGTH = 700;
export const SEGMENTS = 120;
const spacing = LENGTH / SEGMENTS;
const stride = 2 * (SEGMENTS + 1);

export interface Rotor {
  ang: number;
  omega: number;
  plume: number;
}

export function createTrail(rotors: Rotor[], speed: number) {
  const history = new Float32Array(stride * rotors.length);
  const samples = new Float32Array(history.length);
  let offset = 0;
  for (const [i, rotor] of rotors.entries()) {
    for (let k = 0; k <= SEGMENTS; k++) {
      const index = i * stride + 2 * k;
      history[index] = rotor.ang - rotor.omega * k * spacing / speed;
      history[index + 1] = rotor.plume;
    }
  }
  samples.set(history);

  // Shift only whole cells. Repeated fractional shifts smear the spiral.
  function advance(metres: number) {
    if (metres <= 0) return;
    const cells = metres / spacing;
    const shifts = Math.floor(offset + cells);
    offset += cells - shifts;
    for (const [i, rotor] of rotors.entries()) {
      const base = i * stride;
      if (shifts) {
        history.copyWithin(base + 2 * shifts, base, base + stride - 2 * shifts);
        for (let k = 0; k < shifts; k++) {
          const t = (offset + k) / cells;
          history[base + 2 * k] = rotor.ang + (samples[base] - rotor.ang) * t;
          history[base + 2 * k + 1] = rotor.plume + (samples[base + 1] - rotor.plume) * t;
        }
      }
      samples[base] = rotor.ang;
      samples[base + 1] = rotor.plume;
      for (let j = base + 2; j < base + stride; j++) {
        samples[j] = history[j] + (history[j - 2] - history[j]) * offset;
      }
    }
  }
  return { samples, advance };
}
