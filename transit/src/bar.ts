// The bar of every place: the tray of places, the Settings, and the tuning rows in the Dev sheet.
import { CUTAWAY_FX } from '../../shared/diorama/cut-fx.js';
import { DAYLIGHT_FX } from '../../shared/diorama/day-fx.js';
import { FOLK_FX } from '../../shared/diorama/folk-fx.js';
import { LIGHTING } from '../../shared/diorama/level.js';
import { BLOCKLIGHT_FX } from '../../shared/diorama/light-fx.js';
import { PUDDLEMIRROR_FX } from '../../shared/diorama/puddle-fx.js';
import { BLOCKRAIN_FX } from '../../shared/diorama/rain-fx.js';
import { BLOCKSCREEN_FX } from '../../shared/diorama/screen-fx.js';
import { LAMPSHADE_FX } from '../../shared/diorama/lampshade-fx.js';
import { BLOCKSHADE_FX } from '../../shared/diorama/shade-fx.js';
import { SKIN_FX } from '../../shared/diorama/skin-fx.js';
import { DAYTIME_FX } from '../../shared/daytime-fx.js';
import { filmRows } from '../../shared/film-dev.js';
import { fxRows } from '../../shared/fxrows.js';
import { makeGraphics } from '../../shared/graphics.js';
import { GRADE_FX } from '../../shared/grade-fx.js';
import { PROBEGI_FX } from '../../shared/probegi-fx.js';
import { VEHICLES_FX } from '../../shared/vehicles/vehicles-fx.js';
import { WEATHER_FX } from '../../shared/weather-fx.js';
import { WETGROUND_FX } from '../../shared/wetground-fx.js';
import { initPage } from '../../shared/stim.js';
import type { ActionSpec, KeyEntry, SettingRow } from '../../shared/stim.js';
import type { Cut } from '../../shared/diorama/cut.js';
import type { Day } from '../../shared/diorama/day.js';
import type { Grade } from '../../shared/diorama/grade.js';
import type { Look } from '../../shared/diorama/film.js';
import type { Light } from '../../shared/diorama/light.js';
import type { Lit } from '../../shared/diorama/lit.js';
import type { Loop } from '../../shared/diorama/loop.js';
import type { People } from '../../shared/diorama/people.js';
import type { Probes } from '../../shared/diorama/probes.js';
import type { Puddle } from '../../shared/diorama/puddle.js';
import type { Rain } from '../../shared/diorama/rain.js';
import type { Shade } from '../../shared/diorama/shade.js';
import type { Skin } from '../../shared/diorama/skin.js';
import type { CamKey, View } from '../../shared/diorama/view.js';
import type { Weather } from '../../shared/diorama/weather.js';
import type { World } from '../../shared/diorama/world.js';
import type { Vehicles } from '../../shared/vehicles/index.js';
import { detailRow, savedLevel } from './detail.ts';
import { hourRow } from './hours.ts';
import type { Choice } from './hours.ts';
import { skyRow } from './skies.ts';
import type { Sky } from './skies.ts';
import { TRAFFIC, TRAFFIC_ROWS } from '../../shared/trafficsim.js';
import { placeAction } from './tray.ts';

type Range = [min: number, max: number, step: number];
/** What the bar moves: the parts of one place. */
export interface BarPlace {
  /** The name that this place saves its settings under. */
  toy: string;
  /** What the Home key shows again. */
  home: string;
  /** How far each camera row goes, where a place has its own range. */
  ranges: Partial<Record<CamKey, Range>>;
  first: { hour: Choice; sky: Sky };
  world: World; view: View; day: Day; hour: Record<string, number>; weather: Weather; loop: Loop;
  puddle: Puddle; rain: Rain; lit: Lit; shade: Shade; gi: Probes; lights: Light;
  skin: Skin; cut: Cut; people: People; grade: Grade; film: Look; vehicles: Vehicles;
  /** The vehicle rows that this place has a use for. Without it, all of them. */
  rows?: readonly string[];
  /** Rows of the Settings that only this place has. They follow the weather. */
  scene?: readonly SettingRow[];
  /** The rows of an effect that only this place has. They follow the rain's. */
  more?: readonly SettingRow[];
  /** Buttons that only this place has. They follow the Place button. */
  actions?: readonly ActionSpec[];
  /** False hides the rows of the traffic sim. */
  traffic?: boolean;
}
/** The vehicle rows by what a place has: any vehicle, cars on springs, buses on springs, and headlamps that light the road. */
export const VEHICLE_ROWS = {
  look: ['mirror', 'trace', 'rays', 'inside', 'lamps', 'glass', 'tint'], cars: ['rate', 'damp', 'high'], buses: ['busRate', 'busDamp', 'busHigh'], beams: ['beam'],
} as const;
const CAMERA: readonly [CamKey, string, Range][] = [
  ['az', 'Bearing', [-180, 180, 1]], ['el', 'Pitch', [0, 80, 0.5]], ['zoom', 'Zoom', [0.1, 3, 0.01]], ['dist', 'Distance (m)', [30, 600, 1]],
  ['fov', 'Lens (degrees)', [10, 70, 1]], ['lx', 'Look along', [-140, 180, 0.5]], ['ly', 'Look at height', [-26, 80, 0.1]], ['lz', 'Look at depth', [-165, 108, 0.5]],
];
/** Makes the bar. The Settings stand in two groups: what the block shows, and how the picture is drawn. */
export function makeBar({ toy, home, ranges, first, world, view, day, hour, weather, loop: { draw, tv, wake: roll }, puddle, rain, lit, shade, gi, lights, skin, cut, people, grade, film, vehicles, rows, scene = [], more = [], actions = [], traffic = true }: BarPlace) {
  const wake = () => { tv.touch(); roll(); };
  // A place with a name of its own finds the toy's name and page text there too.
  if (toy !== 'transit') {
    const page = globalThis as { __stimToys?: Promise<Record<string, unknown> | null> };
    const toys = page.__stimToys ?? fetch(new URL('../../toys.json', import.meta.url), { cache: 'no-cache' }).then(r => r.json());
    page.__stimToys = toys.then(all => all && { ...all, [toy]: all.transit }).catch(() => null);
  }
  const level = savedLevel(toy);
  lights.setLevel(level);
  // The switches start where the level puts them, or where the viewer left them.
  const light = makeGraphics({ toy, base: LIGHTING[level], apply(flags) { lights.setLight(flags); draw(); } });
  lights.setLight({ ...light.now });
  const camera = CAMERA.map(([id, label, wide]): SettingRow => {
    const [min, max, step] = ranges[id] ?? wide;
    return { id, label, group: 'Camera', type: 'slider', min, max, step, value: view.cam[id], persist: false, onInput: (v: number) => { view.put(id, v); draw(); } };
  });
  const help: KeyEntry[] = view.rail ? [['drag', 'Travel along the street, and tilt'], ['Shift and drag, or two fingers', 'Turn the view'], ['wheel or pinch', 'Zoom in at the pointer, or out'], ['← →', 'Travel in steps; with Shift, turn'], ['↑ ↓', 'Tilt in steps'], ['+ −', 'Zoom in steps'], ['Home', home], ['P', 'Pick a place']]
    : [['drag', 'Turn and tilt the block'], ['wheel or pinch', 'Zoom in at the pointer, or out to the whole block'], ['← → ↑ ↓', 'Turn and tilt in steps'], ['+ −', 'Zoom in steps'], ['Home', home], ['P', 'Pick a place']];
  const ui = initPage({ id: toy, silent: true, bar: {
    actions: [placeAction(() => { const tray = ui.action('place')?.tray; tray?.open(!tray.isOpen); }), ...actions],
    help: [...help, ...actions.flatMap(({ key, label, verb }): KeyEntry[] => key ? [[key, label ?? verb]] : [])],
    settings: [
      { ...hourRow({ first: first.hour, day, wake }), group: 'Scene' },
      { ...skyRow({ first: first.sky, weather, puddle, draw, wake }), group: 'Scene' },
      ...scene.map(row => ({ ...row, group: 'Scene' })),
      { ...film.row(() => { draw(); roll(); }), group: 'Picture' },
      { ...detailRow({ first: level, pick(v) { lights.setLevel(v); light.preset(LIGHTING[v]); } }), group: 'Picture' },
    ],
    graphics: light.rows,
    // Detail sets the pixels too, so the site's Quality row stays out.
    quality: false,
    reset: () => { view.home(); roll(); },
    dev: [
      // The hour and the weather.
      ...fxRows(DAYTIME_FX, hour, (k, v) => { if (k === 'hour') { day.set(v); draw(); } }, { only: ['hour'], persist: false }),
      ...fxRows(DAYLIGHT_FX, world.values, () => { world.tune(); day.apply(); draw(); }),
      ...fxRows(WEATHER_FX, { storm: weather.conditions.storm }, (_k, v) => { weather.set(v); puddle.ready(draw); day.apply(); draw(); }, { only: ['storm'], persist: false }),
      ...fxRows(WETGROUND_FX, puddle.values, () => { puddle.tune(); draw(); }),
      ...fxRows(PUDDLEMIRROR_FX, puddle.picture, () => draw()),
      ...fxRows(BLOCKRAIN_FX, rain.values, () => draw()),
      ...more,
      // The light.
      ...fxRows(BLOCKLIGHT_FX, lit.values, k => { day.apply(k === 'room'); draw(); }),
      ...fxRows(BLOCKSCREEN_FX, lights.screen.values, () => draw()),
      ...fxRows(BLOCKSHADE_FX, shade.values, () => { shade.tune(); draw(); }),
      ...(lights.lampshade ? fxRows(LAMPSHADE_FX, lights.lampshade.values, () => draw()) : []),
      ...fxRows(PROBEGI_FX, gi.values, k => { if (k === 'bias' || k === 'vis' || k === 'gain') gi.tune(); else gi.relight(); draw(); }),
      // What it falls on.
      ...fxRows(SKIN_FX, skin.values, () => { skin.tune(); draw(); }),
      ...fxRows(VEHICLES_FX, vehicles.values, () => { vehicles.tune(); draw(); }, rows ? { only: [...rows] } : undefined),
      ...fxRows(FOLK_FX, people.values, () => { people.tune(); draw(); }),
      // The picture.
      ...fxRows(GRADE_FX, grade.values, () => { grade.tune(); draw(); }),
      ...(filmRows(film.film, toy, draw) as SettingRow[]),
      ...camera,
      // How it runs.
      ...fxRows(CUTAWAY_FX, cut.values, () => draw()),
      ...(traffic ? TRAFFIC_ROWS : []).map(([k, label, min, max, step]): SettingRow => ({ id: `traffic-${k}`, label, group: 'Traffic sim', type: 'slider', min, max, step, value: TRAFFIC[k], persist: true, onInput: (v: number) => { TRAFFIC[k] = v; } })),
      ...tv.devRows(),
    ],
  } });
  light.mount(ui);
  return ui;
}
