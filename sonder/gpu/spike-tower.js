// @ts-check
// One fixed night, tower and camera. Only the residential panes change.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { startRenderer } from '../../shared/backend.js';
import { makeVanTower, FLOOR_H } from '../../shared/megacity/vancouver.js';
import { artU, drawArt } from '../../shared/megacity/near/art.js';
import { makeRoomBook, GLASS, glassSync } from '../../shared/megacity/near/rooms.js';
import { makeRooms } from '../../shared/megacity/near/rooms-tsl.js';
import { bayShape } from '../van-bay-shape.js';
import { dressTower } from '../field.js';
import { makeLife } from '../life.js';
import { balconyBands } from '../visibility.js';
import { makeFolk } from './folk.js';
import { makePost } from './post.js';
import { makeMirror } from './mirror.js';
import { interiors, roomFrame } from './spike-interiors.js';
import { bakePanes } from './spike-bake.js';

const $ = id => /** @type {HTMLElement} */ (document.getElementById(id));
const buttons = [...document.querySelectorAll('button')];
const say = text => { $('status').textContent = text; };
const lock = yes => { for (const b of buttons) b.disabled = yes; };
const fail = error => { say(`Sonder: ${error.message}`); console.error(error); };
const qs = new URLSearchParams(location.search);
const surface = qs.has('surface');
const modes = surface ? ['mesh', 'shader'] : ['mesh', 'shader', 'baked', 'lite'];
const names = { mesh: surface ? '3D + shader' : '3D rooms', shader: 'Shader', baked: 'Baked', lite: 'Lite' };
const lenses = surface ? [580, 980, 1200] : [1200, 250, 71];
const now = () => performance.now();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const median = values => [...values].sort((a, b) => a - b)[values.length >> 1];
const replay = surface ? 7 : Number(qs.get('seed'));
const visit = Number.isInteger(replay) && replay > 0 && replay < 1000000 ? replay : 1 + Math.floor(Math.random() * 999999);
const floors = 65;

async function start() {
  if (surface) {
    for (const b of buttons) {
      if (b.dataset.mode === 'mesh') b.textContent = names.mesh;
      if (b.dataset.view) {
        const i = [1200, 250, 71].indexOf(+b.dataset.view);
        if (i < 0) b.remove();
        else { b.dataset.view = String(lenses[i]); b.textContent = ['Apartment', 'Kitchen', 'Lounge'][i]; }
      }
      if (b.id === 'inside' || b.dataset.mode && !modes.includes(b.dataset.mode)) b.remove();
    }
    $('hint').textContent = 'A: 3D + shader · B: original shader · Drag to orbit · Scroll to zoom';
  }
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, {
    canvas: document.querySelector('canvas'), antialias: true, powerPreference: 'high-performance',
  });
  const canvas = renderer.domElement;
  // The project types predate the r186 backend and memory counters.
  const driver = /** @type {any} */ (renderer.backend);
  const queue = driver.device?.queue;
  const pixel = new Uint8Array(4);
  const sync = () => {
    if (queue) return queue.onSubmittedWorkDone();
    const gl = driver.gl;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  };
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  renderer.info.autoReset = false;
  const trash = new Set(), keep = o => { trash.add(o); return o; };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 110, 600);
  scene.background = new THREE.Color(0x101d30);
  const moon = new THREE.DirectionalLight(0xb8c8ff, 0.15);
  moon.position.set(300, 400, 500);
  const lights = [moon, new THREE.HemisphereLight(0x8197b8, 0x9a6845, 0.22)];
  scene.add(...lights);
  const t0 = now();
  drawArt();
  /** @type {any} */ (renderer).initTexture(artU.tArt.value);
  let seed = visit;
  const book = makeRoomBook(512), life = makeLife(book, () => (seed = seed * 16807 % 2147483647) / 2147483647, { reduced: () => true });
  GLASS.teal = 0.6;
  glassSync();
  const U = { uRoomT: TSL.uniform(3), uSheen: TSL.uniform(new THREE.Color(0.05, 0.06, 0.09)) };
  const tower = /** @type {any} */ (makeVanTower(keep, 'bay', visit + 4, { shape: bayShape({ floors }) }));
  const slot = dressTower(tower, U, keep, book, life);
  // Keep the close shot on a lit living room for every visit.
  const living = tower.homes.find(({ room }) => room.f === 35 && room.fit.frame[0] === 0 && room.width > 8);
  if (living) {
    const owner = living.room.col;
    for (let c = 0; c < slot.cols; c++) {
      if (book.planOwner(slot.x0 + c, slot.y0 + 35) === slot.x0 + owner) book.set(slot, 35, c, { kind: 1, level: 1 });
    }
  }
  // Keep every room's state identical and its furniture visible.
  for (let f = 0; f < slot.floors; f++) for (let i = 0; i < slot.cols; i++) book.set(slot, f, i, { blind: 0, curtain: 0 });
  book.flush();
  const folk = makeFolk(THREE, TSL, U, { folkU: book.folkU });
  folk.dress(tower.group);
  folk.update();
  const rooms = makeRooms(THREE, TSL, U, { book });
  rooms.dress(tower);
  rooms.update();
  const panes = tower.faces.filter(f => !f.podium);
  for (const face of tower.faces) {
    face.mesh.renderOrder = 1;
    if (face.podium) face.mesh.material = rooms.lite;
    else face.shader = face.mesh.material;
  }
  let trial;
  if (surface) {
    const { surfaceTrial } = await import('./spike-surface.js');
    const face = panes.find(f => f.col0 === living.room.col);
    trial = surfaceTrial({ THREE, TSL, rooms, face, home: living, keep, U });
    for (const f of panes) f.mesh.material = rooms.lite;
    canvas.setAttribute('aria-label', 'Sonder apartment. Drag to orbit. Scroll to zoom.');
  }
  const glint = new THREE.PointLight(0xffdfb0, 0, 4.8);
  let glass, innerGlass, roomMirror, reflected;
  function glazing() {
    // Separate targets keep the live shader's environment unchanged.
    const probe = size => keep(makeMirror(THREE, renderer, { size, near: 0.08, book: { envU: {}, envK: {} } }));
    const exterior = probe(256);
    roomMirror = probe(128);
    const neighbours = new THREE.Scene();
    neighbours.background = new THREE.Color(0x243858);
    // Opposite panes stand in for neighbours in this single-tower test.
    for (const f of panes) {
      const row = new THREE.Mesh(f.mesh.geometry, rooms.lite);
      row.userData = f.mesh.userData;
      row.position.copy(f.mesh.position).addScaledVector(f.normal, -68);
      row.rotation.copy(f.mesh.rotation);
      neighbours.add(row);
    }
    neighbours.add(...lights.map(l => l.clone()));
    exterior.draw({ scene: neighbours, at: new THREE.Vector3(tower.cx, 120, 0) });
    const pane = (envMap, opacity, side) => keep(new THREE.MeshBasicMaterial({
      envMap, color: 0xd5e9ff, transparent: true, opacity, side, depthWrite: false,
    }));
    glass = pane(exterior.texture, 0.16, THREE.FrontSide);
    innerGlass = pane(roomMirror.texture, 0.24, THREE.BackSide);
    scene.add(glint);
  }
  function reflectRoom(stop) {
    const { room } = stop.home;
    const [, x, y, z] = stop.home.layout.lamp;
    glint.position.fromArray(inside.frame(x, y, z).world);
    glint.intensity = stop.state.kind ? 0.8 * stop.state.level : 0;
    glint.color.setHex(stop.state.kind === 3 ? 0x91baff : stop.state.kind === 2 ? 0xfff1df : 0xffcf92);
    const at = new THREE.Vector3().fromArray(inside.frame(room.width / 2, 1.45, -0.18).world);
    roomMirror.draw({ scene, at, hide: [tower.group] });
    reflected = stop;
  }
  const bands = balconyBands(tower.group);
  const balconyMeshes = [];
  for (const name of ['decor', 'bulbs']) tower.group.getObjectByName(name)?.traverse(o => {
    if (o.geometry?.index) balconyMeshes.push(o);
  });
  scene.add(tower.group);
  const post = makePost(THREE, TSL, renderer, scene, camera, U, {
    bloom: { strength: 0.45, radius: 0.55, threshold: 1.2, dirt: 0.6 },
    grade: { tint: [0.0006, 0.0008, 0.0016], vig: 0.5, vigIn: 0.4, grain: 0 },
  });
  const sharedMs = now() - t0;
  const stats = {}, pv = new THREE.Matrix4(), frustum = new THREE.Frustum();
  const cam = { y: 42, yaw: 0, mm: 250, side: 0 };
  let mode = 'lite', model, baked, busy = false, scheduled = 0, selected = 0, drag = null;
  let loading = true, measuring = false, changedSize = false;
  let tour = [], inside = null;
  const visits = new Map();
  const hint = $('hint').textContent;
  function viewpoint(stop, index, x, z, yaw, pitch) {
    const { home, y } = stop, { room } = home;
    const frame = roomFrame(room, y);
    const obstacles = home.layout.claims.flatMap(c => c.boxes).filter(b => b[2] < 1.57 && b[3] > 1.32);
    const free = (x, z) => !obstacles.some(([a, b, , , l, r]) => x > a - 0.12 && x < b + 0.12 && z > l - 0.12 && z < r + 0.12);
    return { stop, index, room, frame, free, x, z, yaw, pitch };
  }
  function enter(index) {
    if (!tour.length || measuring || loading) return;
    index = (index + tour.length) % tour.length;
    const { home } = tour[index], { room } = home;
    const sofa = home.layout.claims.find(o => o.name === 'sofa')?.boxes[0];
    const wide = sofa && room.width > 5.5;
    const left = wide && sofa[0] < room.width / 2;
    const x = wide ? left ? 3.8 : room.width - 3.8 : room.width / 2;
    inside = viewpoint(tour[index], index, x, -0.43, wide ? left ? -0.98 : 0.98 : 0, -0.16);
    for (const fraction of [0.5, 0.4, 0.6, 0.3, 0.7]) {
      if (inside.free(inside.x, inside.z)) break;
      inside.x = room.width * fraction;
    }
    select('mesh');
    $('results').hidden = true;
    present();
  }
  function resize() {
    renderer.setPixelRatio(devicePixelRatio);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
  }
  function preset(mm) {
    inside = null;
    selected = mm;
    cam.yaw = mm === 1200 ? 0 : mm === 250 ? 0.19 : 0.48;
    // The front living room on floor 36 has its lights on.
    cam.y = mm ? 120.1 : tower.top / 2;
    cam.side = mm === 1200 ? -1.9 : 0;
    const margin = 2 * Math.max($('controls').offsetHeight, document.querySelector('footer').offsetHeight) + 24;
    const usable = Math.max(0.35, 1 - margin / canvas.clientHeight);
    cam.mm = mm || 36 * 165 * usable / (tower.top * camera.aspect);
    if (surface && mm) {
      cam.yaw = mm === 580 ? 0 : mm === 980 ? -0.24 : 0.28;
      cam.side = living.room.fit.frame[1] + (mm === 580 ? living.room.width / 2 : mm === 980 ? 7 : 2.2) - tower.cx;
    }
  }
  function select(next) {
    mode = next;
    if (trial) return trial.select(next);
    if (model) {
      model.group.visible = mode === 'mesh';
      if (!model.group.visible) model.cancel();
    }
    for (const f of panes) f.mesh.material = mode === 'shader' ? f.shader : mode === 'mesh' ? glass : mode === 'baked' ? baked : rooms.lite;
  }
  function draw() {
    const { y, yaw, mm, side } = cam, sin = Math.sin(yaw), cos = Math.cos(yaw);
    const span = 36 * 190 / mm, height = span / camera.aspect;
    camera.near = inside ? 0.055 : 110;
    if (inside) {
      const { x, z, frame, yaw, pitch } = inside;
      camera.fov = clamp(84 / camera.aspect, 56, 88);
      camera.position.fromArray(frame(x, 1.46, z).world);
      camera.lookAt(new THREE.Vector3().fromArray(frame(x + Math.sin(yaw), 1.46 + Math.tan(pitch), z - Math.cos(yaw)).world));
    } else {
      camera.fov = 2 * Math.atan(height / 380) * 180 / Math.PI;
      camera.position.set(tower.cx + sin * 190, y, cos * 190);
      if (surface && selected !== 0) camera.lookAt(tower.cx + side, 120.1, 7.5);
      else camera.lookAt(tower.cx + side * cos, y, -side * sin);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    bands(pv, (inside ? 3 : height) / canvas.height, camera.coordinateSystem);
    for (const o of balconyMeshes) o.visible = o.geometry.drawRange.count > 0;
    if (model?.group.visible) {
      // Keep the last detail while dragging. Refine on release.
      if (inside) model.focus(inside.stop.y);
      else if (!drag && selected !== 0) model.focus(y, selected === -1 ? present : null);
      frustum.setFromProjectionMatrix(pv, camera.coordinateSystem);
      for (const block of model.group.children) block.visible = frustum.intersectsBox(block.userData.bounds);
      for (const f of panes) f.mesh.material = inside ? innerGlass : glass;
      if (inside && inside.stop !== reflected) reflectRoom(inside.stop);
    }
    if (!inside) { reflected = null; glint.intensity = 0; }
    const f = Math.min(mm / 1000, 0.25);
    // The exterior depth pass assumes the long lens's near plane.
    post.set({ bokeh: { focus: 190, aperture: inside ? 0 : f * f * camera.aspect / ((190 - f) * 0.036) }, grade: { lift: 1 } });
    post.render();
  }
  function label() {
    for (const b of buttons) {
      if (b.dataset.mode) b.setAttribute('aria-pressed', String(mode === b.dataset.mode));
      if (b.dataset.view) b.setAttribute('aria-pressed', String(!inside && selected === Number(b.dataset.view)));
    }
    if (!surface) $('inside').textContent = inside ? 'Next room' : 'Inside';
    $('hint').textContent = inside ? 'Drag to look · Scroll to move · Arrow keys to walk · [ / ] to change rooms · Esc to exit' : hint;
    const view = inside ? `Inside · Floor ${Math.round((inside.stop.y - visits.get(living).y) / FLOOR_H) + 36} · ${inside.room.width.toFixed(1)} × ${inside.room.depth.toFixed(1)} m` : `${Math.round(cam.mm)} mm`;
    const subject = surface ? 'Floor 36 · Suite B' : `${floors + 5} residential floors · ${tower.homes.length} rooms`;
    say(`${loading ? 'Furnishing…' : names[mode]} · ${view} · ${subject} · ${backend} ${canvas.width}×${canvas.height} · Seed ${visit}`);
  }
  let dirty = false;
  function present() {
    dirty = true;
    if (busy || scheduled) return;
    scheduled = requestAnimationFrame(async () => {
      try {
        scheduled = 0;
        busy = true;
        dirty = false;
        draw();
        label();
        await sync();
      } catch (error) {
        fail(error);
      } finally {
        busy = false;
        if (dirty) present();
      }
    });
  }

  // Prime the common shell and post targets before either interior.
  resize();
  preset(0);
  select('lite');
  const baseStart = now();
  await post.compile();
  draw();
  await sync();
  const memory = () => /** @type {any} */ (renderer.info.memory).total / 1048576;
  stats.common = { ms: Math.round(sharedMs + now() - baseStart), mb: +memory().toFixed(1), width: canvas.width, height: canvas.height };
  const prepare = async type => {
    if (stats[type] || type === 'lite') return;
    say(type === 'mesh' ? surface ? 'Furnishing suite B…' : 'Furnishing the floors…' : type === 'baked' ? `Baking seed ${visit}…` : 'Compiling the room shader…');
    const before = memory(), start = now();
    if (surface) preset(lenses[0]);
    else if (type === 'mesh') {
      glazing();
      model = interiors(tower, book, slot, visit, keep);
      for (const stop of model.rooms) visits.set(stop.home, stop);
      tour = model.rooms.filter(stop => stop.lit).sort((a, b) => Number(b.home === living) - Number(a.home === living) || Math.abs(a.y - 120) - Math.abs(b.y - 120));
      model.focus(visits.get(living)?.y ?? 120.1);
      scene.add(model.group);
    } else if (type === 'baked') baked = await bakePanes(renderer, panes, lights, rooms, keep);
    select(type);
    bands(null);
    const built = now();
    if (type === 'shader' && !surface) await rooms.compile([{ faces: panes }], m => post.compile(m));
    await post.compile();
    const compiled = now();
    draw();
    await sync();
    stats[type] = { ms: Math.round(now() - start), build: Math.round(built - start),
      compile: Math.round(compiled - built), mb: +(memory() - before).toFixed(1) };
  };
  // Load the other renderers only for a comparison.
  async function compare(requested = '') {
    if (loading || measuring) return;
    measuring = true;
    model?.cancel();
    lock(true);
    cancelAnimationFrame(scheduled);
    scheduled = 0;
    dirty = false;
    $('results').hidden = true;
    const saved = { ...cam }, view = selected, roomView = inside;
    let restore = mode;
    const rows = [];
    try {
      preset(0);
      if (requested) {
        await prepare(requested);
        restore = requested;
        return;
      }
      await prepare('mesh');
      await prepare('shader');
      if (!surface) await prepare('baked');
      for (const mm of lenses) {
        preset(mm);
        const row = { mm };
        for (const order of [modes, [...modes].reverse()]) for (const type of order) {
          say(`Measuring ${names[type]} at ${mm} mm…`);
          select(type);
          const times = [];
          for (let i = -3; i < 15; i++) {
            if (changedSize || document.hidden) throw new Error('View changed. Run Measure again.');
            renderer.info.reset();
            const t = now();
            draw();
            await sync();
            if (i >= 0) times.push(now() - t);
          }
          const result = row[type] ??= { ms: [], triangles: renderer.info.render.triangles, draws: renderer.info.render.drawCalls };
          result.ms.push(+median(times).toFixed(1));
        }
        rows.push(row);
      }
      const report = { backend, seed: visit, width: canvas.width, height: canvas.height, stats, rows };
      Object.assign(globalThis, { __interiorBench: report });
      console.table(rows);
      const line = cells => `<tr><th>${cells[0]}</th>${cells.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`;
      $('results').innerHTML = `<table>${line(['ms / frame', ...modes.map(k => names[k])])}
        ${rows.map(row => line([`${row.mm} mm`, ...modes.map(k => row[k].ms.join(' / '))])).join('')}
        ${line(['+ setup ms', ...modes.map(k => stats[k]?.ms ?? 'Base')])}
        ${line(['+ GPU MiB', ...modes.map(k => stats[k]?.mb ?? 'Base')])}</table>
        Lite at startup (${stats.common.width}×${stats.common.height}): ${stats.common.ms} ms · ${stats.common.mb} MiB`;
      $('results').hidden = false;
    } finally {
      measuring = false;
      lock(false);
      Object.assign(cam, saved);
      selected = view;
      inside = roomView;
      select(restore);
      if (changedSize) { changedSize = false; resize(); if (!inside && view === 0) preset(0); }
      draw();
      label();
    }
  }
  const choose = type => {
    if (loading || measuring || !modes.includes(type)) return;
    if (inside && type !== 'mesh') inside = null;
    if (type !== 'lite' && !stats[type]) { compare(type).catch(fail); return; }
    select(type);
    present();
  };
  for (const b of buttons) b.onclick = () => {
    if (b.dataset.mode) choose(b.dataset.mode);
    else if (b.id === 'inside') enter(inside ? inside.index + 1 : 0);
    else if (b.dataset.view) { preset(Number(b.dataset.view)); present(); }
    else if (!$('results').hidden) $('results').hidden = true;
    else compare().catch(fail);
  };
  canvas.onpointerdown = e => {
    if (measuring) return;
    model?.cancel();
    canvas.setPointerCapture(e.pointerId);
    drag = { elevation: cam.y, yaw: inside?.yaw ?? cam.yaw, pitch: inside?.pitch, x: e.clientX, y: e.clientY };
    $('results').hidden = true;
  };
  canvas.onpointermove = e => {
    if (!drag || measuring) return;
    if (inside) {
      inside.yaw = drag.yaw - (e.clientX - drag.x) * 0.004;
      inside.pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -1.35, 1.35);
      present();
      return;
    }
    const scale = 36 * 190 / cam.mm / canvas.clientWidth;
    cam.yaw = drag.yaw - (e.clientX - drag.x) * Math.min(0.006, scale / 14);
    cam.y = clamp(drag.elevation + (e.clientY - drag.y) * scale, 0, tower.top);
    if (surface) {
      cam.yaw = clamp(cam.yaw, -0.75, 0.75);
      cam.y = clamp(drag.elevation + (e.clientY - drag.y) * 0.18, 70, 170);
    }
    selected = -1;
    present();
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    if (!inside && !measuring && mode === 'mesh') present();
  };
  function walk(forward, right) {
    const { room, yaw } = inside, c = Math.cos(yaw), s = Math.sin(yaw);
    let x = inside.x + s * forward + c * right, z = inside.z - c * forward + s * right;
    const side = x < 0.15 ? 'l' : x > room.width - 0.15 ? 'r' : z < -room.depth + 0.15 ? 'b' : '';
    const along = side === 'b' ? x : z;
    const way = inside.stop.doors.find(d => d.open && d.next && d.side === side && along > d.from + 0.14 && along < d.to - 0.14);
    if (way) {
      const [wx, , wz] = inside.frame(x, 0, z).world;
      const to = way.next.room, [turn, u, v] = to.fit.frame, a = turn * Math.PI / 2;
      x = clamp(wx * Math.cos(a) - wz * Math.sin(a) - u, 0.2, to.width - 0.2);
      z = clamp(wx * Math.sin(a) + wz * Math.cos(a) - v, -to.depth + 0.2, -0.2);
      inside = viewpoint(visits.get(way.next), inside.index, x, z, yaw + a - room.fit.frame[0] * Math.PI / 2, inside.pitch);
    } else {
      x = clamp(x, 0.15, room.width - 0.15);
      z = clamp(z, -room.depth + 0.15, -0.2);
      if (inside.free(x, inside.z)) inside.x = x;
      if (inside.free(inside.x, z)) inside.z = z;
    }
    present();
  }
  canvas.onwheel = e => {
    e.preventDefault();
    if (measuring) return;
    if (inside) { walk(clamp(-e.deltaY * 0.004, -0.6, 0.6), 0); return; }
    cam.mm = clamp(cam.mm * Math.exp(-0.0017 * e.deltaY), surface ? 320 : 5, 1400);
    selected = -1;
    present();
  };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || measuring) return;
    if (inside) {
      if (e.key === '[' || e.key === ']') enter(inside.index + (e.key === '[' ? -1 : 1));
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        walk(e.key === 'ArrowUp' ? 0.18 : e.key === 'ArrowDown' ? -0.18 : 0, e.key === 'ArrowRight' ? 0.18 : e.key === 'ArrowLeft' ? -0.18 : 0);
      }
      if (e.key === 'Escape' && $('results').hidden) { inside = null; present(); }
    }
    if (e.key.toLowerCase() === 'a') choose('mesh');
    if (e.key.toLowerCase() === 'b') choose('shader');
    if (e.key.toLowerCase() === 'c') choose('baked');
    if (e.key === 'Escape') $('results').hidden = true;
  });
  addEventListener('resize', () => {
    if (measuring) { changedSize = true; return; }
    $('results').hidden = true;
    resize();
    if (!inside && selected === 0) preset(0);
    present();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) model?.cancel();
    else if (!loading && !measuring) present();
  });
  addEventListener('pagehide', () => {
    cancelAnimationFrame(scheduled);
    model?.dispose();
    folk.dispose(); rooms.dispose(); post.dispose();
    trash.forEach(o => o.dispose?.());
    renderer.dispose();
  }, { once: true });
  // Prime the full tower before the first room visit.
  if (qs.has('shaderFirst')) await prepare('shader');
  await prepare('mesh');
  loading = false;
  lock(false);
  preset(lenses[0]);
  if (qs.has('bench')) await compare();
  else if (tour.length) enter(0);
  else present();
}
lock(true);
start().catch(fail);
