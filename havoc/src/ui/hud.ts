// The HUD: Stimming's own bar, trays, Settings and Dev sheet.
// The player always holds one object from the tray; a tap on the land drops it.
// The sim still writes news events; no panel shows them now.
import { initPage, calm, reduced, onCalm, onReducedChange } from '../../../shared/stim.js';
import { slowTV } from '../../../shared/slowtv.js';
import { OBJECTS, objectOf } from '../sim/objects.ts';
import { createSound } from './sound.ts';
import { strip, picture, loadArt } from './trayart.ts';
import { createReticle } from './reticle.ts';
import { sheetRows, syncRows } from './barrows.ts';
import { VIEWS } from './views.ts';
import { LOOKS, lookOf, lookValues } from './looks.ts';
import { gpuOf } from '../view/internals.ts';
import type { BarUI, ControlHandle, TrayHandle } from '../../../shared/stim.js';
import type { SlowTV } from '../../../shared/slowtv.js';
import type { App, CameraMode } from '../app/state.ts';
import type { Point } from '../sim/grid.ts';
import type { Reticle } from './reticle.ts';
import type { SettingValue } from './settings.ts';
import type { VillageSound } from './sound.ts';

const UPDATE_MS = 100;
export const TOY = 'havoc';
export const SPEEDS = [0.25, 1, 2];

// A press that moves this far, in pixels, turns the view; a shorter one drops.
const TAP = 8;
// How long a finger's ring stays, in milliseconds: touch has no hover to show it.
const MARK_MS = 900;
const HELD_KEY = 'stimming.havoc.object';
const LENSES: readonly CameraMode[] = ['default', 'tiltshift', 'iso'];
// A flight between two views, in seconds.
const FLY_S = 1.4;
// Left alone, the village drifts at half rate, then sleeps.
const SLOW = { calmMs: 20000, sleepMs: 60000, settleMs: 2000, notice: false };

// The shell's handles; the rows come from the registry, so ids are plain strings.
type Action = NonNullable<ReturnType<BarUI['action']>>;
// Both trays here are ribbons, which also have a toggle.
type RibbonTray = TrayHandle & { toggle(): void };
type Page = Omit<BarUI, 'setting' | 'action'> & {
  action(verb: string): Omit<Action, 'tray'> & { tray: RibbonTray | null };
  setting(id: string): ControlHandle<SettingValue>;
};
interface Client { x: number; y: number }

export interface Hud {
  readonly page: Page;
  readonly slow: SlowTV;
  readonly sound: VillageSound;
  // The held object's id.
  readonly held: string;
  sync(): void;
  onWorld(): void;
  update(force?: boolean): void;
}

export function createHud(app: App): Hud {
  const root = document.getElementById('hud') as HTMLElement;
  const store = app.settings;
  const canvas = app.renderer.domElement;
  const frame = root.closest('.stim-frame') ?? document.body;
  // Nothing acts before the first world stands.
  const live = () => Boolean(app.ui);
  // Less motion: the system setting, or the shell's Calm switch.
  const still = () => reduced() || calm();
  app.still = still;

  let reticle: Reticle | null = null, down: (Client & { moved: boolean }) | null = null, view = 0, lastSpeed = 1, pointer: Client | null = null, markTimer = 0;
  const perf = Object.assign(document.createElement('pre'), { id: 'perf', hidden: true });
  root.append(perf);
  const noise = createSound(app);

  /* ---------- the held object ---------- */
  let held = objectOf(readHeld() ?? '') ?? OBJECTS[0];
  function readHeld() { try { return localStorage.getItem(HELD_KEY); } catch { return null; } }
  function hold(id: string) {
    held = objectOf(id) ?? held;
    try { localStorage.setItem(HELD_KEY, held.id); } catch { /* storage may be blocked */ }
    aim();
  }
  // The ring stands where the object would land, at its true reach.
  function aim() {
    if (!reticle) return;
    const at = pointer && !down && held.r !== null ? reticle.pick(pointer.x, pointer.y) : null;
    reticle.show(at, held.r ?? undefined);
  }
  function drop(at: Point) {
    app.trigger(held.id, at);
    // A drop on a paused village would hang in the air unseen.
    if (app.speed === 0) setPaused(false);
  }
  function dropAt(x: number, y: number) {
    const at = live() ? reticle?.pick(x, y) ?? null : null;
    if (at) drop(at);
    return at;
  }
  // Space drops under the pointer, else in the middle of the view.
  function dropNow() {
    if (pointer && dropAt(pointer.x, pointer.y)) return;
    const box = canvas.getBoundingClientRect();
    dropAt(box.left + box.width / 2, box.top + box.height / 2);
  }

  /* ---------- time, views and looks ---------- */
  function setSpeed(s: number) {
    if (s > 0) lastSpeed = s;
    app.setSpeed(s);
    sync();
  }
  function setPaused(on: boolean) { setSpeed(on ? 0 : lastSpeed); }
  function goTo(name: string) {
    if (!live()) return;
    view = Math.max(0, VIEWS.findIndex(([id]) => id === name));
    app.rig.flyTo(app.rig.named(VIEWS[view][0]), still() ? 0 : FLY_S);
  }
  function onSet(key: string, v: SettingValue) {
    if (!live()) return;
    store.set(key, v);
    sync();
  }
  function pickLook(id: string) {
    const values = lookValues(id);
    if (!live() || !values) return;
    store.setMany(values);
    sync();
  }

  /* ---------- the bar ---------- */
  const rows = sheetRows({ peek: store.peek, onSet });
  const slow = slowTV({
    toy: TOY, ...SLOW,
    // The clock also runs while the village loads; that part does not count.
    onCalm: () => { if (live()) { app.loopGate.drift = true; pointer = null; aim(); } },
    onSleep: () => { if (live()) { noise.hush(); app.sleep(true); } },
    onWake: () => { if (live()) { app.loopGate.drift = false; app.sleep(false); } },
  });
  const say = (text: string) => console.info(`[havoc] ${text}`);
  const files = {
    copy: async () => {
      try { await navigator.clipboard.writeText(store.toJSON()); say('Settings copied.'); } catch { saveFile(); }
    },
    load: () => {
      const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
      input.addEventListener('change', async () => {
        try {
          const file = input.files?.[0];
          if (!file) throw new Error('No file came.');
          const n = store.load(await file.text()); say(`Applied ${n} settings.`);
        } catch (e) { console.warn('[havoc] That file holds no settings JSON.', e instanceof Error ? e.message : e); }
        sync();
      });
      input.click();
    },
  };
  function saveFile() {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([store.toJSON()], { type: 'application/json' })), download: 'havoc-settings.json' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const page: Page = initPage({
    id: TOY,
    bar: {
      choice: {
        label: 'Object', display: 'tray', ribbon: true, value: held.id, closeKey: 'O',
        // The first ten take the number keys.
        options: OBJECTS.map((o, i) => ({ value: o.id, label: o.name, group: o.group, about: o.about, size: 1, preview: strip(o.id), ...(i < 10 && { key: String((i + 1) % 10) }) })),
        onPick: hold,
      },
      actions: [
        { verb: 'pause', label: 'Pause', key: 'P', onPress: () => { if (live()) setPaused(app.speed > 0); } },
        {
          verb: 'look', label: 'Look', key: 'L', onPress: () => page.action('look').tray?.toggle(),
          tray: { ribbon: true, title: 'Look', closeKey: 'L', options: LOOKS.map((l) => ({ value: l.id, label: l.name, size: 1, preview: picture(`look-${l.id}`) })), get: () => (live() ? lookOf(store.read()) : ''), onPick: pickLook },
        },
        {
          verb: 'view', label: 'View',
          tray: { ribbon: true, title: 'View', options: VIEWS.map(([value, label]) => ({ value, label, size: 1, preview: picture(`view-${value}`) })), get: () => VIEWS[view][0], onPick: goTo },
        },
        { verb: 'reset', label: 'Reset', key: 'R', onPress: () => { if (live() && app.reset()) noise.reset(); } },
      ],
      slider: { label: 'Time of day', min: 4, max: 22, step: 0.1, value: Number(store.peek('light.hour')), onInput: (v) => onSet('light.hour', v) },
      settings: [
        { type: 'choice', id: 'speed', label: 'Speed', value: '1', options: [['0.25', '¼×'], ['1', '1×'], ['2', '2×']].map(([value, label]) => ({ value, label })), onPick: (v) => { if (live()) setSpeed(Number(v)); } },
        ...rows.settings,
        { type: 'button', id: 'defaults', label: 'All settings', text: 'Back to default', onClick: () => { if (live()) { store.reset(); sync(); } } },
      ],
      performance: rows.performance,
      dev: [
        ...rows.dev,
        ...slow.devRows(),
        { type: 'toggle', id: 'perf', group: 'Bench', label: 'Readout', value: false, onToggle: (on) => { perf.hidden = !on; } },
        ...([['blur', 'Quarter-size blur'], ['ao', 'Half-size contact shadows'], ['edges', 'FXAA, not MSAA']] as const).map(([id, label]) => ({
          type: 'toggle' as const, id: `trial-${id}`, group: 'Speed trials', label, value: false, onToggle: (on: boolean) => { if (live()) app.pipeline.setTrial({ [id]: on }); },
        })),
        { type: 'button', id: 'json-copy', group: 'Bench', label: 'Settings JSON', text: 'Copy', onClick: files.copy },
        { type: 'button', id: 'json-save', group: 'Bench', label: 'Settings file', text: 'Save', onClick: saveFile },
        { type: 'button', id: 'json-load', group: 'Bench', label: 'Settings file', text: 'Load', onClick: files.load },
      ],
      help: [
        ['drag', 'Turn the village', 'View'], ['right-drag', 'Slide the view', 'View'], ['two-finger drag', 'Slide the view', 'View'],
        ['scroll', 'Zoom', 'View'], ['pinch out', 'Zoom in', 'View'], ['V', 'Next view', 'View'], ['Home', 'Overview', 'View'], ['T', 'Next lens', 'View'],
        ['Q', 'Turn the isometric view', 'View'], ['E', 'Turn it back', 'View'],
        ['click', 'Drop the object', 'Object'], ['tap', 'Drop the object', 'Object'], ['space', 'Drop it under the pointer', 'Object'],
        ['O', 'Open the tray', 'Object'], ['1-0', 'Pick an object', 'Object'],
        ['P', 'Pause', 'Village'], ['R', 'Put the village back', 'Village'], ['L', 'Pick a look', 'Village'], ['H', 'Hide the controls', 'Village'],
      ],
    },
  }) as unknown as Page;

  // Puts the live values into the bar, the sheets and the trays.
  function sync() {
    if (!live()) return;
    const now = store.read();
    syncRows(page.setting, now);
    // WebGL 2 draws Classic only, so the pick is off there.
    if (!gpuOf(app.renderer).isWebGPUBackend) page.setting('water-mode').disabled = true;
    const hour = Number(now['light.hour']);
    if (page.slider && page.slider.value !== hour) page.slider.set(hour);
    const speed = String(lastSpeed);
    if (page.setting('speed').value !== speed) page.setting('speed').set(speed);
    const pause = page.action('pause');
    pause.pressed = app.speed === 0;
  }

  /* ---------- the stage: aim, drop and the free keys ---------- */
  // A tap drops the held object; a drag turns the view.
  canvas.addEventListener('pointerdown', (e) => {
    // A second finger makes it a pinch, never a drop.
    down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, moved: false } : null;
    clearTimeout(markTimer);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP) down.moved = true;
    if (e.pointerType === 'touch') return;
    pointer = { x: e.clientX, y: e.clientY };
    // The ring hides while the view turns.
    if (down?.moved || e.buttons) reticle?.show(null);
    else aim();
  });
  const leave = () => { pointer = null; down = null; reticle?.show(null); };
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') leave(); });
  canvas.addEventListener('pointercancel', leave);
  canvas.addEventListener('pointerup', (e) => {
    const tap = down && !down.moved && e.button === 0;
    down = null;
    if (!tap) { aim(); return; }
    const at = dropAt(e.clientX, e.clientY);
    if (e.pointerType !== 'touch') { aim(); return; }
    if (!at || held.r === null) return;
    reticle?.show(at, held.r);
    markTimer = window.setTimeout(() => reticle?.show(null), MARK_MS);
  });
  const FREE: Record<string, (() => void) | undefined> = {
    ' ': dropNow,
    // The shell gives a choice no tray handle, so the key presses its door.
    o: () => frame.querySelector<HTMLElement>('.sg-pick')?.click(),
    v: () => goTo(VIEWS[(view + 1) % VIEWS.length][0]),
    home: () => goTo('home'),
    t: () => onSet('camera.mode', LENSES[(LENSES.indexOf(app.look.mode) + 1) % LENSES.length]),
    q: () => app.rig.turn(-1),
    e: () => app.rig.turn(1),
    h: () => document.documentElement.classList.toggle('hud-off'),
  };
  window.addEventListener('keydown', (e) => {
    if (!live() || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
    // Space on a focused control presses that control.
    if (e.target instanceof Element && e.target.closest('input, textarea, select, button, .sg-sheet')) return;
    const act = FREE[e.key.toLowerCase()];
    if (!act) return;
    if (e.key === ' ') e.preventDefault();
    act();
  });

  // Calm or reduced motion settles the camera at once.
  onCalm(() => app.rig.settle());
  onReducedChange(() => app.rig.settle());

  let last = 0, frames = 0, fpsAt = performance.now(), fps = 0, canReset: boolean | null = null;
  return {
    page, slow, sync, sound: noise,
    get held() { return held.id; },
    // The reticle carries over to a new world.
    onWorld() {
      reticle ??= createReticle(app);
      noise.reset();
      loadArt();
      aim();
      slow.touch();
      sync();
    },
    update(force = false) {
      frames++;
      noise.sync();
      const now = performance.now();
      if (now - fpsAt >= 1000) { fps = (frames * 1000) / (now - fpsAt); frames = 0; fpsAt = now; }
      if (!force && now - last < UPDATE_MS) return;
      last = now;
      // Reset shows once something has happened, last in the row.
      const dirty = app.world.havocSince !== null;
      if (dirty !== canReset) { canReset = dirty; page.action('reset').hidden = !dirty; }
      // The view moves under a still pointer, so the ring follows.
      if (pointer && !down) aim();
      if (perf.hidden) return;
      const r = app.renderer.info.render;
      const t = app.loader.timings, load = Object.values(t).reduce((s, v) => s + v, 0);
      perf.textContent = `gpu    ${gpuOf(app.renderer).isWebGPUBackend ? 'WebGPU' : 'WebGL 2'}\nfps    ${fps.toFixed(0)}\nsim    ${app.simMs.toFixed(2)} ms\ncalls  ${r.drawCalls}\ntris   ${(r.triangles / 1e6).toFixed(2)} M\ntier   ${app.pipeline.tier}\nload   ${(load / 1000).toFixed(1)} s`;
    },
  };
}
