import { makeStage } from './explosion-stage.js';
import { SHOTS, STEP as baseStep } from './explosion-shot.js';
import { directedShot, playbackBudget } from './explosion-directed.js';
import { smokeControls } from './explosion-controls.js';

const $ = selector => document.querySelector(selector);
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const still = matchMedia('(prefers-reduced-motion: reduce)');

export async function start() {
  const canvas = $('canvas'), state = $('#state'), slider = $('#clock');
  const params = new URLSearchParams(location.search);
  const first = params.get('kind'), directed = directedShot(first, params.has('min'));
  const STEP = directed?.grid.step ?? baseStep;
  const budget = playbackBudget(directed?.grid);
  const batch = budget ? 12 : directed ? 4 : 6;
  if (directed) {
    $('main').classList.add('directed');
    const title = document.createElement('strong');
    title.textContent = directed.label;
    $('.sg-seg').replaceWith(title);
    $('#tune span').firstChild.textContent = 'Tune ';
    $('#tune').title = 'Tune this shot. Changes save in this browser.';
    $('#smoke strong').textContent = 'Tune';
    $('#crown').removeAttribute('aria-labelledby');
    $('#crown').setAttribute('aria-label', 'Explosion and smoke');
    $('#mask').title = 'White shows the plume.';
    $('#smoke').setAttribute('aria-label', `${directed.label} settings`);
    $('#smoke nav').setAttribute('aria-label', `${directed.label} settings`);
  }
  let raf = 0, disposed = false, playing = false, target = null, last = 0, carry = 0;
  let shot, rate = 1, dirty = true, rebuilding = false;
  const view = { yaw: 0, pitch: 0, zoom: 1, fixed: false, mask: false, glow: true };
  function lost(error) {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    console.error(error);
    state.hidden = false;
    state.innerHTML = 'WebGPU stopped<a class="sg-btn" href=""><span>Try again</span></a>';
  }
  const stage = await makeStage(canvas, lost, params.has('high'), directed);
  const smoke = smokeControls(directed?.kind ?? 'desert', motion => {
    if (motion && (directed || stage.frame * STEP > shot.marks.Cap)) {
      const destination = target ?? stage.frame;
      stage.reset();
      rebuilding = true;
      seek(destination * STEP, playing);
    } else {
      stage.tint();
      request();
    }
  });
  function request(redraw = true) {
    if (redraw) dirty = true;
    if (!document.hidden && !disposed && !raf) raf = requestAnimationFrame(run);
  }
  function play(on) {
    playing = on;
    last = carry = 0;
    $('#play span').textContent = on ? 'Pause' : target !== null ? 'Stop' : 'Play';
    request();
  }
  function seek(seconds, resume = false) {
    target = Math.round(clamp(seconds, 0, shot.end) / STEP);
    play(resume);
  }
  function run(now) {
    raf = 0;
    if (document.hidden || disposed) return;
    try {
      const before = stage.frame;
      if (target !== null) {
        if (stage.frame > target) stage.reset();
        // Bound the work per frame. A new drag replaces the destination.
        for (let i = 0; i < batch && stage.frame < target; i++) stage.advance(still.matches);
        if (stage.frame === target) {
          target = null;
          $('#play span').textContent = playing ? 'Pause' : 'Play';
          dirty = true;
        }
      } else if (playing) {
        if (last) carry += Math.min(0.1, (now - last) / 1000) * rate;
        last = now;
        while (carry >= STEP && stage.frame < shot.end / STEP) {
          stage.advance(still.matches);
          carry -= STEP;
        }
        if (stage.frame >= shot.end / STEP) play(false);
      }
      if (dirty || before !== stage.frame) {
        dirty = false;
        const t = stage.frame * STEP;
        const cursor = target === null ? t : target * STEP;
        slider.value = String(cursor);
        slider.style.setProperty('--v', `${100 * cursor / shot.end}%`);
        $('output').value = `${t.toFixed(1)} s`;
        if (target === null) rebuilding = false;
        const preview = !directed || Math.floor(stage.frame / 32) !== Math.floor(before / 32);
        if (target === null || (!still.matches && !rebuilding && preview)) {
          stage.draw(view, budget?.(now, playing, target !== null, rate));
          state.hidden = true;
        }
      }
      if (playing || target !== null) request(false);
    } catch (error) { lost(error); }
  }
  function home() {
    Object.assign(view, { yaw: shot.yaw ?? 0, pitch: 0, zoom: 1, fixed: false });
    $('#fixed').setAttribute('aria-pressed', 'false');
    request();
  }
  function load(kind, initial = false) {
    shot = directed ?? SHOTS[kind];
    rebuilding = false;
    smoke.show(kind !== 'eruption');
    stage.load(kind, smoke.values, still.matches);
    home();
    slider.max = String(shot.end);
    for (const b of document.querySelectorAll('[data-kind]')) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
    $('#marks').replaceChildren(...Object.entries(shot.marks).map(([name, t]) => {
      const b = document.createElement('button');
      b.className = 'sg-btn';
      b.title = `Jump to ${t} s.`;
      b.appendChild(document.createElement('span')).textContent = name;
      b.onclick = () => seek(t);
      return b;
    }));
    params.set('kind', kind);
    const preset = initial && params.has('at');
    const at = preset ? Number(params.get('at')) : shot.still;
    params.delete('at');
    history.replaceState(null, '', `?${params}`);
    document.title = `${shot.label ?? (kind === 'desert' ? 'Nuclear, desert' : 'Eruption')} · Explosion spike`;
    seek(still.matches || preset ? (Number.isFinite(at) ? at : shot.still) : 0, !still.matches && !preset);
  }
  function resize() {
    stage.resize(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight));
    request();
  }
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  resize();
  load(directed || first === 'eruption' ? first : 'desert', true);
  for (const b of document.querySelectorAll('[data-kind]')) b.onclick = () => load(b.dataset.kind);
  $('#home').onclick = home;
  $('#play').onclick = () => {
    if (target !== null) { target = null; play(false); }
    else if (stage.frame >= shot.end / STEP) seek(0, true);
    else play(!playing);
  };
  $('#replay').onclick = () => seek(0, true);
  $('#speed').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1;
    $('#speed span').textContent = `${rate}×`;
  };
  slider.oninput = () => seek(Number(slider.value));
  for (const key of ['glow', 'mask', 'fixed']) {
    const b = $(`#${key}`);
    b.onclick = () => {
      view[key] = !view[key];
      b.setAttribute('aria-pressed', String(view[key]));
      request();
    };
  }
  let drag;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ...view };
  };
  canvas.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    view.yaw = drag.yaw - (e.clientX - drag.x) * 0.006;
    view.pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.0025, -0.025, 0.53);
    request();
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { drag = null; };
  canvas.onwheel = e => {
    e.preventDefault();
    view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * 0.001), 0.6, 2.6);
    request();
  };
  canvas.onkeydown = e => {
    if (e.key === 'Home') home();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') view.yaw += e.key === 'ArrowLeft' ? -0.14 : 0.14;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') view.zoom = clamp(view.zoom + (e.key === 'ArrowUp' ? 0.1 : -0.1), 0.6, 2.6);
    else if (e.key === ' ') $('#play').click();
    else return;
    e.preventDefault();
    request();
  };
  still.onchange = () => {
    if (still.matches) play(false);
    if (directed) stage.calm(still.matches);
  };
  document.onvisibilitychange = () => {
    cancelAnimationFrame(raf);
    raf = last = 0;
    budget?.(0, false, false, rate);
    if (!document.hidden) request();
  };
  window.onpagehide = event => {
    if (event.persisted) return;
    disposed = true;
    cancelAnimationFrame(raf);
    size.disconnect();
    stage.dispose();
  };
}
