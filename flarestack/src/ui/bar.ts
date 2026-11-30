// The bar: the Hour choice, the Weather slider, Settings, and the camera rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { HOURS } from '../../../shared/daytime.js';
import { save, TOY } from '../setup.ts';
import { hour0, setHour } from '../scene/world.ts';
import type { HourKey } from '../scene/world.ts';
import { setWeather, WEATHER0 } from '../scene/sea.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { wake } from '../loop.ts';

const LABEL: Record<HourKey, string> = { now: 'Now', dawn: 'Dawn', day: 'Day', afternoon: 'Afternoon', golden: 'Golden', dusk: 'Dusk', blue: 'Blue', night: 'Night' };
const pick = (v: string) => { setHour(v as HourKey); save('hour', v); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], persist: true, group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Hour', value: hour0,
    options: (['now', ...Object.keys(HOURS)] as HourKey[]).map(value => ({ value, label: LABEL[value] })),
    onPick: pick,
  },
  slider: { label: 'Weather', min: 0, max: 1, step: 0.01, value: WEATHER0, onInput: (v: number) => { setWeather(v); wake(); } },
  quality: true,
  reset: () => { ui.choice?.set('now', true); ui.slider?.set(WEATHER0, true); },
  dev: [
    camRow('az', 'Camera bearing', -180, 180, 1, 'Camera'),
    camRow('dist', 'Camera distance', 80, 900, 1),
    camRow('y', 'Camera height', 2, 120, 0.5),
    camRow('ly', 'Look at height', 0, 120, 0.5),
    camRow('fov', 'Lens', 15, 70, 1),
  ],
} });
// A stored Dev value replaces the default point of view.
for (const k of Object.keys(CAM) as CamKey[]) CAM[k] = ui.setting?.(k)?.value ?? CAM[k];
