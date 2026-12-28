// Play the original study stage with the bench clock. A video frame lasts
// 1/30 s; the stage keeps its own 20 or 60 Hz simulation clock.
import { makeStage } from './spikes/explosion-stage.js';
import { STEP } from './spikes/explosion-shot.js';
import { smokeValues } from './spikes/explosion-controls.js';
import { STUDIES } from './burstshots.js';
import { dragOn } from './drag.js';

export async function make(canvas, ctx, id) {
  const { scene, kind } = STUDIES[id], dt = scene.grid?.step ?? STEP;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const view = { fixed: false, glow: true, mask: false };
  let shown = false, playing = false, raf = 0, last = 0, time = 0, seeking = false;
  let values, frames = 0, since = 0, failed = false;
  const stage = await makeStage(canvas, lost, false, scene.grid ? scene : null);
  function lost() {
    failed = true;
    cancelAnimationFrame(raf);
    ctx.read?.({ error: 'WebGPU stopped' });
  }
  function reset(at = 0) {
    stage.reset();
    time = at;
    seeking = at > 0;
    last = since = frames = 0;
  }
  function draw() {
    stage.draw(view);
    if (!ctx.read) return;
    const now = performance.now();
    if (!since) since = now;
    frames++;
    if (playing && now - since < 500) return;
    ctx.read({ age: stage.frame * dt, fps: playing ? Math.round(1000 * frames / (now - since)) : 0 });
    frames = 0; since = now;
  }
  function advance() {
    const to = Math.round(time / dt);
    for (let i = 0; i < 6 && stage.frame < to; i++) stage.advance(still.matches);
    return stage.frame === to;
  }
  function run(now) {
    raf = 0;
    if (failed || document.hidden || !shown || !(playing || seeking)) return;
    if (!seeking && last) {
      time += Math.min(0.1, (now - last) / 1000) * values.rate;
      if (time >= scene.end) reset();
    }
    last = now;
    const before = stage.frame;
    if (advance() && seeking) { seeking = false; draw(); }
    else if (!seeking && before !== stage.frame) draw();
    kick();
  }
  function kick() {
    if (!raf && !failed && !document.hidden && shown && (playing || seeking)) raf = requestAnimationFrame(run);
  }
  function camera() {
    view.yaw = (scene.yaw ?? 0) + values.yaw * Math.PI / 180;
    view.pitch = values.pitch * Math.PI / 180;
    view.zoom = values.zoom;
    if (shown && !seeking) draw();
  }
  dragOn(canvas, (dx, dy) => {
    if (!shown) return;
    values.yaw = ((values.yaw - dx * 0.4 + 540) % 360) - 180;
    values.pitch = Math.max(0, Math.min(60, values.pitch + dy * 0.25));
    ctx.view({ yaw: values.yaw, pitch: values.pitch });
    camera();
  });
  document.addEventListener('visibilitychange', kick);
  return {
    transient: true,
    size(w, h) {
      const scale = Math.min(1, 1.5 / devicePixelRatio, Math.sqrt(1.5e6 / (w * h)) / devicePixelRatio);
      stage.resize(w * scale, h * scale);
      if (shown) draw();
    },
    set(v) {
      const first = !values;
      if (first) stage.load(kind, smokeValues({}, kind), still.matches);
      if (first || values.goes !== v.goes) reset(v.go);
      values = { ...v };
      camera();
      kick();
    },
    show(on) { shown = on; if (on) draw(); kick(); },
    play(on) { playing = on; last = 0; kick(); },
    again() { reset(); draw(); },
    step() {
      if (seeking) { time = stage.frame * dt; seeking = false; }
      time += 1 / 30;
      advance();
      draw();
    },
    warm() { reset(scene.still); kick(); },
    dispose() {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', kick);
      stage.dispose();
    },
  };
}
