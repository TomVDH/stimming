// Fluid3d's front: the solve's knobs, and no renderer.
// The defaults are Steelworks' fume, the reference.
import type { FxSpec } from './fx-spec.js';

const D = { buoyancy: 2.4, weight: -0.6, turbulence: 40, turbFreq: 0.3, vorticity: 24, damping: 0.5, pressure: 20 };

export const FLUID3D_FX = {
  id: 'fluid3d', role: 'part', partners: ['billows', 'explosion'], group: 'Fluid 3D', defaults: D,
  neutral: { buoyancy: 0, weight: 0, turbulence: 0, vorticity: 0, damping: 0 },
  units: { damping: [1, ' /s', 2] },
  rows: [
    ['buoyancy', 'Buoyancy', -10, 30, 0.1, D.buoyancy, 'Lift per unit of heat.'],
    ['weight', 'Dye weight', -5, 5, 0.1, D.weight, 'Pull per unit of dye. Below 0 the dye lifts.'],
    ['turbulence', 'Turbulence', 0, 120, 1, D.turbulence, 'Strength of the drifting noise force.'],
    ['turbFreq', 'Turbulence frequency', 0.05, 6, 0.05, D.turbFreq, 'Noise cells per world unit.'],
    ['vorticity', 'Vorticity confinement', 0, 60, 0.5, D.vorticity, 'Winds small curls back up.'],
    ['damping', 'Velocity damping', 0, 3, 0.05, D.damping, 'Share of the velocity lost each second.'],
    ['pressure', 'Pressure iterations', 2, 60, 2, D.pressure, 'Jacobi passes a step. More keeps the gas from squashing.'],
  ],
  sections: [['Forces', ['buoyancy', 'weight', 'damping']], ['Swirl', ['turbulence', 'turbFreq', 'vorticity']], ['Solver', ['pressure']]],
  backends: { webgl2: 'fluid3d.js', webgpu: 'fluid3d-tsl.js' },
} as const satisfies FxSpec;
