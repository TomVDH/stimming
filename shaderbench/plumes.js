// Each scene sets the gas, the vent and the light together.
import { BILLOWS } from '../shared/billows-fx.js';

const gas = { buoyancy: 8, weight: 0.4, turbulence: 60, vorticity: 1.6 };
const plume = (label, tip, values, flow = {}, vent = {}, path = () => ({})) => ({
  label, tip, values: { ...BILLOWS, emit: 1, wind: 0.1, sun: -70, ...values },
  gas: { ...gas, ...flow }, vent: { radius: 330, speed: 168, heat: 9.8, smoke: 5.6, tint: [0.84, 0.012, 70], ...vent }, path,
});

/** Vent positions and speeds use metres and seconds. Tint is OKLCH. */
export const PLUMES = {
  column: plume('Smoke column', 'A steady vent in low sun.', {}),
  twin: plume('Twin stacks', 'Two narrow columns rise side by side.',
    { lobe: 13, depth: 1.1, fine: 0.62, micro: 0.24, wind: 0, sun: 56 },
    { turbulence: 17, buoyancy: 14 }, { radius: 215, speed: 305, tint: [0.64, 0.015, 260] },
    t => ({ x: Math.round(t * 30) % 2 ? -650 : 650 })),
  puffs: plume('Steam pulses', 'Two vents release steam in turn.',
    { lobe: 17, depth: 0.65, fine: 0.24, life: 9, fade: 0.85, sun: -115 },
    { turbulence: 8, buoyancy: 14 }, { speed: 880, radius: 310, tint: [0.99, 0.012, 245] },
    t => ({ flow: t % 5.4 < 0.8 ? 1 : 0, x: Math.floor(t / 5.4) % 2 ? 500 : -500 })),
  stack: plume('Soot plume', 'Heavy black exhaust rolls downwind.',
    { lobe: 29, depth: 1.28, fine: 0.8, micro: 0.54, wind: 1, sun: 36, life: 12 },
    { turbulence: 95, vorticity: 3.1 }, { radius: 390, speed: 270, tint: [0.34, 0.016, 45] },
    () => ({ x: -780, drift: 155 })),
  thread: plume('Incense', 'A thin winding thread with a soft edge.',
    { emit: 0.65, lobe: 9, depth: 0.47, fine: 0.2, fade: 0.95, wind: 0.35, sun: 150 },
    { buoyancy: 5, turbulence: 9, vorticity: 0.2 }, { radius: 115, speed: 570, smoke: 0.55, tint: [0.96, 0.02, 235] },
    t => ({ x: 280 * Math.sin(t * 1.65), drift: 240 * Math.cos(t * 1.65) })),
  fan: plume('Diverging jets', 'A pair of angled vents opens into a V.',
    { lobe: 16, depth: 1.21, fine: 0.65, micro: 0.25, wind: 0, sun: -42 },
    { turbulence: 34, buoyancy: 12 }, { radius: 218, speed: 320, tint: [0.88, 0.055, 72] },
    t => { const sign = Math.round(t * 30) % 2 ? 1 : -1; return { x: sign * 190, drift: sign * 245 }; }),
  bank: plume('Ground fog', 'Cool mist spreads along the ground.',
    { lobe: 35, depth: 0.38, fine: 0.22, fade: 1, wind: 0.8, sun: 132 },
    { buoyancy: 1, weight: 5, turbulence: 18 }, { radius: 660, heat: 0.5, speed: 52, tint: [0.95, 0.018, 238] },
    t => ({ x: 650 * Math.sin(t * 1.3) })),
  train: plume('Passing exhaust', 'A moving stack releases a trail of puffs.',
    { lobe: 12, depth: 1.18, fine: 0.48, micro: 0.36, life: 8, wind: 0.65, sun: 76 },
    { turbulence: 25, buoyancy: 10 }, { radius: 195, speed: 365, tint: [0.56, 0.02, 54] },
    t => ({ x: -1250 + 250 * (t % 10), flow: t % 1.5 < 0.8 ? 1 : 0.1 })),
  roll: plume('Side jet', 'A horizontal jet rolls back over itself.',
    { lobe: 28, depth: 0.9, fine: 0.58, micro: 0.18, sun: -146, wind: 0 },
    { turbulence: 20, buoyancy: 11, vorticity: 2.6 }, { radius: 245, speed: 48, tint: [0.84, 0.02, 235] },
    () => ({ x: 940, drift: -490 })),
  churn: plume('Boiling ash', 'A broad vent heaves in irregular surges.',
    { lobe: 11, depth: 1.34, fine: 0.78, micro: 0.56, life: 7, fade: 0.46, wind: 0.3, sun: -23 },
    { turbulence: 170, vorticity: 3.4, buoyancy: 16 }, { radius: 550, speed: 260, tint: [0.6, 0.054, 45] },
    t => ({ flow: 0.75 + 0.52 * Math.sin(t * 3.4) * Math.cos(t * 0.71) })),
  sweep: plume('Sweeping vent', 'One nozzle sweeps back and forth.',
    { lobe: 23, depth: 1.1, fine: 0.28, life: 16, sun: 102, wind: 0.2 },
    { turbulence: 15, buoyancy: 5 }, { radius: 220, speed: 330, tint: [0.82, 0.05, 265] },
    t => ({ drift: Math.cos(t * 1.65) * 365, x: Math.sin(t * 1.65) * 440 })),
};
