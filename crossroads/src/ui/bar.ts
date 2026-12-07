// The bar: How to play, Quality, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { state } from '../state.ts';
import { CYCLE } from '../signal.ts';
import { LOOK } from '../head.ts';
import { CAM, goal, setGoal, WIDE } from '../view.ts';
import type { CamKey } from '../view.ts';
import { FILAMENT, wake } from '../loop.ts';
import { BLOOM, setBloom } from '../post.ts';

type Num = { [k: string]: number };
const row = (obj: Num, id: string, key: string, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: obj[key], persist: true, group,
  onInput: (v: number) => { obj[key] = v; wake(); },
});
// Camera rows move the goal, so the view eases there.
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { if (id === 'fov') CAM.fov = v; else goal[id] = v; wake(); },
});
const wide = () => { setGoal(WIDE.az, WIDE.el, WIDE.dist); wake(); };

export const ui = initPage({ id: TOY, silent: true, bar: {
  help: [['drag', 'Walk round the light'], ['wheel or pinch', 'Walk in or out'], ['arrows', 'Turn'], ['+ −', 'Walk in or out']],
  quality: true,
  reset: wide,
  dev: [
    row(LOOK, 'glow', 'glow', 'Lamp glow', 0, 30, 0.1, 'Lamps'),
    row(LOOK, 'halo', 'halo', 'Glow in the air', 0, 3, 0.01),
    row(LOOK, 'pool', 'pool', 'Light on the road', 0, 60, 0.5),
    row(LOOK, 'visor', 'visor', 'Visor glow', 0, 3, 0.01),
    row(LOOK, 'bowl', 'bowl', 'Reflector glow', 0, 8, 0.05),
    row(LOOK, 'coil', 'coil', 'Filament', 0, 200, 1),
    row(LOOK, 'flare', 'flare', 'Flare streaks', 0, 3, 0.01),
    { id: 'tau', label: 'Filament, ms', type: 'slider' as const, min: 0, max: 300, step: 1, value: FILAMENT.tau * 1000, persist: true,
      onInput: (v: number) => { FILAMENT.tau = Math.max(0.001, v / 1000); wake(); } },
    row(CYCLE, 'green', 'green', 'Green, s', 2, 60, 1, 'Signal'),
    row(CYCLE, 'amber', 'amber', 'Amber, s', 1, 10, 0.5),
    row(CYCLE, 'red', 'red', 'Red, s', 2, 60, 1),
    row(state as unknown as Num, 'hour', 'hour', 'Hour', 0, 24, 0.1),
    ...([['strength', 'Bloom', 0, 3, 0.01], ['radius', 'Bloom spread', 0, 1, 0.01], ['threshold', 'Bloom threshold', 0, 4, 0.01], ['dirt', 'Lens dirt', 0, 5, 0.05]] as [keyof typeof BLOOM, string, number, number, number][])
      .map(([id, label, min, max, step], i) => ({
        id, label, type: 'slider' as const, min, max, step, value: BLOOM[id], persist: true, group: i ? undefined : 'Glow',
        onInput: (v: number) => { BLOOM[id] = v; setBloom(); wake(); },
      })),
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.2, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    camRow('az', 'Camera bearing', -180, 180, 1, 'Camera'),
    camRow('el', 'Camera height, degrees', -4, 70, 0.5),
    camRow('dist', 'Camera distance', 1, 45, 0.05),
    camRow('fov', 'Lens', 15, 70, 1),
  ],
} });
