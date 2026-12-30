// The rolls: which toys stand on which side, by series.
export interface Toy { name: string; tag: string | null; number: number | null; series: string | null; version: string | null; accent: string | null; emblem: string | null; archive?: boolean; slate?: boolean }
export interface Series { name: string; icon: string; color: string }
export type Side = 'toys' | 'vistas';
export interface Roll { key: string; name: string; ids: string[]; series: string | null; color: string }

const VISTA_SERIES = ['vistas', 'outthere'];
// These three have no series in toys.json. The prototype places them; Tom rules.
const PLACED: Record<string, string> = { gasgiant: 'outthere', icebreach: 'vistas', rosewindow: 'light' };
// Deep Field is in the Slate, and the live dial deals it.
const EXTRA = ['deepfield'];
const PAGES: Record<string, string> = { postcard: 'eastvan/postcard/' };

export const pageOf = (id: string) => PAGES[id] ?? `${id}/`;

export function rolls(toys: Record<string, Toy>, series: Record<string, Series>): Record<Side, Roll[]> {
  const home = (id: string) => PLACED[id] ?? toys[id].series ?? '';
  const ids = Object.keys(toys)
    .filter((id) => EXTRA.includes(id) || (toys[id].version && !toys[id].archive && !toys[id].slate))
    .sort((a, b) => (toys[a].number ?? 999) - (toys[b].number ?? 999));
  const side = (vista: boolean): Roll[] => {
    const mine = ids.filter((id) => VISTA_SERIES.includes(home(id)) === vista);
    const by = Object.keys(series).map((key) => ({ key, name: series[key].name, series: key, color: series[key].color, ids: mine.filter((id) => home(id) === key) }));
    return [{ key: 'all', name: 'All', series: null, color: 'oklch(0.94 0.008 275)', ids: mine }, ...by.filter((r) => r.ids.length)];
  };
  return { toys: side(false), vistas: side(true) };
}
