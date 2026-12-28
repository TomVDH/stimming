// The HUD: Stimming's own bar, trays, Settings and Dev sheet.
// The player always holds one object from the tray; a tap on the land drops it.
// The sim still writes news events; no panel shows them now.
import { initPage, calm, reduced, onCalm, onReducedChange } from '../../../shared/stim.js';
import { slowTV } from '../../../shared/slowtv.js';
import { OBJECTS, objectOf } from '../sim/objects.js';
import { createSound } from './sound.js';
import { strip, picture, loadArt } from './trayart.js';
import { createReticle } from './reticle.js';
import { sheetRows, syncRows } from './barrows.js';
import { VIEWS } from './views.js';
import { LOOKS, lookOf, lookValues } from './looks.js';

const UPDATE_MS = 100;
export const TOY = 'emmerich';
export const SPEEDS = [0.25, 1, 2];
const SITE = 'https://tomvdh.github.io/stimming/';

// A press that moves this far, in pixels, turns the view; a shorter one drops.
const TAP = 8;
// How long a finger's ring stays, in milliseconds: touch has no hover to show it.
const MARK_MS = 900;
const HELD_KEY = `stimming.${TOY}.object`;
const LENSES = ['default', 'tiltshift', 'iso'];
// A flight between two views, in seconds.
const FLY_S = 1.4;
// Left alone, the village drifts at half rate, then sleeps.
const SLOW = { calmMs: 20000, sleepMs: 60000, settleMs: 2000, notice: false };

export function createHud(app) {
  const root = document.getElementById('hud');
  const store = app.settings;
  const canvas = app.renderer.domElement;
  const frame = root.closest('.stim-frame') ?? document.body;
  // Nothing acts before the first world stands.
  const live = () => Boolean(app.ui);
  // Less motion: the system setting, or the shell's Calm switch.
  const still = () => reduced() || calm();
  app.still = still;

  let page = null, reticle = null, down = null, view = 0, lastSpeed = 1, pointer = null, markTimer = 0;
  const perf = Object.assign(document.createElement('pre'), { id: 'perf', hidden: true });
  root.append(perf);
  const noise = createSound(app);

  /* ---------- the held object ---------- */
  let held = objectOf(readHeld()) ?? OBJECTS[0];
  function readHeld() { try { return localStorage.getItem(HELD_KEY); } catch { return null; } }
  function hold(id) {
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
  function drop(at) {
    app.trigger(held.id, at);
    // A drop on a paused village would hang in the air unseen.
    if (app.speed === 0) setPaused(false);
  }
  function dropAt(x, y) {
    const at = live() ? reticle?.pick(x, y) : null;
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
  function setSpeed(s) {
    if (s > 0) lastSpeed = s;
    app.setSpeed(s);
    sync();
  }
  function setPaused(on) { setSpeed(on ? 0 : lastSpeed); }
  function goTo(name) {
    if (!live()) return;
    view = Math.max(0, VIEWS.findIndex(([id]) => id === name));
    app.rig.flyTo(app.rig.named(VIEWS[view][0]), still() ? 0 : FLY_S);
  }
  function onSet(key, v) {
    if (!live()) return;
    store.set(key, v);
    sync();
  }
  function pickLook(id) {
    if (!live()) return;
    store.setMany(lookValues(id));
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
  const say = (text) => console.info(`[emmerich] ${text}`);
  const files = {
    copy: async () => {
      try { await navigator.clipboard.writeText(store.toJSON()); say('Settings copied.'); } catch { saveFile(); }
    },
    load: () => {
      const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
      input.addEventListener('change', async () => {
        try { const n = store.load(await input.files[0].text()); say(`Applied ${n} settings.`); } catch (e) { console.warn('[emmerich] That file holds no settings JSON.', e.message); }
        sync();
      });
      input.click();
    },
  };
  function saveFile() {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([store.toJSON()], { type: 'application/json' })), download: 'emmerich-settings.json' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  page = initPage({
    id: TOY, home: SITE,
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
      slider: { label: 'Time of day', min: 4, max: 22, step: 0.1, value: store.peek('light.hour'), onInput: (v) => onSet('light.hour', v) },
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
  });

  // Puts the live values into the bar, the sheets and the trays.
  function sync() {
    if (!live()) return;
    const now = store.read();
    syncRows(page.setting, now);
    // WebGL 2 draws Classic only, so the pick is off there.
    if (!app.renderer.backend.isWebGPUBackend) page.setting('water-mode').disabled = true;
    if (page.slider.value !== now['light.hour']) page.slider.set(now['light.hour']);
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
    reticle.show(at, held.r);
    markTimer = setTimeout(() => reticle.show(null), MARK_MS);
  });
  const FREE = {
    ' ': dropNow,
    // The shell gives a choice no tray handle, so the key presses its door.
    o: () => frame.querySelector('.sg-pick')?.click(),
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
    if (e.target.closest?.('input, textarea, select, button, .sg-sheet')) return;
    const act = FREE[e.key.toLowerCase()];
    if (!act) return;
    if (e.key === ' ') e.preventDefault();
    act();
  });

  // Calm or reduced motion settles the camera at once.
  onCalm(() => app.rig.settle());
  onReducedChange(() => app.rig.settle());

  let last = 0, frames = 0, fpsAt = performance.now(), fps = 0, canReset = null;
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
      perf.textContent = `gpu    ${app.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'}\nfps    ${fps.toFixed(0)}\nsim    ${app.simMs.toFixed(2)} ms\ncalls  ${r.drawCalls}\ntris   ${(r.triangles / 1e6).toFixed(2)} M\ntier   ${app.pipeline.tier}\nload   ${(load / 1000).toFixed(1)} s`;
    },
  };
}
