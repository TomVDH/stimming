// The bar: the View choice, Settings with Junction, Hour and Quality, and camera and hour rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { qs, save, saved, TOY } from '../setup.ts';
import { HOURS } from '../../../shared/daytime.js';
import { clock, hour0, isHour, pickHour, showSite } from '../world.ts';
import { loadSite } from '../city/site.ts';
import type { HourKey } from '../world.ts';
import { aim, CAM, isView, setView, viewJSON, VIEWS, zoomHome } from '../view.ts';
import type { CamKey, ViewKey } from '../view.ts';
import { redraw, wake } from '../loop.ts';

const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); redraw(); },
});

// The clipboard needs a secure page; the console keeps a copy either way.
const copy = (text: string) => {
  console.info(text);
  navigator.clipboard?.writeText(text).catch(() => { /* the console copy stands */ });
};

const HOUR_LABEL: Record<HourKey, string> = { now: 'Now', dawn: 'Dawn', day: 'Day', afternoon: 'Afternoon', golden: 'Golden', dusk: 'Dusk', blue: 'Blue', night: 'Night' };
// The shell fires a stored Hour before the page is ready; that one snaps.
let ready = false;
const hourPick = (v: string) => { if (isHour(v)) { pickHour(v, !ready); redraw(); } };

// The junctions baked so far; the others join one at a time.
const JUNCTIONS = [{ value: 'ginza', label: 'Ginza' }, { value: 'shibuya', label: 'Shibuya' }, { value: 'causeway', label: 'Causeway Bay' }, { value: 'ximen', label: 'Ximending' }, { value: 'antwerp', label: 'Keyserlei' }, { value: 'brussels', label: 'Flagey' }, { value: 'ghent', label: 'Zuid' }, { value: 'liege', label: 'Saint-Lambert' }];
let site = 'ginza';
// The stored pick arrives before the page is ready; boot opens it.
const sitePick = (v: string) => {
  if (!JUNCTIONS.some(j => j.value === v) || v === site) return;
  site = v;
  if (!ready) return;
  loadSite(v).then(s => { showSite(s); zoomHome(true); redraw(); wake(); }).catch(err => console.error(err));
};
// QA can open any baked site with ?site=<id>.
export const site0 = () => qs.get('site') ?? site;

const kept = saved('view');
const view0: ViewKey = isView(kept) ? kept : 'top';
setView(view0);
const pickView = (v: string) => {
  if (!isView(v)) return;
  setView(v);
  save('view', v);
  redraw();
};

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'View', value: view0, display: 'segments',
    options: VIEWS.map((v, i) => ({ value: v.id, label: v.label, key: String(i + 1) })),
    onPick: pickView,
  },
  help: [['1 2', 'Top or iso view'], ['Scroll, pinch, + -', 'Zoom'], ['Drag', 'Look around'], ['0', 'Back to the whole view'], ['Tap a corner', 'A bigger crowd at the next green']],
  settings: [{
    id: 'site', label: 'Junction', type: 'choice' as const, display: 'stepper' as const, value: 'ginza', persist: true,
    options: JUNCTIONS, onPick: sitePick,
  }, {
    id: 'hour', label: 'Hour', type: 'choice' as const, display: 'stepper' as const, value: hour0, persist: true,
    options: (['now', ...Object.keys(HOURS)] as HourKey[]).map(value => ({ value, label: HOUR_LABEL[value] })),
    onPick: hourPick,
  }],
  quality: true,
  reset: () => { ui.choice?.set('top', true); ui.setting?.('hour')?.set('dusk', true); zoomHome(true); },
  dev: [
    // The Hour row sets any hour; the Hour setting takes over again on a pick.
    { id: 'hourAt', label: 'Hour', type: 'slider' as const, min: 0, max: 24, step: 0.05, value: clock.hour, group: 'Time',
      onInput: (v: number) => { pickHour(v, true); redraw(); } },
    camRow('h', 'Top height', 120, 1200, 1, 'Top camera'),
    camRow('fov', 'Top lens', 10, 70, 1),
    camRow('az', 'Top bearing', -180, 180, 1),
    camRow('tx', 'Top east', -150, 150, 1),
    camRow('tz', 'Top south', -150, 150, 1),
    camRow('span', 'Iso span', 80, 700, 1, 'Iso camera'),
    camRow('elev', 'Iso height', 10, 89, 0.5),
    camRow('isoAz', 'Iso bearing', -180, 180, 1),
    camRow('ix', 'Iso east', -150, 150, 1),
    camRow('iz', 'Iso south', -150, 150, 1),
    { id: 'copyView', label: 'Both views', type: 'button' as const, text: 'Copy view JSON', group: 'Lock in',
      onClick: () => { copy(viewJSON()); } },
  ],
} });
ready = true;
