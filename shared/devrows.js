// @ts-check
// Shared Dev rows: one group per shared module, the same in every toy.
// Each row sets one module argument. fxlab/bench.js reads the same table.
// Lab-only knobs stay in bench.js.
// Wires is the reference.
// DEV_ROWS lists each module's roots: its arguments, once.
// DEV_WIRES lists each toy's semantic controls and the roots they drive.
// A wire is root, semantic key, then its maths as text.
// A root that takes the row as it is has no maths.
//
// Use:
//   const post = { threshold: 0.8, vig: 0.5, exposure: 1 };
//   dev: [...toyRows, ...moduleRows('glow', post, repaint, { only: ['threshold'] })]
//   after initPage: readRows(ui, 'glow', post);
// Toy rows come first, in groups named for the toy. Module groups follow.

import { SM_FIRE } from './smoke.js';
import { PF_SNOW } from './precipfield.js';
import { FILM, FILM_FX, FILM_RANGE } from './film.js';
import { GRADE_FX } from './grade-fx.js';
import { LENS_FX } from './lens-fx.js';
import { CLOUDDECK_FX } from './clouddeck-fx.js';
import { OPERATOR_FX } from './operatorcam.js';
import { CRT } from './crtscreen.js';
import { BODY, RUSH } from './fogvolume.js';
import { weather } from './weather.js';
import { fxRows } from './fxrows.js';

/**
 * One argument: key, label, low, high, step, module default, hint, call.
 * call names the one call a key belongs to, where a module has two.
 * @typedef {[string, string, number, number, number, number, string?, string?]} DevArg
 */

/**
 * One module's rows. A front (fx-spec.ts) adds its sections and the names of its choices.
 * @typedef {{ group: string, rows: DevArg[], sections?: import('./fx-spec.js').FxSpec['sections'], names?: import('./fx-spec.js').FxSpec['names'] }} DevGroup
 */

/** @type {Record<string, DevGroup>} */
export const PHOTON_VIEWS = ['Colour', 'Brightness', 'Heat', 'Faint light'];
export const DEV_ROWS = {
  glow: { group: 'Glow', rows: [
    ['threshold', 'Threshold', 0, 2, 0.001, 0.8, 'Light above this level blooms.'],
    ['cap', 'Clamp', 1, 64, 0.1, 6, 'The most one pixel adds to the bloom.'],
    ['levels', 'Mip levels', 2, 6, 1, 5, 'Blur steps. More steps make a wider glow.'],
    ['strength', 'Strength', 0, 2, 0.001, 0.6, 'How much bloom the toy mixes in.'],
  ] },
  grade: { group: 'Grade', rows: [
    ['tintR', 'Lift R', 0, 0.01, 0.0001, 0, 'Lifts the red in the blacks.'],
    ['tintG', 'Lift G', 0, 0.01, 0.0001, 0, 'Lifts the green in the blacks.'],
    ['tintB', 'Lift B', 0, 0.01, 0.0001, 0, 'Lifts the blue in the blacks.'],
    ['vig', 'Vignette', 0, 1, 0.01, 0.5, 'Darkens the corners.'],
    ['vigIn', 'Vignette start', 0, 1, 0.01, 0.4, 'Where the vignette starts.'],
    ['grain', 'Grain', 0, 0.3, 0.001, 0.03, 'Film grain. It eases off in the shadows.'],
  ] },
  output: { group: 'Output', rows: [
    ['exposure', 'Exposure', 0.2, 3, 0.01, 1, 'Scales the light before the tone curve.'],
  ] },
  // opalLook(stone): the numbers of one stone. Defaults are black opal (OPAL_DEFAULT in opal.js).
  opal: { group: 'Opal', rows: [
    ['play', 'Play of colour', 0, 2.5, 0.01, 1, 'How bright the flashing domains are.'],
    ['pin', 'Pinfire', 0, 2.5, 0.01, 1, 'The small bright points.'],
    ['width', 'Flash width', 0.3, 2.5, 0.01, 1, 'How wide a flash is. Wide flashes show more of a domain at once.'],
    ['cell', 'Domain size', 1, 3, 0.01, 1, 'The size of the domains. Large cells make a honeycomb.'],
    ['warp', 'Domain warp', 0, 2, 0.01, 1, 'How far the domain borders wander.'],
    ['edge', 'Domain borders', 0.2, 3, 0.01, 1, 'How wide the dull border between domains is.'],
    ['trans', 'Transparency', 0.3, 1, 0.01, 0.68, 'How much light passes each colour layer. Low hides the deep layers.'],
    ['bodyR', 'Body R', 0, 1, 0.001, 0.011, 'The red of the stone\u2019s body.'],
    ['bodyG', 'Body G', 0, 1, 0.001, 0.014, 'The green of the stone\u2019s body.'],
    ['bodyB', 'Body B', 0, 1, 0.001, 0.024, 'The blue of the stone\u2019s body.'],
    ['milk', 'Crown haze', 0, 3, 0.01, 1, 'The blue haze in the crown.'],
    ['vein', 'Vein coverage', 0, 1, 0.01, 0, 'Above 0 the opal shows only in veins; the rest is ironstone.'],
    ['iron', 'Ironstone', 0, 3, 0.01, 1, 'How bright the ironstone between the veins is.'],
    ['red', 'Red share', 0, 1, 0.01, 0.34, 'The share of domains that flash red. It builds the table again.'],
    ['green', 'Green share', 0, 1, 0.01, 0.4, 'The share that flash green. Blue fills the rest. It builds the table again.'],
    ['dead', 'Potch share', 0, 0.8, 0.01, 0.16, 'The share of domains with no order. It builds the table again.'],
  ] },
  // flFlare(size, vec3(veil, streak, ghost)); flBuoy(size, vec3(orb, streak, ghost), vec4(thin, len, orbFall, spread), warmth).
  flare: { group: 'Flare', rows: [
    ['size', 'Size', 0.1, 3, 0.01, 1, 'flFlare: the whole flare. flBuoy: the orb only.'],
    ['veil', 'Veiling glare', 0, 2, 0.01, 0.4, 'The haze round the light.', 'flare'],
    ['orb', 'Core', 0, 3, 0.01, 0.5, 'The bright orb on the light.', 'buoy'],
    ['streak', 'Streak', 0, 2, 0.01, 0.6, 'The flat line through the light.'],
    ['ghost', 'Ghosts', 0, 1.5, 0.01, 0.4, 'The rings across the frame.'],
    ['warmth', 'Temperature', -1, 1, 0.01, 0, 'Above 0 pulls to orange; below 0, to cream.', 'buoy'],
    ['thin', 'Streak sharpness', 20, 400, 1, 209, 'FL_BB.x: the streak line.', 'buoy'],
    ['len', 'Streak length', 0.05, 1, 0.01, 0.22, 'FL_BB.y: the streak length.', 'buoy'],
    ['orbFall', 'Core falloff', 2, 60, 0.1, 20, 'FL_BB.z: low is a wide orb.', 'buoy'],
    ['spread', 'Ghost spacing', 0, 2, 0.01, 1, 'FL_BB.w: ghosts along the line.', 'buoy'],
  ] },
  // dayAt(hour), dayClock({ tau }), photocell(dark, mark, cell).
  weather: { group: 'Weather', rows: [
    ['storm', 'Storm', 0, 1, 0.01, 0.2, 'Wind, cloud and rain or snow, as one value.'],
    ['fog', 'Fog', 0, 1, 0.01, 0, 'Fog thickens the air and stills the wind.'],
  ] },
  daytime: { group: 'Daytime', rows: [
    ['hour', 'Hour', 0, 24, 0.01, 23, 'The time of day.'],
    ['tau', 'Time constant', 0.1, 3, 0.01, 0.6, 'dayClock() eases the hour; low is quick.'],
    ['cell', 'Photocell width', 0.005, 0.2, 0.001, 0.025, 'photocell() width: how fast each lamp comes on.'],
  ] },
  // clShaftLook k = clShaftGate() × gain; clShaftsField(base, top, ext, reach).
  clouds: { group: 'Clouds', rows: [
    ['gain', 'Shaft intensity', 0, 3, 0.05, 1.6, 'The toy\u2019s gain; k = gain × clShaftGate().'],
    ['ext', 'Extinction', 1, 20, 0.1, 7, 'How fast the cloud shade darkens the veil.'],
    ['reach', 'Shaft length', 0.1, 3, 0.01, 0.8, 'How far the shafts reach.'],
    ['base', 'Cloud base', 0.5, 3, 0.01, 1.5, 'The cloud deck floor, in the toy\u2019s units.'],
    ['top', 'Cloud top', 1, 5, 0.01, 2.7, 'The cloud deck roof, in the toy\u2019s units.'],
  ] },
  // SmLook: the smoke's light. Defaults are SM_FIRE.
  smoke: { group: 'Smoke', rows: [
    ['absorb', 'Absorption', 0, 4, 0.01, SM_FIRE.absorb, 'Absorption coefficient of the smoke.'],
    ['ambient', 'Ambient light', 0, 1, 0.01, SM_FIRE.ambient, 'The floor of light in the shade.'],
    ['powder', 'Powder effect', 0, 1, 0.01, SM_FIRE.powder, 'Darker thin edges toward the light.'],
    ['multi', 'Multi-scatter', 0, 1, 0.01, SM_FIRE.multi, 'Light that bounces inside the smoke.'],
    ['g', 'Phase g', -0.9, 0.95, 0.01, SM_FIRE.g, 'Above 0 glows toward the light; below 0, away.'],
  ] },
  // PfPreset: drops in the air. Defaults are PF_SNOW.
  precip: { group: 'Precip', rows: [
    ['fall', 'Fall speed (m/s)', 0, 12, 0.01, PF_SNOW.fall, 'How fast the drops fall.'],
    ['radius', 'Radius (m)', 0, 0.004, 0.0001, PF_SNOW.radius, 'The drop size.'],
    ['radiusVar', 'Radius variance', 0, 0.004, 0.0001, PF_SNOW.radiusVar, 'How much the drop size varies.'],
    ['flutter', 'Drift (m)', 0, 1, 0.01, PF_SNOW.flutter, 'How far a flake drifts side to side.'],
    ['rate', 'Drift rate (rad/s)', 0, 4, 0.01, PF_SNOW.rate, 'How fast a flake drifts.'],
    ['rateVar', 'Drift variance', 0, 4, 0.01, PF_SNOW.rateVar, 'How much the drift speed varies.'],
    ['lobe', 'Phase g', -0.5, 0.95, 0.01, PF_SNOW.lobe, 'Above 0, drops shine when the lamp is behind them.'],
    ['expo', 'Exposure time (s)', 0, 0.1, 0.001, PF_SNOW.expo, 'The streak: one exposure of travel.'],
  ] },
  // skyAt(skHour), skClouds(cover), skHaze(hazeD, hazeH), skSky(stars).
  sky: { group: 'Sky', rows: [
    ['skHour', 'Hour', 0, 24, 0.01, 21.5, 'The hour skyAt() colours the sky for.'],
    ['skCover', 'Cloud cover', 0, 1, 0.01, 0.4, '0 is clear; 1 is overcast.'],
    ['stars', 'Stars', 0, 2, 0.01, 1, 'How bright the stars are.'],
    ['hazeD', 'Haze density', 0, 0.01, 0.00001, 0.0008, 'Haze per metre at sea level, in the toy\u2019s units.'],
    ['hazeH', 'Haze scale height', 1, 500, 1, 150, 'Where the haze thins to a third.'],
  ] },
  // wtWaves(swell, chop, sets); wtRings(rain, size).
  water: { group: 'Water', rows: [
    ['swell', 'Swell slope', 0, 0.04, 0.001, 0.012, 'The long waves\u2019 slope.'],
    ['chop', 'Chop slope', 0, 0.4, 0.01, 0.16, 'The fine waves\u2019 slope.'],
    ['sets', 'Wave grouping', 0, 1, 0.01, 0.5, '0 is even waves; 1 is groups with calm between.'],
    ['rain', 'Rain ripples', 0, 1, 0.01, 0, 'How hard the rain falls on the water.'],
    ['ringSize', 'Ripple size', 0.1, 3, 0.01, 0.6, '1 makes rings up to 1.4 m wide.'],
  ] },
  // grBeads(p, wet, strip, dens); grRuns(p, m, flow, wet, tl0, stick); grFog(p, base, edge, grow).
  glass: { group: 'Glass rain', rows: [
    ['wet', 'Drop amount', 0, 1.4, 0.01, 1, 'Drop amount for beads and runs.'],
    ['strip', 'Large-drop cull', 0, 1, 0.01, 1, 'Thins out the big beads.'],
    ['dens', 'Drop density', 0, 2, 0.01, 1, 'Thins out all beads.'],
    ['tl0', 'Trail length', 0, 4, 0.01, 1, 'How long the wet trail behind a run is.'],
    ['stick', 'Stick-slip', 0, 1, 0.01, 0, '0 slides freely. 1 clings, then slips.'],
    ['flow', 'Flow distance', 0, 200, 0.01, 0, 'How far the runs have moved. Play moves it.'],
    ['mx', 'Flow direction x', -1, 1, 0.01, 0, 'Slants the runs sideways.'],
    ['my', 'Flow direction y', -1, 0, 0.01, -1, 'Pulls the runs down. -1 is straight down.'],
    ['fog', 'Condensation', 0, 1, 0.01, 0, 'Mist over the glass.'],
    ['grow', 'Condensation edge', 0, 1, 0.01, 0, 'Condensation that grows in from the edge of the pane.'],
    ['scale', 'Drop scale', 0.1, 2, 0.001, 0.45, 'Lower makes bigger drops.'],
  ] },
  // Lens has its front in lens-fx.ts, Film in film.ts. filmRows() in film-dev.js wires both.
  lens: /** @type {DevGroup} */ (/** @type {unknown} */ (LENS_FX)),
  film: /** @type {DevGroup} */ (/** @type {unknown} */ (FILM_FX)),
  // Tone mapping on either backend: grade-fx.ts. grade and output above belong to grade.js and output.js.
  colour: /** @type {DevGroup} */ (/** @type {unknown} */ (GRADE_FX)),
  clouddeck: /** @type {DevGroup} */ (/** @type {unknown} */ (CLOUDDECK_FX)),
  operatorcam: /** @type {DevGroup} */ (/** @type {unknown} */ (OPERATOR_FX)),
  // createPhoton2D() in photon2d.ts. A change runs the solver again.
  photon2d: { group: 'Photon2D', rows: [
    ['cellsPerWave', 'Cells per wave', 4, 16, 0.5, 8, 'Grid cells per wavelength. More cells make longer waves.'],
    ['average', 'Averaging steps', 20, 400, 5, 80, 'Steps in the running mean of the light. More is smoother and slower.'],
    ['warm', 'Warm-up time', 0.5, 3, 0.05, 1.75, 'Time for the wave to cross the grid before the average.'],
    ['sponge', 'Absorbing edge', 8, 96, 1, 48, 'Width of the soft edge that stops reflections, in cells.'],
    ['exposure', 'Exposure', 0.2, 6, 0.05, 1.6, 'Brightness of the colour image.'],
    ['view', 'Picture', 0, 3, 1, 0, 'Use the original colours, grey levels, a heat map or a brighter view of faint reflections.'],
    ['live', 'Wave overlay', 0, 1.5, 0.05, 0.3, 'Strength of the moving wave over the glow while it runs.'],
    ['show', 'Field view', 0, 1, 1, 0, '0 shows the glow. 1 shows the moving wave crests.'],
    ['pulse', 'Pulsed source', 0, 1, 1, 0, '0 is a steady beam. 1 sends short pulses.'],
    ['pulseLen', 'Pulse length', 1, 12, 0.5, 3, 'Length of a pulse in wave periods.'],
    ['pol', 'Polarisation', 0, 1, 1, 0, '0 vibrates upright, out of the table. 1 vibrates flat, in the table.'],
  ] },
  // slowTV() in slowtv.ts. Copy FX writes these to FX_PRESETS.
  slowtv: { group: 'Slow TV', rows: [
    ['calm', 'Calm after (s)', 0, 120, 1, 20, 'Time without input before calm. 0 gives no calm phase.'],
    ['sleep', 'Sleep after (min)', 0.5, 60, 0.5, 10, 'Time without input before the run-out.'],
    ['settle', 'Run-out (s)', 0, 60, 1, 20, 'Time for the motion to end before sleep.'],
    ['gain', 'Calm sound', 0, 1, 0.05, 0.2, 'The sound factor in calm.'],
    ['notice', 'Notice', 0, 1, 1, 1, '1 shows the line at first calm.'],
  ] },
  // CRT screen (crtscreen.ts): the tube face. Defaults are the Oscilloscope's.
  crt: { group: 'CRT', rows: [
    ['warp', 'Barrel distortion', 0, 0.12, 0.001, CRT.warp, 'Barrel curve of the tube face.'],
    ['fill', 'Corner fill', 0, 1, 1, CRT.fill, '1 stretches the face to the stage corners.'],
    ['fringe', 'Convergence error', 0, 0.03, 0.0005, CRT.fringe, 'Red and blue part toward the edge.'],
    ['edge', 'Rim width', 0.25, 4, 0.05, CRT.edge, 'Width of the dark rim round the face.'],
    ['mask', 'Aperture grille', 0, 1, 0.01, CRT.mask, 'Aperture grille strength.'],
    ['scan', 'Scanlines', 0, 1, 0.01, CRT.scan, 'Scanline strength.'],
    ['hud', 'HUD brightness', 0, 3, 0.01, CRT.hud, 'Brightness of the drawn labels.'],
    ['haloNear', 'HUD glow, near', 0, 1, 0.01, CRT.haloNear, 'Close glow round the labels.'],
    ['haloWide', 'HUD glow, wide', 0, 1, 0.01, CRT.haloWide, 'Wide glow round the labels.'],
    ['echo', 'Signal echo', 0, 0.3, 0.005, CRT.echo, 'A faint copy of the picture to the right.'],
    ['mono', 'Monochrome', 0, 1, 1, CRT.mono, '1 for a one-colour phosphor.'],
    ['vig', 'Vignette', 0, 1, 0.01, CRT.vig, 'How dark the corners get.'],
    ['vigIn', 'Vignette start', 0, 2, 0.01, CRT.vigIn, 'Where the corners start to fall off.'],
    ['vigOut', 'Vignette end', 0, 2, 0.01, CRT.vigOut, 'Where the falloff is full.'],
    ['sheen', 'Glass reflection', 0, 0.05, 0.001, CRT.sheen, 'Dull reflection high on the left.'],
    ['roll', 'Hum bar', 0, 0.2, 0.005, CRT.roll, 'The bright band of mains hum that moves down the raster.'],
    ['dust', 'Dust', 0, 3, 0.01, CRT.dust, 'Dust specks on the glass.'],
    ['smudge', 'Smudges', 0, 3, 0.01, CRT.smudge, 'Smudges that spread the glow.'],
    ['ghost', 'Persistence', 0, 0.95, 0.01, CRT.ghost, 'Share of the last frame that trails.'],
  ] },
  // Rushing fog (fogvolume.js RUSH_FOG): gains per layer, then the march.
  // Density rows are extinction per metre. Defaults are Whiteout's (RUSH).
  rushfog: { group: 'Rushing fog', rows: [
    ['puff', 'Turbulence', 0, 0.08, 0.0005, RUSH.puff, 'Density noise stretched along the flow.'],
    ['drift', 'Ground drift', 0, 1.5, 0.01, RUSH.drift, 'Low, fast streaks along the ground.'],
    ['driftH', 'Drift height', 0.1, 10, 0.01, RUSH.driftH, 'How high the drift reaches, in metres.'],
    ['driftRun', 'Drift speed ratio', 0, 2, 0.01, RUSH.driftRun, 'How much faster the drift runs than the air.'],
    ['curtain', 'Vertical sheets', 0, 0.6, 0.005, RUSH.curtain, 'Tall thin sheets along the flow.'],
    ['bank', 'Fog banks', 0, 0.6, 0.005, RUSH.bank, 'Large, slow variations in density.'],
    ['cover', 'Coverage', 0, 1, 0.01, RUSH.cover, 'How much of the air the curtains and banks fill.'],
    ['gust', 'Gust gain', 0, 10, 0.05, RUSH.gust, 'How much a gust front thickens the fog.'],
    ['size', 'Noise scale', 0.25, 4, 0.01, RUSH.size, 'Scales every layer\u2019s noise.'],
    ['near', 'Near distance', 0, 3, 0.01, RUSH.near, 'Where the march starts, in metres.'],
    ['far', 'Fine-step range', 4, 120, 0.5, RUSH.far, 'Where the fine steps end, in metres.'],
    ['steps', 'Fine steps', 4, 48, 1, RUSH.steps, 'Fine steps in the near span.'],
    ['tail', 'Coarse-step range', 0, 600, 1, RUSH.tail, 'Where the long steps end. At or under the near span, no tail.'],
    ['tailSteps', 'Coarse steps', 0, 16, 1, RUSH.tailSteps, 'Long steps in the tail.'],
  ] },
  // The fog's bodies: the WebGPU twin alone (fogvolume-tsl.ts).
  rushbody: { group: 'Rushing fog', rows: [
    ['part', 'Parts', 0, 1, 0.01, BODY.part, 'How far the fog parts into drifts, with clear air between them.'],
    ['body', 'Drift size (m)', 1, 30, 0.1, BODY.body, 'How big one drift is.'],
    ['low', 'Height (m)', 0, 40, 0.1, BODY.low, 'The height over which the fog thins. 0 is even to the top, and the next four rows rest.'],
    ['swell', 'Swells', 0, 2, 0.01, BODY.swell, 'How far the top of the fog rises and sinks as it goes by.'],
    ['swellSize', 'Swell size (m)', 4, 120, 1, BODY.swellSize, 'How far it is from one rise to the next.'],
    ['lift', 'Gust lift', 0, 4, 0.01, BODY.lift, 'How far a gust raises the top and the ground drift.'],
    ['aloft', 'Stays aloft', 0, 1, 0.01, BODY.aloft, 'The share of the fog that does not thin with height.'],
  ] },
  // Probe cameras: each row is a value of the look, not a scale.
  // Picking a camera fills the rows with its preset (probeFlat in probecam.ts).
  // The defaults here are Voyager ISS's.
  probe: { group: 'Probe camera', rows: [
    ['mix', 'Effect mix', 0, 1, 0.01, 1, '0 is the clean frame.'],
    ['frame', 'Square frame', 0, 1, 1, 0, '0 fills the view. 1 is the square frame.'],
    ['fps', 'Frame rate', 1, 60, 1, 18, 'Frames a second.'],
    ['animate', 'Animate', 0, 1, 1, 0, '1 gives noise, faults and hits a new draw each exposure.'],
    ['expo', 'Exposure', 0.05, 5, 0.01, 0.5, 'Seconds between exposures, with Animate on.'],
    ['lines', 'Lines', 50, 1200, 1, 800, 'Lines across the square frame.'],
    ['bits', 'Bits', 0, 12, 1, 8, 'Bits per pixel. 0 is an analogue signal.'],
    ['gain', 'Gain', 0.2, 4, 0.01, 1.45, 'Light before the curve.'],
    ['colour', 'Colour', 0, 1, 0.01, 1, '0 is the clear filter in grey.'],
    ['regRx', 'Red offset x', -4, 4, 0.05, 1.4, 'The red frame\u2019s shift, in sensor pixels.'],
    ['regRy', 'Red offset y', -4, 4, 0.05, 0.6, 'The red frame\u2019s shift, in sensor pixels.'],
    ['regBx', 'Blue offset x', -4, 4, 0.05, -1.1, 'The blue frame\u2019s shift, in sensor pixels.'],
    ['regBy', 'Blue offset y', -4, 4, 0.05, -0.8, 'The blue frame\u2019s shift, in sensor pixels.'],
    ['shade', 'Vignette', 0, 1, 0.01, 0.14, 'How much the corners darken.'],
    ['warp', 'Barrel distortion', -0.2, 0.3, 0.001, 0.012, 'Barrel distortion at the edge.'],
    ['noise', 'Noise', 0, 10, 0.05, 1.4, 'Random noise, in counts.'],
    ['coherent', 'Coherent noise', 0, 6, 0.05, 0.8, 'Coherent noise from the electronics, in counts.'],
    ['humR', 'Coherent, red', 0, 1, 0.01, 1, 'How much hum reaches the red.'],
    ['humG', 'Coherent, green', 0, 1, 0.01, 1, 'How much hum reaches the green.'],
    ['humB', 'Coherent, blue', 0, 1, 0.01, 1, 'How much hum reaches the blue.'],
    ['ghost', 'Residual image', 0, 1.5, 0.01, 0.35, 'The residual image of bright areas.'],
    ['fade', 'Residual decay', 0.05, 3, 0.01, 0.6, 'Seconds the residual image takes to fade.'],
    ['marks', 'Reseau marks', 0, 1, 0.01, 1, 'The camera\u2019s marks: reseau dots, crosses, a dot grid or fiducials.'],
    ['gridN', 'Reseau grid', 2, 24, 1, 11, 'Dots per side of a reseau grid.'],
    ['aspect', 'Pixel aspect', 0.2, 4, 0.01, 1, 'A pixel\u2019s width over its height.'],
    ['blur', 'Blur', 0, 6, 0.05, 0, 'Soft optics or a wide scan spot, in sensor pixels.'],
    ['halo', 'Lens scatter', 0, 1, 0.01, 0, 'Wide scatter from a fogged or dirty lens.'],
    ['lag', 'Colour-frame lag', 0, 1, 0.01, 0, 'Red from the frame before: moving things fringe in colour.'],
    ['glow', 'Amp glow', 0, 2, 0.01, 0, 'Dark current that rises toward the readout corner.'],
    ['round', 'Round mask', 0, 1, 0.01, 0, 'Dark round corners, as a kinescope print.'],
  ] },
  probeTone: { group: 'Probe tone', rows: [
    ['gamma', 'Gamma', 0.3, 2, 0.01, 1, 'The response before the steps. 0.5 is a square-root table.'],
    ['rangeLo', 'Range low', 0, 1, 0.01, 0, 'The scene\u2019s black in the signal range.'],
    ['rangeHi', 'Range high', 0, 1, 0.01, 1, 'The scene\u2019s white in the signal range. A narrow range uses few steps.'],
    ['contrast', 'Contrast', 0.3, 2.5, 0.01, 1, 'The ground\u2019s stretch round the middle.'],
    ['lift', 'Black point', 0, 0.3, 0.005, 0, 'The print\u2019s black point.'],
    ['ceil', 'White point', 0.5, 1, 0.005, 1, 'The print\u2019s white point.'],
    ['sat', 'Saturation', 0, 2.5, 0.01, 1, 'Colour after the stretch.'],
    ['tintR', 'Tint red', 0.6, 1.2, 0.005, 1, 'The print\u2019s red.'],
    ['tintG', 'Tint green', 0.6, 1.2, 0.005, 1, 'The print\u2019s green.'],
    ['tintB', 'Tint blue', 0.6, 1.2, 0.005, 1, 'The print\u2019s blue.'],
  ] },
  probeFilm: { group: 'Probe film and scan', rows: [
    ['grain', 'Grain', 0, 20, 0.1, 0, 'Film grain, in counts.'],
    ['grainSize', 'Grain size', 1, 4, 0.05, 1, 'Grain clumps, in sensor pixels.'],
    ['chroma', 'Chroma grain', 0, 1, 0.01, 0, 'Each dye layer\u2019s own grain, as colour film.'],
    ['lineNoise', 'Line gain noise', 0, 10, 0.05, 0, 'Each scan line\u2019s gain jitter, in counts.'],
    ['lineChroma', 'Line chroma noise', 0, 1, 0.01, 0, 'Line gain per colour: a line flashes in one colour.'],
    ['streak', 'Streaks', 0, 30, 0.1, 0, 'Short bright streaks along lines, in counts.'],
    ['streakLen', 'Streak length', 4, 120, 1, 24, 'In sensor pixels.'],
    ['jitter', 'Line jitter', 0, 3, 0.01, 0, 'Each line\u2019s start shift, in sensor pixels.'],
    ['raster', 'Raster lines', 0, 1, 0.01, 0, 'Dark gaps between TV lines.'],
    ['square', 'Pixel grid', 0, 1, 1, 0, '1 shows each sensor pixel as a flat square.'],
    ['band', 'Banding', 0, 6, 0.05, 0, 'Horizontal bands, in counts.'],
    ['bandFreq', 'Band count', 0, 120, 1, 0, 'Bands per frame height.'],
    ['stripes', 'Strip gain step', 0, 0.3, 0.005, 0, 'The gain step between strips.'],
    ['stripeW', 'Strip width', 1, 200, 1, 32, 'In sensor pixels.'],
    ['stripeDir', 'Strip axis', 0, 1, 1, 0, '0 is rows; 1 is columns.'],
    ['seam', 'Strip seams', -0.5, 0.5, 0.01, 0, 'The seam line\u2019s light. Below 0 is dark.'],
    ['slip', 'Strip colour offset', 0, 4, 0.05, 0, 'Each strip\u2019s colour shift, in sensor pixels.'],
    ['water', 'Process stains', 0, 1, 0.01, 0, 'Stains from the film\u2019s processing.'],
    ['dust', 'Dust', 0, 2, 0.01, 0, 'Soft dark rings from dust on the optics.'],
    ['edge', 'Edge data', 0, 1, 0.01, 0, 'The film\u2019s grey bar and sync dashes.'],
    ['bend', 'Spin-scan bow', -0.2, 0.2, 0.005, 0, 'Spin scan: lines bend toward the sides.'],
    ['wobble', 'Spin-scan jitter', 0, 6, 0.05, 0, 'Spin scan: lines shift, in sensor pixels.'],
  ] },
  // Faults start off (Tom, 2026-12-06): each preset fills these with 0.
  probeFaults: { group: 'Probe faults', rows: [
    ['lost', 'Lost lines', 0, 5, 0.01, 0, 'Lines with a zero-filled segment, in %. Voyager\u2019s own is 0.4.'],
    ['errors', 'Bit errors', 0, 2, 0.01, 0, 'Flipped pixels, in %. Mariner 10\u2019s own is 0.4.'],
    ['hits', 'Cosmic rays', 0, 20, 0.1, 0, 'Cosmic-ray streaks, in % of 16-pixel cells. Cassini\u2019s own is 3.'],
    ['hitLen', 'Ray length', 1, 20, 0.5, 6, 'In sensor pixels.'],
    ['hot', 'Hot pixels', 0, 0.5, 0.005, 0, 'Pixels that stay bright, in %.'],
    ['smear', 'Readout smear', 0, 0.5, 0.005, 0, 'Readout smear: bright light runs down its column.'],
    ['undershoot', 'Undershoot', 0, 2, 0.01, 0, 'A dark tail after bright edges, along the line.'],
    ['blocks', 'Block compression', 0, 60, 0.5, 0, 'Block compression: the step on each 8 x 8 block\u2019s detail, in counts.'],
  ] },
  probeBand: { group: 'Probe filter', rows: [
    ['rR', 'Red from red', -1, 2, 0.01, 0, 'How much of the frame\u2019s red goes into the red out.'],
    ['rG', 'Red from green', -1, 2, 0.01, 0, 'How much of the frame\u2019s green goes into the red out.'],
    ['rB', 'Red from blue', -1, 2, 0.01, 0, 'How much of the frame\u2019s blue goes into the red out.'],
    ['gR', 'Green from red', -1, 2, 0.01, 0, 'How much of the frame\u2019s red goes into the green out.'],
    ['gG', 'Green from green', -1, 2, 0.01, 0, 'How much of the frame\u2019s green goes into the green out.'],
    ['gB', 'Green from blue', -1, 2, 0.01, 0, 'How much of the frame\u2019s blue goes into the green out.'],
    ['bR', 'Blue from red', -1, 2, 0.01, 0, 'How much of the frame\u2019s red goes into the blue out.'],
    ['bG', 'Blue from green', -1, 2, 0.01, 0, 'How much of the frame\u2019s green goes into the blue out.'],
    ['bB', 'Blue from blue', -1, 2, 0.01, 0, 'How much of the frame\u2019s blue goes into the blue out.'],
    ['gainR', 'Gain red', 0.1, 3, 0.01, 1, 'The red out\u2019s light.'],
    ['gainG', 'Gain green', 0.1, 3, 0.01, 1, 'The green out\u2019s light.'],
    ['gainB', 'Gain blue', 0.1, 3, 0.01, 1, 'The blue out\u2019s light.'],
    ['curveR', 'Curve red', 0.3, 4, 0.01, 1, 'Above 1 darkens mid tones: a methane band keeps only high cloud.'],
    ['curveG', 'Curve green', 0.3, 4, 0.01, 1, 'Above 1 darkens mid tones: a methane band keeps only high cloud.'],
    ['curveB', 'Curve blue', 0.3, 4, 0.01, 1, 'Above 1 darkens mid tones: a methane band keeps only high cloud.'],
    ['sat', 'Saturation', 0, 3, 0.01, 1, 'Colour after the bands. A single band has none.'],
    ['tint', 'Tint', 0, 1, 0.01, 0, '0 is grey, as a probe sent it; 1 is the band\u2019s own colour.'],
    ['disc', 'Disc mask', 0, 1, 0.01, 0, 'How much the toy\u2019s mask parts the globe from space.'],
    ['glow', 'Disc glow', 0, 1, 0.01, 0, 'The globe\u2019s own light, on the day and the night side.'],
    ['space', 'Space level', 0, 1, 0.01, 0, 'The level of space off the globe.'],
    ['halo', 'Corona', 0, 2, 0.01, 0, 'Light past the limb, as a hydrogen corona.'],
    ['reach', 'Corona radius', 0.01, 0.5, 0.01, 0.1, 'How far the halo reaches, in frame heights.'],
    ['flat', 'Albedo only', 0, 1, 0.01, 0, 'Reads the colour, not the light: white cloud is bright.'],
    ['invert', 'Invert', 0, 1, 0.01, 0, 'Dark shows bright, as heat through thin cloud.'],
  ] },
  // shared/screenlight-tsl.ts: the call is the GI model, SSGI or GTAO.
  gi: { group: 'Screen GI', rows: [
    ['shadeOn', 'AO on', 0, 1, 1, 1, 'Contact shade in the corners and under things. 0 turns it off.'],
    ['bounceOn', 'GI on', 0, 1, 1, 1, 'Light that bounces off one surface onto the next. 0 turns it off.', 'ssgi'],
    ['slices', 'Slices', 1, 4, 1, 2, 'Directions each pixel searches. More is smoother and slower.', 'ssgi'],
    ['steps', 'Steps', 1, 32, 1, 8, 'Samples along each direction.', 'ssgi'],
    ['radius', 'Radius', 1, 25, 0.1, 12, 'How far bounce light and shade reach, in metres.', 'ssgi'],
    ['spread', 'Sample exponent', 1, 3, 0.01, 2, 'Keeps the samples near the pixel. Higher holds near detail.', 'ssgi'],
    ['thick', 'Thickness', 0.01, 10, 0.01, 1, 'How deep a surface counts as solid, in metres.', 'ssgi'],
    ['back', 'Backface light', 0, 1, 0.01, 0, 'Light that the backs of surfaces give.', 'ssgi'],
    ['aoAmt', 'AO intensity', 0, 4, 0.01, 1.5, 'The strength of the contact shade.', 'ssgi'],
    ['giAmt', 'GI intensity', 0, 100, 0.1, 10, 'The strength of the bounced light.', 'ssgi'],
    ['gRadius', 'AO radius', 0.05, 4, 0.01, 2, 'How far the shade reaches, in metres.', 'gtao'],
    ['gThick', 'AO thickness', 0.01, 8, 0.01, 4, 'How deep a surface counts as solid, in metres.', 'gtao'],
    ['gScale', 'AO intensity', 0, 3, 0.01, 1.5, 'The strength of the shade.', 'gtao'],
    ['gFalloff', 'AO falloff', 0, 1, 0.01, 0.5, 'How fast the shade fades with distance.', 'gtao'],
    ['gSamples', 'Samples', 4, 32, 1, 16, 'Samples for each pixel. More is smoother and slower.', 'gtao'],
    ['gRes', 'Resolution', 0.25, 1, 0.05, 0.5, 'The shade buffer’s size, as a share of the frame.', 'gtao'],
    ['taa', 'Temporal AA', 0, 1, 1, 1, 'Blends frames to remove the noise. 0 shows the raw noise.'],
    ['denoise', 'Denoise', 0, 2, 1, 1, 'Filters shade and bounce before smoothing. 0 off, 1 spatial, 2 temporal (SSGI only).'],
    ['dnRadius', 'Denoise radius', 1, 10, 0.1, 5, 'How far the filter reaches, in pixels.'],
    ['dnLuma', 'Luma weight', 0, 20, 0.1, 5, 'Keeps edges between light and dark. Higher blurs across them less.'],
    ['dnDepth', 'Depth weight', 0, 20, 0.1, 5, 'Keeps edges between near and far things.'],
    ['dnNormal', 'Normal weight', 0, 20, 0.1, 5, 'Keeps edges where surfaces turn.'],
  ] },
  // GLASS in megacity/near/rooms.js; call glassSync() after a change. Defaults are GLASS's own.
  rooms: { group: 'Rooms behind glass', rows: [
    ['light', 'Window light', 0, 3, 0.01, 1, 'How bright the rooms behind the windows are.'],
    ['shine', 'Shine', 0, 4, 0.01, 1, 'How strongly the glass mirrors the night.'],
    ['city', 'Mirrored windows', 0, 3, 0.01, 1.2, 'The light of the far windows that the glass mirrors.'],
    ['ghost', 'Double pane', 0, 1, 0.01, 0.2, 'The faint second reflection of a double pane.'],
    ['lean', 'Pane lean', 0, 4, 0.01, 1, 'How far each pane tilts, so reflections break between panes.'],
    ['wave', 'Uneven glass', 0, 3, 0.01, 0.12, 'How far old glass bends the room behind it.'],
    ['fuzz', 'Fuzziness', 0, 1, 0.01, 0.12, 'How soft the mirrored picture is.'],
    ['dust', 'Dust', 0, 1, 0.01, 0.2, 'Dull spots on the glass.'],
    ['fog', 'Fogged panes', 0, 1, 0.01, 0.22, 'Breath and steam on the inside of the glass.'],
    ['teal', 'Teal glass', 0, 1, 0.01, 0, 'Tints the light through the glass, as coated glass does.'],
    ['bounce', 'Light bounce', 0, 3, 0.01, 1, 'Light that bounces inside a full room.'],
    ['porch', 'Balcony light', 0, 3, 0.01, 1, 'Light from the rooms and lamps on the balconies.'],
    ['far', 'Far window light', 0, 3, 0.01, 1, 'The far towers\u2019 windows against the near rooms.'],
  ] },
  // shared/screenlight-tsl.ts: the call is the SSR model, Mirror or Stochastic.
  ssr: { group: 'Screen reflections', rows: [
    ['quality', 'Quality', 0, 1, 0.01, 0.5, 'Steps each ray takes. 1 is the most.'],
    ['reach', 'Ray distance', 0, 200, 0.5, 60, 'How far a ray travels, in metres.'],
    ['rThick', 'Thickness', 0, 2, 0.001, 0.5, 'How deep a surface counts as a hit, in metres.'],
    ['amount', 'Strength', 0, 2, 0.01, 1, 'The strength of the reflection.'],
    ['edge', 'Edge fade', 0, 0.5, 0.01, 0.2, 'Fades reflections near the frame edge, as a share of the frame.'],
    ['clamp', 'Clamp', 1, 50, 0.1, 10, 'The brightest pixel a reflection can show.'],
    ['res', 'Resolution', 0.25, 1, 0.05, 1, 'The reflection buffer’s size, as a share of the frame.'],
    ['refine', 'Binary refine', 0, 1, 1, 0, 'A search that pins each hit. Sharper and slower.'],
    ['blur', 'Blur', 1, 3, 1, 2, 'Blur quality for rough surfaces.', 'mirror'],
    ['nonMetal', 'Dielectrics', 0, 1, 1, 1, 'Stone, paint and wet road reflect too, not only metal.', 'mirror'],
    ['bias', 'Specular bias', 0, 1, 0.01, 0.5, 'Pulls rays toward the mirror direction. Less noise.', 'stochastic'],
    ['denoise', 'Denoise', 0, 2, 1, 1, 'Filters the reflection before smoothing. 0 off, 1 spatial, 2 temporal.'],
    ['rDnRadius', 'Denoise radius', 1, 10, 0.1, 5, 'How far the filter reaches, in pixels.'],
    ['rDnLuma', 'Luma weight', 0, 20, 0.1, 5, 'Keeps edges between light and dark. Higher blurs across them less.'],
    ['rDnDepth', 'Depth weight', 0, 20, 0.1, 5, 'Keeps edges between near and far things.'],
    ['rDnNormal', 'Normal weight', 0, 20, 0.1, 5, 'Keeps edges where surfaces turn.'],
  ] },
  // shared/bokeh-tsl.ts: disc bokeh from depth. hotT to rim match BOKEH in shared/bokeh.js.
  bokeh: { group: 'Bokeh', rows: [
    ['radius', 'Disc size', 0, 0.06, 0.0005, 0.018, 'The largest disc, in frame heights.'],
    ['focus', 'Focus', 0.5, 60, 0.1, 6, 'The sharp distance, in metres.'],
    ['range', 'Range', 0.5, 60, 0.1, 10, 'Metres off focus where the disc reaches full size.'],
    ['blades', 'Blades', 0, 9, 1, 0, '0 to 2 keep the disc round. 3 to 9 give an aperture polygon.'],
    ['hotT', 'Hot point', 0, 4, 0.01, 1, 'The brightness where a pixel counts as a light.'],
    ['hotW', 'Hot weight', 0, 20, 0.1, 2, 'Brightens lights before the blur, so they open into bright discs.'],
    ['rim', 'Rim', 0, 1, 0.01, 0.3, '0 gives an even disc. 1 gives a bright ring at the edge.'],
    ['edge', 'Edges', 0, 1, 0.01, 0, 'Keeps sharp things out of the blur. Above 0 frays half-sharp lamps.'],
    ['res', 'Resolution', 0.25, 1, 0.25, 1, 'The blur buffer’s size, as a share of the frame.'],
  ] },
};

/**
 * A toy's semantic controls for one module: its rows, the roots it fixes, and its wires.
 * A wire is root, the semantic key that drives it, and its formula as text.
 * An empty formula shares the line above it.
 * drive() returns the driven roots; mem keeps eased and integrated state.
 * @typedef {object} DevCall
 * @property {string} name The toy.
 * @property {DevArg[]} rows Semantic rows, in the toy's units.
 * @property {Record<string, number>} fixed Roots the toy passes as constants.
 * @property {[string, string, string][]} wires Root, semantic key, formula.
 * @property {Record<string, string>} [free] Roots the toy sets in a way not mapped yet, with the reason.
 * @property {(s: Record<string, number>, dt: number, mem: Record<string, number>) => Record<string, number>} drive
 */

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Glow calls: each toy's bloom.render() arguments.
// Sources: fxlab/data.json, each toy's levels line, its bloomChain max.
/** @typedef {{ row: DevArg, wires: [string, string, string][], drive: (s: Record<string, number>) => Record<string, number> }} GlowPart */
/** @type {Record<string, DevArg>} */
const GLOW_ROW = {
  level: ['level', 'Quality', 0, 2, 1, 1],
  rung: ['rung', 'Slow-frame step', 0, 3, 1, 0],
};
/** Quality sets the levels. @param {(l: number) => number} f @param {string} text @returns {GlowPart} */
const gQ = (f, text) => ({ row: GLOW_ROW.level, wires: [['levels', 'level', text]], drive: s => ({ levels: f(s.level) }) });
/** glowDetail(): 3 levels on Low, 5 above. */
const gDetail = gQ(l => (l > 0 ? 5 : 3), 'levels = Low ? 3 : 5');
/** The slow-frame step sets the levels. @param {number} n @param {number} lo @param {number} hi @returns {GlowPart} */
const gRung = (n, lo, hi) => ({ row: GLOW_ROW.rung, wires: [['levels', 'rung', `levels = step ≥ ${n} ? ${lo} : ${hi}`]], drive: s => ({ levels: s.rung >= n ? lo : hi }) });
// Each toy mixes the bloom by its own amount; not mapped yet.
const STRENGTH = { strength: 'not mapped' };
/**
 * One toy's Glow call.
 * @param {string} name
 * @param {number} max The toy's bloomChain max: render() never runs more levels.
 * @param {Record<string, number>} fixed
 * @param {GlowPart[]} parts
 * @returns {DevCall}
 */
const glowCall = (name, max, fixed, parts = []) => {
  const wires = parts.flatMap(p => p.wires), driven = new Set(wires.map(w => w[0]));
  // render() defaults: cap 6, levels the chain's max.
  const all = { cap: 6, levels: max, ...fixed };
  return {
  name,
  rows: parts.map(p => p.row).filter((r, i, a) => a.indexOf(r) === i),
  fixed: Object.fromEntries(Object.entries(all).filter(([k]) => !driven.has(k))),
  wires,
  free: STRENGTH,
  drive(s) {
    const o = Object.assign({}, ...parts.map(p => p.drive(s)));
    if ('levels' in o) o.levels = Math.min(max, o.levels);
    return o;
  },
  };
};
const R23 = gRung(2, 3, 5), R246 = gRung(2, 4, 6);

/** @type {Record<string, Record<string, DevCall>>} Semantic controls per module, per toy. */
export const DEV_WIRES = {
  // Main shelf and Slate toys only.
  glow: {
    bowl: glowCall('Singing bowl', 5, { threshold: 1.1 }, [gDetail]),
    bz: glowCall('BZ reaction', 5, { threshold: 0.9, cap: 6 }, [R23]),
    carwash: glowCall('Car wash', 5, { threshold: 0 }, [gDetail]),
    cloudbottle: glowCall('Cloud in a bottle', 5, { threshold: 0.7, cap: 6 }, [R23]),
    desirepaths: glowCall('Desire paths', 5, { threshold: 1.4, cap: 12 }, [R23]),
    eclipse: glowCall('Desert eclipse', 6, {}, [{
      row: ['expo', 'Exposure', 0.2, 3, 0.01, 0.8],
      wires: [['threshold', 'expo', 'threshold = 1.2 / exposure'], ['cap', 'expo', 'cap = 40 / exposure']],
      drive: s => ({ threshold: 1.2 / s.expo, cap: 40 / s.expo }),
    }, R246]),
    dichroic: glowCall('Dichroic glass', 6, { threshold: 1.2, cap: 12 }, [R23]),
    doubleslit: glowCall('Double slit', 5, { threshold: 0.55, cap: 8 }, [R23]),
    epicycles: glowCall('Epicycles', 6, { threshold: 0.35, cap: 10 }, [R246]),
    eventhorizon: glowCall('Event horizon', 5, { threshold: 0.7, cap: 8 }, [gRung(2, 4, 5)]),
    fireflies: glowCall('Firefly sync', 5, { threshold: 0.9, cap: 24 }),
    gasgiant: glowCall('Gas giant dive', 5, { threshold: 1.1, cap: 8 }, [gDetail]),
    glowworm: glowCall('Glowworm cave', 5, { threshold: 0.35, cap: 8 }, [R23]),
    honey: glowCall('Honey coil', 5, { threshold: 1.4 }, [gQ(l => (l > 1 ? 5 : 4), 'levels = High ? 5 : 4')]),
    hurricane: glowCall('Hurricane eye', 5, { threshold: 1.2, cap: 8 }, [R23]),
    interchange: glowCall('Interchange trails', 6, { threshold: 0.9, cap: 8 }, [R246]),
    ladder: glowCall("Jacob's ladder", 5, { threshold: 2.2, cap: 30 }, [gQ(l => Math.min(4, l > 0 ? 5 : 3), 'levels = Low ? 3 : 4')]),
    lavacoast: glowCall('Lava coast', 6, { threshold: 1.1, cap: 40 }, [R246]),
    leafshadows: glowCall('Leaf shadows', 6, { threshold: 1.6, cap: 20 }, [gRung(3, 3, 5)]),
    meshball: glowCall('Mesh ball', 5, {}, [{
      row: ['hdr', 'Float targets', 0, 1, 1, 1],
      wires: [['threshold', 'hdr', 'threshold = float ? 1 : 0.8']],
      drive: s => ({ threshold: s.hdr ? 1 : 0.8 }),
    }, gDetail]),
    milkcrown: glowCall('Milk crown', 5, { threshold: 1.1, cap: 8 }, [R23]),
    moire: glowCall('Moire veils', 5, { threshold: 1, cap: 8 }),
    neon: glowCall('Neon Hum', 6, { threshold: 0, cap: 64, falloff: 0.2 }),
    opal: glowCall('Opal turn', 6, { threshold: 1.1, cap: 14 }, [R23]),
    piwalk: glowCall('Pi walk', 6, { threshold: 0.6, cap: 6 }, [R246]),
    purr: glowCall('Purr', 5, { threshold: 0.85 }, [gDetail]),
    rosewindow: glowCall('Rose window', 6, { threshold: 1.1, cap: 24 }, [gRung(3, 4, 6)]),
    rupert: glowCall("Rupert's drop", 5, { threshold: 1 }, [gDetail]),
    sorting: glowCall('Sorting sounds', 6, { threshold: 0.5, cap: 10 }, [{
      row: GLOW_ROW.rung, wires: [['levels', 'rung', 'levels = step ≥ 2 or narrow ? 4 : 6']], drive: () => ({}),
    }, {
      row: ['narrow', 'Narrow screen', 0, 1, 1, 0],
      wires: [['levels', 'narrow', '']],
      drive: s => ({ levels: s.rung >= 2 || s.narrow ? 4 : 6 }),
    }]),
    spectrogram: glowCall('Spectrogram', 5, { threshold: 0.32, cap: 8 }, [R23]),
    spillway: glowCall('Spillway', 5, { threshold: 1.1, cap: 8 }, [R23]),
    starchart: glowCall('Star Chart', 5, { threshold: 0.9, cap: 6 }, [R23]),
    steelline: glowCall('Steel line', 5, { threshold: 1, cap: 14 }, [R23]),
    steelwool: glowCall('Steel wool', 5, { threshold: 1, cap: 16 }, [gDetail]),
    stirbar: glowCall('Stir vortex', 5, { threshold: 0.75, cap: 6 }, [R23]),
    tide: glowCall('Glowing tide', 5, { threshold: 0.45, cap: 6 }, [R23]),
    traffic: glowCall('Traffic wave', 6, { threshold: 1, cap: 8 }, [R246]),
    washer: glowCall('Pressure washer', 5, { threshold: 0.95, cap: 8 }, [gDetail]),
    waterwheel: glowCall('Water wheel', 5, { threshold: 1, cap: 10 }, [R23]),
    wheat: glowCall('Wheat storm', 6, { threshold: 1.4, cap: 60 }, [R246]),
    whiteout: glowCall('Whiteout', 5, { threshold: 0.9, cap: 10 }, [R23]),
    // Its own Dev rows can move these; the values are its defaults.
    wires: glowCall('East Van Alley', 5, { threshold: 0.001, cap: 64 }, [gDetail]),
  },
  glass: {
    // trainride/src/cabin/window.ts and runFlow() in trainride/src/ride/ride.ts.
    train: {
      name: 'Train Ride',
      rows: [
        ['speed', 'Train speed (m/s)', 0, 45, 0.5, 27],
        ['wet', 'Wet', 0, 1.2, 0.01, 1],
        ['fog', 'Fog', 0, 0.4, 0.01, 0.15],
        ['rainT', 'Time in rain (s)', 0, 120, 1, 30],
      ],
      fixed: { dens: 0.4, scale: 0.45 },
      wires: [
        ['wet', 'wet', ''],
        ['strip', 'speed', 'strip = 1 \u2212 0.5 \u00d7 smoothstep(5, 40, speed)'],
        ['tl0', 'speed', 'tl0 = 1 + speed / 18'],
        ['stick', 'speed', 'stick = 1 \u2212 smoothstep(4, 18, speed)'],
        ['mx', 'speed', 'm = normalize(\u2212runS / 6, \u22121); runS eases to speed over 0.3 s'],
        ['my', 'speed', ''],
        ['flow', 'speed', 'flow += dt \u00d7 (0.25 + runS / 14)'],
        ['fog', 'fog', ''],
        ['grow', 'rainT', 'grow = smoothstep(18, 75, time in rain)'],
      ],
      drive(s, dt, mem) {
        mem.runS = dt > 0 && mem.runS !== undefined ? mem.runS + (s.speed - mem.runS) * (1 - Math.exp(-dt / 0.3)) : s.speed;
        mem.flow = (mem.flow ?? 0) + dt * (0.25 + mem.runS / 14);
        const mx = -mem.runS / 6, l = Math.hypot(mx, 1);
        return {
          wet: s.wet, strip: 1 - 0.5 * smooth(5, 40, s.speed), tl0: 1 + s.speed / 18, stick: 1 - smooth(4, 18, s.speed),
          mx: mx / l, my: -1 / l, flow: mem.flow, fog: s.fog, grow: smooth(18, 75, s.rainT),
        };
      },
    },
    // window/shader.js: the outer pane at flight speed.
    window: {
      name: 'Window seat',
      rows: [
        ['rain', 'Rain', 0, 1, 0.01, 0.8],
        ['storm', 'Storm', 0, 1, 0.01, 0],
      ],
      fixed: { dens: 1, tl0: 1, stick: 0, mx: -0.9928, my: -0.1191, fog: 0, grow: 0, scale: 0.818 },
      wires: [
        ['wet', 'rain', ''],
        ['strip', 'storm', 'strip = 0.15 \u00d7 (1 \u2212 0.6 \u00d7 storm)'],
        ['flow', 'rain', 'flow = 0.9 \u00d7 time'],
      ],
      drive(s, dt, mem) {
        mem.t = (mem.t ?? 0) + dt;
        return { wet: s.rain, strip: 0.15 * (1 - 0.6 * s.storm), flow: 0.9 * mem.t };
      },
    },
  },
  // Dépanneur runs its links from this table: depanneur/src/snow/weather.ts.
  sky: {
    depanneur: {
      name: 'Dépanneur',
      rows: [
        ['storm', 'Storm', 0, 1, 0.01, 0.4],
        ['fog', 'Fog', 0, 1, 0.01, 0.3],
      ],
      fixed: { hazeH: 150 },
      wires: [
        ['skCover', 'storm', 'skCover = min(1, max(clouds, 3 \u00d7 air))'],
        ['hazeD', 'storm', 'hazeD = 0.0008 \u00d7 haze + 0.02 \u00d7 air'],
        ['hazeD', 'fog', ''],
      ],
      free: { skHour: 'its own row', stars: 'its own row' },
      drive(s) {
        const w = weather(s.storm, { fog: s.fog });
        // Snow falls from cloud, and hides the far houses.
        return { skCover: Math.min(1, Math.max(w.clouds, 3 * w.air)), hazeD: 0.0008 * w.haze + 0.02 * w.air };
      },
    },
  },
  precip: {
    depanneur: {
      name: 'Dépanneur',
      rows: [
        ['film', 'Look Film', 0, 1, 1, 1],
        ['fps', 'Frame rate', ...FILM_RANGE.fps, 1, FILM.fps],
        ['shutter', 'Motion blur', ...FILM_RANGE.shutter, 0.01, FILM.shutter],
        ['still', 'Exposure, Look Lively (s)', 0, 0.1, 0.001, 0.008],
      ],
      fixed: Object.fromEntries(Object.entries(PF_SNOW).filter(([k]) => k !== 'expo')),
      wires: [
        ['expo', 'film', 'expo = Film ? shutter / frame rate : exposure'],
        ['expo', 'shutter', ''],
        ['expo', 'fps', ''],
        ['expo', 'still', ''],
      ],
      drive: s => ({ expo: s.film ? s.shutter / s.fps : s.still }),
    },
  },
  rushfog: {
    depanneur: {
      name: 'Dépanneur',
      rows: [
        ['storm', 'Storm', 0, 1, 0.01, 0.4],
        ['fog', 'Fog', 0, 1, 0.01, 0.3],
        ['puff', 'Puffs, full storm', 0, 0.08, 0.0005, 0.008],
        ['curtain', 'Curtains, full storm', 0, 0.6, 0.005, 0.3],
        ['bank', 'Banks, full storm', 0, 0.6, 0.005, 0],
        ['drift', 'Ground drift, full storm', 0, 1.5, 0.01, 0.6],
      ],
      fixed: {},
      wires: [
        ['puff', 'storm', 'puff = air \u00d7 its row'],
        ['puff', 'puff', ''],
        ['curtain', 'storm', 'curtain = air \u00d7 its row'],
        ['curtain', 'curtain', ''],
        ['bank', 'storm', 'bank = air \u00d7 its row'],
        ['bank', 'bank', ''],
        ['drift', 'storm', 'drift = its row, from 2 m/s of wind to 10 m/s'],
        ['drift', 'fog', ''],
        ['drift', 'drift', ''],
      ],
      free: Object.fromEntries(Object.keys(RUSH).filter(k => !['puff', 'curtain', 'bank', 'drift'].includes(k)).map(k => [k, 'its own row'])),
      drive(s) {
        const w = weather(s.storm, { fog: s.fog }), x = Math.min(1, Math.max(0, (w.wind - 2) / 8));
        // The wind lifts snow off the ground; still air lifts none.
        return { puff: s.puff * w.air, curtain: s.curtain * w.air, bank: s.bank * w.air, drift: s.drift * x * x * (3 - 2 * x) };
      },
    },
  },
};

/**
 * Dev rows for one module, in the table's order.
 * @param {keyof typeof DEV_ROWS} mod The module: a key of DEV_ROWS.
 * @param {Record<string, number>} values The toy's values; a row writes its key here.
 * @param {(key: string, value: number) => void} onChange Runs after a row writes.
 * @param {{ only?: string[], call?: string, range?: Record<string, [number, number, number]>, persist?: boolean }} [opts]
 *   only: the keys the toy uses. call: drops keys of the other call.
 *   range: low, high, step for a key in the toy's own scale.
 * @returns {object[]} Rows for the shell's dev list.
 */
export function moduleRows(mod, values, onChange, opts = {}) {
  return fxRows({ defaults: {}, ...DEV_ROWS[mod], id: String(mod) }, values, onChange, opts);
}

/**
 * Copies restored row values back into the toy's values.
 * Call it once after initPage.
 * @param {{ setting: (id: string) => ({ value: unknown } | null | undefined) }} ui
 * @param {keyof typeof DEV_ROWS} mod
 * @param {Record<string, number>} values
 */
export function readRows(ui, mod, values) {
  for (const [k] of DEV_ROWS[mod].rows) {
    const h = ui.setting(`${mod}.${k}`);
    if (h) values[k] = Number(h.value);
  }
}
