// @ts-nocheck: initPage's bar options are plain JS in shared/stim.js.
// The bar: the shared settings, what the hand does, the Look and the Dev rows.
import { CAMERA, initPage } from '../../../shared/stim.js';
import { moduleRows, readRows } from '../../../shared/devrows.js';
import { filmRows } from '../../../shared/film-dev.js';
import { FALL, LIGHT } from '../snow/flakes.ts';
import { GLINT } from '../snow/crystals.ts';
import { AGE, BLADE } from '../snow/grid.ts';
import { LOOK } from '../snow/look.ts';
import { THROW } from '../snow/shovel.ts';
import { SETTLE, WX } from '../snow/weather.ts';
import { SPELL } from '../snow/spells.ts';
import { RUSHV } from '../fog.ts';
import { CITY, SKYV } from '../sky.ts';
import { ROOMV } from '../scene/rooms.ts';
import { SMOKEV } from '../scene/chimney.ts';
import { GIV, LEVEL, SSR } from '../light.ts';
import { CAM } from '../camera.ts';
import { SHOTS } from '../shots.ts';
import { READ } from './note.ts';
import { ART, QUARTIER, SLOTS, TABAGERIE, type Print } from '../posters.ts';

import { OPEN, END, createShift, clockText } from '../night/shift.ts';

export const shift = createShift();
const seek = (hour: number) => { shift.set(hour); H.wake(); };
const TIME = { label: 'Time of day', min: OPEN * 60, max: END * 60, step: 1, value: OPEN * 60, onInput: minutes => seek(minutes / 60) };

// The hour the bar shows. The night drives the Hour row, so it is the row's start.
let shown = OPEN;
export function showTime(ui, hour: number) {
  shown = hour;
  const text = clockText(hour);
  ui.slider.set(Math.round(hour * 60));
  ui.setting('sky.skHour')?.set(hour);
  for (const input of document.querySelectorAll<HTMLInputElement>('.sg-slider input[min="1260"][max="1470"]')) {
    input.setAttribute('aria-label', TIME.label);
    input.setAttribute('aria-valuetext', text);
    input.previousElementSibling!.textContent = text;
  }
}

/** What the bar drives; main.ts fills it once the view stands. */
export const H = { film: (): unknown => null, look: (_film: boolean) => {}, wake: () => {}, light: () => {}, bounce: () => {}, rooms: () => {}, posters: (_prints: Print[]) => {}, view: (_id: string) => {}, next: () => {}, home: () => {} };

const prints = [...Object.entries(ART).map(([value, [label]]) => ({ value, label })), { value: 'empty', label: 'Clear' }];
const slotKey = (i: number) => `posters.slot${i}`;
export function readPosters(ui): Print[] {
  return SLOTS.map((_, i) => ui.setting(slotKey(i)).value);
}

function posterRows(change: (set?: Print[]) => void) {
  const group = 'Posters';
  const preset = (label: string, set: Print[]) => ({
    group, type: 'button', id: `posters.${label}`, label, text: 'Apply set',
    hint: 'Replace all seven posters with this arrangement.', onClick: () => change(set),
  });
  return [
    preset('Quartier', QUARTIER), preset('Tabagerie', TABAGERIE),
    ...SLOTS.map((label, i) => ({
      type: 'choice', group, label, id: slotKey(i), value: QUARTIER[i], persist: true,
      options: prints, onPick: () => change(),
    })),
  ];
}

const KEYS = [
  ['click', 'Scoop'],
  ['drag', 'Shovel, flick to throw'],
  ['right-drag', 'Pan'],
  ['scroll', 'Zoom'],
  ['arrows', 'Shovel'],
  ['V', 'Next view'],
  ['home', 'First view'],
  ['I I', READ],
];
const VIEW = { type: 'choice', id: 'view', label: 'View', value: SHOTS[0].id, persist: true, options: SHOTS.map(s => ({ value: s.id, label: s.label })), onPick: v => H.view(v) };
const FILM = { type: 'choice', id: 'look', label: 'Look', hint: 'Film: 30 frames a second, a light blend, a touch of blur and a film finish.', value: 'film', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: v => H.look(v === 'film') };

const row = (key, label, max, step, value, hint, set) => ({ type: 'slider', id: `snow.${key}`, group: 'Snow', label, hint, min: 0, max, step, value, persist: true, onInput: v => { set(v); H.wake(); } });
const look = (key, label, max, step, hint) => row(key, label, max, step, LOOK[key].value, hint, v => { LOOK[key].value = v; });
const wake = () => H.wake();
const glint = (key, label, max, step, hint) => ({
  type: 'slider', id: `glint.${key}`, group: 'Snow crystals', label, hint, min: 0, max, step, value: GLINT[key], persist: true,
  onInput: v => { GLINT[key] = v; H.wake(); },
});
const level = (key, label, max, step, hint) => ({ type: 'slider', id: `light.${key}`, group: 'Light', label, hint, min: 0, max, step, value: LEVEL[key].value, persist: true, onInput: v => { LEVEL[key].value = v; H.light(); } });

const cam = (key, label, min, max, step, hint) => ({ type: 'slider', id: `cam.${key}`, group: 'Camera', label, hint, min, max, step, value: CAM[key], persist: true, onInput: v => { CAM[key] = v; H.wake(); } });

const city = (key, label, min, max, step, hint) => ({ type: 'slider', id: `city.${key}`, group: 'Skyline', label, hint, min, max, step, value: CITY[key], persist: true, onInput: v => { CITY[key] = v; H.wake(); } });

// The toy's own rows, then one group per shared module.
// The storm and the fog drive the sky's cover and haze: those two have no row.
const DEV = [
  level('street', 'Street light', 3, 0.01, 'The street lamps. 1 is the set\u2019s own light.'),
  level('shop', 'Shop light', 3, 0.01, 'The light inside the shop, and what leaves by its windows.'),
  level('density', 'Shop fog density', 2, .01, 'Thickness of the passing fog by the windows. 1 matches the street.'),
  level('airGlow', 'Shop fog glow', 2, .01, 'How brightly the windows light the fog. Zero leaves only the street and sky light.'),
  level('sky', 'Sky light', 4, 0.01, 'The city\u2019s light off the cloud.'),
  level('snow', 'Snow glow', 4, 0.01, 'The lamps\u2019 and the shop\u2019s light that the snow throws back up into the fog.'),
  level('shadow', 'Window shadows', 1, 0.01, 'How dark the bars and the posters fall on the snow and the fog.'),
  level('soft', 'Shadow softness (m)', 1, 0.01, 'How wide the light behind the glass is. Wide is soft.'),
  cam('sway', 'Handheld sway', 0, 2, 0.01, 'The slow sway of a held camera. Sonder runs at 0.6.'),
  cam('lean', 'Follows sideways (m)', 0, 3, 0.05, 'How far the eye goes aside with the cursor.'),
  cam('rise', 'Follows up (m)', 0, 1.5, 0.05, 'How far the eye goes up with the cursor.'),
  cam('ease', 'Follow ease (s)', 0.1, 5, 0.1, 'How long the eye takes to follow.'),
  cam('weight', 'Pan damping (s)', .08, .8, .01, 'How long the camera takes to follow a drag.'),
  cam('top', 'Top height (m)', 3, 14, .1, 'The highest eye that a drag reaches. A view above it stays at its own height.'),
  cam('distance', 'Closest distance (m)', 3, 6, .1, 'The closest the camera can move to the doorway.'),
  city('reach', 'Air in front (m)', 0, 100, .5, 'How much weather hides the skyline. Low is clear.'),
  city('lamps', 'Lamps', 0, 3, .01, 'The offices, the cross and the road up the mountain.'),
  city('turn', 'Turn (degrees)', -40, 40, .5, 'Moves the skyline along the horizon.'),
  city('high', 'Height', .4, 2, .01, 'Stretches the skyline upward.'),
  city('glow', 'Street glow', 0, 4, .01, 'Light that hangs over the houses before downtown.'),
  city('drift', 'Glow drift', 0, 6, .05, 'How fast the mist moves through that light.'),
  row('calm', 'Between storms', 1, .01, SPELL.calm, 'The share of the storm that stays between two storms. One keeps the storm on.', v => { SPELL.calm = v; }),
  row('settle', 'Settles (m/h)', 12, 0.1, SETTLE.rate, 'New snow on cleared ground, in a full storm.', v => { SETTLE.rate = v; }),
  row('holds', 'Blade holds (m³)', 0.12, 0.001, BLADE.holds, 'A full blade spills to its sides.', v => { BLADE.holds = Math.max(0.005, v); }),
  row('bite', 'Scoop depth (m)', 0.4, 0.005, BLADE.bite, 'Snow that one scoop takes off.', v => { BLADE.bite = Math.max(0.01, v); }),
  row('smooths', 'Smooths over (s)', 180, 1, AGE.smooths, 'How long churned snow stays rough.', v => { AGE.smooths = Math.max(2, v); }),
  row('throw', 'Throw', 2, 0.01, THROW.k, 'How far a quick hand throws.', v => { THROW.k = v; }),
  row('light', 'Flake light', 4, 0.01, LIGHT.gain, 'How bright the flakes are.', v => { LIGHT.gain = v; }),
  look('feather', 'Feather (m)', 0.12, 0.001, 'The depth over which thin snow breaks up.'),
  look('crumbs', 'Crumbs', 1, 0.01, 'Loose snow on the ground beside a cut.'),
  look('clump', 'Clumps (m)', 0.06, 0.001, 'Worley height on snow as it fell.'),
  look('rubble', 'Rubble (m)', 0.15, 0.001, 'Worley height on dumped snow.'),
  look('sheen', 'Sheen', 1, 0.01, 'How much light glances off the snow.'),
  look('sheenRough', 'Sheen spread', 1, 0.01, 'Low is a tight shine, high is a wide one.'),
  glint('amount', 'Brightness', 3, 0.01, 'How much light the crystals return. Zero hides them.'),
  glint('size', 'Radius (m)', 0.025, 0.001, 'The apparent radius of a glint in the snow.'),
  glint('count', 'Density', 1, 0.01, 'The share of crystal sites that catch light.'),
  glint('spread', 'Spread', 0.2, 0.005, 'A wider reflection catches the eye from more angles.'),
  glint('lift', 'Wind lift', 2, 0.01, 'How many crystals a gust lifts. Zero keeps them on the snow.'),
  ...moduleRows('gi', GIV, () => H.bounce(), { call: 'ssgi' }),
  ...moduleRows('ssr', SSR, () => H.bounce(), { call: 'mirror' }),
  ...moduleRows('smoke', SMOKEV, () => H.light()),
  ...moduleRows('rooms', ROOMV, () => H.rooms(), { only: ['light', 'shine', 'city', 'ghost', 'lean', 'wave', 'fuzz', 'dust', 'fog', 'teal'] }),
  ...moduleRows('weather', WX, wake, { only: ['storm'] }),
  ...moduleRows('sky', { skHour: OPEN }, (_, hour) => seek(hour), { only: ['skHour'], range: { skHour: [OPEN, END, 0.01] }, persist: false, start: { skHour: () => shown } }),
  ...moduleRows('sky', SKYV, wake, { only: ['stars'] }),
  ...moduleRows('precip', FALL, wake),
  ...moduleRows('rushfog', RUSHV, wake),
  ...moduleRows('rushbody', RUSHV, wake),
];

// Settings has one weather row: it needs no head.
const STORM = { ...DEV.find(row => row.id === 'weather.storm'), group: undefined };

/** more: Dev rows that the caller owns. */
export function createBar(more: object[] = []) {
  const posters = posterRows(set => {
    set?.forEach((id, i) => ui.setting(slotKey(i)).set(id));
    H.posters(readPosters(ui));
  });
  const ui = initPage({ id: 'depanneur', bar: { slider: TIME, actions: [{ verb: 'view', label: 'View', icon: CAMERA, key: 'V', onPress: () => H.next() }], settings: [VIEW, STORM], quality: true, performance: [FILM], keys: KEYS, help: KEYS, dev: [...posters, ...more, ...DEV, ...filmRows(() => H.film(), 'depanneur', wake)] } });
  readRows(ui, 'gi', GIV);
  readRows(ui, 'ssr', SSR);
  readRows(ui, 'smoke', SMOKEV);
  readRows(ui, 'rooms', ROOMV);
  readRows(ui, 'weather', WX);
  readRows(ui, 'sky', SKYV);
  readRows(ui, 'precip', FALL);
  readRows(ui, 'rushfog', RUSHV);
  readRows(ui, 'rushbody', RUSHV);
  for (const key in LEVEL) LEVEL[key].value = Number(ui.setting(`light.${key}`)?.value ?? LEVEL[key].value);
  for (const key in CAM) CAM[key] = Number(ui.setting(`cam.${key}`)?.value ?? CAM[key]);
  for (const key in CITY) CITY[key] = Number(ui.setting(`city.${key}`)?.value ?? CITY[key]);
  for (const key in GLINT) GLINT[key] = Number(ui.setting(`glint.${key}`)?.value ?? GLINT[key]);
  for (const key in LOOK) LOOK[key].value = Number(ui.setting(`snow.${key}`)?.value ?? LOOK[key].value);
  SPELL.calm = Number(ui.setting('snow.calm')?.value ?? SPELL.calm);
  SETTLE.rate = Number(ui.setting('snow.settle')?.value ?? SETTLE.rate);
  LIGHT.gain = Number(ui.setting('snow.light')?.value ?? LIGHT.gain);
  BLADE.holds = Number(ui.setting('snow.holds')?.value ?? BLADE.holds);
  BLADE.bite = Math.max(0.01, Number(ui.setting('snow.bite')?.value ?? BLADE.bite));
  AGE.smooths = Math.max(2, Number(ui.setting('snow.smooths')?.value ?? AGE.smooths));
  THROW.k = Number(ui.setting('snow.throw')?.value ?? THROW.k);
  return ui;
}
