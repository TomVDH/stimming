// S 4417 b: the planet, decks, rings and light.
// Units are km, seconds and bar. Altitude counts from the 1 bar level.
// The local frame: y up, x east, -z north. The planet's centre lies at (0, -R, 0).

export const R = 70000;
// The dive's latitude: 35 degrees south. The rings arch over the northern sky.
const LAT = -35 * Math.PI / 180;
export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export interface Layer { id: string; kind: string; top: number; bot: number; bolts?: number }
export type StormLayer = Layer & { bolts: number };

export const AXIS: Vec3 = [0, Math.sin(LAT), -Math.cos(LAT)];

const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return a.map(x => x / l) as Vec3; };
// At 61.4 degrees the outer A ring shades the far side of the storm.
// Its long light throws the heads' shadows across the deck.
// It stands 17 degrees over the ring plane, so the rings still show their unlit face.
export const SUN_AZ = 61.4, SUN_EL = 10;
/** The sun's direction from its azimuth and elevation in degrees. */
export const sunDir = (az: number, el: number) => {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return norm([Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]);
};
export const SUN = sunDir(SUN_AZ, SUN_EL);

// The descent column, km. The hull fails at about 1,000 bar, 640 km down.
export const ALT_TOP = 260, ALT_DEEP = -640;
// The pressure at an altitude, for the docs and the sound.
// Under the 1 bar level the gas warms on an adiabat: 22 bar at -150 km, 1,000 bar at -640 km.
export const bar = (h: number) => h > 0 ? Math.exp(-h / 27) : Math.pow(1 - h / 105.6, 3.5);

// Ambient gas in kelvin, independent of entry heating on the shield.
// A cold tropopause near 0.1 bar separates the warmer upper air from the
// convective column. Below one bar, T = 165 K * P^(2/7), using bar() above.
export function gasKelvin(h: number) {
  if (h <= 0) return 165 * (1 - h / 105.6);
  if (h < 60) return 110 + 55 * (1 - h / 60) ** 2;
  const t = Math.min(1, (h - 60) / 200);
  return 110 + 65 * t * t * (3 - 2 * t);
}

export const ALARM_SECONDS = 4.45, GLITCH_SECONDS = 0.85;
export const DISPLAY_SHORT = ALARM_SECONDS + 2 + GLITCH_SECONDS;
export function meterState(h: number, elapsed: number, previous: number) {
  if (bar(h) < 145) return 0;
  if (gasKelvin(h) < 745) return 1;
  if (h > -409) return 2;
  // A jump past the throat arrives at a dead panel. A live fault runs on time.
  if (previous >= 4 || (previous < 3 && h <= -450)) return 4;
  return 3 + Math.min(1, Math.max(0, 1 + (elapsed - DISPLAY_SHORT)/GLITCH_SECONDS));
}

// The layers, top down, km over the 1 bar level.
export const BROWN_TOP = -58, BROWN_BASE = BROWN_TOP - 10;
export const WATER_TOP = BROWN_BASE - 12, WATER_BASE = WATER_TOP - 32;
export const PIT_TOP = -262, PIT_BASE = -470;
// Foot positions in the cyclone's frame, with the upper void's shape index.
export const PIT_FUNNELS: Vec3[] = [
  [-686, -125, 0], [538, -363, 1],
  [-554, -820, 2], [-1510, -1230, 1], [680, -1550, 2],
  [-342, -2230, 1], [-1870, -2680, 0], [252, -3220, 2], [1730, -2110, 1],
];
const PIT_PULL = -306;
function ramp(h: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (start - h) / (start - end)));
  return x * x * (3 - 2 * x);
}
const wallRide = (h: number) => ramp(h, -323, -351) * ramp(h, -431, -401);
// Slush leaves fewer drops than the water deck.
export function paneRain(h: number) {
  const brown = 0.52 * ramp(h, BROWN_TOP, BROWN_TOP - 4) * ramp(h, WATER_TOP, BROWN_BASE);
  const water = ramp(h, BROWN_BASE, WATER_TOP - 3) * ramp(h, WATER_BASE, WATER_BASE + 9);
  return brown + water;
}
// The liner heats more slowly than the exposed glass.
export function furnaceLoad(paneK: number, linerK: number, pressure: number) {
  const glass = ramp(paneK, 925, 1145);
  const seal = ramp(linerK, 890, 1105);
  // Flex starts in Last. The final three joints give way in steps.
  const pinch = 0.26 * ramp(pressure, 394, 739) + 0.07 * ramp(pressure, 545, 561)
    + 0.1 * ramp(pressure, 663, 666) + (pressure >= 770 ? 0.22 : 0)
    + (pressure >= 870 ? 0.24 : 0) + (pressure >= 917 ? 0.11 : 0);
  return { glass, seal, pinch };
}
// The frame bows and springs back. Its folds stay at the deepest pressure reached.
export function frameBend(pressure: number, peak: number) {
  return {
    bow: 0.72 * ramp(pressure, 394, 700) + 0.28 * ramp(pressure, 663, 768),
    rail: peak >= 770 ? 1 : 0, cheek: peak >= 870 ? 1 : 0, slip: peak >= 917 ? 1 : 0,
  };
}
// The top rail folds first. All four walls meet before the cut to orbit.
export function crushView(phase: number) {
  return {
    fold: 0.32*ramp(phase, 0.003, 0.018) + 0.68*ramp(phase, 0.021, 0.047),
    black: ramp(phase, 0.032, 0.049) * ramp(phase, 1, 0.49),
    silent: phase >= 0.049,
    orbit: phase >= 0.32,
  };
}
// Depth fixes the track, including on a reverse glide or reload.
export function cycloneTrack(h: number, soft = false) {
  const approach = ramp(h, PIT_TOP, -332);
  const pull = ramp(h, PIT_PULL, -365);
  const radius = 670 - 180 * approach - 230 * pull - 220 * ramp(h, -317, -451) - 13 * wallRide(h);
  // A crosswind carries the hull sideways before the bow turns.
  const heading = 0.03 - 0.67 * pull - 1.32 * ramp(h, -334, PIT_BASE);
  const slip = ramp(h, -268, -320) * ramp(h, -378, -320);
  const bearing = soft ? heading : heading - 0.048 * slip;
  const centre: Vec2 = [radius * Math.sin(bearing), -radius * Math.cos(bearing)];
  const drift = ramp(h, PIT_PULL, -374) * ramp(h, -447, -389);
  return { centre, bearing, heading, drift };
}
// Each front crosses the incoming spiral at a slope. The march and hull
// use the same plane in storm space. The noise only frays its edges.
export const PIT_BANDS = [
  [-282, 13, 0.37, -0.36], [-307, 19, -0.24, 0.53], [-334, 23, 0.28, 0.84],
].map(([alt, width, slope, down]) => {
  const { centre } = cycloneTrack(alt);
  const intercept = Math.hypot(...centre) - slope*centre[0];
  return { alt, width, slope, down, intercept };
});
export function cycloneFlow(h: number, soft = false) {
  let mist = 0, sink = 0;
  if (h < PIT_TOP && h > -356) {
    const { centre } = cycloneTrack(h, soft);
    const r = Math.hypot(...centre);
    for (const b of PIT_BANDS) {
      const x = (b.intercept - r + b.slope*centre[0] + 0.72*(b.alt-h)) / b.width;
      if (Math.abs(x) >= 1) continue;
      mist = ramp(Math.abs(x), 1, 0);
      sink = b.down * mist;
    }
  }
  return { mist, sink };
}
// Char stays on the cold pane until the first dense cloud scours it away.
export function entryChar(previous: number, h: number, heat: number, dt: number) {
  if (h >= ALT_TOP || h <= 0) return 0;
  return Math.min(1, previous + heat*dt*0.19, ramp(h, 0, 23));
}

// Kilometres in the storm frame. The cyclone axis is the horizontal origin.
export const LOSSES = [98, -43, -351];
export const ARRIVALS = [260, 247, 229];
export const SHEDDING = [-345, -348];
export const WAKE_SECTIONS = 6, WAKE_GROUPS = 6;
export const WAKE_STEPS = WAKE_GROUPS*WAKE_SECTIONS;
export function stormPosition(h: number, soft = false): Vec3 {
  const [x,z] = cycloneTrack(h,soft).centre;
  return [-x,h,-z];
}
// Depth, east, below, north. Stay on the far side of the gallery until
// the probe turns down the aisle into Indigo's narrow central downdraft.
const BLUE_ROUTE = [
  [30, 9, 6, 41], [48, 15, 8, 69], [90, 24, 11, 104],
  [160, 54, 14, 119], [177, 47, 13, 122], [193, 29, 11, 125],
  [201, 19, 10, 110], [218, 6, 6, 32], [226, 3, 5, 13],
  [237, 0, 7, 10], [246, -1, 10, 14], [258, -6, 13, 32],
  [277, -13, 14, 69], [305, -9, 11, 52], [330, -6, 10, 41],
];
// Monotone cubic tangents keep the turnaround inside the opening.
const BLUE_SLOPES = BLUE_ROUTE.map((p,i,route) => p.map((v,c) => {
  if (!i || i===route.length-1) return 0;
  const a = route[i-1], b = route[i+1];
  const left = (v-a[c])/(p[0]-a[0]), right = (b[c]-v)/(b[0]-p[0]);
  return left*right<=0 ? 0 : 2*left*right/(left+right);
}));
function blueRoute(depth: number): Vec3 {
  let j = 0;
  while (j<BLUE_ROUTE.length-2 && BLUE_ROUTE[j+1][0]<depth) j++;
  const a = BLUE_ROUTE[j], b = BLUE_ROUTE[j+1], span = b[0]-a[0];
  const t = Math.min(1,Math.max(0,(depth-a[0])/span));
  const blend = t*t*(3-2*t);
  return [1,2,3].map(c => a[c]+(b[c]-a[c])*blend
    +span*t*(1-t)*((1-t)*BLUE_SLOPES[j][c]-t*BLUE_SLOPES[j+1][c])) as Vec3;
}

export function companion(i: number, h: number, soft = false, funnel: Vec2 = [11.58,-40.37]): Vec3 {
  // Once the shield fails, only the observer continues down the course.
  const at = Math.max(h,LOSSES[i]);
  const [x,y,z] = stormPosition(at,soft);
  // Enter through the top of the port in succession. The separation is
  // independent of shield failure. No last-second rush toward the eye.
  // Continue above the port so the incoming streak has a real history.
  const fall = ramp(at,ARRIVALS[i],ARRIVALS[i]-32);
  if (i===0) return [x+3.4+0.013*(at-98),y+17-24*fall,z-23];
  if (i===1) {
    const cross = ramp(at,130,-34);
    return [x+12-17*cross-0.017*(at-130)*ramp(at,30,100),y+21-23*fall-6*cross,z-27-3*cross];
  }
  const approach = ramp(at,32,-21);
  const wrap = 2.61*ramp(at,-17,-41);
  const east = funnel[0]+6.8-9.4*Math.sin(wrap);
  const north = -funnel[1]-9.4*Math.cos(wrap);
  const hookX = -5.6+(east+5.6)*approach;
  const hookZ = 34+(north-34)*approach;
  const below = 9.2-28*(1-fall)-6.4*ramp(at,174,40)+3.83*approach;
  if (at>=-30) return [x+hookX,y-below,z-hookZ];
  // Leave the rope along its far tangent, away from the window.
  const [gx,gy,gz] = blueRoute(-at);
  const away = ramp(at,-30,-46);
  const turn = ramp(at,-292,-328);
  const heading = cycloneTrack(at,soft).heading+0.08;
  const dx = hookX+(gx-hookX)*away, dz = hookZ+(gz-hookZ)*away;
  return [x+dx*(1-turn)+42*Math.sin(heading)*turn,
    y-(below+(gy-below)*away)*(1-turn)-11*turn,
    z-dz*(1-turn)-42*Math.cos(heading)*turn];
}

// Reconstruct earlier release points on the same flight path. Each parcel
// samples the wind where it left the shield, including the sloping pit fronts.
export function wakePoint(i: number, h: number, back: number, age: number, soft: boolean, funnel?: Vec2) {
  const [x,y,z] = companion(i,Math.max(h,LOSSES[i])+back,soft,funnel);
  const front = cycloneFlow(y,soft);
  const wind = deckWind(y,5);
  const pit = ramp(y,-240,-270);
  const shear = wind.level+front.mist;
  const drift = soft ? 0 : back/(6.2-3.6*ramp(y,40,-100)) + Math.max(age,0);
  const east = 0.054*Math.sin(y*0.083)*ramp(y,55,-15)+0.19*wind.level-pit*(0.82+0.73*front.mist);
  return { position: [x+drift*east,y-drift*front.sink,z-drift*(0.06+pit*0.46)] as Vec3, shear };
}

// Space samples by distance flown. A bend at the head must not retract
// the old wake. Walk the route backwards in half-kilometre depth steps.
export function writeWake(out: Float32Array, bounds: Float32Array, i: number, h: number, eye: Vec3, age: number, soft: boolean, funnel: Vec2) {
  const span = 26+32*ramp(h,220,0)+48*ramp(h,0,-140)+94*ramp(h,-150,-310);
  let last = companion(i,h,soft,funnel);
  const start = last.map((v,c)=>v-eye[c]);
  // Keep more samples in the newest part of the wake.
  const distance = (f: number) => span*f*(0.3+0.7*f);
  let travelled = 0, j = 0;
  for (let back=0.5; j<WAKE_STEPS; back+=0.5) {
    const next = companion(i,h+back,soft,funnel);
    const length = Math.hypot(next[0]-last[0],next[1]-last[1],next[2]-last[2]);
    while (j<WAKE_STEPS && distance((j+1)/WAKE_STEPS)<=travelled+length) {
      const fraction = (distance((j+1)/WAKE_STEPS)-travelled)/length;
      const {position,shear} = wakePoint(i,h,back-0.5+0.5*fraction,age,soft,funnel);
      const k = 4*(i*WAKE_STEPS+j);
      for (let c=0;c<3;c++) out[k+c] = position[c]-eye[c];
      out[k+3] = shear;
      j++;
    }
    travelled += length;
    last = next;
  }
  // Enclose each group in a sphere once, rather than searching the whole
  // path at every pixel. Include the leading joint and the dispersed edges.
  for (let g=0;g<WAKE_GROUPS;g++) {
    const index = i*WAKE_GROUPS+g;
    const first = index*WAKE_SECTIONS*4;
    let radius2 = 0;
    for (let c=0;c<3;c++) {
      let lo = g ? out[first-4+c] : start[c], hi = lo;
      for (let k=0;k<WAKE_SECTIONS;k++) {
        const value = out[first+k*4+c];
        lo = Math.min(lo,value); hi = Math.max(hi,value);
      }
      bounds[index*4+c] = (lo+hi)*0.5;
      radius2 += (hi-lo)**2*0.25;
    }
    bounds[index*4+3] = Math.sqrt(radius2)+1.3+3.2*(g+1)/WAKE_GROUPS;
  }
}
export function diveSpeed(h: number, free: number, soft = false) {
  if (h > 70) return free * (1 - 0.23*ramp(h,225,187)*ramp(h,70,108));
  if (h >= PIT_TOP + 8 || h <= PIT_BASE - 6) return free;
  const pit = ramp(h, PIT_TOP + 8, PIT_TOP) * ramp(h, PIT_BASE - 6, PIT_BASE - 1);
  // Coast on the wall, then pick up speed as the throat opens.
  const glide = 3 - 0.55 * wallRide(h) + 1.35 * ramp(h, -403, -435);
  return free + pit * (glide - free + (soft ? 0 : cycloneFlow(h).sink));
}

export function levelHull() {
  return { bank: 0, rollRate: 0, pitch: 0, pitchRate: 0, yaw: 0 };
}
// Angular drag lets the hull overshoot a gust, then right itself on release.
export function stepHull(hull: ReturnType<typeof levelHull>, h: number, v: number, dt: number, soft: boolean) {
  if (soft || h >= PIT_TOP + 24 || h <= PIT_BASE - 24) {
    if (hull.bank || hull.pitch || hull.rollRate || hull.pitchRate || hull.yaw) Object.assign(hull, levelHull());
    return;
  }
  const { mist, sink } = cycloneFlow(h);
  const travel = Math.max(-1, Math.min(1, v/2.4));
  // Lean into the long turn. Each crossing adds drag in the same direction.
  const turn = ramp(h, -274, -338) * ramp(h, -432, -357);
  const bank = travel * (4.8*turn + 1.9*mist);
  const pitch = -2.2*sink*travel;
  hull.rollRate += dt * (5*(bank - hull.bank) - 4.2*hull.rollRate);
  hull.bank += dt * hull.rollRate;
  hull.yaw += (-0.55*hull.bank - hull.yaw) * (1 - Math.exp(-dt/0.48));
  hull.pitchRate += dt * (7*(pitch - hull.pitch) - 4.8*hull.pitchRate);
  hull.pitch += dt * hull.pitchRate;
}
// kind: lid (thin haze over the tops), deck (heaped cloud), void (towers), sheets (thin layers), haze (gauze), dark (clear gas).
// bolts: lightning starts in it. The march in clouds.js holds the same bounds.
export const LAYERS: Layer[] = [
  { id: 'haze lid', kind: 'lid', top: 40, bot: 22 },
  { id: 'ammonia', kind: 'deck', top: 22, bot: 0 },
  { id: 'upper void', kind: 'void', top: 0, bot: BROWN_TOP },
  { id: 'brown', kind: 'deck', top: BROWN_TOP, bot: BROWN_BASE },
  { id: 'mushball fall', kind: 'void', top: BROWN_BASE, bot: WATER_TOP },
  { id: 'water', kind: 'deck', top: WATER_TOP, bot: WATER_BASE, bolts: 1 },
  { id: 'shelves', kind: 'sheets', top: WATER_BASE, bot: -140 },
  { id: 'veil', kind: 'haze', top: -140, bot: -158 },
  { id: 'nave', kind: 'void', top: -158, bot: -230 },
  { id: 'indigo', kind: 'deck', top: -230, bot: PIT_TOP, bolts: 1 },
  { id: 'ultra-cyclone', kind: 'void', top: PIT_TOP, bot: PIT_BASE, bolts: 0.43 },
  { id: 'last', kind: 'deck', top: PIT_BASE, bot: -500, bolts: 0.3 },
  { id: 'abyss', kind: 'dark', top: -500, bot: -540 },
  { id: 'furnace', kind: 'void', top: -540, bot: ALT_DEEP },
];
/** The layer that holds altitude h. */
export const layerAt = (h: number) => LAYERS.find(l => h > l.bot) || LAYERS[LAYERS.length - 1];

// Log pressure keeps the first decks audible before crush depth.
export const pressureLoad = (h: number) => Math.min(1, Math.log1p(bar(h)) / Math.log1p(bar(ALT_DEEP)));
export function cavityRattle(h: number, load: number, time: number) {
  const layer = layerAt(h);
  if (layer.kind !== 'void' && layer.kind !== 'dark') return 0;
  const gap = Math.min(1, Math.max(0, Math.min(layer.top - h, h - layer.bot) / 4));
  const pulse = 0.5 + 0.29 * Math.sin(1.71*time) + 0.21 * Math.sin(3.87*time+0.6);
  return gap * (1 - load) ** 2 * (0.06 + 0.15 * pressureLoad(h)) * (0.45 + pulse * pulse);
}

// Positive distances put the capsule inside a dense deck.
const decks = LAYERS.filter(layer => layer.kind === 'deck');
export function deckWind(h: number, speed: number) {
  let edge = -Infinity;
  for (const { top, bot } of decks) edge = Math.max(edge, Math.min(top - h, h - bot));
  const x = Math.max(0, Math.min(1, (edge + 3) / 7));
  const open = x * x * (3 - 2 * x);
  const swell = Math.exp(-(((edge - 0.6) / 4.3) ** 2));
  return { open, level: Math.min(1, Math.abs(speed) / 2.4) * (0.84 * swell + 0.16 * open) };
}

// Estimate load along the descent column without a GPU readback.
export function airLoad(h: number, velocity: number) {
  if (!velocity || h >= 245) return 0;
  const speed = Math.abs(velocity);
  const ramp = (x: number) => Math.max(0, Math.min(1, x));
  const peak = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));
  const gust = 0.78 + 0.14 * Math.sin(h * 2.1) + 0.08 * Math.sin(h * 5.3);
  const entry = ramp((245 - h) / 135) * Math.min(1, speed / 9);
  let load = entry * (0.24 + 0.24 * ramp((h - 30) / 60)) * gust;
  // Dense decks slow the probe but transmit more turbulence.
  const motion = Math.min(1, speed / 2.4);
  if (h < PIT_TOP && h > PIT_BASE) {
    load = Math.max(load, motion * 0.18 * cycloneFlow(h).mist * gust);
  }
  for (const layer of LAYERS) {
    const { top, bot, kind } = layer;
    if (h > top + 5 || h < bot - 5) continue;
    const edge = Math.min(top - h, h - bot);
    const shear = peak(edge, 1.45);
    let body = 0;
    if (kind === 'deck') {
      body = 0.72 * ramp((edge + 1) / 2);
      // The water passage narrows towards its floor.
      if (layer.id === 'water') body *= 0.45 + 0.55 * ramp((top - h) / (top - bot));
    } else if (kind === 'sheets' || kind === 'lid') {
      // The curved violet shelves cross the column below their mean heights.
      if (layer.id === 'shelves') {
        body = 0.86 * (peak(h + 118.7, 2.1) + peak(h + 129, 2.1) + peak(h + 136.4, 1.7));
      } else {
        const gap = kind === 'lid' ? 5.5 : 9;
        const y = (h - bot) / gap;
        body = (kind === 'lid' ? 0.28 : 0.92) * peak((y - Math.floor(y) - 0.5) * gap, 1.15);
      }
      body *= ramp(edge);
    } else if (kind === 'haze') body = 0.2 * ramp(edge);
    load = Math.max(load, motion * (body * gust + (kind === 'deck' ? 0.68 : 0.36) * shear));
  }
  return Math.min(1, load);
}

// Each notch lands inside its layer, at the same view as Dev > Go to.
export const DEPTH_STOPS = [
  { name: 'Orbit', alt: ALT_TOP },
  ...LAYERS.map(l => ({
    name: l.id[0].toUpperCase() + l.id.slice(1),
    alt: l.id === 'ultra-cyclone' ? PIT_TOP - 12 : l.top - (l.top - l.bot) * (l.kind === 'void' ? 0.35 : 0.5),
  })),
  { name: 'Crush', alt: ALT_DEEP },
];

// A layer starts halfway between notches. Its viewpoint sits on the notch.
export function trackPosition(alt: number) {
  if (alt >= ALT_TOP) return 0;
  const first = LAYERS[0].top;
  if (alt > first) return 0.5 * (ALT_TOP - alt) / (ALT_TOP - first);
  const i = LAYERS.findIndex(l => alt > l.bot);
  if (i < 0) return DEPTH_STOPS.length - 1;
  const { top, bot } = LAYERS[i];
  const view = DEPTH_STOPS[i + 1].alt;
  if (alt > view) return i + 1 - 0.5 * (alt - view) / (top - view);
  // The last layer runs all the way to the crush stop.
  return i + 1 + (i === LAYERS.length - 1 ? 1 : 0.5) * (view - alt) / (view - bot);
}

// The light table: diffuse light by altitude, rgb, from the keyframes below.
// Each layer tints the light: teal, green, violet, magenta, deep teal, indigo, jade, violet.
// Only starlight enters this table. The Furnace emits its own light.
// Values interpolate in log space.
const KEYS: [number, Vec3][] = [
  [300, [1, 1, 1]],
  [30, [0.97, 0.99, 0.99]],
  [15, [0.86, 0.95, 0.93]],
  [0, [0.5, 0.66, 0.62]],
  [BROWN_TOP, [0.3, 0.48, 0.38]],
  [BROWN_BASE, [0.18, 0.32, 0.22]],
  [WATER_TOP, [0.1, 0.1, 0.16]],
  [WATER_BASE, [0.08, 0.06, 0.12]],
  [-140, [0.075, 0.045, 0.1]],
  [-158, [0.065, 0.04, 0.085]],
  [-230, [0.04, 0.062, 0.066]],
  [-262, [0.036, 0.034, 0.07]],
  [-335, [0.018, 0.019, 0.031]],
  [-400, [0.012, 0.011, 0.021]],
  [-470, [0.008, 0.005, 0.012]],
  [-500, [0.005, 0.0035, 0.0075]],
  [-540, [0.0004, 0.00025, 0.0006]],
  [-600, [0.00002, 0.00001, 0.00003]],
  [-660, [0.000002, 0.000001, 0.000003]],
];
export const LUT_LO = -660, LUT_HI = 300, LUT_N = 512;

/** The light at altitude h: [r, g, b, direct], direct is the share of the beam. */
export type Light = [number, number, number, number];
export function lightAt(h: number): Light {
  let i = 0;
  while (i < KEYS.length - 2 && h < KEYS[i + 1][0]) i++;
  const [h0, c0] = KEYS[i], [h1, c1] = KEYS[i + 1];
  const f = Math.max(0, Math.min(1, (h - h0) / (h1 - h0)));
  const c = c0.map((v, k) => Math.exp(Math.log(v) + (Math.log(c1[k]) - Math.log(v)) * f));
  // The beam dies in the ammonia deck; under it all light is diffuse.
  const direct = Math.max(0, Math.min(1, (h + 6) / 26));
  return [...c, direct * direct * (3 - 2 * direct)] as Light;
}

/** The light table as half floats for a 256 x 1 RGBA16F texture. */
export function lightTable() {
  const out = new Float32Array(LUT_N * 4);
  for (let i = 0; i < LUT_N; i++) {
    const h = LUT_LO + (LUT_HI - LUT_LO) * (i / (LUT_N - 1));
    out.set(lightAt(h), i * 4);
  }
  return out;
}

export const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// The great storm: centre and half axes, km.
export const STORM: { c: Vec2; ax: Vec2 } = { c: [180, -730], ax: [960, 780] };

// The comparison room can project an earlier negative. Live flight uses zero.
export const PLANET = /* glsl */`
uniform float uArchive;
float eyeScale() { return mix(2.45, 1.0, uArchive); }
vec3 cloudColour(vec3 c) {
  return c * mix(vec3(0.962, 0.985, 1.085), vec3(1.0), uArchive);
}
`;

// The briefing closes the great storm: 0 open, 1 the eye is shut, 2 the storm is gone.
export const SHUT = /* glsl */`
${PLANET}
uniform float uShut;
float eyeOpen() { return max(0.02, eyeScale() * (1.0 - uShut)); }
float stormLeft() { return clamp(2.0 - uShut, 0.001, 1.0); }
`;

// Both weather maps measure southward distance from the same parallel.
export const JETS = /* glsl */`
float southKm(float lat) { return (${LAT.toFixed(9)} - lat) * ${R.toFixed(1)}; }
float jetBelt(float z) {
  // Let broad jets squeeze together and split into narrower streaks.
  float bend = 1.4*sin(z/783.0) - 0.72*cos(z/351.0);
  float flow = sin(z/308.0 + bend + 0.51);
  flow += 0.58*sin(z/133.0 - bend) + 0.29*cos(z/64.0 + 1.8*bend);
  return smoothstep(-0.68, 0.74, flow + 0.38*cos(z/1310.0));
}
float jetKind(float z) { return smoothstep(-0.7, 0.7, sin(z/683.0+0.3) + 0.61*cos(z/247.0)); }
`;

// A single map spans 16,000 km. Reserve the most texels for the approach.
export const ROLL_MAP = /* glsl */`
const float ROLL_K = 2000.0, ROLL_EDGE = 1.25;
vec2 rollPoint(vec2 uv) {
  vec2 v = uv * 2.0 - 1.0;
  return ROLL_K * v / (ROLL_EDGE - abs(v));
}
vec2 rollUV(vec2 xz) {
  return 0.5 + 0.5 * ROLL_EDGE * xz / (ROLL_K + abs(xz));
}
`;

// The globe and the ammonia march read the same ridges in planet coordinates.
export const DECK = /* glsl */`
${ROLL_MAP}
vec4 mapAt(vec2 xz) {
  vec2 uv = mapUV(xz);
  vec4 m = textureLod(uMap, uv, 0.0);
  float edge = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
  return mix(m, vec4(0.45, 0.45, 0.0, 0.05), smoothstep(0.48, 0.5, edge));
}
vec4 rollAt(vec2 xz, float mip) {
  float edge = smoothstep(5900.0, 7800.0, max(abs(xz.x),abs(xz.y)));
  return mix(textureLod(uSwirl, rollUV(xz), mip), vec4(0.5,0.5,0.0,0.35), edge);
}
float swH(vec4 sw) { return 13.0 * (sw.r - 0.5) + sw.a - 0.35; }
// Compare the slope towards the sun with a flat deck.
float deckFace(vec2 xz, float height, float roll, float spiral, float mip) {
  vec2 ahead = xz + normalize(SUN.xz + 1e-5) * 5.0;
  float rise = swH(rollAt(ahead, mip)) - roll;
  float s = (rise * (1.0 - spiral) + 14.0 * (mapAt(ahead).r - height)) / 5.0;
  return clamp((SUN.y - s * length(SUN.xz)) / max(SUN.y, 0.05), 0.0, 2.5);
}
vec3 deckTint(float hue, float sat, float spiral) {
  vec3 belt = pal(hue);
  vec3 foam = mix(vec3(0.86, 0.9, 0.88), belt, 0.19 * spiral);
  return cloudColour(mix(foam, belt, sat));
}
vec3 deckHaze(float phase) {
  return cloudColour(vec3(0.38, 0.66, 0.68)) * 0.5 * (0.7 + 0.5 * min(phase, 3.0));
}
`;

// The GLSL every pass shares: the planet, the rings, the ring shadow, the palette.
export const COMMON = /* glsl */`
// The palette by hue 0 to 1.2: mint, jade, teal, purple, magenta.
vec3 pal(float t) {
  t = clamp(t, 0.0, 1.2);
  vec3 c = mix(vec3(0.78, 0.92, 0.84), vec3(0.3, 0.66, 0.44), smoothstep(0.0, 0.33, t));
  c = mix(c, vec3(0.18, 0.6, 0.66), smoothstep(0.33, 0.66, t));
  c = mix(c, vec3(0.48, 0.27, 0.68), smoothstep(0.66, 1.0, t));
  return mix(c, vec3(0.64, 0.2, 0.52), smoothstep(1.0, 1.2, t));
}
const float R = ${R.toFixed(1)};
const vec3 PC = vec3(0.0, -R, 0.0);
const vec3 AXIS = vec3(${AXIS.map(v => v.toFixed(6)).join(', ')});
// The sun is a uniform, so the dev panel can move it.
uniform vec3 uSun;
#define SUN uSun
const vec2 ST_C = vec2(${STORM.c[0].toFixed(1)}, ${STORM.c[1].toFixed(1)});
const vec2 ST_AX = vec2(${STORM.ax[0].toFixed(1)}, ${STORM.ax[1].toFixed(1)});
// Pack the most texels around the eye. The horizon needs fewer.
const float MAP_K = 800.0, MAP_EDGE = 1.1;
vec2 mapPoint(vec2 uv) {
  vec2 v = uv * 2.0 - 1.0;
  return ST_C + MAP_K * v / (MAP_EDGE - abs(v));
}
vec2 mapUV(vec2 xz) {
  vec2 d = xz - ST_C;
  return 0.5 + 0.5 * MAP_EDGE * d / (MAP_K + abs(d));
}
const float LUT_LO = ${LUT_LO.toFixed(1)}, LUT_HI = ${LUT_HI.toFixed(1)};
float altOf(vec3 p) { return length(p - PC) - R; }
// The near and far hit of a ray on a sphere round the centre; x > y means a miss.
vec2 sphereHit(vec3 ro, vec3 rd, float rad) {
  vec3 oc = ro - PC;
  float b = dot(oc, rd), c = dot(oc, oc) - rad * rad, d = b * b - c;
  if (d < 0.0) return vec2(1e9, -1e9);
  float s = sqrt(d);
  return vec2(-b - s, -b + s);
}
float rh1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float rn1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(rh1(i), rh1(i + 1.0), f); }
// The rings' normal optical depth at radius r, in planet radii.
// C ring, dense B ring, the division, A ring with its gap, the thin F ring.
float ringTau(float r) {
  if (r < 1.23 || r > 2.445) return 0.0;
  float ringlets = 0.78 + 0.22 * rn1(r * 820.0);
  float tau = 0.0;
  // The C ring has broad shelves separated by narrow clear lanes.
  float shelf = smoothstep(1.305, 1.316, r) - smoothstep(1.395, 1.40, r);
  float lane = smoothstep(1.382, 1.384, r) - smoothstep(1.391, 1.393, r);
  float dust = smoothstep(1.336, 1.338, r) - smoothstep(1.347, 1.352, r);
  float bands = 0.45 + 0.75 * rn1(r * 64.0) + 0.48 * rn1(r * 260.0);
  tau += smoothstep(1.255, 1.265, r) * (1.0 - smoothstep(1.58, 1.59, r))
       * (0.041 + 0.115 * shelf + 0.32 * smoothstep(1.4, 1.55, r)) * bands
       * (1.0 - 0.98 * lane) * (1.0 - 0.72 * dust);
  float inner = (r - 1.243) / 0.0018;
  tau += 0.085 * exp(-inner * inner);
  tau += mix(1.1, 2.6, smoothstep(1.59, 1.8, r)) * step(1.59, r) * step(r, 2.04) * (0.75 + 0.5 * rn1(r * 420.0));
  tau += 0.08 * step(2.04, r) * step(r, 2.11);
  tau += 0.38 * smoothstep(2.11, 2.13, r) * (1.0 - smoothstep(2.355, 2.37, r)) * (1.0 - step(2.307, r) * step(r, 2.313)) * (0.5 + rn1(r * 1700.0));
  float fr = (r - 2.43) / 0.0018;
  tau += 0.35 * exp(-fr * fr);
  return tau * ringlets;
}
// The share of sunlight that passes the rings to the point p.
float ringShadow(vec3 p) {
  float mu = dot(SUN, AXIS);
  if (abs(mu) < 1e-5) return 1.0;
  float s = -dot(p - PC, AXIS) / mu;
  if (s <= 0.0) return 1.0;
  float r = length(p - PC + SUN * s) / R;
  if (r < 1.22 || r > 2.46) return 1.0;
  // The deck sees a finite sun. Smooth the penumbra without projecting every ringlet.
  float w = min(0.006, 0.0019 * s / R);
  float tau = 0.5 * ringTau(r) + 0.25 * (ringTau(r - w) + ringTau(r + w));
  // Light the ring scatters fills its own shadow a little.
  return mix(exp(-tau / max(abs(mu), 0.05)), 1.0, 0.22);
}
`;
