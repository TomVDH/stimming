// The bar: Settings, and the tuning rows in the Dev sheet.
import { CUTAWAY_FX } from '../../../../shared/diorama/cut-fx.js';
import { DAYLIGHT_FX } from '../../../../shared/diorama/day-fx.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { BLOCKLIGHT_FX } from '../../../../shared/diorama/light-fx.js';
import { BLOCKSHADE_FX } from '../../../../shared/diorama/shade-fx.js';
import { PUDDLEMIRROR_FX } from '../../../../shared/diorama/puddle-fx.js';
import { BLOCKRAIN_FX } from '../../../../shared/diorama/rain-fx.js';
import { SKIN_FX } from '../../../../shared/diorama/skin-fx.js';
import type { CamKey } from '../../../../shared/diorama/view.js';
import { filmRows } from '../../../../shared/film-dev.js';
import { fxRows } from '../../../../shared/fxrows.js';
import { GRADE_FX } from '../../../../shared/grade-fx.js';
import { PROBEGI_FX } from '../../../../shared/probegi-fx.js';
import { DAYTIME_FX } from '../../../../shared/daytime-fx.js';
import { WEATHER_FX } from '../../../../shared/weather-fx.js';
import { WETGROUND_FX } from '../../../../shared/wetground-fx.js';
import { VEHICLES_FX } from '../../../../shared/vehicles/vehicles-fx.js';
import { initPage } from '../../../../shared/stim.js';
import type { SettingRow } from '../../../../shared/stim.js';
import { TRAFFIC, TRAFFIC_ROWS } from '../../../../shared/trafficsim.js';
import { FILM, GRADE } from '../film.ts';
import { CUT, PUDDLE, SKIN } from '../scene/grey.ts';
import { GI, LIGHTS, LIT, RAIN, SHADE, V } from '../scene/light.ts';
import { FIGURES } from '../scene/people.ts';
import { WORLD } from '../scene/world.ts';
import { TOY } from '../setup.ts';
import { chosen, DAY, draw, FIRST_SKY, HOUR, HOURS, tv, wake, WEATHER } from '../time.ts';
import type { Hour } from '../time.ts';
import { CAM, VIEW } from '../view.ts';
import { placeRow } from '../../place.ts';
import { skyRow } from '../../skies.ts';

const camera = (id: CamKey, label: string, [min, max, step]: [number, number, number]) => ({
  id, label, group: 'Camera', type: 'slider' as const, min, max, step, value: CAM[id], persist: false,
  onInput: (v: number) => { VIEW.put(id, v); draw(); },
});

// This place saves its settings under its own name. The shell finds the toy's name and page text there too.
const page = globalThis as { __stimToys?: Promise<Record<string, unknown> | null> };
const toys = page.__stimToys ?? fetch(new URL('../../toys.json', import.meta.url), { cache: 'no-cache' }).then(r => r.json());
page.__stimToys = toys.then(all => all && { ...all, [TOY]: all.transit }).catch(() => null);

export const ui = initPage({ id: TOY, silent: true, bar: {
  help: [['drag', 'Turn and tilt the block'], ['wheel or pinch', 'Zoom in at the pointer, or out to the whole block'], ['← → ↑ ↓', 'Turn and tilt in steps'], ['+ −', 'Zoom in steps'], ['Home', 'Look along the trench again']],
  settings: [
    placeRow(),
    { id: 'hour', label: 'Time of day', type: 'choice' as const, display: 'stepper' as const, value: chosen(), persist: true,
      options: [['noon', 'Noon'], ['afternoon', 'Afternoon'], ['golden', 'Golden hour'], ['dusk', 'Dusk']].map(([value, label]) => ({ value, label })),
      onPick: (v: string) => { DAY.goTo(HOURS[v as Hour]); tv.touch(); wake(); } },
    skyRow({ first: FIRST_SKY, weather: WEATHER, puddle: PUDDLE, draw, wake() { tv.touch(); wake(); } }),
    FILM.row(() => { draw(); wake(); }),
    { id: 'full-light', label: 'GI and ray tracing', hint: 'Bounced light, traced shadows, and all reflections: on the vehicles and in the puddles.', type: 'toggle' as const, group: 'Light', value: true, persist: true,
      onToggle: (on: boolean) => { LIGHTS.setFull(on); draw(); } },
  ],
  quality: true,
  reset: () => { VIEW.home(); wake(); },
  dev: [
    ...fxRows(DAYTIME_FX, HOUR, (k, v) => { if (k === 'hour') { DAY.set(v); draw(); } }, { only: ['hour'], persist: false }),
    ...fxRows(DAYLIGHT_FX, WORLD.values, () => { WORLD.tune(); DAY.apply(); draw(); }),
    ...fxRows(WEATHER_FX, { storm: WEATHER.conditions.storm }, (_k, v) => { WEATHER.set(v); PUDDLE.ready(draw); DAY.apply(); draw(); }, { only: ['storm'], persist: false }),
    ...fxRows(WETGROUND_FX, PUDDLE.values, () => { PUDDLE.tune(); draw(); }),
    ...fxRows(PUDDLEMIRROR_FX, PUDDLE.picture, () => draw()),
    ...fxRows(BLOCKRAIN_FX, RAIN.values, () => draw()),
    ...fxRows(BLOCKLIGHT_FX, LIT.values, k => { DAY.apply(k === 'room'); draw(); }),
    ...fxRows(BLOCKSHADE_FX, SHADE.values, () => { SHADE.tune(); draw(); }),
    ...fxRows(PROBEGI_FX, GI.values, k => { if (k === 'bias' || k === 'vis' || k === 'gain') GI.tune(); else GI.relight(); draw(); }),
    ...fxRows(SKIN_FX, SKIN.values, () => { SKIN.tune(); draw(); }),
    ...fxRows(VEHICLES_FX, V.values, () => { V.tune(); draw(); }, { only: ['mirror', 'trace', 'rays', 'inside', 'lamps', 'glass', 'tint', 'rate', 'damp', 'high'] }),
    ...fxRows(FOLK_FX, FIGURES.values, () => { FIGURES.tune(); draw(); }),
    ...fxRows(GRADE_FX, GRADE.values, () => { GRADE.tune(); draw(); }),
    ...(filmRows(FILM.film, TOY, draw) as SettingRow[]),
    camera('az', 'Bearing', [-180, 180, 1]),
    camera('el', 'Pitch', [0, 80, 0.5]),
    camera('zoom', 'Zoom', [0.1, 3, 0.01]),
    camera('dist', 'Distance (m)', [30, 400, 1]),
    camera('fov', 'Lens (degrees)', [10, 70, 1]),
    camera('lx', 'Look along', [-120, 110, 0.5]),
    camera('ly', 'Look at height', [-20, 20, 0.1]),
    camera('lz', 'Look at depth', [-100, 108, 0.5]),
    ...fxRows(CUTAWAY_FX, CUT.values, () => draw()),
    ...TRAFFIC_ROWS.map(([k, label, min, max, step]) => ({ id: `traffic-${k}`, label, group: 'Traffic sim', type: 'slider' as const, min, max, step, value: TRAFFIC[k], persist: true, onInput: (v: number) => { TRAFFIC[k] = v; } })),
    ...tv.devRows(),
  ],
} });
