// The Advanced graphics switches: one set of names, in one order, for every toy with costly light. Pure: no renderer and no page here.
// A toy names the switches that it has. The shell draws them under one head in the Settings (BarSpec.graphics).
//
//   const G = makeGraphics({ toy: 'transit', base: { gi: false, ao: true, rays: false, ssr: true }, apply: flags => lights.setLight(flags) });
//   const ui = initPage({ id: 'transit', bar: { graphics: G.rows, ... } });
//   G.mount(ui);
//   G.preset({ gi: true, ao: true, rays: true, ssr: true });   // a level of detail sets them all
import type { BarUI, ToggleRow } from './stim.js';

/** gi is bounced light, ao the shade in corners, rays traced shadows and reflections, and ssr reflections of the picture itself. */
export type GraphicsSwitch = 'gi' | 'ao' | 'rays' | 'ssr';
export type GraphicsFlags = Partial<Record<GraphicsSwitch, boolean>>;
/** The switches in their order. */
export const GRAPHICS: Record<GraphicsSwitch, { label: string; hint: string }> = {
  gi: { label: 'Global illumination', hint: 'Light that bounces off walls and ground.' },
  ao: { label: 'Ambient occlusion', hint: 'Soft shade in corners and under things.' },
  rays: { label: 'Ray tracing', hint: 'Traced shadows and reflections. The slowest one.' },
  ssr: { label: 'Screen reflections', hint: 'Mirrors only what is in the picture. Ray tracing takes its place.' },
};
const ORDER = Object.keys(GRAPHICS) as GraphicsSwitch[];
/** The id of a switch's row. The shell saves it as stimming.<toy>.<id>. */
export const rowOf = (k: GraphicsSwitch) => `gfx-${k}`;

/** Makes the switches. base holds each switch that the toy has, and where it starts. A saved choice wins over it. apply takes all of them after each change. */
export function makeGraphics({ toy, base, apply, store = null }: { toy: string; base: GraphicsFlags; apply: (flags: GraphicsFlags) => void; store?: Pick<Storage, 'getItem'> | null }) {
  const has = ORDER.filter(k => k in base), now: GraphicsFlags = {};
  for (const k of has) {
    let saved: string | null = null;
    try { saved = (store ?? localStorage).getItem(`stimming.${toy}.${rowOf(k)}`); } catch { /* storage is off */ }
    now[k] = saved === '1' ? true : saved === '0' ? false : !!base[k];
  }
  let page: Pick<BarUI, 'setting'> | null = null;
  // Traced reflections stand in for those of the picture, so that switch rests.
  function rest() {
    const row = page?.setting(rowOf('ssr'));
    if (row) row.disabled = !!now.rays;
  }
  const rows = has.map((k): ToggleRow => ({
    id: rowOf(k), type: 'toggle', ...GRAPHICS[k], value: !!now[k], persist: true,
    onToggle(on) { now[k] = on; rest(); apply({ ...now }); },
  }));
  /** Takes the page's controls, once they stand. */
  function mount(ui: Pick<BarUI, 'setting'>) { page = ui; rest(); }
  /** Sets the switches from a level of detail, and saves them. */
  function preset(flags: GraphicsFlags) {
    for (const k of has) {
      if (flags[k] === undefined) continue;
      now[k] = flags[k];
      page?.setting(rowOf(k))?.set(now[k]);
    }
    rest();
    apply({ ...now });
  }
  return { now, rows, mount, preset };
}
export type Graphics = ReturnType<typeof makeGraphics>;
