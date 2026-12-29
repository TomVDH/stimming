// The bar: Reset, the help, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import type { SettingRow } from '../../../shared/stim.js';
import { TOY } from '../setup.ts';
import { FLIGHT } from '../flight.ts';
import { aim, CAM } from '../view.ts';
import type { CamKey } from '../view.ts';
import { draw, reset, setWind, wake } from '../loop.ts';
import type { WindKind } from '../flight.ts';
import { LIGHT, relight, SKYV } from '../scene/world.ts';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { moduleRows } from '../../../shared/devrows.js';
import { fxRows } from '../../../shared/fxrows.js';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], persist: true, group,
  onInput: (v: number) => { CAM[id] = v; aim(); draw(); },
});
const flightRow = (id: keyof typeof FLIGHT, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: FLIGHT[id], persist: true, group,
  onInput: (v: number) => { FLIGHT[id] = v; wake(); },
});

const relit = () => { relight(); draw(); };

// The wind pick persists per browser; storage is optional.
const WIND_KEY = `stimming.${TOY}.wind`;
const WINDS: [WindKind, string][] = [['off', 'Off'], ['light', 'Light'], ['gusty', 'Gusty']];
const saved = (() => { try { return localStorage.getItem(WIND_KEY); } catch { return null; } })();
const wind0 = WINDS.find(w => w[0] === saved)?.[0] ?? 'off';
const pickWind = (v: string) => {
  const kind = WINDS.find(w => w[0] === v)?.[0] ?? 'off';
  setWind(kind);
  try { localStorage.setItem(WIND_KEY, kind); } catch { /* storage is optional */ }
};

initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Wind', value: wind0, display: 'segments',
    options: WINDS.map(([value, label], i) => ({ value, label, key: String(i + 1) })),
    onPick: pickWind,
  },
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['drag down, flick up', 'Throw'], ['flick sideways', 'Aim left or right'], ['tap', 'Catch: one try each pass'], ['into the wind', 'Aim there to bring it home'], ['1 2 3', 'Wind off, light or gusty'], ['R', 'Boomerang back in the hand']],
  quality: true,
  reset,
  dev: [
    flightRow('radius', 'Turn radius, m', 6, 20, 0.5, 'Flight'),
    flightRow('drag', 'Drag', 0.0004, 0.004, 0.0001),
    flightRow('climb', 'Climb', 0.06, 0.2, 0.001),
    camRow('eye', 'Eye height', 1, 2.4, 0.05, 'Camera'),
    camRow('fov', 'Lens', 35, 80, 1),
    camRow('pitch', 'Rest tilt', -0.3, 0.3, 0.01),
    camRow('follow', 'Head speed', 1, 12, 0.5),
    // The shared modules' own groups: Daytime's hour, Sky's cloud cover.
    ...fxRows(DAYTIME_FX, LIGHT, relit, { only: ['hour'] }) as SettingRow[],
    ...moduleRows('sky', SKYV, relit, { only: ['skCover'] }) as SettingRow[],
  ],
} });
setWind(wind0);
