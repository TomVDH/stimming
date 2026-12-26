// The bar: Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { TRAFFIC, TRAFFIC_ROWS } from '../../../shared/trafficsim.js';
import { TOY } from '../setup.ts';
import { CAM, VIEW } from '../view.ts';
import type { CamKey } from '../../../shared/diorama/view.js';
import { WORLD } from '../scene/world.ts';
import { DAYLIGHT_FX } from '../../../shared/diorama/day-fx.js';
import { FOLK_FX } from '../../../shared/diorama/folk-fx.js';
import { FIGURES } from '../scene/people.ts';
import { V } from '../scene/vehicles.ts';
import { LIGHTS, SHADE } from '../scene/light.ts';
import { BLOCKLIGHT_FX } from '../../../shared/diorama/light-fx.js';
import { GI, LIT } from '../scene/lit.ts';
import { PROBEGI_FX } from '../../../shared/probegi-fx.js';
import { fxRows } from '../../../shared/fxrows.js';
import { GRADE_FX } from '../../../shared/grade-fx.js';
import { GRADE } from '../scene/grade.ts';
import { CUTAWAY_FX } from '../../../shared/diorama/cut-fx.js';
import { SKIN_FX } from '../../../shared/diorama/skin-fx.js';
import { CUT, SKIN } from '../scene/grey.ts';
import { VEHICLES_FX } from '../../../shared/vehicles/vehicles-fx.js';
import { draw, tv, wake } from '../loop.ts';
import { filmRows } from '../../../shared/film-dev.js';
import type { SettingRow } from '../../../shared/stim.js';
import { FILM } from '../film.ts';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { HOURS } from '../busy.ts';
import { chosen } from '../hour.ts';
import { DAY, HOUR } from '../time.ts';
import type { Hour } from '../busy.ts';
import { chosenSky, SKIES, WEATHER } from '../weather.ts';
import type { Sky } from '../weather.ts';
import { WEATHER_FX } from '../../../shared/weather-fx.js';
import { WETGROUND_FX } from '../../../shared/wetground-fx.js';
import { placeRow } from '../place.ts';
import { PUDDLE, RAIN } from '../scene/wet.ts';
import { BLOCKRAIN_FX } from '../../../shared/diorama/rain-fx.js';
import { PUDDLEMIRROR_FX } from '../../../shared/diorama/puddle-fx.js';
import { BLOCKSHADE_FX } from '../../../shared/diorama/shade-fx.js';

/** A Dev row of this toy's own. A module's rows come from its front, through fxRows(). */
const own = (group: string, id: string, label: string, [min, max, step]: [number, number, number], value: number, set: (v: number) => void, persist = true) => ({
  id, label, group, type: 'slider' as const, min, max, step, value, persist,
  onInput: (v: number) => { set(v); draw(); },
});
const camera = (id: CamKey, label: string, range: [number, number, number]) => own('Camera', id, label, range, CAM[id], v => VIEW.put(id, v), false);

export const ui = initPage({ id: TOY, silent: true, bar: {
  help: [['drag', 'Turn and tilt the block'], ['wheel or pinch', 'Zoom in at the pointer, or out a little'], ['← → ↑ ↓', 'Turn and tilt in steps'], ['+ −', 'Zoom in steps'], ['Home', 'See the square again']],
  settings: [
    placeRow(),
    { id: 'hour', label: 'Time of day', type: 'choice' as const, display: 'stepper' as const, value: chosen(), persist: true,
      options: [['day', 'Slow day'], ['dawn', 'Dawn'], ['rush', 'Morning rush'], ['noon', 'Noon'], ['afternoon', 'Afternoon'], ['golden', 'Golden hour'], ['dusk', 'Dusk'], ['night', 'Night']].map(([value, label]) => ({ value, label })),
      onPick: (v: string) => { if (v === 'day') DAY.run(); else DAY.goTo(HOURS[v as Hour]); tv.touch(); wake(); } },
    { id: 'sky', label: 'Weather', type: 'choice' as const, display: 'stepper' as const, value: chosenSky(), persist: true,
      options: [['dry', 'Dry'], ['light', 'Light rain'], ['rain', 'Rain'], ['storm', 'Heavy rain']].map(([value, label]) => ({ value, label })),
      onPick: (v: string) => { WEATHER.turnTo(SKIES[v as Sky]); if (v !== 'dry') PUDDLE.ready(draw); tv.touch(); wake(); } },
    FILM.row(() => { draw(); wake(); }),
    { id: 'full-light', label: 'GI and ray tracing', hint: 'Bounced light, traced shadows, and all reflections: on the vehicles and in the puddles.', type: 'toggle' as const, group: 'Light', value: true, persist: true,
      onToggle: (on: boolean) => { LIGHTS.setFull(on); draw(); } },
  ],
  quality: true,
  reset: () => { VIEW.home(); wake(); },
  dev: [
    // The hour and the weather.
    ...fxRows(DAYTIME_FX, HOUR, (k, v) => { if (k === 'hour') { DAY.set(v); draw(); } }, { only: ['hour'], persist: false }),
    ...fxRows(DAYLIGHT_FX, WORLD.values, () => { WORLD.tune(); DAY.apply(); draw(); }),
    ...fxRows(WEATHER_FX, { storm: WEATHER.conditions.storm }, (_k, v) => { WEATHER.set(v); PUDDLE.ready(draw); DAY.apply(); draw(); }, { only: ['storm'], persist: false }),
    ...fxRows(WETGROUND_FX, PUDDLE.values, () => { PUDDLE.tune(); draw(); }),
    ...fxRows(PUDDLEMIRROR_FX, PUDDLE.picture, () => draw()),
    ...fxRows(BLOCKRAIN_FX, RAIN.values, () => draw()),
    // The light.
    ...fxRows(BLOCKLIGHT_FX, LIT.values, k => { DAY.apply(k === 'room'); draw(); }),
    ...fxRows(BLOCKSHADE_FX, SHADE.values, () => { SHADE.tune(); draw(); }),
    ...fxRows(PROBEGI_FX, GI.values, k => { if (k === 'bias' || k === 'vis' || k === 'gain') GI.tune(); else GI.relight(); draw(); }),
    // What it falls on.
    ...fxRows(SKIN_FX, SKIN.values, () => { SKIN.tune(); draw(); }),
    ...fxRows(VEHICLES_FX, V.values, () => { V.tune(); draw(); }),
    ...fxRows(FOLK_FX, FIGURES.values, () => { FIGURES.tune(); draw(); }),
    // The picture.
    ...fxRows(GRADE_FX, GRADE.values, () => { GRADE.tune(); draw(); }),
    ...(filmRows(FILM.film, TOY, draw) as SettingRow[]),
    camera('az', 'Bearing', [-180, 180, 1]),
    camera('el', 'Pitch', [-5, 60, 0.5]),
    camera('zoom', 'Zoom', [0.1, 2, 0.01]),
    camera('dist', 'Distance (m)', [30, 260, 1]),
    camera('fov', 'Lens (degrees)', [10, 70, 1]),
    camera('lx', 'Look along', [-42, 42, 0.1]),
    camera('ly', 'Look at height', [-26, 20, 0.1]),
    camera('lz', 'Look at depth', [-125, 20, 0.1]),
    // How it runs.
    ...fxRows(CUTAWAY_FX, CUT.values, () => draw()),
    ...TRAFFIC_ROWS.map(([k, label, min, max, step]) => own('Traffic sim', `traffic-${k}`, label, [min, max, step], TRAFFIC[k], v => { TRAFFIC[k] = v; })),
    ...tv.devRows(),
  ],
} });
