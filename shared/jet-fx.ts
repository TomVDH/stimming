// Jet exhaust's front: Jet hover's own knobs for the gas of jet.ts, and no renderer.
// The defaults are Tom's values for the jet. The host turns them into createJet()'s uniforms.
import type { FxSpec } from './fx-spec.js';

const D = { thr: 0.45, len: 3, r0: 0.53, spread: 0, feather: 1, bright: 1, heat: 1, speed: 6, turb: 0.5, dia: 5, sAmount: 1.4, sDark: 0.4, sLife: 4.2, sSpeed: 1.45, sLit: 1, sGlow: 4.3, gasK: 1, gasBlur: 1, occK: 1, heatK: 5.65, bendK: 2.75, capK: 20, heatBlur: 0.9, hFlow: 1, shimSize: 0.1, flute: 3.2, fluteW: 1, fluteLen: 0.65 };

export const JET_FX = {
  id: 'jet', role: 'effect', takes: { dt: 'step(dt)', wind: 'u.wind' }, group: 'Jet exhaust', defaults: D,
  units: { thr: [100, '%', 0], len: [1, ' m', 1], r0: [1, ' m', 2], feather: [100, '%', 0], sLife: [1, ' s', 2] },
  rows: [
    ['thr', 'Throttle', 0, 1, 0.01, D.thr, 'Engine power. 45% is the toy\u2019s hover. The engine spools up in about 0.4 s and down in about 0.8 s.'],
    ['len', 'Length', 0.5, 10, 0.1, D.len, 'How far the jet drives the gas before it runs free.'],
    ['r0', 'Nozzle radius', 0.1, 1, 0.01, D.r0, 'The nozzle\u2019s radius: the width of the hot core.'],
    ['spread', 'Spread', 0, 0.5, 0.005, D.spread, 'How fast the jet widens, in metres per metre down it.'],
    ['feather', 'Tail falloff', 0, 1, 0.01, D.feather, 'How softly the flame ends: long fades early, short holds, then cuts.'],
    ['bright', 'Brightness', 0, 10, 0.05, D.bright, 'The flame\u2019s glow.'],
    ['heat', 'Heat', 0, 10, 0.05, D.heat, 'Heat fed into the jet\u2019s core: a hotter, longer flame.'],
    ['speed', 'Flow speed', 0, 6, 0.05, D.speed, 'How fast the gas leaves the nozzle. Past 40 m/s it is held, or the gas breaks into puffs.'],
    ['turb', 'Turbulence', 0, 6, 0.05, D.turb, 'How much the gas stirs.'],
    ['dia', 'Shock diamonds', 0, 20, 0.05, D.dia, 'Shock diamonds: bright cells on the jet\u2019s axis, where the exhaust leaves faster than sound. More throttle spaces them wider.'],
    ['sAmount', 'Soot density', 0, 10, 0.05, D.sAmount, 'Soot made in the jet: the flame cools to it on the way down.'],
    ['sDark', 'Soot absorption', 0, 4, 0.01, D.sDark, 'From pale steam to black soot; darker soot also hides more of what lies behind it.'],
    ['sLife', 'Soot lifetime', 0.1, 10, 0.05, D.sLife, 'About how long soot lasts before it thins away.'],
    ['sSpeed', 'Time scale', 0.1, 4, 0.05, D.sSpeed, 'The gas\u2019s own clock: under 1 it rolls slower, over 1 faster.'],
    ['sLit', 'Lamp light', 0, 10, 0.05, D.sLit, 'How much the lamp under the nozzle lights the soot.'],
    ['sGlow', 'Soot emission', 0, 10, 0.05, D.sGlow, 'How much young, hot gas glows.'],
    ['gasK', 'Gas brightness', 0, 6, 0.05, D.gasK, 'How bright the gas draws over the scene.'],
    ['gasBlur', 'Gas blur', 0, 8, 0.05, D.gasBlur, 'Softens the gas, which draws at half size.'],
    ['occK', 'Smoke occlusion', 0, 10, 0.05, D.occK, 'How much smoke dims what lies behind it.'],
    ['heatK', 'Haze density', 0, 10, 0.05, D.heatK, 'How much the jet\u2019s heat makes the air shimmer.'],
    ['bendK', 'Refraction strength', 0, 12, 0.05, D.bendK, 'How far the shimmer bends what lies behind it.'],
    ['capK', 'Refraction limit', 0.1, 20, 0.05, D.capK, 'The most it may bend, so a long path through hot gas never tears the picture.'],
    ['heatBlur', 'Haze blur', 0.5, 8, 0.05, D.heatBlur, 'Softens the shimmer. Under 0.5 it turns to grain.'],
    ['hFlow', 'Haze speed', 0, 3, 0.05, D.hFlow, 'How fast the shimmer rides the gas. 0: it stands still and only flickers.'],
    ['shimSize', 'Haze cell size', 0.1, 10, 0.05, D.shimSize, 'The size of the shimmer\u2019s cells.'],
    ['flute', 'Flute depth', 0, 5, 0.05, D.flute, 'Ribs in the hot core: it bends like fluted glass.'],
    ['fluteW', 'Flute width', 0.3, 4, 0.05, D.fluteW, 'How wide each rib is.'],
    ['fluteLen', 'Flute length', 0.1, 1, 0.05, D.fluteLen, 'How far down the jet the ribs reach.'],
  ],
  sections: [['Jet', ['thr', 'len', 'r0', 'spread', 'feather']], ['Flame', ['bright', 'heat', 'speed', 'turb', 'dia']], ['Soot', ['sAmount', 'sDark', 'sLife', 'sSpeed', 'sLit', 'sGlow']], ['Gas', ['gasK', 'gasBlur', 'occK']], ['Heat haze', ['heatK', 'bendK', 'capK', 'heatBlur', 'hFlow', 'shimSize', 'flute', 'fluteW', 'fluteLen']]],
} as const satisfies FxSpec;
