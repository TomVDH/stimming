// @ts-check
// Sonder: the contact sheet. One renderer draws each cell into its own still picture.
// The room items run the toy's room shader; the balcony items are its real geometry.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, PointLight, Color, Vector3, Vector4, Box3,
  ACESFilmicToneMapping, Mesh, BoxGeometry, BufferGeometry, BufferAttribute, MeshStandardMaterial, ShaderMaterial,
} from 'three';
import { ROOM_FS, makeRoomBook, roomUniforms, setClock } from '../shared/megacity/near/rooms.js';
import { SETS, SET_MAX } from '../shared/megacity/near/sets.js';
import { packRoom, REC } from '../shared/megacity/near/layout.js';
import { makeFolk } from '../shared/megacity/near/folk.js';
import { rng } from '../shared/megacity/models.js';
import { makeTv } from './tv.js';
import { GROUPS } from './sheet-items.js';
import { patchRoom, patchTower } from './sheet-patch.js';

/** @typedef {import('./sheet-items.js').Item} Item */
const $ = id => /** @type {any} */ (document.getElementById(id));
const say = (text, bad = false) => { $('say').textContent = text; $('say').classList.toggle('bad', bad); };
const DEG = Math.PI / 180, TAN = Math.tan(13 * DEG), KEY = 'sonder-sheet-marks';

/* ---------- the marks ---------- */
/** @type {Record<string, { mark?: string, note?: string }>} */
let marks = {};
try { marks = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* A broken store starts empty. */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { say('This browser does not store the marks. Copy them before you leave.', true); } };

/* ---------- the cells ---------- */
const still = matchMedia('(prefers-reduced-motion: reduce)');
// Cells stand still. The cell under the pointer moves; a button turns all.
let turning = false, hover = null;
/** @type {{ item: Item, card: HTMLElement, view: HTMLCanvasElement, ink: CanvasRenderingContext2D, seen: boolean, stale: boolean, yaw: number, t: number, live: number, place: any }[]} */
const cells = [];
const seen = new IntersectionObserver(list => { for (const e of list) { const c = cells.find(x => x.view === e.target); if (!c) continue; c.seen = c.stale = e.isIntersecting; if (!c.seen) c.view.width = c.view.height = 1; } }, { rootMargin: '300px' });
const el = (tag, text = '', props = {}) => Object.assign(document.createElement(tag), { textContent: text }, props);

function filter() {
  const want = $('show').value;
  for (const c of cells) c.card.hidden = want !== 'all' && (marks[c.item.id]?.mark ?? 'none') !== want;
  for (const s of document.querySelectorAll('section')) s.hidden = !s.querySelector('article:not([hidden])');
}
for (const g of GROUPS) {
  const section = el('section', '', { id: g.key }), grid = el('div', '', { className: 'grid' });
  $('nav').append(el('a', g.name, { href: `#${g.key}` }));
  section.append(el('h2', g.name), grid);
  for (const item of g.items) {
    const card = el('article'), view = /** @type {HTMLCanvasElement} */ (/** @type {any} */ (el('canvas', '', { className: 'view', width: 1, height: 1 }))), row = el('div', '', { className: 'marks' });
    const cell = { item, card, view, ink: /** @type {CanvasRenderingContext2D} */ (view.getContext('2d')), seen: false, stale: true, yaw: 0, t: 0.8, live: 0, place: null };
    view.setAttribute('role', 'img');
    view.setAttribute('aria-label', item.name);
    const drawMarks = () => { for (const b of row.children) b.setAttribute('aria-pressed', String(marks[item.id]?.mark === /** @type {HTMLElement} */ (b).dataset.m)); };
    for (const m of ['keep', 'redo', 'cut']) {
      const b = el('button', m[0].toUpperCase() + m.slice(1));
      b.dataset.m = m;
      b.setAttribute('aria-label', `${b.textContent}: ${item.name}`);
      b.onclick = () => { const was = marks[item.id] ?? {}; marks[item.id] = { ...was, mark: was.mark === m ? undefined : m }; save(); drawMarks(); };
      row.append(b);
    }
    drawMarks();
    const note = /** @type {HTMLInputElement} */ (el('input', '', { placeholder: 'Note', value: marks[item.id]?.note ?? '' }));
    note.setAttribute('aria-label', `Note: ${item.name}`);
    note.oninput = () => { marks[item.id] = { ...marks[item.id], note: note.value.trim() || undefined }; save(); };
    // A drag turns the item; a click makes its cell larger.
    let from = 0, moved = 0, down = false;
    view.onpointerdown = e => { down = true; from = e.clientX; moved = 0; view.setPointerCapture(e.pointerId); };
    view.onpointermove = e => { if (!down) return; cell.yaw -= (e.clientX - from) * 0.012; moved += Math.abs(e.clientX - from); from = e.clientX; cell.stale = true; };
    view.onpointerenter = e => { if (e.pointerType === 'mouse' && !still.matches) hover = cell; };
    view.onpointerleave = () => { if (hover === cell) hover = null; };
    view.onpointercancel = () => { down = false; };
    view.onpointerup = () => { down = false; if (moved < 4) { card.classList.toggle('big'); cell.stale = true; } };
    card.append(view, el('h3', item.name), el('p', `${item.id}. ${item.how}.`), ...(item.note ? [el('p', `${item.note}.`)] : []), row, note);
    grid.append(card);
    cells.push(cell);
    seen.observe(view);
  }
  $('main').append(section);
}
$('show').onchange = filter;
const turnText = () => { $('turn').setAttribute('aria-pressed', String(turning)); $('turn').textContent = turning ? 'Stop turning' : 'Turn all'; };
turnText();
$('turn').onclick = () => { turning = !turning; turnText(); };
$('copy').onclick = async () => {
  const lines = cells.filter(c => marks[c.item.id]?.mark || marks[c.item.id]?.note).map(c => { const m = marks[c.item.id]; return `${m.mark ?? 'note'} | ${c.item.id} | ${c.item.name}${m.note ? ` | ${m.note}` : ''}`; });
  if (!lines.length) return say('No marks yet.');
  try { await navigator.clipboard.writeText(lines.join('\n')); say('Marks copied.'); } catch { say('The browser blocked the copy. Click the page, then try again.', true); }
};

/* ---------- the renderer ---------- */
const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
// The room shader has no edge smoothing of its own, so the cells draw at 1.5 or finer.
const ratio = Math.min(Math.max(devicePixelRatio, 1.5), 2);
addEventListener('resize', () => { for (const c of cells) c.stale = true; });
const book = makeRoomBook(16), folk = makeFolk(renderer), tv = makeTv('../shared/loops/');
book.folkU.value = folk.texture;
book.tvU.value = tv.texture;
folk.step(20);
// The TV loops run only while the pointer is on a cell.
tv.arm();
setClock();
const clock = { value: 20 }, camera = new PerspectiveCamera(26, 1, 0.05, 400);

/* ---------- the rooms ---------- */
const V4 = () => ({ value: new Vector4() }), V3 = () => ({ value: new Vector3() }), F = v => ({ value: v });
const R = { uRec: F(Array.from({ length: REC }, () => new Vector4())), uArt: V4(), uPick: V4(), uRoom: V4(), uSeed: F(12), uKind: F(2), uPxM: F(0.002), uEye: V3(), uAim: V3(), uRight: V3(), uUp: V3() };
let roomMat = null, roomsReady = false;
const roomScene = new Scene();
try {
  roomMat = new ShaderMaterial({
    uniforms: { ...roomUniforms(book, clock, new Vector4(), new Vector4(), F(new Color())), uMains: F(1), uRmLQ: F(1), uRmLSet: F(SET_MAX), uRmLNB: F(30), uRmLS: F(6), ...R },
    vertexShader: 'varying vec2 vAt; varying vec3 vRoomP, vRoomV; varying vec2 vRoomA; void main() { vAt = position.xy; vRoomP = vRoomV = vec3(0.0); vRoomA = vec2(1.0, 0.0); gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `${patchRoom(ROOM_FS)}
varying vec2 vAt;
// The room's width, depth and height; its use.
uniform vec4 uRoom;
uniform float uSeed, uPxM, uKind;
uniform vec3 uEye, uAim, uRight, uUp;
void main() {
  vec3 d = normalize(uAim + uRight * vAt.x + uUp * vAt.y) + 1e-5;
  // Outside the room's box there is nothing to see.
  vec3 a = (vec3(0.12, 0.0, 0.12 - uRoom.y) - uEye) / d, b = (vec3(uRoom.x - 0.12, uRoom.z, 0.0) - uEye) / d, lo = min(a, b), hi = max(a, b);
  if (min(min(hi.x, hi.y), hi.z) <= max(max(lo.x, lo.y), max(lo.z, 0.0))) discard;
  rmUse = uRoom.w; rmShop = 0.0; rmFunk = 0.0; rmPx = uPxM; rmR2 = 0.37; rmTowerK = 1.0;
  vec3 c = rmRoom(uEye, d, vec4(0.0, uRoom.x, 0.0, uRoom.y), vec4(0.0), vec4(1.5, 0.0, 0.0, 0.0), 0.0, uRoom.z, vec4(uKind, 0.0, 0.0, 1.0), uSeed);
  gl_FragColor = vec4(clamp(c, 0.0, 12.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    depthTest: false, depthWrite: false,
  });
  const tri = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new Mesh(tri, roomMat);
  quad.frustumCulled = false;
  roomScene.add(quad);
  let failed = '';
  renderer.debug.onShaderError = (gl, _p, _v, fs) => { failed = gl.getShaderInfoLog(fs) || 'link error'; console.error(failed); };
  renderer.compileAsync(roomScene, camera).then(() => {
    renderer.render(roomScene, camera);
    if (failed) return say('The room shader does not compile. The console has the error.', true);
    roomsReady = true;
    say('Drag an item to turn it. Click it to enlarge it.');
  });
} catch (err) { console.error(err); say(String(/** @type {Error} */ (err).message), true); }

const rec = new Float32Array(REC * 4);
/** One item as the room's whole layout. @param {Item} it @param {any} p Its place. */
function setRecord(it, p) {
  const { W, D, H } = p, cx = W / 2, z0 = 0.12 - D, deep = D - 0.12, f = it.fix ?? 9, on = it.sill ?? [-1, 0];
  const lamp = f < 7 ? [cx, H - [0.45, 0.6, 0.55, 0.5, 0.7, 0.6, 0.5][f], -deep * 0.62] : f === 11 ? [cx, 1.42, z0 + 0.3] : f === 12 ? [cx + (cx - 0.12) * 0.3, 1.85, -deep * 0.55]
    : f === 13 ? [cx, 1.45, -deep * 0.75] : f === 14 ? [cx, 1.05, -deep * 0.8] : f === 15 ? [cx, 1.05, -deep * 0.45] : f === 17 ? [cx, 1.85, z0 + 0.4] : f === 18 ? [cx, 1.5, z0 + 0.1] : f > 9 ? [cx, H - 0.4, z0 + 0.25] : [cx, H, -deep / 2];
  const who = it.who ?? -1, whoZ = who === 35 ? z0 + 0.4 : who === 33 || who === 34 ? -1.4 : -0.95;
  packRoom({
    items: p.set[3] < 0 ? [] : [{ row: p.set[3], x: p.set[0], y: p.set[1], z: p.set[2], span: W - 0.24, mir: false, turn: false }],
    door: p.door, tv: p.tv, lamp: [f, ...lamp], art: [it.art?.[0] ?? -1, cx], prop: [it.odd ?? -1, cx], who: [who, cx, whoZ, 1],
    sill: [0, on[0] === 0 ? 1 + on[1] : on[0] === 1 ? 11 + on[1] : on[0] === 2 ? 32 : 0, 0, 0, 0, 0, 0, 0], cat: 0, counter: W / 2 - 0.12, disco: !!it.disco, rare: '', claims: [],
  }, rec, 0);
  R.uRec.value.forEach((v, i) => v.fromArray(rec, i * 4));
}

/** Where a room item stands, and how the eye goes round it. @param {Item} it */
function roomPlace(it) {
  const shop = it.use === 0 || it.use === 6 || it.row === 74;
  const W = shop ? 7.5 : it.sill ? 4.5 : it.at ? 4.4 : 5, D = it.at === 'back' && it.row === 78 ? 4 : it.row === 56 ? 5 : it.sill ? 4 : 5, H = 2.65;
  const x0 = 0.12, x1 = W - 0.12, z0 = 0.12 - D, cx = W / 2, zc = -D / 2;
  const p = { W, D, H, use: it.use ?? 1, set: [0, 0, 0, -1], tv: [0, 0, 0, 0], door: [0, 0, 0, 0], at: new Vector3(cx, 1.2, zc), r: 1.4, yaw: 0, swing: 0.95, el: 14 };
  if (it.row !== undefined) {
    const at = it.at === 'wall' ? [x0, 0, zc] : [cx, 0, it.at === 'back' ? 0 : zc];
    // The bookcase hangs off its side wall.
    if (it.row === 85) at[0] = cx - 0.7;
    p.set = [at[0], at[1], at[2], it.row];
    if (it.row === 77) p.tv = [zc, 0.75, -1, 1];
    if (it.row === 78) p.tv = [cx, 0.75, 0, 1];
    const box = new Box3(), v = new Vector3(), w = x1 - x0;
    for (const [a, b, y, y1, z, z1, m, anchor = 0, fa = 0, fb = 0] of SETS[it.row]) {
      const base = anchor === 1 ? z0 : anchor === 2 ? 0 : at[2];
      if (m > 99) { box.expandByPoint(v.set(at[0] + a - b, y - b, base + z - b)); box.expandByPoint(v.set(at[0] + a + b, y + b, base + z + b)); } else {
        box.expandByPoint(v.set(at[0] + a + fa * w, y, base + z));
        box.expandByPoint(v.set(at[0] + b + fb * w, y1, base + z1));
      }
    }
    box.min.clamp(v.set(x0, 0, z0), new Vector3(x1, H, 0));
    box.max.clamp(v.set(x0, 0, z0), new Vector3(x1, H, 0));
    box.getCenter(p.at);
    p.r = Math.max(0.16, box.getSize(v).length() / 2);
    if (it.at === 'wall') p.yaw = Math.PI / 2;
    if (!it.at) p.swing = 0;
    if (shop) p.swing = 0.5;
  } else if (it.disco) { p.at.set(cx, 1.5, zc); p.r = 2; p.swing = 0; } else if (it.odd) { p.at.set(cx, 0.85, z0 + 0.35); p.r = 1.15; } else if (it.who !== undefined) { p.at.set(cx, 1, it.who === 35 ? z0 + 0.4 : it.who === 33 || it.who === 34 ? -1.4 : -0.95); p.r = it.who > 19 && it.who < 24 ? 0.7 : 1.2; p.at.y = it.who > 19 && it.who < 24 ? 0.35 : 1; p.el = 6; p.swing = 0.7; } else if (it.sill) {
    const star = it.sill[0] === 2;
    p.at.set((1 + (star ? 0.72 : 0.29)) * 1.5, star ? H - 0.45 : 0.55, -0.2);
    p.r = star ? 0.5 : 0.62;
    p.el = 5;
  } else if (it.fix !== undefined) {
    const f = it.fix, drop = [0.45, 0.6, 0.55, 0.5, 0.7, 0.6, 0.5][f];
    if (f < 7) { p.at.set(cx, H - drop, -(D - 0.12) * 0.62); p.r = 0.8; p.el = -4; p.swing = 0; } else if (f < 10) { p.at.set(cx, H - 0.1, zc); p.r = 1.9; p.el = -32; } else if (f === 12) { p.at.set(cx + (cx - 0.12) * 0.3, 1.1, -(D - 0.12) * 0.55); p.r = 1.3; p.swing = 0; } else if (f < 16 && f > 12) { p.at.set(cx, 0.8, -(D - 0.12) * (f === 13 ? 0.75 : f === 14 ? 0.8 : 0.45)); p.r = 1.05; p.swing = 0; } else { p.at.set(cx, f === 18 ? 1.5 : 1.7, z0 + 0.2); p.r = f === 18 ? 1 : 1.7; p.el = 0; }
  } else if (it.art) {
    if (it.art[3] < 0.95 || it.id === 'ceiling 4') { p.at.set(cx, H - 0.2, zc); p.r = 2.2; p.el = -35; } else if (it.art[0] < 0) { p.at.set(cx, 1.3, z0); p.r = 1.7; } else { p.at.set(cx, it.id === 'hang 1' ? 1.75 : 1.55, z0); p.r = it.art[0] > 0.9 ? 0.6 : 1; p.el = 4; }
  } else if (it.door) { p.door = [cx - 0.45, cx + 0.45, it.door[0], it.door[1]]; p.at.set(cx, 1.2, z0); p.r = 1.35; p.el = 2; p.swing = 0.6; }
  return p;
}

/* ---------- the balconies ---------- */
let tower = null;
const url = new URL('../shared/megacity/vancouver.js', import.meta.url);
fetch(url).then(r => { if (!r.ok) throw new Error(`The balcony code did not load (${r.status}).`); return r.text(); }).then(text => {
  const src = patchTower(text).replace(/from '(\.[^']+)'/g, (_, p) => `from '${new URL(p, url).href}'`);
  return import(/* @vite-ignore */ URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
}).then(m => { tower = m; }).catch(err => { console.error(err); say(String(err.message), true); });
const part = (scene, w, h, d, x, y, z, hex, o = {}) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshStandardMaterial({ color: hex, roughness: 0.9, ...o })); m.position.set(x, y, z); scene.add(m); };

/** Builds one balcony item on its own stage. @param {Item} it */
function balconyPlace(it) {
  const scene = new Scene(), w = it.roof ? 15 : 3.2, keep = o => o;
  // The first seed that gives the wanted version.
  let seed = 3;
  for (; it.draw !== undefined && seed < 200; seed++) { const r = rng(seed * 13 + 5); for (let i = 0; i < (it.nth ?? 0); i++) r(); if (it.draw > 0 ? r() < it.draw : r() >= -it.draw) break; }
  const b = { at: new Vector3(0, 0, 0), normal: new Vector3(0, 0, 1), width: w, face: -1, floor: 0, col0: 0, cols: 1, mid: 0, pitch: 1.5, show: it.show, lamp: it.lamp, back: 4, wall: 9, deep: 7, main: true };
  const made = it.roof ? tower.balconyDecor(keep, [], 4, [], it.roof === 'terrace' ? [b] : [], it.roof === 'service' ? [b] : []) : tower.balconyDecor(keep, [b], seed);
  const box = new Box3();
  for (const m of made) {
    scene.add(m);
    if (m.name === 'halos') m.material.uniforms.uRoomT = clock;
    if (m.name === 'folk') m.material.uniforms.tFolk = book.folkU;
    if (m.name === 'decor' || m.name === 'bulbs') box.union(new Box3().setFromObject(m));
  }
  if (it.roof) {
    part(scene, w + 1, 0.2, 10, 0, -0.1, -3.6, 0x55585c);
    part(scene, 9, 3.4, 5, 0, 1.7, -6.6, 0x77797c);
  } else {
    part(scene, w, 0.2, 1.5, 0, -0.1, 0, 0x8d8b86);
    // The room's wall and lit window behind, and the glass rail in front.
    part(scene, w, 2.75, 0.05, 0, 1.37, -0.74, 0x6a5238, { emissive: 0x3a2408 });
    part(scene, w, 1.0, 0.02, 0, 0.55, 0.72, 0x9fc0c4, { transparent: true, opacity: 0.12, depthWrite: false });
    part(scene, w, 0.05, 0.05, 0, 1.07, 0.72, 0x2a2d30);
  }
  scene.add(new HemisphereLight(0xa8b4d0, 0x4a3a2a, 1.6));
  const key = new DirectionalLight(0xfff0dc, 2.2);
  key.position.set(3, 5, 6);
  scene.add(key);
  if (!it.roof) { const lamp = new PointLight(0xffb870, 3, 6); lamp.position.set(0, 2.3, -0.3); scene.add(lamp); }
  const at = box.getCenter(new Vector3()), r = it.roof ? 8.5 : Math.max(0.45, box.getSize(new Vector3()).length() / 2);
  if (it.roof) at.set(0, 1.8, -2);
  return { scene, at, r: Math.min(r, it.roof ? 9 : 1.9), yaw: 0, swing: 1, el: it.roof ? 20 : 12 };
}

/* ---------- the frames ---------- */
const aim = new Vector3(), right = new Vector3(), up = new Vector3(), eye = new Vector3(), UP = new Vector3(0, 1, 0);
// Draws one cell, then copies it to the cell's own canvas.
function draw(c) {
  const it = c.item, real = it.show || it.lamp !== undefined || it.roof, px = Math.round(c.view.clientWidth * ratio);
  if (!px || (real ? !tower : !roomsReady)) return false;
  if (renderer.domElement.width !== px) renderer.setSize(px, px, false);
  clock.value = 20 + c.live;
  const p = c.place ??= real ? balconyPlace(it) : roomPlace(it);
  const yaw = p.yaw + c.yaw + (p.swing ? p.swing * Math.sin(c.t * 0.55) : c.t * 0.45), el = p.el * DEG, dist = p.r / Math.sin(13 * DEG) * 1.06;
  eye.set(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)).multiplyScalar(dist).add(p.at);
  if (real) {
    camera.position.copy(eye);
    camera.lookAt(p.at);
    for (const m of p.scene.children) if (m.name === 'halos') m.material.uniforms.uPx.value = px / (2 * TAN);
    renderer.render(p.scene, camera);
    return copy(c, px);
  }
  aim.copy(p.at).sub(eye).normalize();
  right.crossVectors(aim, UP).normalize();
  up.crossVectors(right, aim);
  R.uEye.value.copy(eye); R.uAim.value.copy(aim); R.uRight.value.copy(right).multiplyScalar(TAN); R.uUp.value.copy(up).multiplyScalar(TAN);
  R.uRoom.value.set(p.W, p.D, p.H, p.use);
  setRecord(it, p);
  R.uArt.value.set(it.art?.[1] ?? 0, it.art?.[2] ?? 0.9, it.art?.[3] ?? 0.95, 0);
  R.uPick.value.set(it.paint ?? 3, it.pattern ?? 0.1, it.door?.[2] ?? 0, it.sill?.[1] ?? 0);
  // Neutral light shows the colours; lamps and figures keep a warm room.
  R.uKind.value = it.fix !== undefined || it.who !== undefined ? 1 : 2;
  R.uPxM.value = Math.max(dist * TAN / px, 0.0008);
  renderer.render(roomScene, camera);
  return copy(c, px);
}
function copy(c, px) {
  if (c.view.width !== px) c.view.width = c.view.height = px;
  c.ink.clearRect(0, 0, px, px);
  c.ink.drawImage(renderer.domElement, 0, 0);
  return true;
}
// The still of a TV needs one frame of its loop.
setTimeout(() => { tv.draw(); for (const c of cells) c.stale = true; }, 4000);
let last = 0, playing = null;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000), tick = now - last > 30;
  if (tick) last = now;
  if (hover !== playing) { playing = hover; tv.play(!!hover); }
  if (tick && hover) { folk.step(20 + hover.live); tv.draw(now); }
  // New cells draw a few per frame, so a scroll never waits.
  let left = 6;
  for (const c of cells) {
    if (!c.seen || c.card.hidden) continue;
    if (tick && c === hover) { c.live += dt; c.t += dt; c.stale = true; } else if (tick && turning) { c.t += dt; c.stale = true; }
    if (!c.stale || (!turning && left <= 0)) continue;
    if (draw(c)) { c.stale = false; left--; }
  }
}
filter();
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('qa')) Object.assign(globalThis, { __sheet: { cells, renderer, roomPlace, get ready() { return roomsReady; }, redraw() { for (const c of cells) c.stale = true; } } });
