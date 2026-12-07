// The bar: the Reset action, Settings, and the tuning rows in the Dev sheet.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { state } from '../state.ts';
import { newBlank } from '../piece.ts';
import { setTool, TOOL } from '../tool.ts';
import { TOOLS, toolOf, toolSwatch } from '../tools.ts';
import type { ToolKey } from '../tool.ts';
import { aim, CAM, setView, VIEWS } from '../view.ts';
import type { CamKey } from '../view.ts';
import { CHATTER, LOAD, MOTOR, onMotor, setMotor, wake } from '../loop.ts';
import { GRAIN, setWood, woodU } from '../wood.ts';
import { KINDS, kindOf, swatch } from '../woods.ts';
import { LAMP, setLamp } from '../scene/lamp.ts';
import type { LampKey } from '../scene/lamp.ts';
import { fill } from '../scene/world.ts';
import { SHAVE, sweep } from '../scene/shavings.ts';
import { clearDust, DUST } from '../scene/dust.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const blank = () => { newBlank(); sweep(); clearDust(); wake(); };
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: CAM[id], group,
  onInput: (v: number) => { CAM[id] = v; aim(); wake(); },
});
// The tool sets feed and nose width, so only reach persists.
const toolRow = (id: ToolKey, label: string, min: number, max: number, step: number, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value: TOOL[id], persist: id === 'reach', group,
  onInput: (v: number) => { TOOL[id] = v; wake(); },
});

// The wood persists per browser; storage is optional.
const WOOD_KEY = `stimming.${TOY}.wood`;
let woodNow = kindOf((() => { try { return localStorage.getItem(WOOD_KEY); } catch { return null; } })());
setWood(woodNow);
newBlank();
// A pick puts a fresh blank of that wood on the lathe.
const pickWood = (id: string) => {
  woodNow = kindOf(id);
  try { localStorage.setItem(WOOD_KEY, woodNow.id); } catch { /* storage is optional */ }
  setWood(woodNow);
  blank();
  const a = ui.action('wood');
  a.label = woodNow.name;
};
// The tool persists per browser, as the wood does.
const TOOL_KEY = `stimming.${TOY}.tool`;
let toolNow = toolOf((() => { try { return localStorage.getItem(TOOL_KEY); } catch { return null; } })());
setTool(toolNow);
const pickTool = (id: string) => {
  toolNow = toolOf(id);
  try { localStorage.setItem(TOOL_KEY, toolNow.id); } catch { /* storage is optional */ }
  setTool(toolNow);
  ui.action('tool').label = toolNow.name;
  ui.setting?.('feed')?.set(TOOL.feed);
  ui.setting?.('half')?.set(TOOL.half);
  wake();
};
const TOOL_TRAY = TOOLS.map(k => ({ value: k.id, label: k.name, group: k.shape === 'flat' ? 'Chisels' : 'Gouges', about: k.about, preview: toolSwatch(k) }));
const WOOD_TRAY = KINDS.map(k => ({ value: k.id, label: k.name, group: k.group, about: k.about, preview: swatch(k) }));

// The view persists per browser; storage is optional.
const VIEW_KEY = `stimming.${TOY}.view`;
const saved = (() => { try { return localStorage.getItem(VIEW_KEY); } catch { return null; } })();
const view0 = VIEWS.some(v => v.id === saved) ? saved ?? VIEWS[0].id : VIEWS[0].id;
// A view loads its point of view, and the Dev rows follow it.
// The shell may fire a stored pick before ui exists; ready guards that.
let ready = false;
const pickView = (id: string) => {
  setView(id);
  try { localStorage.setItem(VIEW_KEY, id); } catch { /* storage is optional */ }
  if (ready) for (const k of Object.keys(CAM) as CamKey[]) ui.setting?.(k)?.set(CAM[k]);
  wake();
};

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'View', value: view0, display: 'segments',
    options: VIEWS.map((v, i) => ({ value: v.id, label: v.label, key: String(i + 1) })),
    onPick: pickView,
  },
  actions: [
    { verb: 'wood', label: woodNow.name, key: 'W', onPress: () => { const t = ui.action('wood').tray; t?.open(!t.isOpen); }, tray: {
      ribbon: true, title: 'Wood', closeKey: 'W', options: WOOD_TRAY, get: () => woodNow.id, onPick: pickWood,
    } },
    { verb: 'tool', label: toolNow.name, key: 'T', onPress: () => { const t = ui.action('tool').tray; t?.open(!t.isOpen); }, tray: {
      ribbon: true, title: 'Tool', closeKey: 'T', options: TOOL_TRAY, get: () => toolNow.id, onPick: pickTool,
    } },
    { verb: 'motor', label: 'Motor', key: 'Space', onPress: () => setMotor(!state.motor) },
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: blank },
  ],
  help: [['W', 'Pick a wood'], ['T', 'Pick a tool'], ['Space', 'Motor on or off'], ['hold + move', 'Cut the wood'], ['higher', 'Cut deeper'], ['1 2 3', 'Close, iso or wide view'], ['R', 'Fresh blank']],
  quality: true,
  reset: blank,
  dev: [
    { id: 'rps', label: 'Spin, turns a second', type: 'slider' as const, min: 0.5, max: 12, step: 0.1, value: state.rps, persist: true, group: 'Lathe',
      onInput: (v: number) => { state.rps = v; wake(); } },
    { id: 'up', label: 'Run-up, seconds', type: 'slider' as const, min: 0.2, max: 10, step: 0.1, value: MOTOR.up, persist: true,
      onInput: (v: number) => { MOTOR.up = v; wake(); } },
    { id: 'down', label: 'Run-down, seconds', type: 'slider' as const, min: 0.2, max: 15, step: 0.1, value: MOTOR.down, persist: true,
      onInput: (v: number) => { MOTOR.down = v; wake(); } },
    { id: 'sag', label: 'Load, most speed lost', type: 'slider' as const, min: 0, max: 0.95, step: 0.01, value: LOAD.sag, persist: true,
      onInput: (v: number) => { LOAD.sag = v; } },
    { id: 'chatter', label: 'Chatter', type: 'slider' as const, min: 0, max: 0.03, step: 0.001, value: CHATTER.tool, persist: true,
      onInput: (v: number) => { CHATTER.tool = v; CHATTER.view = v * 2 / 3; } },
    toolRow('feed', 'Feed', 0.05, 2, 0.01, 'Chisel'),
    toolRow('half', 'Nose half width', 0.01, 0.2, 0.005),
    toolRow('reach', 'Reach', 0.1, 1.5, 0.01),
    { id: 'shave', label: 'Shavings', type: 'slider' as const, min: 0, max: 4, step: 0.05, value: SHAVE.amount, persist: true,
      onInput: (v: number) => { SHAVE.amount = v; } },
    { id: 'dustcut', label: 'Dust', type: 'slider' as const, min: 0, max: 4, step: 0.05, value: DUST.amount, persist: true,
      onInput: (v: number) => { DUST.amount = v; } },
    { id: 'shutter', label: 'Spin blur', type: 'slider' as const, min: 0, max: 5, step: 0.05, value: GRAIN.shutter, persist: true, group: 'Wood',
      onInput: (v: number) => { GRAIN.shutter = v; wake(); } },
    { id: 'skin', label: 'Old skin', type: 'slider' as const, min: 0.3, max: 1, step: 0.01, value: woodU.uSkin.value, persist: true,
      onInput: (v: number) => { woodU.uSkin.value = v; wake(); } },
    { id: 'bump', label: 'Relief', type: 'slider' as const, min: 0, max: 0.02, step: 0.0005, value: woodU.uBump.value, persist: true,
      onInput: (v: number) => { woodU.uBump.value = v; wake(); } },
    { id: 'rings', label: 'Rings', type: 'slider' as const, min: 4, max: 60, step: 0.5, value: woodU.uRings.value,
      onInput: (v: number) => { woodU.uRings.value = v; wake(); } },
    ...([['power', 'Lamp power', 0, 40, 0.5], ['angle', 'Lamp cone', 0.2, 1.2, 0.01], ['soft', 'Lamp edge', 0, 1, 0.01]] as [LampKey, string, number, number, number][])
      .map(([id, label, min, max, step], i) => ({
        id, label, type: 'slider' as const, min, max, step, value: LAMP[id], persist: true, group: i ? undefined : 'Light',
        onInput: (v: number) => { setLamp(id, v); wake(); },
      })),
    { id: 'fill', label: 'Room fill', type: 'slider' as const, min: 0, max: 1.5, step: 0.01, value: fill.intensity, persist: true,
      onInput: (v: number) => { fill.intensity = v; wake(); } },
    { id: 'expo', label: 'Exposure', type: 'slider' as const, min: 0.3, max: 3, step: 0.01, value: 1, persist: true, group: 'Picture',
      onInput: (v: number) => { renderer.toneMappingExposure = v; wake(); } },
    camRow('az', 'Camera bearing', -90, 90, 1, 'Camera'),
    camRow('dist', 'Camera distance', 1, 14, 0.05),
    camRow('y', 'Camera height', -1, 10, 0.05),
    camRow('lx', 'Look along', -1.5, 1.5, 0.01),
    camRow('ly', 'Look at height', -1.5, 1, 0.01),
    camRow('fov', 'Lens', 10, 70, 1),
    camRow('fit', 'Fit width', 0.5, 3, 0.05),
  ],
} });
ready = true;
setView(view0);
// The Motor button shows the switch as pressed or not.
const motor = ui.action('motor');
motor.pressed = state.motor;
onMotor(on => { motor.pressed = on; });
