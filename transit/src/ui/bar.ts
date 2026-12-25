// The bar: Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { TRAFFIC, TRAFFIC_ROWS } from '../../../shared/trafficsim.js';
import { TOY } from '../setup.ts';
import { CAM, home, put } from '../view.ts';
import type { CamKey } from '../view.ts';
import { LIGHT, rear } from '../scene/world.ts';
import { INK } from '../scene/people.ts';
import { V } from '../scene/vehicles.ts';
import { setFull } from '../scene/light.ts';
import { GLOW, PROBES } from '../scene/lit.ts';
import { relight, tune } from '../scene/probes.ts';
import { PROBEGI_FX } from '../../../shared/probegi-fx.js';
import { fxRows } from '../../../shared/fxrows.js';
import { GRADE_FX } from '../../../shared/grade-fx.js';
import { LOOK, tuneGrade } from '../scene/grade.ts';
import { CUT } from '../scene/cut.ts';
import { SKIN } from '../scene/skin.ts';
import { VEHICLES_FX } from '../../../shared/vehicles/vehicles-fx.js';
import { draw, tv, wake } from '../loop.ts';
import { filmRows } from '../../../shared/film-dev.js';
import type { SettingRow } from '../../../shared/stim.js';
import { film, lookRow } from '../film.ts';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { HOURS } from '../busy.ts';
import { chosen } from '../hour.ts';
import { apply, DAY, goTo, NIGHT, RUN, runDay, setHour } from '../time.ts';
import type { Hour } from '../busy.ts';
import { chosenSky, conditions, setStorm, SKIES, turnTo } from '../weather.ts';
import type { Sky } from '../weather.ts';
import { WEATHER_FX } from '../../../shared/weather-fx.js';
import { WETGROUND_FX } from '../../../shared/wetground-fx.js';
import { readyMirror, tuneWet, WET } from '../scene/puddle.ts';

/** A Dev row of this toy's own. A module's rows come from its front, through fxRows(). */
const own = (group: string, id: string, label: string, [min, max, step]: [number, number, number], value: number, set: (v: number) => void, persist = true) => ({
  id, label, group, type: 'slider' as const, min, max, step, value, persist,
  onInput: (v: number) => { set(v); draw(); },
});
const camera = (id: CamKey, label: string, range: [number, number, number]) => own('Camera', id, label, range, CAM[id], v => put(id, v), false);
const light = (id: keyof typeof LIGHT, label: string) => own('Light', `light-${id}`, label, [0, 8, 0.05], LIGHT[id], v => { LIGHT[id] = v; rear.intensity = LIGHT.rear; rear.visible = LIGHT.rear > 0; apply(); });
const night = (id: keyof typeof NIGHT, label: string, max: number) => own('Night', `night-${id}`, label, [0, max, 0.01], NIGHT[id], v => { NIGHT[id] = v; apply(); });
const surface = (id: keyof typeof SKIN, label: string, max: number) => own('Surfaces', `skin-${id}`, label, [0, max, 0.01], SKIN[id].value, v => { SKIN[id].value = v; });

export const ui = initPage({ id: TOY, silent: true, bar: {
  help: [['drag', 'Turn and tilt the block'], ['wheel or pinch', 'Zoom in at the pointer, or out a little'], ['← → ↑ ↓', 'Turn and tilt in steps'], ['+ −', 'Zoom in steps'], ['Home', 'See the square again']],
  settings: [
    { id: 'hour', label: 'Time of day', type: 'choice' as const, display: 'stepper' as const, value: chosen(), persist: true,
      options: [['day', 'Slow day'], ['dawn', 'Dawn'], ['rush', 'Morning rush'], ['noon', 'Noon'], ['afternoon', 'Afternoon'], ['golden', 'Golden hour'], ['dusk', 'Dusk'], ['night', 'Night']].map(([value, label]) => ({ value, label })),
      onPick: (v: string) => { if (v === 'day') runDay(); else goTo(HOURS[v as Hour]); tv.touch(); wake(); } },
    { id: 'sky', label: 'Weather', type: 'choice' as const, display: 'stepper' as const, value: chosenSky(), persist: true,
      options: [['dry', 'Dry'], ['light', 'Light rain'], ['rain', 'Rain'], ['storm', 'Heavy rain']].map(([value, label]) => ({ value, label })),
      onPick: (v: string) => { turnTo(SKIES[v as Sky]); if (v !== 'dry') readyMirror(draw); tv.touch(); wake(); } },
    lookRow(() => { draw(); wake(); }),
    { id: 'full-light', label: 'GI and ray tracing', hint: 'Bounced light, traced shadows, and all reflections: on the vehicles and in the puddles.', type: 'toggle' as const, group: 'Light', value: true, persist: true,
      onToggle: (on: boolean) => { setFull(on); draw(); } },
  ],
  quality: true,
  reset: () => { home(); wake(); },
  dev: [
    // The hour and the weather.
    ...fxRows(DAYTIME_FX, DAY, (k, v) => { if (k === 'hour') { setHour(v); draw(); } }, { only: ['hour'], persist: false }),
    own('Slow day', 'day-speed', 'Hours a minute', [0.1, 30, 0.1], RUN.speed, v => { RUN.speed = v; }),
    night('lamps', 'Lamps', 3),
    night('expose', 'Exposure', 3),
    night('moon', 'Moonlight', 2),
    ...fxRows(WEATHER_FX, { storm: conditions.storm }, (_k, v) => { setStorm(v); readyMirror(draw); apply(); draw(); }, { only: ['storm'], persist: false }),
    ...fxRows(WETGROUND_FX, WET, () => { tuneWet(); draw(); }),
    // The light.
    light('key', 'Sun'),
    light('fill', 'Sky'),
    light('rear', 'Rear light'),
    own('Light', 'glow-room', 'Ceilings underground', [0, 6, 0.05], GLOW.room, v => { GLOW.room = v; apply(); }),
    own('Light', 'glow-sun', 'Soft shadow edges', [0, 0.2, 0.002], GLOW.sun, v => { GLOW.sun = v; apply(false); }),
    ...fxRows(PROBEGI_FX, PROBES, k => { if (k === 'bias' || k === 'vis' || k === 'gain') tune(); else relight(); draw(); }),
    // What it falls on.
    surface('detail', 'Detail', 1),
    surface('relief', 'Relief', 3),
    surface('shine', 'Mirror', 3),
    ...fxRows(VEHICLES_FX, V.values, () => { V.tune(); draw(); }),
    own('People', 'ink-body', 'Ink', [0, 0.3, 0.002], INK.body.value, v => { INK.body.value = v; }),
    own('People', 'ink-rim', 'Rim', [0, 0.6, 0.01], INK.rim.value, v => { INK.rim.value = v; }),
    // The picture.
    ...fxRows(GRADE_FX, LOOK, () => { tuneGrade(); draw(); }),
    ...(filmRows(() => film, TOY, draw) as SettingRow[]),
    camera('az', 'Bearing', [-180, 180, 1]),
    camera('el', 'Pitch', [-5, 60, 0.5]),
    camera('zoom', 'Zoom', [0.1, 2, 0.01]),
    camera('dist', 'Distance (m)', [30, 260, 1]),
    camera('fov', 'Lens (degrees)', [10, 70, 1]),
    camera('lx', 'Look along', [-42, 42, 0.1]),
    camera('ly', 'Look at height', [-26, 20, 0.1]),
    camera('lz', 'Look at depth', [-125, 20, 0.1]),
    // How it runs.
    own('Cutaway', 'cut-time', 'Opens in (s)', [0.1, 3, 0.05], CUT.time, v => { CUT.time = v; }),
    own('Cutaway', 'cut-angle', 'Opening angle', [0, 40, 1], CUT.angle, v => { CUT.angle = v; }),
    ...TRAFFIC_ROWS.map(([k, label, min, max, step]) => own('Traffic sim', `traffic-${k}`, label, [min, max, step], TRAFFIC[k], v => { TRAFFIC[k] = v; })),
    ...tv.devRows(),
  ],
} });
