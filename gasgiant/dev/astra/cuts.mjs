// Each edit uses its own camera, clock and title track.
const left = [-0.78, -0.45], right = [0.12, -0.34];
const word = (from, text, at = left) => ({ from, lines: text.split('/'), at, slim: [-0.8, -0.48] });
const cue = (secs, lines, direction = {}) => ({ secs, lines, ...direction });
const shipAngle = [0.35, Math.PI - 0.62, -0.1];
const landing = { x: -0.085, y: 0.06, lit: 172, zoom: 0.98 };

// Hold the same bearing through each new generation of instruments.
function machines(run) {
  return run.map((p, i) => {
    const k = i / (run.length - 1);
    const secs = [1.8, 1.28, 0.92, 0.76, 0.65, 1.15, 0.58, 0.53, 0.48, 0.42, 0.85, 0.42,
      0.39, 0.37, 0.34, 0.32, 0.58, 0.26, 0.5, 0.45, 0.41, 0.44, 0.46, 0.55, 0.89, 1.75][i] ?? 0.6;
    if (p.ship) return { ...p, secs };
    const bearing = i < 6 ? 13 : i < 12 ? 23 : i < 18 ? 31 : 36;
    return { ...p, secs, from: { ...p.from, turn: bearing + 2 * Math.sin(i * 5),
      behind: 113 - 45 * k, lit: 149 + 4 * Math.cos(i * 3),
      x: 0.24 + 0.04 * Math.sin(i * 3.4), y: 0.09 + 0.06 * Math.cos(i * 4),
      zoom: 0.21 * 104 ** k } };
  });
}

const treatments = {
  dot: cue(8.4, [word(2.6, 'We covered the star.'), word(5.2, 'The light kept time.')], {
    from: { x: 0.53, y: 0.06, zoom: 1.58 }, to: {},
    world: [-0.4, 0.092], gain: 0.58, camera: { blur: 1.85, lines: 740, grain: 8, halo: 0.52 },
    // The second exposure masks the primary. The companion stays registered.
    probes: [1, 0.085, 0.001].map((lamp, i) =>
      ({ year: 2031, scope: 2, gain: 0.68, lamp, secs: [3.65, 0.45, 4.3][i], from: {} }))
  }),
  near: cue(10.8, [word(0.8, 'Five are still asleep.'), word(5.9, 'Today is the last date/on the list.')], {
    from: { x: 0.11, y: 0.13, zoom: 3.38 }, to: { zoom: 3.41 },
    ship: { size: 12.2, from: [2.12, -0.49], to: [0.06, -0.49], turn: shipAngle, far: 86000, soft: 0.0055 },
    shake: 0.22, dim: 0.42, storms: 0.72, ease: 0.95
  }),
  survey: cue(10.6, [word(0.25, 'Six observatories.'), word(3.3, 'On July 21/one star burned through.')], {
    // The fourth plate belongs to the July event.
    exposures: [1.42, 1.18, 1.12, 3.7, 1.24, 1.94], scope: 3,
    photo: { kind: 0, shift: [7, 0, -7, 0, 7, 0] },
    plates: [
      { grain: 13, lines: 680, tintR: 1.07, tintB: 0.78, dust: 0.8, shade: 0.36 },
      { grain: 9, lines: 940, tintR: 0.81, tintB: 1.04, contrast: 1.16 },
      { grain: 14, lines: 570, tintR: 1.03, tintB: 0.85, water: 0.45, blur: 1.3 },
      { grain: 6, lines: 1020, tintR: 1.02, tintB: 0.92, contrast: 1.12, shade: 0.2 },
      { grain: 16, lines: 720, tintR: 0.88, tintG: 1.02, dust: 0.68 },
      { grain: 9, lines: 820, tintR: 1.06, tintB: 0.8, contrast: 0.92, shade: 0.4 }
    ]
  }),
  sent: cue(17.6, [word(0.12, 'The first image/took a lifetime.'), word(11.1, 'By then we had sent/the next twenty.')],
    { probes: machines, from: { x: 0.24, y: 0.09 }, dim: 0.28 }),
  storm: cue(10.4, [word(4.6, 'You are the reply.', [0.235, -0.46])], {
    from: landing, to: { x: -0.045, y: 0.03, zoom: 1.46, lit: 169 },
    gain: 1.87, spin: [9, 0.4], shake: 0.14, ease: 0.68, dim: 0.32
  }),

  'splash-planet': cue(6, [{ ...word(0, 'S 4417 b', [0.06, -0.1]), big: 2, cased: true, haze: false }], {
    from: { x: -0.46, y: 0.11, zoom: 7.4, lit: 153 }, to: {}, gain: 2.12,
    globe: { eye: 30 }, camera: { lines: 520, blur: 2, halo: 0.42, grain: 9 }
  }),
  sun: cue(6, [], { from: { behind: 169.2, x: -0.41, y: 0.14, lit: 156, zoom: 1.44 }, shake: 0.05, gain: 0.52 }),
  eclipse: cue(12, [], { from: { behind: 169.2, x: -0.41, y: 0.14, lit: 156, zoom: 1.44 },
    to: { behind: 175.1 }, shake: 0.05, gain: 0.52, ease: 0.76 }),
  far: cue(17, [word(4.7, 'The ship has already/begun its turn.'), word(11.5, 'It will not see/us land.')], {
    from: { x: -0.44, y: 0.24, zoom: 0.245, lit: 132 }, to: {}, gain: 1.72,
    ship: { size: 2.33, from: [2.64, -0.19], to: [-1.15, -0.06], turn: [0.23, 2.77, -0.04], far: 126000, burn: true }
  }),
  cast: cue(33, [], { from: { x: -0.15, y: 0.33, zoom: 0.35, lit: 139 }, to: {}, gain: 1.72,
    ship: { size: 1.72, from: [1.9, -0.24], to: [-1.46, -0.24], turn: shipAngle, far: 86000, burn: true } }),
  star: cue(13, [], { speck: [[-0.76, 0.26], [0.64, -0.18]], from: { x: 0.035, y: 0.08, zoom: 5.65 },
    to: { zoom: 5.7 }, shake: 0.1, gain: 0.46 }),
  shade: cue(9.8, [], { from: { x: 0.22, y: -0.49, zoom: 0.8 }, to: { x: -0.24, y: -0.31 },
    day: [53, 58], ship: ship => ({ ...ship, by: [0.54, 1.52], shade: { at: [-0.08, -0.02], size: 0.39, soft: 0.006, dark: 0.8 } }) }),

  log: cue(5.2, [word(1, 'He tried a second lens.')], { how: 4 }),
  news: cue(4.7, [word(0.6, 'The second time/it made the local paper.')], { how: 5, pages: [5] }),
  field: cue(5.5, [word(1.6, 'No one heard it land.')], { how: 0, scope: 8 }),
  notice: cue(6.6, [word(1.3, 'Two hundred and/fifty-eight days.'), word(4.2, 'To the minute.')], { how: 4, exposures: [2.35, 4.25] }),
  print: cue(6.2, [word(1.7, 'On the next print/it had moved.')], { exposures: [1.6, 0.8, 1.2, 2.6], scope: 4 }),
  path: cue(5.8, [word(1.05, 'All that mass./Circling nothing.')], { how: 5, scope: 8 }),
  dome: cue(6.4, [], { film: 4.5 }),
  abroad: cue(8.8, [word(2, 'The dates agreed.')], { how: 0, exposures: [2.3, 1.6, 1.25, 0.85, 0.8, 2] }),
  rooms: cue(7.4, [word(0.6, 'The observers retired.'), word(4.7, 'Their clocks kept time.')], { how: 0, exposures: [2.8, 1.6, 3] }),
  chip: cue(6.5, [word(1.55, 'At transit we expected/a loss of light.')], {
    probes: run => run.map((p, i) => ({ ...p, from: { x: 0.19, y: 0.09, zoom: 0.84 },
      secs: [1.4, 1.2, 2.6, 1.3][i], lamp: [0.46, 0.46, 0.86, 0.46][i] })),
    camera: { lines: 400, blur: 1.35, grain: 5, halo: 0.12 }
  }),
  paper: cue(5.3, [word(1.7, 'We gained 4.1 percent.')], { how: 4, exposures: [3.55, 1.75] }),
  mag: cue(6.4, [word(1.3, 'No one claimed/the last entry.')], { how: 5, scope: 8 }),
  ones: cue(6.1, [word(0.5, 'The pauses in the light/spelled out a date.')], { how: 4, scope: 8 }),
  dates: cue(7.9, [word(0.2, 'We knew the first dates.'), word(4.3, 'The rest were ahead of us.')], { how: 5 }),
  bread: cue(5.9, [word(0.9, 'The price of bread./Eleven years in advance.')], { how: 4, scope: 8 }),
  seal: cue(7.3, [word(0.25, 'We chose a day at random.'), word(4, 'It was inside.')], { how: 5 }),
  sleep: cue(6, [word(1.5, 'Eight people described/the same room.')], { how: 0, scope: 8 }),
  white: cue(6.2, [word(2, 'One point on the disc.', right)], { from: { x: -0.32, y: 0.1, zoom: 1.25, lit: 223 },
    to: {}, heat: 1.2, gain: 0.35 }),
  early: cue(8, [word(0.35, 'This arrived in 2203.'), word(4.6, 'The ship was built/in 2443.')], {
    probes: ([p]) => [{ ...p, from: { ...p.from, x: 0.23, y: 0.12, zoom: 2.47 },
      ship: { ...p.ship, size: 0.81, soft: 0.009, from: [-0.12, 0.02], to: [-0.12, 0.02] } }]
  }),
  heat: cue(6.3, [word(1.65, 'Skin temperature.', right)], { from: { x: -0.27, y: 0.09, zoom: 1.92, lit: 213 },
    to: { zoom: 1.95 }, gain: 0.35, heat: 0.85 }),
  violet: cue(5.9, [word(1.3, 'The shutter stayed open.', right)], {
    from: { x: -0.52, y: 0.06, lit: 120, behind: 77, zoom: 3.92 }, to: { y: -0.25, zoom: 4.1 },
    ease: 2.3, camera: { lines: 440, blur: 1.9, lost: 0.035, grain: 9 }
  }),
  azure: cue(7.2, [word(2, 'The blue filter saw/straight through.', [0.17, 0.29])], {
    from: { x: -0.39, y: 0.18, lit: 145, zoom: 7.8 }, to: { x: -0.34, zoom: 8.22 },
    camera: { lines: 580, blur: 1.8, grain: 8, halo: 0.2 }, gain: 2.12
  }),
  symbol: cue(8, [word(0.8, 'We had drawn it/before.')], {
    pages: undefined, from: { x: -6, y: -6, zoom: 0.3 }, world: [14, 14], scope: 2,
    probes: [1934, 1952, 1953, 1961].map(year => ({ year, scope: 2, gain: 0.1, lamp: 0, from: {} }))
  }),
  voyage: cue(12.5, [word(0.5, 'We kept the lens fixed.'), word(8.3, 'One hundred and/nineteen years.')], {
    from: { x: 0.07, y: 0.13, lit: 154 }, gain: 3.12,
    slides: [0, 0, 0.04, 0.08, 0.14, 0.28, 0.43, 0.73, 1.34, 1.92, 2.2, 2.3].map(v => [2340, v])
  }),
  lines: cue(5.7, [word(0.7, 'Forty-one descents./One altitude.')], { how: 4 }),
  crew: cue(6.7, [word(1.75, 'Then six people/passed in range.')], {
    from: { x: 0.07, y: 0.13, lit: 154 }, gain: 3.12, slides: [[2340, 2.3], [2340, 2.2], [2340, 0.86], [2340, 0]]
  }),
  faces: cue(8.5, [word(0.15, 'North. South. East. West.'), word(5.1, 'Every lens looked/straight down.')], {
    from: { x: 0, y: 0, range: 16200 }, probes: run => run.map((p, i) => ({
      ...p, day: [64, i * 90 + 30], from: { lit: 188 + i * 90 } }))
  }),
  list: cue(4.6, [word(0.35, 'Six tickets home.')], { how: 5 }),
  cargo: cue(5.3, [word(0.9, 'On our copy/they gave the weights.')], { how: 5 }),
  home: cue(7.6, [word(2.3, 'That one is home.')], { mote: [-0.23, 0.15, 0.71], shake: 0.18,
    ship: ship => ({ ...ship, by: [1.22, -0.45], soft: 0.004 }) }),
  port: cue(6.9, [word(1.4, 'One breath./Every thirty seconds.')], { how: 4, scope: 7 }),
  rim: cue(9.3, [word(3.45, 'It stayed open.', [0.23, -0.25])], {
    from: { x: -0.19, y: 0.23, lit: 150, zoom: 1.46, behind: 173.83 },
    to: { behind: 174.78 }, storms: 0.62, gain: 0.5, shake: 0.19
  }),
  fall: cue(13, [], { from: { ...landing, zoom: 0.48, lit: 161 }, to: landing,
    gain: 1.87, spin: [9, 9, true], shake: 0.14, ease: 1.1, dim: 0.32 })
};

export function direct(source, id) {
  const { lines, camera, plates, exposures, ...changes } = treatments[id];
  const cut = structuredClone(source);
  for (const [key, value] of Object.entries(changes)) {
    if (key === 'from') Object.assign(cut.from, value);
    else cut[key] = typeof value === 'function' ? value(cut[key]) : structuredClone(value);
  }
  cut.id = `${id}:astra`;
  if (exposures) cut.probes = exposures.map((secs, i) => ({
    secs, from: {}, scope: cut.scope, year: cut.years?.[i] ?? cut.year, gain: cut.gain
  }));
  return { cut, lines: structuredClone(lines), in: 0, out: cut.secs, haze: true, camera, plates, exposures };
}
