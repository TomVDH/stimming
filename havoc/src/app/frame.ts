// The frame: ticks, one drawn picture, the canvas size and the loop.
import { tickWorld } from '../sim/world.ts';
import { advance, setScale, alpha, TICK } from '../sim/clock.ts';
import { dropObject } from '../sim/objects.ts';
import { uSimTime } from '../view/simtime.ts';
import { frameDelta } from '../view/loopgate.ts';
import type { Governor } from './quality.ts';
import type { App } from './state.ts';

// The share of a blast flash that Calm and reduced motion keep.
const CALM_FLASH = 0.2;

type Controls = Pick<App, 'setSpeed' | 'trigger' | 'renderFrame' | 'setSize' | 'getSize' | 'sleep'>;

// resize sizes the canvas and refuses a zero size.
// bootStart is the page's own start, for the first-frame time.
export function frameControls(app: App, { resize, bootStart }: { resize: (w: number, h: number) => boolean; bootStart: number }) {
  // The governor needs the canvas fit, which needs these controls, so it arrives late.
  let govern: Governor = () => {};
  const loop = (t: number) => {
    const gate = app.loopGate.frame(t);
    if (!gate.run) return;
    app.timer.update(t);
    // A reset compiles the new world; the last frame stays on screen.
    if (app.busy) return;
    const dt = frameDelta(app.timer.getDelta(), gate.resumed);
    const ticks = advance(app.world.clock, dt);
    const t0 = performance.now();
    for (let i = 0; i < ticks; i++) tickWorld(app.world);
    if (ticks) app.simMs = (performance.now() - t0) / ticks;
    if (!(app.size.w > 0 && app.size.h > 0)) return;
    app.rig.update(dt);
    app.renderFrame();
    // A resumed frame has no length, so the governor skips it.
    if (app.look.resolution === 'auto' && app.ui && dt > 0) govern(dt * 1000, performance.now());
    if (app.firstFrameMs === null) app.firstFrameMs = performance.now() - bootStart;
    app.ui?.update();
  };
  const controls: Controls = {
    setSpeed(s) {
      setScale(app.world.clock, s);
      app.speed = s;
    },
    // Drops one object from the table in sim/objects.ts.
    trigger: (id, at) => dropObject(app.world, id, at),
    renderFrame() {
      // The sky updates first, so light refreshes stay out of frame counters.
      app.sky.setLensShift(app.rig.lensShift(), app.rig.apparentDist());
      // Havoc and fast time redraw the shadow map every frame.
      app.sky.update(app.camera, app.world.havocSince !== null || app.speed > 1);
      app.renderer.info.reset();
      // Shaders run between ticks, so motion is smooth at any frame rate.
      app.renderTime = app.world.time + alpha(app.world.clock) * TICK;
      uSimTime.value = app.renderTime;
      for (const v of app.views) v.sync();
      // Less motion also means no hard flash.
      if (app.still()) {
        app.pipeline.u.flash.value *= CALM_FLASH;
        app.lights.blast.intensity *= CALM_FLASH;
      }
      const f = app.rig.focusDistance();
      app.pipeline.u.focus.value = f;
      // A band proportional to focus keeps the miniature look at every zoom.
      app.pipeline.u.band.value = app.look.band * f;
      // The iso crop follows the camera target.
      const [cx, cz] = app.rig.target();
      app.crop?.set(app.look.mode === 'iso' && app.look.crop === 'on' ? { x: cx, z: cz, size: app.look.cropSize } : null);
      app.pipeline.render();
    },
    setSize(w, h) {
      app.size = { w, h };
      if (!resize(w, h)) return false;
      app.camera.aspect = w / h;
      app.camera.updateProjectionMatrix();
      return true;
    },
    getSize: () => ({ ...app.size }),
    // Sleep takes the loop away, so an idle page does no per-frame work.
    sleep(on) {
      if (app.loopGate.asleep === on) return;
      app.loopGate.setAsleep(on);
      app.renderer.setAnimationLoop(on ? null : loop);
    },
  };
  return { controls, loop, setGovernor(fn: Governor) { govern = fn; } };
}
