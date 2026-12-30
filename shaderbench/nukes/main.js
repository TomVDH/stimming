// The page: picks one blast, replays it, pauses it, and turns the camera.
import { makeEngine } from './engine.js';
import { ALL as FIRST } from './shots.js';
import { MORE } from './shots2.js';

// #dev shows the drafts too.
const ALL = [...FIRST, ...MORE];
const SHOTS = location.hash.includes('dev') ? ALL : ALL.filter(s => !s.draft);

const $ = id => /** @type {HTMLElement} */ (document.getElementById(id));
const canvas = /** @type {HTMLCanvasElement} */ ($('view'));
const engine = makeEngine(canvas);
if (!engine) $('none').hidden = false;
else {
  let at = Math.min(SHOTS.length - 1, Math.max(0, (parseInt(location.hash.replace(/\D/g, ''), 10) || 1) - 1)), paused = false;
  const fit = () => engine.size(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  const pick = i => {
    at = (i + SHOTS.length) % SHOTS.length;
    engine.pick(SHOTS[at]);
    $('name').textContent = `${at + 1} / ${SHOTS.length}  ${SHOTS[at].name}`;
  };
  const pause = on => {
    paused = on;
    $('pause').setAttribute('aria-pressed', String(on));
    engine.play(!on);
  };
  fit();
  new ResizeObserver(fit).observe(canvas);
  pick(at);
  engine.play(true);

  $('prev').onclick = () => pick(at - 1);
  $('next').onclick = () => pick(at + 1);
  $('replay').onclick = () => { engine.reset(); if (paused) engine.draw(); };
  $('pause').onclick = () => pause(!paused);
  const speeds = [1, 2, 4];
  $('speed').innerHTML = speeds.map(s => `<button class="sg-btn" type="button" data-v="${s}" aria-pressed="${s === 1}"><span>${s}&times;</span></button>`).join('');
  $('speed').onclick = e => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b) return;
    engine.speed(Number(b.dataset.v));
    for (const o of $('speed').children) o.setAttribute('aria-pressed', String(o === b));
  };

  // Drag turns the camera; the wheel zooms.
  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (held) engine.turn(-e.movementX * 0.12, e.movementY * 0.06); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, () => { held = false; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); engine.turn(0, 0, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === ' ') { e.preventDefault(); pause(!paused); }
    else if (e.key === 'r' || e.key === 'R') { engine.reset(); if (paused) engine.draw(); }
    else if (e.key === 'ArrowLeft') pick(at - 1);
    else if (e.key === 'ArrowRight') pick(at + 1);
    // The number keys reach the first nine; the arrows reach them all.
    else if (e.key >= '1' && e.key <= '9' && Number(e.key) <= SHOTS.length) pick(Number(e.key) - 1);
  });

  // The clock shows seconds since the burst.
  setInterval(() => {
    if (document.hidden) return;
    const t = engine.age;
    $('clock').textContent = `T${t < 0 ? '-' : '+'}${Math.abs(t).toFixed(0)} s`;
  }, 250);

  // #dev hands the engine to a test script, with a sheet of stills.
  if (location.hash.includes('dev')) {
    /** Draws the gas plane itself: smoke red, heat green, dust blue. The axis is at the left. */
    const field = (tall = 7000) => {
      const g = engine.gas, T = engine.THREE;
      const mat = engine.passes.material(`precision highp float; uniform sampler2D t; uniform vec2 uRes; uniform float uTall; out vec4 o;
        void main() { vec2 uv = gl_FragCoord.xy / uRes; vec2 q = vec2(abs(uv.x - 0.5) * uRes.x / uRes.y * 2.0, uv.y) * uTall; vec4 d = q.x < 1.0 && q.y < 1.0 ? texture(t, q) : vec4(0.0); o = vec4(1.0 - exp(-vec3(d.r, abs(d.g), d.a + d.b) * 8.0), 1.0); if (d.g < 0.0) o.g *= 0.3; }`,
        { t: { value: g.dye }, uTall: { value: tall / (g.ny * g.cell) }, uRes: { value: engine.renderer.getDrawingBufferSize(new T.Vector2()) } });
      engine.passes.draw(mat, null);
      mat.dispose();
      return canvas.toDataURL('image/jpeg', 0.9);
    };
    /** Plays shot i by hand to each time, and lays the stills out. */
    // A hidden page slows its timers; a message does not wait.
    const breath = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    const sheet = async (i, times, { cols = 4, yaw = 0, pitch = 0, zoom = 1, wide = 0, plane = 0 } = {}) => {
      pause(true);
      pick(i);
      await engine.ready;
      // wide: a fixed view that many metres tall, to measure the cloud.
      const cam = SHOTS[i].camera, was = { aim: cam.aim, fov: cam.fov };
      if (wide) { cam.aim = () => [0, wide / 2, 0]; cam.fov = () => (2 * Math.atan(wide / 2 / cam.dist) * 180) / Math.PI; }
      engine.turn(yaw, pitch, zoom);
      document.getElementById('sheet')?.remove();
      const box = document.createElement('div');
      box.id = 'sheet';
      box.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      const step = SHOTS[i].step ?? 1 / 30;
      let n = 0;
      for (const t of times) {
        while (engine.age < t) { engine.step(step); engine.settle(step); if (++n % 60 === 0) await breath(); }
        // A few frames settle the iris and the film's blend.
        for (let k = 0; k < 3; k++) engine.draw(engine.age * 1000 + k * 42, 0);
        const fig = document.createElement('figure');
        fig.innerHTML = `<img src="${plane ? field(plane) : canvas.toDataURL('image/jpeg', 0.9)}"><figcaption>T+${t} s</figcaption>`;
        box.append(fig);
      }
      document.body.append(box);
      Object.assign(cam, was);
      return times.length;
    };
    /** Reads one grid back: the largest value of each channel, and where. */
    const probe = name => {
      const g = engine.gas, T = engine.THREE;
      if (name === 'div') g.residual();
      const rt = g.grids()[name], w = rt.width, h = rt.height, half = rt.texture.type === T.HalfFloatType, px = half ? new Uint16Array(w * h * 4) : new Float32Array(w * h * 4);
      engine.renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
      const out = [0, 1, 2, 3].map(() => ({ max: -1e9, min: 1e9, at: [0, 0], sum: 0 }));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
        const raw = px[(y * w + x) * 4 + c], v = half ? T.DataUtils.fromHalfFloat(raw) : raw, o = out[c];
        if (v > o.max) { o.max = v; o.at = [x, y]; }
        if (v < o.min) o.min = v;
        o.sum += v * (x + 0.5);
      }
      return out.map(o => `${o.min.toFixed(3)}..${o.max.toFixed(3)} at ${o.at} sum ${o.sum.toFixed(0)}`);
    };
    /** Plays shot i by hand with no picture: the smoke's peak, its top and its reach at each time. ch 3 reads the dust. */
    const measure = async (i, times, ch = 0) => {
      pause(true);
      pick(i);
      await engine.ready;
      const g = engine.gas, rt = g.grids().dye, w = rt.width, h = rt.height, px = new Float32Array(w * h * 4), step = SHOTS[i].step ?? 1 / 30, out = [];
      let n = 0;
      for (const t of times) {
        while (engine.age < t) { engine.step(step); if (++n % 60 === 0) await breath(); }
        engine.renderer.readRenderTargetPixels(g.grids().dye, 0, 0, w, h, px);
        let max = 0, top = 0, far = 0, foot = h;
        for (let k = 0; k < w * h; k++) max = Math.max(max, px[k * 4 + ch]);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + ch] > 0.1 * max) { top = Math.max(top, y); far = Math.max(far, x); foot = Math.min(foot, y); }
        out.push(`T+${t}: smoke ${max.toFixed(3)}, top ${top * g.cell} m, foot ${foot * g.cell} m, reach ${far * g.cell} m`);
      }
      return out.join('\n');
    };
    Object.assign(globalThis, { __nukes: { field, probe, engine, SHOTS, sheet, measure, pick, pause, close: () => document.getElementById('sheet')?.remove() } });
  }
}
