// The bar: How to play, Quality, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { qs, renderer, TOY } from '../setup.ts';
import { state } from '../state.ts';
import { CYCLE } from '../signal.ts';
import { LOOK } from '../head.ts';
import { CAM, goal, setGoal, WIDE } from '../view.ts';
import type { CamKey } from '../view.ts';
import { FILAMENT, pickRegion, wake } from '../loop.ts';
import { SPECS } from '../regions.ts';
import type { Spec } from '../regions.ts';
import type { Region } from '../signal.ts';
import { BLOOM, setBloom } from '../post.ts';
import { PHOTO } from '../photo.ts';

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

// One lamp in a tile: a disc, or the lamp's own shape.
function mark(g: string, x: number, y: number, f: string) {
  const dark = `<circle cx="${x}" cy="${y}" r="8" fill="#0c0d0e"/>`;
  switch (g) {
    case 'square': return `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="${f}"/>`;
    case 'diamond': return `<path d="M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}L${x - 8} ${y}Z" fill="${f}"/>`;
    case 'heart': return `<path d="M${x} ${y + 7}C${x - 11} ${y - 1} ${x - 5} ${y - 9} ${x} ${y - 3}C${x + 5} ${y - 9} ${x + 11} ${y - 1} ${x} ${y + 7}Z" fill="${f}"/>`;
    case 'barH': return dark + `<rect x="${x - 6}" y="${y - 1.5}" width="12" height="3" fill="${f}"/>`;
    case 'barV': return dark + `<rect x="${x - 1.5}" y="${y - 6}" width="3" height="12" fill="${f}"/>`;
    case 'dot': return dark + `<circle cx="${x}" cy="${y}" r="3" fill="${f}"/>`;
    default: return `<circle cx="${x}" cy="${y}" r="8" fill="${f}"/>`;
  }
}

// A small head drawing for each region's tile.
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
function glyph(s: Spec) {
  const h = s.heads[0], n = h.sections.length;
  const [w, hh] = h.horizontal ? [n * 22 + 6, 28] : [28, n * 22 + 6];
  const dots = h.sections.map((sec, i) => {
    const c = h.horizontal ? [17 + i * 22, 14] : [14, 17 + i * 22];
    return mark(sec.glyph ?? 'ball', c[0], c[1], hex(s.light[sec.lamp] ?? 0xffffff));
  }).join('');
  const plate = s.plate ? `<rect x="-5" y="-5" width="${w + 10}" height="${hh + 10}" rx="5" fill="${hex(s.plate.color)}" stroke="${hex(s.plate.border)}" stroke-width="3"/>` : '';
  return `<svg viewBox="-8 -8 ${w + 16} ${hh + 16}" width="100%" height="100%">${plate}<rect width="${w}" height="${hh}" rx="5" fill="${hex(s.housing)}"/>${dots}</svg>`;
}

// The region persists per browser; storage is optional.
const REGION_KEY = `stimming.${TOY}.region`;
const stored = (() => { try { return localStorage.getItem(REGION_KEY); } catch { return null; } })();
// ?region=xx opens one region without touching the stored pick.
const asked = qs.get('region');
state.region = (SPECS.find(s => s.id === asked)?.id ?? SPECS.find(s => s.id === stored)?.id ?? 'be') as Region;
const pick = (id: string) => {
  if (id === state.region && state.ready) return;
  try { localStorage.setItem(REGION_KEY, id); } catch { /* storage is optional */ }
  if (state.ready) pickRegion(id as Region); else state.region = id as Region;
};

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Signal', value: state.region, ribbon: true,
    options: SPECS.map(s => ({ value: s.id, label: s.name, about: s.about, preview: glyph(s) })),
    onPick: pick,
  },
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
    row(LOOK, 'led', 'led', 'LED board', 0, 60, 0.5),
    row(LOOK, 'flare', 'flare', 'Glow core', 0, 3, 0.01),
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
    row(PHOTO, 'grain', 'grain', 'Film grain', 0, 0.15, 0.001),
    row(PHOTO, 'vignette', 'vignette', 'Vignette', 0, 1, 0.01),
    row(PHOTO, 'fringe', 'fringe', 'Colour fringes', 0, 0.02, 0.0005),
    camRow('az', 'Camera bearing', -180, 180, 1, 'Camera'),
    camRow('el', 'Camera height, degrees', -4, 70, 0.5),
    camRow('dist', 'Camera distance', 1, 45, 0.05),
    camRow('fov', 'Lens', 15, 70, 1),
  ],
} });
