// The bar: the Hour choice, the Cut action, the Weather slider, Settings, and the camera rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { HOURS } from '../../../shared/daytime.js';
import { save, TOY } from '../setup.ts';
import { far0, FAR_KM, hour0, setFar, setHour } from '../scene/world.ts';
import type { FarKey, HourKey } from '../scene/world.ts';
import { setWeather, WEATHER0 } from '../sea/sea.ts';
import { aim, CAM, CUTS, setCut } from '../view.ts';
import type { CamKey } from '../view.ts';
import { setFps, wake } from '../loop.ts';
import { flameDev } from '../scene/flame.ts';
import { grainU } from '../post/grain.ts';

const LABEL: Record<HourKey, string> = { now: 'Now', dawn: 'Dawn', day: 'Day', afternoon: 'Afternoon', golden: 'Golden', dusk: 'Dusk', blue: 'Blue', night: 'Night' };
const pick = (v: string) => { setHour(v as HourKey); save('hour', v); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});

// A cut loads its point of view, and the Dev rows follow it.
// The shell may fire a stored pick before ui exists; ready guards that.
let ready = false;
const cut = (id: string) => {
  setCut(id);
  if (!ready) return;
  for (const k of Object.keys(CAM) as CamKey[]) ui.setting?.(k)?.set(CAM[k]);
  wake();
};
const nextCut = () => {
  const i = CUTS.findIndex(c => c.id === ui.setting?.('cut')?.value);
  ui.setting?.('cut')?.set(CUTS[(i + 1) % CUTS.length].id, true);
};

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Hour', value: hour0,
    options: (['now', ...Object.keys(HOURS)] as HourKey[]).map(value => ({ value, label: LABEL[value] })),
    onPick: pick,
  },
  actions: [{ verb: 'cut', label: 'Cut', key: 'C', onPress: nextCut }],
  slider: { label: 'Weather', min: 0, max: 1, step: 0.01, value: WEATHER0, onInput: (v: number) => { setWeather(v); wake(); } },
  settings: [{
    id: 'cut', label: 'Camera cut', type: 'choice' as const, display: 'stepper' as const, value: CUTS[0].id, persist: true,
    options: CUTS.map(c => ({ value: c.id, label: c.label })), onPick: cut,
  }, {
    id: 'far', label: 'Far rig', type: 'choice' as const, value: far0, persist: true,
    options: (Object.keys(FAR_KM) as FarKey[]).map(value => ({ value, label: `${FAR_KM[value]} km` })),
    onPick: (v: string) => { setFar(v as FarKey); wake(); },
  }],
  quality: true,
  reset: () => { ui.choice?.set('now', true); ui.slider?.set(WEATHER0, true); },
  dev: [
    camRow('az', 'Camera bearing', -180, 180, 1, 'Camera'),
    camRow('dist', 'Camera distance', 80, 5000, 1),
    camRow('y', 'Camera height', 2, 320, 0.5),
    camRow('ly', 'Look at height', -80, 140, 0.5),
    camRow('fov', 'Lens', 12, 70, 1),
    camRow('pan', 'Pan', -30, 30, 0.5),
    camRow('roll', 'Roll', -15, 15, 0.5),
    { id: 'grain', label: 'Grain', type: 'slider' as const, min: 0, max: 0.12, step: 0.005, value: grainU.uGrain.value, persist: true, group: 'Look',
      onInput: (v: number) => { grainU.uGrain.value = v; wake(); } },
    { id: 'fps', label: 'FPS', type: 'choice' as const, display: 'segments' as const, value: '30', persist: true, group: 'Performance',
      options: [{ value: '24', label: '24' }, { value: '30', label: '30' }, { value: '75', label: '75' }],
      onPick: (v: string) => { setFps(+v); wake(); } },
    ...flameDev(wake),
  ],
} });
// The stored cut sets the first point of view.
ready = true;
cut(ui.setting?.('cut')?.value ?? CUTS[0].id);
