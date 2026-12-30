import {direct, proofTime} from './cuts.mjs';
import {original} from './reel.mjs';

// Work from the camera negative, before either editor's trims.
const framing = {
  log: 4, news: 0, field: 0, notice: 4, path: 0, abroad: 0,
  rooms: 0, paper: 0, mag: 4, ones: 4, dates: 5, bread: 0,
  seal: 4, sleep: 0, symbol: 0, lines: 4, list: 5, cargo: 5, port: 0
};

// Leave time to read the observation before the inference.
const copy = {
  survey: [[0,'Six observatories.'], [3.05,'On 21 July/one star brightened.']],
  print: [[1,'Only one star moved.']],
  chip: [[0,'The star should have dimmed.']],
  paper: [[.4,'It gave us 4.1% more light.']],
  mag: [[.6,'They crossed them off/one by one.']],
  dot: [[.2,'We covered the star.'], [4.65,'The other light kept time.']],
  ones: [[.2,'19 October 1987.']],
  dates: [[.1,'We knew the first dates.'], [3.65,'The rest were ahead of us.']],
  seal: [[0,'We sealed it in 1979.'], [3.3,'Inside was the date/we opened it.']],
  sent: [[.3,'The first picture/took 139 years.'], [10.4,'Others were on the way.']],
  symbol: [[.6,'We went back/to the first measurements.']],
  voyage: [[.1,'We kept the lens on it.'], [7.4,'For 119 years.']],
  crew: [[.3,'Then a ship came by/with six people aboard.']],
  list: [[.1,'We told them they were/going home.']],
  cargo: [[.3,'Same berth numbers./No names.']],
  rim: [[1.9,'It was still open.']],
  storm: []
};

// The eye and the sun occupy the same place across AC, AP and Y.
const join = {x:-.26, y:.12, zoom:1.04, lit:198.2};
const opening = 1.68;

export function remaster(source, id) {
  const take = original(source, {}, '', id === 'chip' ? 'chip@now' : id);
  const {cut} = take;
  const script = direct(id);
  cut.secs = take.out = script.cut.secs;
  const marks = copy[id]?.map(([from, text]) => ({from, lines:text.split('/')}));
  if (id !== 'splash-planet') {
    cut.id = `remaster:${id}`;
    take.lines = (marks ?? script.lines).map((line,i) => {
      const place = take.lines[i] ?? take.lines[0];
      return {...line, at:[...(place?.at ?? line.at ?? [-.62,-.42])], slim:[...(place?.slim ?? [-.8,-.5])]};
    });
  }
  if (cut.pages) cut.how = framing[id];
  switch (id) {
    case 'splash-planet':
    case 'azure':
      Object.assign(cut.from, {x:-.35, y:.16, zoom:6.85});
      if (id === 'azure') cut.to = {zoom:7.44};
      break;
    case 'sun':
    case 'eclipse':
      Object.assign(cut.from, {x:-.26, y:.12, zoom:1.17});
      break;
    case 'far':
    case 'cast':
      // Hold the lens fixed while the hull crosses the planet.
      cut.to = {};
      cut.ship.from = [2.04,-.17];
      cut.ship.to = [id === 'far' ? -.42 : -1.18,-.17];
      break;
    case 'shade':
      cut.to = {x:.06, y:-.14};
      cut.ship.shade.size = .32;
      break;
    case 'star':
      cut.to = {zoom:2.52};
      cut.speck = [[-.62,.27],[.57,.08]];
      break;
    case 'survey':
    case 'print':
    case 'chip': {
      // Hold the bright exposure longer. Each plate keeps its own emulsion.
      const beats = {survey:[1.3,1.25,1.3,3.55,1.4,1.8], print:[1.25,1.15,2.4,1.4], chip:[1.4,1.35,2.25,1.5]};
      cut.probes = beats[id].map(secs => ({secs, from:{}, year:cut.year, scope:cut.scope}));
      break;
    }
    case 'dot':
      // The occulted exposure keeps the companion on the same pixels.
      cut.to = {};
      cut.probes = [1,.085,.001].map((lamp,i) =>
        ({lamp, from:{}, scope:cut.scope, year:cut.year, secs:[3.6,.42,4.38][i]}));
      break;
    case 'sent':
      for (const p of cut.probes) {
        if (p.drag || p.flash) p.secs *= 1.36;
      }
      cut.probes.at(-1).secs = 1.32;
      break;
    case 'early':
      cut.probes[0].ship.soft *= .84;
      break;
    case 'white':
    case 'heat':
      cut.from.zoom *= 1.18;
      cut.to.zoom *= 1.18;
      break;
    case 'violet':
      cut.from.zoom = 2.72;
      cut.to = {zoom:2.94, y:.14};
      break;
    case 'symbol':
      // The four illustration slots are empty. Revisit the actual records.
      cut.pages = [0,1,6,3];
      cut.years = [1957,1979,1986,1996];
      break;
    case 'voyage':
    case 'crew':
      // Match the first and last clear views through the blue filter.
      cut.slides = cut.slides.map(([,shut]) => [1490,shut]);
      Object.assign(cut.from, {x:join.x,y:join.y});
      break;
    case 'faces':
      Object.assign(cut.from, {x:join.x,y:join.y,zoom:1.14});
      break;
    case 'home':
      cut.ship.to[0] += .07;
      break;
    case 'near':
      cut.shake = .36;
      cut.ship.soft = .008;
      cut.to.zoom = 3.15;
      break;
    case 'rim':
      Object.assign(cut.from, {x:join.x,y:join.y});
      cut.shake = .21;
      break;
    case 'fall':
    case 'storm':
      cut.shake = 0;
      cut.grey = .28;
      cut.gain = 1.94;
      if (id === 'fall') {
        cut.spin = [9,9,true];
        cut.from.zoom = .78;
        cut.to = {...join};
      } else {
        Object.assign(cut.from, join);
        cut.spin = [9,.25];
        cut.to = {zoom:1.42,lit:200.6};
        cut.shuts = [3.65,8.65];
      }
      break;
  }
  if (['voyage','crew','faces','fall','storm'].includes(id)) take.opening = opening;
  return take;
}

// The map measures eye radius in units of 1 - shut.
// Leave the surrounding arms intact when the eye closes.
export function aperture(shut, radius) {
  return shut >= 1 ? shut : 1 - radius * (1 - shut);
}

export function remasterProof(id) {
  return ({storm:.29, voyage:.21, crew:.91, dot:.35, chip:.57, survey:.65,
    ones:.93, paper:.43, dates:.37, symbol:.66, sent:.72, near:.53, dome:.38})[id] ?? proofTime(id);
}
