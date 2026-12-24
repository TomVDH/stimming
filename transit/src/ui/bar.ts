// The bar: Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { TRAFFIC, TRAFFIC_ROWS } from '../../../shared/trafficsim.js';
import { renderer, TOY } from '../setup.ts';
import { CAM, home, put } from '../view.ts';
import type { CamKey } from '../view.ts';
import { fill, key, LIGHT, rear } from '../scene/world.ts';
import { INK } from '../scene/people.ts';
import { LOOK } from '../scene/kit.ts';
import { GLOW, PROBES, relight, tune } from '../scene/light.ts';
import { PROBEGI_FX } from '../../../shared/probegi-fx.js';
import { fxRows } from '../../../shared/fxrows.js';
import { CUT } from '../scene/cut.ts';
import { SKIN } from '../scene/skin.ts';
import { SPRINGS } from '../../../shared/vehicles/springs.js';
import { draw, tv, wake } from '../loop.ts';

const camRow = (id: CamKey, label: string, min: number, max: number, step: number) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group: 'Camera',
  onInput: (v: number) => { put(id, v); draw(); },
});
const springRow = (id: keyof typeof SPRINGS, label: string, min: number, max: number, step: number) => ({
  id: `spring-${id}`, label, type: 'slider' as const, min, max, step, value: SPRINGS[id], persist: true, group: 'Car springs',
  onInput: (v: number) => { SPRINGS[id] = v; },
});
const lightRow = (id: keyof typeof LIGHT, label: string) => ({
  id: `light-${id}`, label, type: 'slider' as const, min: 0, max: 8, step: 0.05, value: LIGHT[id], persist: true, group: 'Light',
  onInput: (v: number) => { LIGHT[id] = v; key.intensity = LIGHT.key; rear.intensity = LIGHT.rear; rear.visible = LIGHT.rear > 0; fill.intensity = LIGHT.fill; relight(); draw(); },
});

const glowRow = (id: keyof typeof GLOW, label: string, max: number, step: number) => ({
  id: `glow-${id}`, label, type: 'slider' as const, min: 0, max, step, value: GLOW[id], persist: true, group: 'Light',
  onInput: (v: number) => { GLOW[id] = v; if (id === 'sun') tune(); else relight(); draw(); },
});

export const ui = initPage({ id: TOY, silent: true, bar: {
  help: [['drag', 'Turn and tilt the block'], ['wheel or pinch', 'Zoom in at the pointer, or out a little'], ['← → ↑ ↓', 'Turn and tilt in steps'], ['+ −', 'Zoom in steps'], ['Home', 'See the square again']],
  quality: true,
  reset: () => { home(); wake(); },
  dev: [
    lightRow('key', 'Key light'),
    lightRow('rear', 'Rear light'),
    lightRow('fill', 'Sky fill'),
    glowRow('room', 'Ceilings underground', 6, 0.05),
    glowRow('sun', 'Sun shadow: soft edge', 0.2, 0.002),
    ...fxRows(PROBEGI_FX, PROBES, k => { if (k === 'bias' || k === 'vis' || k === 'gain') tune(); else relight(); draw(); }),
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; draw(); } },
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
    ...([['shine', 'Vehicles: mirror', 2], ['inside', 'Vehicles: light inside', 2], ['lamps', 'Vehicles: lamps', 6], ['glass', 'Vehicles: glass', 1]] as const).map(([k, label, max]) => (
      { id: `look-${k}`, label, type: 'slider' as const, min: 0, max, step: 0.01, value: LOOK[k].value, persist: true, group: 'Vehicles',
        onInput: (v: number) => { LOOK[k].value = v; draw(); } })),
    springRow('rate', 'Springs: bounce (a second)', 0.6, 3, 0.05),
    springRow('damp', 'Springs: damper', 0.05, 1, 0.01),
    springRow('high', 'Springs: weight height (m)', 0.2, 1.2, 0.05),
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
    camRow('far', 'Zoom out limit', 1, 2, 0.05),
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
