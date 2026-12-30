// The sea rows in the Dev sheet, in order, as plain data.
// Each row binds to a sea uniform or a wave shape in toylook.ts.
export interface AquaRow {
  id: string;
  label: string;
  hint?: string;
  min: number;
  max: number;
  step: number;
  section: string;
  sectionName: string;
  // A live spectrum row; only New has it.
  spectrum: boolean;
}

export const AQUA_ROWS: readonly AquaRow[] = [
  { id: 'amp0', label: 'Long waves', hint: 'Height of the long swell tile; Swell in the game.', min: 0, max: 6, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'amp1', label: 'Mid waves', hint: 'Height of the middle wave tile.', min: 0, max: 6, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'amp2', label: 'Short waves', hint: 'Height of the short chop tile.', min: 0, max: 6, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'elev', label: 'Elevation', hint: 'Scales every wave height together.', min: 0.25, max: 6, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'sharp', label: 'Sharp crests', hint: 'Above 0 pinches the crests into peaks; below 0 rounds them and pinches the troughs.', min: -2, max: 4, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'waveShade', label: 'Self-shadow', hint: 'Slopes turned away from the sun darken; the boat shadow stops at the crests.', min: 0, max: 1, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'lambda', label: 'Choppiness', hint: 'Sideways push that leans and narrows the crests.', min: 0, max: 2.5, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'soft', label: 'Crest soften', hint: 'Rounds off crests above this height; 0 is off.', min: 0, max: 8, step: 0.05, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'sets', label: 'Sets', hint: 'Groups waves into sets of big and small; Swell scatter in the game.', min: 0, max: 1, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'micro', label: 'Ripples', hint: 'Fine ripples on the surface; below 0 it smooths.', min: -1, max: 2, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'relief', label: 'Relief', hint: 'How strongly the surface normals show the wave shapes.', min: 0, max: 2, step: 0.01, section: 'aquaWaves', sectionName: 'Waves', spectrum: false },
  { id: 'foam', label: 'Whitecaps', hint: 'How much foam breaks on the crests; Foam in the game.', min: 0, max: 2.5, step: 0.01, section: 'aquaFoam', sectionName: 'Foam', spectrum: false },
  { id: 'crestFoam', label: 'Crest foam', hint: 'Foam banks on the high, steep ridges; they fade as the crest moves on.', min: 0, max: 2, step: 0.01, section: 'aquaFoam', sectionName: 'Foam', spectrum: false },
  { id: 'breakup', label: 'Foam breakup', hint: 'Tears solid foam into lacy streaks.', min: 0, max: 1, step: 0.01, section: 'aquaFoam', sectionName: 'Foam', spectrum: false },
  { id: 'capH', label: 'Cap height', hint: 'How high on a wave the whitecaps start.', min: -0.5, max: 1.2, step: 0.01, section: 'aquaFoam', sectionName: 'Foam', spectrum: false },
  { id: 'hollow', label: 'Hollow foam', hint: 'Clears foam from the wave troughs.', min: 0, max: 2, step: 0.01, section: 'aquaFoam', sectionName: 'Foam', spectrum: false },
  { id: 'clarity', label: 'Clarity', hint: 'How far you see through the water. It divides every absorption and the fog: 2 sees twice as far.', min: 0.1, max: 8, step: 0.01, section: 'aquaVolume', sectionName: 'Volume and fog', spectrum: false },
  { id: 'tint', label: 'Colour filter', hint: 'How much the water drains colour with distance: 0 fades evenly to grey, high takes red first, then green, as real water does.', min: 0, max: 5, step: 0.01, section: 'aquaVolume', sectionName: 'Volume and fog', spectrum: false },
  { id: 'fogK', label: 'Underwater fog', hint: 'The haze in the water: how much light scatters back toward the eye and how fast far things veil over. Same through surface and glass.', min: 0, max: 4, step: 0.01, section: 'aquaVolume', sectionName: 'Volume and fog', spectrum: false },
  { id: 'glassGlow', label: 'Volume glow', hint: 'How bright the scattered light in the water is: the ambient glow of the volume, through glass and surface. Stronger at night.', min: 0, max: 5, step: 0.01, section: 'aquaVolume', sectionName: 'Volume and fog', spectrum: false },
  { id: 'disp', label: 'Dispersion', hint: 'Colour fringes on things seen through the water, growing with distance.', min: 0, max: 3, step: 0.01, section: 'aquaVolume', sectionName: 'Volume and fog', spectrum: false },
  { id: 'skyRefl', label: 'Sky reflection', hint: 'How strongly the surface mirrors the sky or skybox.', min: 0, max: 2, step: 0.01, section: 'aquaSurface', sectionName: 'Surface', spectrum: false },
  { id: 'glint', label: 'Sun glint', hint: 'The sun\'s sparkle on the waves.', min: 0, max: 8, step: 0.01, section: 'aquaSurface', sectionName: 'Surface', spectrum: false },
  { id: 'glow', label: 'Backlit glow', hint: 'Light through the crests with the sun behind them, in the scatter colour.', min: 0, max: 3, step: 0.01, section: 'aquaSurface', sectionName: 'Surface', spectrum: false },
  { id: 'sss', label: 'Subsurface', hint: 'Soft light under the surface of the thinner waves.', min: 0, max: 3, step: 0.01, section: 'aquaSurface', sectionName: 'Surface', spectrum: false },
  { id: 'volfade', label: 'Wall flatten', hint: 'Fades the walls toward one flat water colour, like a thick tank. 0 is the true view through the water. Walls only.', min: 0, max: 1, step: 0.01, section: 'aquaGlass', sectionName: 'Glass walls', spectrum: false },
  { id: 'cMaster', label: 'All caustics', hint: 'Scales every caustic effect at once: the seabed web, the light shafts, the shafts from above and the light on hulls.', min: 0, max: 3, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'cdepth', label: 'Reach depth', hint: 'How deep the web and the shafts reach before they fade.', min: 0.2, max: 3, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'caustics', label: 'Web strength', hint: 'The bright light web on the seabed.', min: 0, max: 5, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'cscale', label: 'Cell size', hint: 'Size of the light cells, on the bed, the shafts and the hulls.', min: 0.25, max: 4, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'csharp', label: 'Sharpness', hint: 'Thin crisp lines or a soft glow.', min: 0.2, max: 3, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'cspeed', label: 'Shimmer speed', hint: 'How fast the light web moves.', min: 0, max: 3, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'cpatch', label: 'Shaft strength', hint: 'Sun shafts in the water, through the glass.', min: 0, max: 3, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'shaftTop', label: 'Shafts above', hint: 'How much the shafts glow up through the surface, seen from above.', min: 0, max: 3, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'pscale', label: 'Bundle size', hint: 'Size of the shaft bundles.', min: 0.25, max: 4, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'pcover', label: 'Coverage', hint: 'How much of the water has shafts.', min: 0, max: 1, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'psoft', label: 'Softness', hint: 'Hard clumps or gentle fades.', min: 0.02, max: 1.5, step: 0.01, section: 'aquaCaustics', sectionName: 'Caustics', spectrum: false },
  { id: 'gpuWind', label: 'Wind m/s', hint: 'Drives the main wave system from wind and fetch, like the Blender ocean. 0 keeps the sea state.', min: 0, max: 35, step: 0.5, section: 'aquaSpectrum', sectionName: 'Live spectrum', spectrum: true },
  { id: 'gpuFetch', label: 'Fetch km', hint: 'How far the wind has blown over open water. Longer fetch, bigger and longer waves.', min: 1, max: 800, step: 1, section: 'aquaSpectrum', sectionName: 'Live spectrum', spectrum: true },
  { id: 'gpuSpread', label: 'Crest length ×', hint: 'Scales the directional spread: higher gives long, aligned crests; lower gives a confused sea.', min: 0.1, max: 4, step: 0.05, section: 'aquaSpectrum', sectionName: 'Live spectrum', spectrum: true },
  { id: 'gpuGamma', label: 'Peak sharpness', hint: 'Scales the spectrum peak: higher bunches waves into clear groups.', min: 0.3, max: 3, step: 0.05, section: 'aquaSpectrum', sectionName: 'Live spectrum', spectrum: true },
  { id: 'gpuDamp', label: 'Damping', hint: 'Takes out waves that run against the main direction. 1 removes them all.', min: 0, max: 1, step: 0.01, section: 'aquaSpectrum', sectionName: 'Live spectrum', spectrum: true },
  { id: 'gpuDepth', label: 'Depth m', hint: 'Water depth for the wave spectrum: shallow water damps the long waves. 0 is deep water.', min: 0, max: 200, step: 1, section: 'aquaSpectrum', sectionName: 'Live spectrum', spectrum: true },
];
