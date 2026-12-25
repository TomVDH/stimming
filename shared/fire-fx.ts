// Fire's front: the knobs of createFire() in fire.js, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { emitTemperature: 5.5, emitDensity: 7, buoyancy: 3, weight: 0.15, turbulence: 3.2, vorticity: 3, swirl: 0, cooling: 0.77, dissipation: 0.42, velDamping: 0.25, intensity: 40, glowSpread: 5, shadowAbsorption: 2, shadowAmbient: 0.5, asymmetry: 0, powder: 0.59, multiScattering: 1, steps: 22 };

export const FIRE_FX = {
  id: 'fire', role: 'effect', takes: { dt: 'step(dt)', wind: 'u.wind' }, group: 'Fire', defaults: D,
  neutral: { emitTemperature: 0, emitDensity: 0 },
  units: { cooling: [1, ' /s', 2], dissipation: [1, ' /s', 2], velDamping: [1, ' /s', 2] },
  rows: [
    ['emitTemperature', 'Temperature', 0, 12, 0.1, D.emitTemperature, 'Heat fed in at the burner: a taller, brighter flame.'],
    ['emitDensity', 'Smoke emission', 0, 16, 0.1, D.emitDensity, 'Smoke fed in at the burner.'],
    ['buoyancy', 'Buoyancy', 0, 8, 0.05, D.buoyancy, 'How hard hot gas rises.'],
    ['weight', 'Smoke weight', 0, 1, 0.01, D.weight, 'How far smoke drags the gas down.'],
    ['turbulence', 'Turbulence', 0, 10, 0.1, D.turbulence, 'How much noise stirs the gas.'],
    ['vorticity', 'Vorticity', 0, 10, 0.1, D.vorticity, 'How hard the eddies are kept spinning.'],
    ['swirl', 'Swirl', 0, 4, 0.05, D.swirl, 'Turns the column round its own axis.'],
    ['cooling', 'Cooling', 0, 3, 0.01, D.cooling, 'The share of heat lost each second.'],
    ['dissipation', 'Smoke dissipation', 0, 2, 0.01, D.dissipation, 'The share of smoke lost each second.'],
    ['velDamping', 'Velocity damping', 0, 2, 0.01, D.velDamping, 'The share of speed lost each second.'],
    ['intensity', 'Intensity', 0, 100, 1, D.intensity, 'How bright the flame glows.'],
    ['glowSpread', 'Glow radius', 1, 10, 0.1, D.glowSpread, 'How wide the glow is. Lower is wider.'],
    ['shadowAbsorption', 'Shadow absorption', 0, 6, 0.05, D.shadowAbsorption, 'How much the smoke shades itself.'],
    ['shadowAmbient', 'Ambient light', 0, 1, 0.01, D.shadowAmbient, 'The floor of light in the shade.'],
    ['asymmetry', 'Phase g', -0.9, 0.9, 0.01, D.asymmetry, 'Above 0 glows toward the light; below 0, away.'],
    ['powder', 'Powder effect', 0, 1, 0.01, D.powder, 'Darker thin edges toward the light.'],
    ['multiScattering', 'Multi-scatter', 0, 1, 0.01, D.multiScattering, 'Light that bounces inside the smoke.'],
    ['steps', 'March steps', 8, 48, 1, D.steps, 'Samples along each ray. Fewer is faster and grainier.'],
  ],
  sections: [['Burner', ['emitTemperature', 'emitDensity']], ['Flame', ['intensity', 'glowSpread', 'cooling']], ['Motion', ['buoyancy', 'weight', 'turbulence', 'vorticity', 'swirl', 'velDamping']], ['Smoke', ['dissipation', 'shadowAbsorption', 'shadowAmbient', 'asymmetry', 'powder', 'multiScattering']], ['March', ['steps']]],
} as const satisfies FxSpec;
