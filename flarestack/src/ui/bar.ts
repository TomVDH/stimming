// The bar: the Hour choice, the Cut action, the Weather slider, Settings, and the camera rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { HOURS } from '../../../shared/daytime.js';
import { qs, renderer, save, saved, TOY } from '../setup.ts';
import { fxDev } from '../../../shared/fx-presets.js';
import { fxRows, fxValues } from '../../../shared/fxrows.js';
import { WEATHER_FX } from '../../../shared/weather-fx.js';
import { TUNE } from '../tune.ts';
import type { TuneKey } from '../tune.ts';
import { clock, far0, FAR_KM, flares, hour0, setFar, setHour } from '../scene/world.ts';
import type { FarKey, HourKey } from '../scene/world.ts';
import { FOG_MAX, retune, sendRogue, setFog, setWeather, WEATHER0 } from '../sea/sea.ts';
import { aim, CAM, CUTS, setCut } from '../view.ts';
import type { CamKey } from '../view.ts';
import { setFps, wake, filmRow, filmCut, filmNow } from '../loop.ts'; // film-trial
import { filmRows, flareRows } from '../../../shared/film-dev.js'; // film-trial
import type { SettingRow } from '../../../shared/stim.js'; // film-trial
import { flameDev } from '../scene/flame.ts';
import { precipDev, setPrecip } from '../scene/precip.ts';
import type { FallKey } from '../scene/precip.ts';
import { grainU } from '../post/grain.ts';
import { blast, blastU, resetBlast, triggerBlast } from '../scene/blast.ts';
import { sendStrike } from '../scene/lightning.ts';

const LABEL: Record<HourKey, string> = { now: 'Now', dawn: 'Dawn', day: 'Day', afternoon: 'Afternoon', golden: 'Golden', dusk: 'Dusk', blue: 'Blue', night: 'Night' };
const pick = (v: string) => { setHour(v as HourKey); save('hour', v); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});

const tuneRow = (id: TuneKey, label: string, min: number, max: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step: 0.01, value: TUNE[id], persist: true, group,
  onInput: (v: number) => { TUNE[id] = v; retune(); wake(); },
});
// The Weather slider brings the rain: dry, drizzle, rain, then a downpour.
// A pick in the Dev sheet holds until the slider moves again.
const rainAt = (k: number) => {
  const kind: FallKey = k < 0.45 ? 'none' : k < 0.6 ? 'drizzle' : k < 0.85 ? 'rain' : 'downpour';
  setPrecip(kind);
  if (ready) ui.setting?.('precip.kind')?.set(kind);
};
const weather = fxValues(WEATHER_FX, TOY);
weather.fog = Math.min(FOG_MAX, weather.fog);
const weatherChanged = (key: string) => {
  if (key === 'storm') {
    setWeather(weather.storm);
    rainAt(weather.storm);
    ui.slider?.set(weather.storm);
  } else {
    setFog(weather.fog / FOG_MAX);
    ui.setting('fog').set(weather.fog / FOG_MAX);
  }
  wake();
};
// A cut loads its point of view, and the Dev rows follow it.
// The shell may fire a stored pick before ui exists; ready guards that.
let ready = false;
const cut = (id: string) => {
  setCut(id);
  filmCut(); // film-trial
  if (!ready) return;
  for (const k of Object.keys(CAM) as CamKey[]) ui.setting?.(k)?.set(CAM[k]);
  wake();
};
const nextCut = () => {
  const i = CUTS.findIndex(c => c.id === ui.setting?.('cut')?.value);
  ui.setting?.('cut')?.set(CUTS[(i + 1) % CUTS.length].id, true);
};

// A flare's Style row moves its other rows.
const rowOf = (id: string): { set(v: number): void } => ui.setting(id);

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Hour', value: hour0,
    options: (['now', ...Object.keys(HOURS)] as HourKey[]).map(value => ({ value, label: LABEL[value] })),
    onPick: pick,
  },
  actions: [{ verb: 'cut', label: 'Cut', key: 'C', onPress: nextCut }],
  help: [['C', 'Cut to the next camera']],
  slider: { label: 'Weather', min: 0, max: 1, step: 0.01, value: weather.storm, onInput: (v: number) => ui.setting('weather.storm').set(v, true) },
  settings: [{
    id: 'cut', label: 'Camera cut', type: 'choice' as const, display: 'stepper' as const, value: CUTS[0].id, persist: true,
    options: CUTS.map(c => ({ value: c.id, label: c.label })), onPick: cut,
  }, {
    id: 'far', label: 'Far rig', type: 'choice' as const, value: far0, persist: true,
    options: (Object.keys(FAR_KM) as FarKey[]).map(value => ({ value, label: `${FAR_KM[value]} km` })),
    onPick: (v: string) => { setFar(v as FarKey); wake(); },
  }, {
    // Fog through the shared weather(k, { fog }); the page opens with none.
    id: 'fog', label: 'Fog', type: 'slider' as const, min: 0, max: 1, step: 0.01, value: weather.fog / FOG_MAX,
    onInput: (v: number) => ui.setting('weather.fog').set(FOG_MAX * v, true),
  }],
  quality: true,
  performance: [filmRow()], // film-trial
  reset: () => { ui.choice?.set('now', true); ui.slider?.set(WEATHER0, true); },
  dev: [
    ...(flareRows(flares, { pilot: 'Pilot flame', blast: 'Blast' }, rowOf, wake) as SettingRow[]),
    ...(filmRows(filmNow, 'flarestack', wake) as SettingRow[]), // film-trial
    // The Hour row sets any hour; the bar's Hour choice takes over again on a pick.
    { id: 'hourAt', label: 'Hour', type: 'slider' as const, min: 0, max: 24, step: 0.05, value: 12, group: 'Time',
      onInput: (v: number) => { clock.follow(false); clock.to(v); wake(); } },
    tuneRow('clear', 'Clear sky', 0, 1, 'Sky'),
    tuneRow('cloudLight', 'Cloud light', 0, 3),
    tuneRow('cloudSpeed', 'Cloud speed', 0, 4),
    ...fxRows(WEATHER_FX, weather, weatherChanged, { persist: fxDev(), range: { fog: [0, FOG_MAX, FOG_MAX * 0.01] } })
      .map(row => ({ ...row, group: WEATHER_FX.group })),
    tuneRow('waves', 'Wave height', 0, 2, 'Weather'),
    tuneRow('foam', 'Foam', 0, 2, 'Weather'),
    tuneRow('haze', 'Haze', 0.2, 3, 'Weather'),
    ...precipDev(wake),
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    camRow('az', 'Camera bearing', -180, 180, 1, 'Camera'),
    camRow('dist', 'Camera distance', 80, 5000, 1),
    camRow('y', 'Camera height', 2, 320, 0.5),
    camRow('ly', 'Look at height', -80, 140, 0.5),
    camRow('fov', 'Lens', 12, 70, 1),
    camRow('pan', 'Pan', -30, 30, 0.5),
    camRow('roll', 'Roll', -15, 15, 0.5),
    { id: 'grain', label: 'Grain', type: 'slider' as const, min: 0, max: 0.12, step: 0.005, value: grainU.uGrain.value, persist: true,
      onInput: (v: number) => { grainU.uGrain.value = v; wake(); } },
    { id: 'fps', label: 'FPS', type: 'choice' as const, display: 'segments' as const, value: '30', persist: true, group: 'Performance',
      options: [{ value: '24', label: '24' }, { value: '30', label: '30' }, { value: '75', label: '75' }],
      onPick: (v: string) => { setFps(+v); wake(); } },
    ...flameDev(wake),
    // The blast is a Dev tool for now: the first press blows the far rig up; the next one puts it back.
    { id: 'blow', label: 'Far rig', type: 'button' as const, text: 'Blow up / reset', group: 'Blast',
      onClick: () => { if (blast.t < 0) triggerBlast(); else resetBlast(); wake(); } },
    // Code red sends rogue waves on its own; this button sends one now.
    { id: 'rogue', label: 'Rogue wave', type: 'button' as const, text: 'Send one', group: 'Blast',
      onClick: () => { sendRogue(); wake(); } },
    { id: 'bolt', label: 'Lightning', type: 'button' as const, text: 'Strike now', group: 'Blast',
      onClick: () => { sendStrike(); wake(); } },
    { id: 'fireK', label: 'Fire light', type: 'slider' as const, min: 0, max: 0.3, step: 0.005, value: blastU.uBFireK.value, group: 'Blast',
      onInput: (v: number) => { blastU.uBFireK.value = v; wake(); } },
    { id: 'fireBody', label: 'Fire body', type: 'slider' as const, min: 0, max: 4, step: 0.05, value: blastU.uBBody.value, group: 'Blast',
      onInput: (v: number) => { blastU.uBBody.value = v; wake(); } },
    { id: 'wreck', label: 'Wreck fire', type: 'slider' as const, min: 0, max: 2, step: 0.05, value: blastU.uBWreck.value, group: 'Blast',
      onInput: (v: number) => { blastU.uBWreck.value = v; wake(); } },
  ],
} });
ready = true;
setWeather(weather.storm);
setFog(weather.fog / FOG_MAX);
// A saved fall overrides the storm until the next adjustment.
if (!qs.has('precip')) {
  if (fxDev() && saved('precip.kind') !== null) setPrecip(ui.setting('precip.kind').value as FallKey);
  else if (weather.storm !== WEATHER0) rainAt(weather.storm);
}
cut(ui.setting?.('cut')?.value ?? CUTS[0].id);
