import {
  initPage,
  onQuality,
  onReducedChange,
  pixelRatio,
  reduced,
  toyLoad,
  whenVisible,
} from '../../shared/stim.js';
import { slowTV } from '../../shared/slowtv.js';
import { get, reader } from './reader';
import type { Saying, Collection } from './panel';

const id = 'dwaasheid';
const load = toyLoad({
  id,
  intro: false,
  steps: ['Reading the proverbs', 'Preparing the panel', 'Shaping the figures', 'Lighting the gallery'],
});
const stage = get('stage'),
  canvas = get('art') as HTMLCanvasElement;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

function openingFilm() {
  const box = get('opening') as HTMLDialogElement;
  const video = box.querySelector('video')!;
  if (reduced()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    box.showModal();
    const play = () =>
      video.play().catch(() => {
        if (box.open) get('play').textContent = 'Play';
      });
    const skip = () => box.close();
    box.onclose = () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
      stage.focus({ preventScroll: true });
      resolve();
    };
    video.onended = video.onerror = skip;
    get('skip').onclick = skip;
    get('play').onclick = () => (video.paused ? play() : video.pause());
    video.onpause = () => (get('play').textContent = 'Play');
    video.onplay = () => (get('play').textContent = 'Pause');
    get('listen').onclick = () => {
      video.muted = !video.muted;
      get('listen').textContent = video.muted ? 'Sound on' : 'Mute';
    };
    box.onkeydown = (e) => e.stopPropagation();
    let resume = false;
    document.addEventListener('visibilitychange', () => {
      if (!box.open) return;
      if (document.hidden) {
        resume = !video.paused;
        video.pause();
      } else if (resume) void play();
    });
    onReducedChange(() => {
      if (reduced()) skip();
    });
    video.src = './intro.mp4';
    void play();
  });
}
const opening = openingFilm();

async function start() {
  const [
    { gsap },
    { WebGLRenderer, PCFShadowMap, VSMShadowMap, Scene, PerspectiveCamera, Vector3, Mesh, Points },
    { W, H, EYE, pigments, landscape, villagers },
    { gallery },
    data,
  ] = await Promise.all([
    import('gsap'),
    import('three'),
    import('./panel'),
    import('./gallery'),
    fetch('paint/data.json').then(async (r) => {
      if (!r.ok) throw new Error('Build the local painting assets with paint.py.');
      return (await r.json()) as Collection;
    }),
  ]);
  // A throttled pane can deliver one frame a second. Advance both cues by real
  // elapsed time instead of stretching the camera move across dozens of ticks.
  gsap.ticker.lagSmoothing(0);
  load.step();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = renderer.extensions.has('EXT_color_buffer_float') ? VSMShadowMap : PCFShadowMap;
  const scene = new Scene(),
    camera = new PerspectiveCamera(34, 1, 0.08, 90);
  const paint = await pigments();
  load.step();
  const room = gallery(scene, renderer),
    ground = landscape(scene, paint, redraw, renderer.capabilities.maxTextureSize);
  const actors = await villagers(scene, paint, data, redraw, ground.heightAt);
  load.step();
  const view = { x: 0, y: 0, z: 0, zoom: 1, dx: 0, dy: 0 },
    pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0, zoom: 1 };
  const lamp = new Vector3(),
    look = new Vector3(),
    sight = new Vector3();
  let chosen: Saying | undefined, hovered: (typeof actors.people)[number] | undefined;
  let width = 0,
    height = 0,
    fit = 1,
    raf = 0,
    visible = true,
    disposed = false,
    clock = 0,
    last = 0;
  let travel: gsap.core.Tween | undefined;
  const tv = slowTV({ toy: id, el: stage, notice: false, sleepMs: 60000, settleMs: 2000, onWake: redraw });
  const pages = reader(data, focus);
  const ui = initPage({
    id,
    silent: true,
    bar: {
      choice: {
        label: 'Light',
        display: 'segments',
        value: 'day',
        options: [
          { value: 'day', label: 'Daylight', key: '1' },
          { value: 'candle', label: 'Candle', key: '2' },
        ],
        onPick: (v) => {
          if (chosen) pages.close();
          gsap.to(room.focus, {
            candle: v === 'day' ? 0 : 1,
            duration: seconds(0.55),
            overwrite: 'auto',
            onUpdate: redraw,
          });
        },
      },
      actions: [
        { verb: 'Proverbs', key: 'p', onPress: () => pages.browse('Proverbs') },
        { verb: 'Trails', key: 't', onPress: () => pages.browse('Trails') },
        { verb: 'Archive', key: 'a', onPress: () => pages.browse('Archive') },
        { verb: 'Reset', key: 'r', onPress: reset },
      ],
      settings: [
        {
          id: 'zoom',
          type: 'slider',
          label: 'Zoom',
          min: 1,
          max: 14,
          step: 0.05,
          value: 1,
          persist: false,
          onInput: (v) => zoom(v, 0, 0),
        },
      ],
      reset,
      quality: true,
      dev: tv.devRows(),
      keys: [
        ['Click', 'Open a figure'],
        ['Drag', 'Move around the panel'],
        ['Wheel', 'Zoom in or out'],
        ['Pinch', 'Zoom in or out'],
        ['1', 'Daylight'],
        ['2', 'Candle'],
        ['P', 'Find a proverb'],
        ['T', 'Follow a trail'],
        ['A', 'Read the archive'],
        ['Space', 'Open the highlighted figure or the blue cloak'],
        ['← →', 'Previous or next scene'],
        ['Home', 'Return to the painting'],
        ['R', 'Reset'],
      ],
    },
  });
  const seconds = (t: number) => (reduced() ? 0 : t);
  function reset() {
    pages.close();
    ui.choice?.set('day', true);
  }
  function redraw() {
    if (!disposed && !raf && visible) raf = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    raf = 0;
    if (!visible || disposed) return;
    const moving = !reduced() && !get('opening').matches('[open]') && tv.running();
    const dt = Math.min(0.06, (now - last) / 1000);
    if (moving && dt < 0.031 && !travel?.isActive() && !gsap.isTweening(pointer)) return redraw();
    last = now;
    if (moving) clock += dt * tv.level;
    const px = pointer.x,
      py = pointer.y;
    const sway = reduced() ? 0 : Math.sin(clock * 0.4) * 0.06;
    const dolly = 1 - Math.pow(view.zoom, -0.58);
    const z = EYE * (1 - dolly) + view.z * dolly;
    const f = 1 - view.z / EYE;
    look.set(view.x * f, view.y * f, view.z);
    const lean = reduced() ? 0 : Math.min(1, 2 / view.zoom ** 0.55);
    camera.position.set(
      view.x * (1 - z / EYE) + (px * 1.12 + sway) * lean,
      view.y * (1 - z / EYE) + (py * 0.68 + sway * 0.5) * lean,
      z,
    );
    camera.lookAt(look);
    camera.zoom = (fit * view.zoom * camera.position.distanceTo(look)) / (EYE * f);
    camera.setViewOffset(width, height, view.dx, view.dy, width, height);
    camera.updateMatrixWorld();
    sight.set(px, py, 0.5).unproject(camera).sub(camera.position);
    lamp.copy(camera.position).addScaledVector(sight, (-1.4 - z) / sight.z);
    actors.update(clock, camera, view.zoom, room.focus.stage);
    room.light(px, py, clock, lamp);
    ground.update(camera, canvas.width);
    try {
      renderer.render(scene, camera);
    } finally {
      if (moving) redraw();
    }
  }
  function move(x: number, y: number, zoom: number, z = 0, dx = 0, dy = 0, duration = 0.4) {
    travel?.kill();
    Object.assign(target, { x, y, zoom });
    ui.setting('zoom')?.set(zoom);
    const home = zoom === 1 && !chosen;
    const reset = ui.action('Reset');
    if (reset) reset.hidden = home && !room.focus.candle;
    get('caption').hidden = !home;
    travel = gsap.to(view, {
      x,
      y,
      z,
      zoom,
      dx,
      dy,
      duration: seconds(duration),
      ease: duration > 0.6 ? 'power2.inOut' : 'power2.out',
      onUpdate: redraw,
    });
    redraw();
  }
  function frame(s: Saying, duration: number, crossing = false) {
    const p = actors.people.find((item) => item.s === s);
    if (!p) return;
    const r = get('reader').getBoundingClientRect(),
      bounds = canvas.getBoundingClientRect();
    const narrow = r.width > width * 0.8;
    const w = narrow ? width : r.left - bounds.left,
      h = narrow ? r.top - bounds.top : height;
    const ratio = Math.min((w * 0.76) / p.w, (h * 0.68) / p.h);
    const zoom = clamp((ratio * EYE * 2 * Math.tan((17 * Math.PI) / 180)) / (height * fit), 1, 16);
    const z = p.z + s.th * 0.35;
    move(p.x, p.y, zoom, z, (width - w) / 2, (height - h) / 2 + 8, duration);
    const { points, center, radius } = actors.footprint(p);
    room.fitBeam(points);
    gsap.killTweensOf(room.focus, 'x,y,z,radius,stage,beam');
    gsap.to(room.focus, {
      x: center.x,
      y: center.y,
      z: center.z,
      radius: radius * 1.22,
      duration: seconds(crossing ? duration * 0.89 : 0),
      ease: 'power2.inOut',
      overwrite: 'auto',
      onUpdate: redraw,
    });
    // Dim the house before the first cue. Keep the beam lit between scenes.
    gsap.to(room.focus, { stage: 1, duration: seconds(duration * 0.5), onUpdate: redraw });
    gsap.to(room.focus, {
      beam: 1,
      delay: seconds(crossing ? 0 : duration * 0.39),
      duration: seconds(duration * 0.57),
      ease: 'power2.inOut',
      onUpdate: redraw,
    });
  }
  function focus(s?: Saying) {
    hover();
    const crossing = !!(chosen && s);
    const duration = crossing ? 1.24 : 1.05;
    chosen = s;
    actors.select(s?.id);
    for (const p of actors.people)
      if (p.lift || p.s === s || gsap.isTweening(p)) {
        gsap.to(p, {
          hot: 0,
          lift: p.s === s ? 1 : 0,
          duration: seconds(0.85),
          overwrite: true,
          onUpdate: redraw,
        });
      }
    if (s) frame(s, duration, crossing);
    else {
      gsap.killTweensOf(room.focus, 'x,y,z,radius,stage,beam');
      gsap.to(room.focus, { stage: 0, beam: 0, duration: seconds(0.58), onUpdate: redraw });
      move(0, 0, 1, 0, 0, 0, duration);
    }
  }
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(pixelRatio(width, height, { maxDpr: 2, budget: 3.8e6 }));
    renderer.setSize(width, height, false);
    const margin = height < 550 ? 64 : 136;
    fit =
      (2 *
        EYE *
        Math.tan((17 * Math.PI) / 180) *
        Math.min((height - margin) / (H + 1.5), (width - 16) / (W + 1.55))) /
      height;
    if (chosen) frame(chosen, 0);
    redraw();
  }
  function bounds(x: number, y: number, m: number) {
    const k = clamp((m - 1) * 1.2, 0, 1);
    move(clamp(x, (-W * k) / 2, (W * k) / 2), clamp(y, (-H * k) / 2, (H * k) / 2), m, 0, 0, 0, 0.23);
  }
  function zoom(value: number, x: number, y: number) {
    const to = clamp(value, 1, 14);
    const step = ((EYE * Math.tan((17 * Math.PI) / 180)) / fit) * (1 / target.zoom - 1 / to);
    const cx = target.x + (((x + (2 * view.dx) / width) * width) / height) * step;
    const cy = target.y + (y - (2 * view.dy) / height) * step;
    if (chosen) pages.close();
    hover();
    bounds(cx, cy, to);
  }
  function hover(p?: typeof hovered) {
    if (p === hovered) return;
    if (hovered) gsap.to(hovered, { hot: 0, duration: seconds(0.22), overwrite: 'auto', onUpdate: redraw });
    hovered = p;
    canvas.style.cursor = p ? 'pointer' : 'grab';
    const hint = get('hint');
    hint.hidden = !p;
    if (p) {
      hint.textContent = p.s.p[0].en;
      gsap.to(p, { hot: 1, duration: seconds(0.21), overwrite: 'auto', onUpdate: redraw });
    }
  }
  const pointers = new Map<number, [number, number]>();
  let drag = false,
    startX = 0,
    startY = 0,
    gap = 0;
  function position(e: MouseEvent) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / width) * 2 - 1, y: 1 - ((e.clientY - r.top) / height) * 2 };
  }
  canvas.onpointerdown = (e) => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    startX = e.clientX;
    startY = e.clientY;
    drag = pointers.size > 1;
    gap = 0;
    hover();
  };
  canvas.onpointermove = (e) => {
    tv.touch();
    const { x, y } = position(e),
      old = pointers.get(e.pointerId);
    if (!old) {
      gsap.to(pointer, { x, y, duration: seconds(0.55), overwrite: true, onUpdate: redraw });
      if (!chosen && e.pointerType === 'mouse') {
        hover(actors.pick(camera, x, y));
        const h = get('hint');
        if (hovered) {
          h.style.left = `${Math.min(width - h.offsetWidth - 10, e.offsetX + 16)}px`;
          h.style.top = `${Math.min(height - h.offsetHeight - 12, e.offsetY + 18)}px`;
        }
      }
      return;
    }
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 2) {
      const [a, b] = pointers.values(),
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap)
        zoom(
          (target.zoom * d) / gap,
          x + (a[0] + b[0] - 2 * e.clientX) / width,
          y - (a[1] + b[1] - 2 * e.clientY) / height,
        );
      gap = d;
      return;
    }
    if (!drag && Math.hypot(startX - e.clientX, startY - e.clientY) < 8) return;
    drag = true;
    const dx = e.clientX - old[0],
      dy = e.clientY - old[1];
    if (target.zoom === 1) {
      gsap.to(pointer, { x: x * 1.6, y: y * 1.6, duration: seconds(0.25), overwrite: true, onUpdate: redraw });
      return;
    }
    const k = (2 * EYE * Math.tan((17 * Math.PI) / 180)) / (height * fit * target.zoom);
    const { x: cx, y: cy, zoom: m } = target;
    if (chosen) pages.close();
    bounds(cx - dx * k, cy + dy * k, m);
  };
  canvas.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || drag || pointers.size) return;
    const { x, y } = position(e),
      p = actors.pick(camera, x, y);
    if (p && p.s !== chosen) pages.open(p.s.id);
    else if (chosen) pages.close();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    gap = 0;
  };
  canvas.onpointerleave = () => {
    hover();
    gsap.to(pointer, { x: 0, y: 0, duration: seconds(0.75), overwrite: true, onUpdate: redraw });
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const { x, y } = position(e);
      zoom(target.zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 22 : 1), -240, 240) * 0.002), x, y);
    },
    { passive: false },
  );
  document.addEventListener('keydown', (e) => {
    if (
      e.defaultPrevented ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      pages.browsing() ||
      (e.target as Element).closest('input,textarea,select,button,summary,a,.sg-sheet,.sg-tray')
    )
      return;
    if (e.key === 'Home') pages.close();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') pages.step(e.key === 'ArrowLeft' ? -1 : 1);
    else if (e.key === ' ' || e.key === 'Enter')
      chosen ? pages.close() : pages.open(hovered?.s.id ?? 'blue-cloak');
    else return;
    e.preventDefault();
  });
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  onQuality(resize);
  onReducedChange(() => {
    pointer.x = pointer.y = 0;
    redraw();
  });
  const off = whenVisible(stage, (on) => {
    visible = on;
    if (on) {
      travel?.resume();
      redraw();
    } else {
      travel?.pause();
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    visible = false;
    load.fail(undefined, 'Graphics interrupted. Reload to reopen the painting.');
  });
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return;
    disposed = true;
    off();
    observer.disconnect();
    cancelAnimationFrame(raf);
    gsap.killTweensOf([pointer, view, room.focus, ...actors.people]);
    ground.dispose();
    actors.dispose();
    room.dispose();
    scene.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      }
    });
    Object.values(paint).forEach((t) => t.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  });
  resize();
  move(0, 0, 1, 0, 0, 0, 0);
  load.step();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  load.ready();
  await Promise.all([load.intro, opening]);
  tv.touch();
  redraw();
  if (!chosen && !reduced() && target.zoom === 1) {
    gsap.fromTo(
      pointer,
      { x: -0.92, y: 0.28 },
      { x: 0, y: 0, duration: 1.7, ease: 'power3.out', overwrite: true, onUpdate: redraw },
    );
  }
}
start().catch((e) => {
  (get('opening') as HTMLDialogElement).close();
  load.fail(e);
});
