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
import { WETGROUND_FX } from '../../../shared/wetground.js';
import { readyMirror, tuneWet, WET } from '../scene/puddle.ts';

const camRow = (id: CamKey, label: string, min: number, max: number, step: number) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group: 'Camera',
  onInput: (v: number) => { put(id, v); draw(); },
});
const lightRow = (id: keyof typeof LIGHT, label: string) => ({
  id: `light-${id}`, label, type: 'slider' as const, min: 0, max: 8, step: 0.05, value: LIGHT[id], persist: true, group: 'Light',
  onInput: (v: number) => { LIGHT[id] = v; rear.intensity = LIGHT.rear; rear.visible = LIGHT.rear > 0; apply(); draw(); },
});

const glowRow = (id: keyof typeof GLOW, label: string, max: number, step: number) => ({
  id: `glow-${id}`, label, type: 'slider' as const, min: 0, max, step, value: GLOW[id], persist: true, group: 'Light',
  onInput: (v: number) => { GLOW[id] = v; apply(id !== 'sun'); draw(); },
});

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
    lightRow('key', 'Key light'),
    lightRow('rear', 'Rear light'),
    lightRow('fill', 'Sky fill'),
    glowRow('room', 'Ceilings underground', 6, 0.05),
    glowRow('sun', 'Sun shadow: soft edge', 0.2, 0.002),
    { id: 'day-speed', label: 'Day speed (hours a minute)', type: 'slider' as const, min: 0.1, max: 30, step: 0.1, value: RUN.speed, persist: true, group: 'Daytime', onInput: (v: number) => { RUN.speed = v; } },
    ...fxRows(DAYTIME_FX, DAY, (k, v) => { if (k === 'hour') { setHour(v); draw(); } }, { only: ['hour'], persist: false }),
    ...([['lamps', 'Night: lamps', 3], ['expose', 'Night: exposure', 3], ['moon', 'Night: moonlight', 2]] as const).map(([k, label, max]) => (
      { id: `night-${k}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: NIGHT[k], persist: true, group: 'Daytime',
        onInput: (v: number) => { NIGHT[k] = v; apply(); draw(); } })),
    ...fxRows(WEATHER_FX, { storm: conditions.storm }, (_k, v) => { setStorm(v); readyMirror(draw); apply(); draw(); }, { only: ['storm'], persist: false }),
    ...fxRows(WETGROUND_FX, WET, () => { tuneWet(); draw(); }),
    ...fxRows(PROBEGI_FX, PROBES, k => { if (k === 'bias' || k === 'vis' || k === 'gain') tune(); else relight(); draw(); }),
    ...(filmRows(() => film, TOY, draw) as SettingRow[]),
    ...fxRows(GRADE_FX, LOOK, () => { tuneGrade(); draw(); }),
    ...([['detail', 'Surfaces: detail', 1], ['relief', 'Surfaces: relief', 3], ['shine', 'Surfaces: mirror', 3]] as const).map(([k, label, max]) => (
      { id: `skin-${k}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: SKIN[k].value, persist: true, group: 'Surfaces',
        onInput: (v: number) => { SKIN[k].value = v; draw(); } })),
    { id: 'cut-time', label: 'Wall opens in (s)', type: 'slider' as const, min: 0.1, max: 3, step: 0.05, value: CUT.time, persist: true, group: 'Cutaway',
      onInput: (v: number) => { CUT.time = v; } },
    { id: 'cut-angle', label: 'Opening angle', type: 'slider' as const, min: 0, max: 40, step: 1, value: CUT.angle, persist: true, group: 'Cutaway',
      onInput: (v: number) => { CUT.angle = v; draw(); } },
    { id: 'ink-body', label: 'People: ink', type: 'slider' as const, min: 0, max: 0.3, step: 0.002, value: INK.body.value, persist: true, group: 'People',
      onInput: (v: number) => { INK.body.value = v; draw(); } },
    { id: 'ink-rim', label: 'People: rim', type: 'slider' as const, min: 0, max: 0.6, step: 0.01, value: INK.rim.value, persist: true, group: 'People',
      onInput: (v: number) => { INK.rim.value = v; draw(); } },
    ...fxRows(VEHICLES_FX, V.values, () => { V.tune(); draw(); }),
    ...TRAFFIC_ROWS.map(([k, label, min, max, step]) => (
      { id: `traffic-${k}`, label: `Traffic: ${label.toLowerCase()}`, type: 'slider' as const, min, max, step, value: TRAFFIC[k], persist: true, group: 'Traffic sim',
        onInput: (v: number) => { TRAFFIC[k] = v; } })),
    camRow('az', 'Camera bearing', -180, 180, 1),
    camRow('el', 'Camera pitch', -5, 60, 0.5),
    camRow('low', 'Lowest pitch', -5, 14, 0.5),
    camRow('high', 'Highest pitch', 15, 60, 0.5),
    camRow('dip', 'Low view sinks (m)', 0, 16, 0.5),
    camRow('zoom', 'Zoom', 0.1, 2, 0.01),
    camRow('near', 'Zoom in limit', 0.1, 0.9, 0.05),
    camRow('far', 'Zoom out limit', 1, 3, 0.05),
    camRow('dist', 'Camera distance', 30, 260, 1),
    camRow('end', 'End-on distance', 0, 100, 1),
    camRow('lx', 'Look along', -42, 42, 0.1),
    camRow('ly', 'Look at height', -26, 20, 0.1),
    camRow('lz', 'Look at depth', -125, 20, 0.1),
    camRow('slide', 'Depth moves to camera (m)', 0, 60, 0.1),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('fit', 'Fit width', 10, 90, 0.5),
    camRow('narrow', 'Fit width, phone', 8, 60, 0.5),
    ...tv.devRows(),
  ],
} });
