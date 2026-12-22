// Load order: util runs first.
import './util.ts';
import { intro as playIntro } from '../../shared/intro.js';
import { pageReady, stage as mark, initPage } from '../../shared/stim.js';
import type { SliderRow } from '../../shared/stim.js';
import { moduleRows } from '../../shared/devrows.js';

export const stage = document.getElementById('stage')!;

playIntro({ ready: pageReady(9000) });
mark('build');

// The stops the dev row and reduced motion jump between, as car positions in metres.
export const STOPS: Record<string, number> = { entry: -4.5, soak: 0.95, foam: 3.3, mitters: 4.9, brushes: 8.6, rinse: 11.8, wax: 13.9, blowers: 16.45, exit: 20.6, desert: 27.5 };
export const PAINTS: Record<string, [number, number, number]> = {
  black: [0.17, 0.006, 265], cherry: [0.3, 0.12, 22], pearl: [0.86, 0.015, 95], teal: [0.42, 0.075, 200],
};
// Strange moments: at most one per run; the names the Dev row can force.
export const STRANGE: [string, string][] = [['lights', 'Lights out'], ['hand', 'Hand'], ['figure', 'Someone'], ['climb', 'Foam climbs'], ['mirror', 'Headlights'], ['extra', 'Extra station'], ['taps', 'Two taps'], ['snow', 'Snow'], ['noon', 'Noon'], ['hills', 'Lights on the hills'], ['loop', 'Exit is entrance']];
// The handlers bind once the GL state exists.
export const act: { proceed(): void; force(v: string): void; reset(): void; jump(k: string): void; paint(v: string): void; view(): void; viewReset(): void; shotReset(): void } = { proceed() {}, force() {}, reset() {}, jump() {}, paint() {}, view() {}, viewReset() {}, shotReset() {} };
// Tom's own framing and grade from the Dev sheet (2026-11-16) are the defaults.
export const VIEW = { eyeY: -0.12, eyeX: -0.01, eyeZ: 0.32, pitch: -0.5, yaw: 0, fov: 1.08 };
export const LOOK = { expo: 1.12, bloom: 1.07, grain: 0.12 };
export const GLASS = { wet: 1, fog: 0.08 };
const camRow = (id: string, label: string, min: number, max: number, step: number, value: number): SliderRow => ({ type: 'slider', id, label, min, max, step, value, persist: true, onInput: () => act.view() });
export const ui = initPage({ id: 'carwash', bar: {
  // One action: the establishing shot waits for it.
  actions: [{ verb: 'proceed', label: 'Proceed', onPress: () => act.proceed() }],
  settings: [
    { type: 'choice', id: 'paint', label: 'Paint', value: 'black', persist: true, options: [
      { value: 'black', label: 'Black', dot: 'oklch(0.3 0.01 265)' },
      { value: 'cherry', label: 'Cherry', dot: 'oklch(0.45 0.16 22)' },
      { value: 'pearl', label: 'Pearl', dot: 'oklch(0.9 0.015 95)' },
      { value: 'teal', label: 'Teal', dot: 'oklch(0.55 0.09 200)' },
    ], onPick: v => act.paint(v) },
    // How often a run holds something strange.
    { type: 'choice', id: 'strange', label: 'Strange', value: 'sometimes', persist: true, options: [
      { value: 'off', label: 'Off' }, { value: 'sometimes', label: 'Sometimes' }, { value: 'often', label: 'Often' },
    ] },
  ],
  dev: [
    { type: 'choice', id: 'jump', group: 'Run', label: 'Jump', value: 'entry', display: 'stepper',
      options: Object.keys(STOPS).map(k => ({ value: k, label: k[0].toUpperCase() + k.slice(1) })), onPick: v => act.jump(v) },
    { type: 'slider', id: 'pace', group: 'Run', label: 'Pace', min: 1, max: 8, step: 1, value: 1 },
    // Forces a strange moment on the next run, and on this one from here.
    { type: 'choice', id: 'force', group: 'Run', label: 'Strange next', value: 'random', display: 'stepper',
      options: [{ value: 'random', label: 'Random' }, { value: 'none', label: 'None' }, ...STRANGE.map(([value, label]) => ({ value, label }))], onPick: v => act.force(v) },
    { type: 'choice', id: 'paneModel', group: 'Glass rain', label: 'Pane model', value: 'sim', persist: true,
      options: [{ value: 'sim', label: 'Simulated' }, { value: 'analytic', label: 'Analytic' }], onPick: () => act.view() },
    ...moduleRows('glass', GLASS, () => act.view(), { only: ['wet', 'fog'] }) as SliderRow[],
    ...[camRow('simRain', 'Rain', 0, 2, 0.01, 1), camRow('simMist', 'Mist', 0, 2, 0.01, 1),
      camRow('simWind', 'Wind', -1, 1, 0.01, 0)].map(row => ({ ...row, group: 'Glass rain' })),
    // The driver's seat: the eye's place in the cabin, where it looks, and how wide.
    { ...camRow('eyeY', 'Eye height', -0.12, 0.1, 0.005, VIEW.eyeY), group: "Driver's seat" },
    { ...camRow('eyeX', 'Eye side', -0.15, 0.4, 0.005, VIEW.eyeX), group: "Driver's seat" },
    { ...camRow('eyeZ', 'Distance', -0.18, 0.4, 0.005, VIEW.eyeZ), group: "Driver's seat" },
    { ...camRow('pitch', 'Pitch', -10, 10, 0.5, VIEW.pitch), group: "Driver's seat" },
    { ...camRow('yaw', 'Yaw', -20, 20, 0.5, VIEW.yaw), group: "Driver's seat" },
    { ...camRow('fov', 'Field of view', 0.75, 1.4, 0.01, VIEW.fov), group: "Driver's seat" },
    { type: 'button', id: 'viewReset', group: "Driver's seat", label: 'View', text: 'Reset', onClick: () => act.viewReset() },
    // The establishing shot: the camera's place on the lot, its aim and its width.
    { ...camRow('shotX', 'Side', -10, 10, 0.1, 0), group: 'Shot' },
    { ...camRow('shotY', 'Height', -1, 8, 0.05, 0), group: 'Shot' },
    { ...camRow('shotZ', 'Depth', -15, 12, 0.1, 0), group: 'Shot' },
    { ...camRow('shotPitch', 'Pitch', -15, 20, 0.5, 0), group: 'Shot' },
    { ...camRow('shotYaw', 'Yaw', -40, 40, 0.5, 0), group: 'Shot' },
    { ...camRow('shotFov', 'Width', 0.5, 1.6, 0.01, 1), group: 'Shot' },
    { type: 'button', id: 'shotReset', group: 'Shot', label: 'View', text: 'Reset', onClick: () => act.shotReset() },
    { type: 'slider', id: 'expo', group: 'Look', label: 'Exposure', min: 0.5, max: 3, step: 0.01, value: LOOK.expo, persist: true },
    { type: 'slider', id: 'bloom', group: 'Look', label: 'Bloom', min: 0, max: 1.5, step: 0.01, value: LOOK.bloom, persist: true },
    { type: 'slider', id: 'grain', group: 'Look', label: 'Grain', min: 0, max: 0.12, step: 0.005, value: LOOK.grain, persist: true },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['click', 'proceed'], ['drag', 'move the wipers']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Proceed'], ['click', 'Run the wipers once'], ['drag', 'Move the wipers'], ['enter', 'Proceed'], ['space', 'Proceed']],
} });
export function val(id: string, d: number): number;
export function val(id: string, d: string): string;
export function val(id: string, d: number | string) { return ui.setting(id)?.value ?? d; }
