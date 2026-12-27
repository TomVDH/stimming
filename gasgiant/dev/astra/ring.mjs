import {remaster, remasterProof} from './remaster.mjs';

// The scanner travels only part of its rail, then rests on a detail.
// Native framing, start, end, fraction of the shot at rest.
const records = {
  log:    [5,.09,.69,.32],   // circled reading
  news:   [4,.08,.46,.28],   // retain the masthead above the story
  field:  [0,1,0,.36],
  notice: [4,.28,.98,.24],
  path:   [4,.09,.99,.34],   // stop on the empty focus
  abroad: [4,.58,.69,.42],
  rooms:  [4,.68,.18,.18],
  paper:  [0,0,1,.28],
  mag:    [5,.15,.79,.29],
  ones:   [4,.88,1,.46],
  dates:  [5,.19,.85,.31],
  bread:  [4,.13,.96,.33],
  seal:   [4,.1,.81,.36],
  sleep:  [5,.05,.95,.28],
  symbol: [4,.87,.87,1],
  lines:  [4,.29,1,.43],
  list:   [5,.17,.8,.37],
  cargo:  [5,.17,.8,.37],
  port:   [4,.85,.12,.23]
};

// An operator reacts to the crossing once. Times are shares of the take,
// offsets are half frames. The camera holds the correction after it settles.
const corrections = {
  far:   [.32,.39,.064,-.03,.89],
  cast:  [.23,.31,-.064,.05,1],
  shade: [.50,.62,-.072,.035,1],
  home:  [.38,.48,.046,-.025,1],
  near:  [.37,.435,-.073,.048,.934],
  rim:   [.59,.68,.034,-.016,1]
};

function settle(k) {
  const t = Math.min(1,Math.max(0,k));
  return t*t*(3-2*t);
}

export function register(take, t) {
  const {cut, correction} = take;
  const [a,b,x,y,z] = correction;
  const u = (t/cut.secs-a)/(b-a);
  const k = 1.11*settle(u) - .11*settle((u-1)/1.25);
  const scale = 1+(z-1)*k;
  const move = p => ({
    ...p,
    ...(p.x != null && {x:p.x+x*k}),
    ...(p.y != null && {y:p.y+y*k}),
    ...(p.zoom != null && {zoom:p.zoom*scale})
  });
  const frame = {...cut,from:move(cut.from),to:move(cut.to)};
  // The foreground model has its own lens. Keep both lenses in step.
  const {ship,mote} = cut;
  const offset = ([a,b]) => [a+x*k,b+y*k];
  if (ship) {
    const zoom = p => p.map(v => v*scale);
    frame.ship = {...ship,size:ship.size*scale,from:zoom(ship.from),to:zoom(ship.to)};
    if (ship.by) frame.ship.by = offset(ship.by);
    if (ship.shade) frame.ship.shade = {...ship.shade,at:offset(ship.shade.at)};
  }
  if (mote) frame.mote = [...offset(mote),mote[2]];
  return frame;
}

// Run the original projector and its own glass, ink, grain and optics.
export function exposeRecord(take, photo, still) {
  const {page} = photo;
  if (page && take.rail && page.how === take.rail[0]) {
    const [,start,end,hold] = take.rail;
    const k = still || hold === 1 ? 1 : settle(page.k/(1-hold));
    page.k = start + (end-start)*k;
  }
  if (take.plates) {
    const i = photo.n;
    photo.n = take.plates[i];
    photo.glow = photo.n === take.bright ? take.light : 0;
  }
}

// AC's last sliver, the six trajectories, and the open eye share a mark.
const mark = {x:-.22,y:.16};
const join = {...mark,zoom:1.14,lit:200};

export function ring(source,id) {
  const take = remaster(source,id);
  const {cut} = take;
  delete take.opening;
  take.livePlanet = true;
  if (id !== 'splash-planet') cut.id = `ring:${id}`;
  if (records[id]) {
    take.rail = records[id];
    cut.how = take.rail[0];
  }
  if (corrections[id]) take.correction = corrections[id];
  const aim = (x,y,zoom,lit) => Object.assign(cut.from,{x,y,zoom,lit});
  switch (id) {
    case 'splash-planet':
      aim(-.45,.25,7.85,152);
      break;
    case 'sun':
    case 'eclipse':
      aim(-.38,.2,1.48,161);
      cut.shake = .24;
      if (id === 'eclipse') {
        cut.from.behind = 170.9;
        cut.to.behind = 175.24;
        cut.ease = 1.14;
      }
      break;
    case 'far':
      aim(-.41,.28,.33,157);
      cut.shake = .66;
      Object.assign(cut.ship,{size:1.96,from:[2.1,-.18],to:[-.55,-.13]});
      break;
    case 'cast':
      aim(.16,.26,.29,157);
      cut.shake = .38;
      Object.assign(cut.ship,{size:2.3,from:[.95,-.34],to:[-1.31,-.27]});
      break;
    case 'star':
      aim(.32,.04,3.25,94);
      cut.to = {zoom:3.32};
      cut.speck = [[-.79,.13],[.51,-.19]];
      break;
    case 'shade':
      aim(.57,-.26,1.23,206);
      cut.to = {x:.15,y:-.08};
      cut.ship.by = [.37,1.29];
      cut.ship.shade.at = [-.37,-.29];
      break;
    case 'survey':
    case 'print':
    case 'chip': {
      // Blink the same two prints against each other, in registration.
      const [plates,beats,bright,light] = {
        survey:[[0,1,2,3,4,5],[1.8,1.05,.94,3.78,1.08,1.95],3,1],
        print:[[0,1,2,1,2,3],[1.08,1.1,1.26,.66,1.08,1.02],2,.92],
        chip:[[0,1,2,3],[1.46,1.12,2.17,1.75],2,.52]
      }[id];
      Object.assign(take,{plates,bright,light});
      cut.photo.shift = plates.map(n => cut.photo.shift[n]);
      cut.probes = beats.map(secs => ({secs,from:{},year:cut.year,scope:cut.scope}));
      break;
    }
    case 'dome':
      // Start on frame zero so the first draw can expose the film before
      // the first seek. Spend more of the shot in the falling light.
      cut.film = 4.22;
      cut.ease = .78;
      break;
    case 'paper':
      // Read the two scientific figures back to back, then return to the rise.
      cut.pages = [3,4,3];
      cut.years = [1996,1996,1996];
      break;
    case 'ones':
      // Match the untouched fanfold to the same sheet with Hale's pencil.
      cut.pages = [21,7];
      cut.years = [2031,2031];
      cut.ease = .65;
      take.lines[0].from = 2.1;
      break;
    case 'dot':
      aim(.39,-.21,1.34,90);
      // Keep the companion still while the stellar light falls away.
      cut.probes = [1,.32,.035,.001].map((lamp,n) => ({
        lamp,from:{},scope:cut.scope,year:cut.year,secs:[3.05,.32,.31,4.72][n]
      }));
      break;
    case 'white':
      aim(-.32,.14,.97,181);
      cut.to = {zoom:.98};
      break;
    case 'heat':
      aim(-.27,.12,1.72,181);
      cut.to = {x:-.19,zoom:1.84};
      break;
    case 'sent':
      // Hold on the damaged transmission. The next records come in bursts.
      for (const p of cut.probes) {
        p.secs = p.ship ? 1.92 : Math.max(.4,p.secs*(p.year < 2150 ? .88 : 1.08));
        if (!p.ship && p.from.zoom && !p.flash) p.from.zoom *= p.year < 2150 ? 1.18 : .93;
      }
      break;
    case 'early': {
      const p = cut.probes[0];
      Object.assign(p.from,{x:.26,y:.28,zoom:3.82});
      p.drag = [.028,.007,.67];
      p.ship.size = .88;
      p.ship.from = p.ship.to = [-.12,-.22];
      break;
    }
    case 'violet':
      aim(-.36,.07,3.16,143);
      cut.to = {x:-.31,y:.12,zoom:3.39};
      break;
    case 'azure':
      aim(-.31,.12,7.36,152);
      cut.to = {x:-.4,y:.21,zoom:8.02};
      break;
    case 'symbol':
      cut.pages = [0,6,3,7];
      cut.years = [1957,1986,1996,2031];
      break;
    case 'voyage':
    case 'crew':
      aim(mark.x,mark.y,1,200);
      cut.slides = cut.slides.map(([,shut],i) => [id === 'crew' ? 1460-i*75 : 1540-i*19,shut]);
      break;
    case 'faces':
      aim(mark.x,mark.y,1.29,200);
      for (const p of cut.probes) p.from.range = 13700;
      break;
    case 'home':
      cut.mote = [-.18,.28,.55];
      cut.ship.by = [.91,-.16];
      cut.ship.to[0] -= .21;
      break;
    case 'near':
      aim(.29,.075,3.53,156);
      cut.shake = .76;
      cut.to = {x:.24,y:.12,zoom:3.61};
      cut.ship.from[0] -= .48;
      cut.ship.to[0] += .29;
      cut.ship.soft = .009;
      break;
    case 'rim':
      aim(mark.x-.034,mark.y+.016,1.28,161);
      cut.shake = .42;
      cut.from.behind = 173.49;
      cut.to = {behind:174.89};
      break;
    case 'fall':
      aim(mark.x,mark.y,.88,195);
      cut.to = {...join};
      cut.ease = 1.28;
      cut.spin = [6,6,true];
      break;
    case 'storm':
      Object.assign(cut.from,join);
      cut.to = {zoom:1.35,lit:203};
      cut.spin = [6,.15];
      cut.shuts = [3.2,8.35];
      break;
  }
  return take;
}

export function ringProof(id) {
  return ({cast:.49,far:.54,survey:.30,print:.46,chip:.55,dome:.28,near:.49,fall:.39,
    voyage:.20,crew:.92,storm:.27,ones:.78,dates:.68,paper:.24,early:.61,
    symbol:.38,seal:.84,sent:.83,dot:.88})[id] ?? remasterProof(id);
}
