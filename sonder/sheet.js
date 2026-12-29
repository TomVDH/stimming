// @ts-check
// Sonder: the contact sheet. One renderer draws each cell into its own still picture.
// The room items run the toy's room shader; the balcony items are its real geometry.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, PointLight, Color, Vector3, Vector4, Box3,
  ACESFilmicToneMapping, Mesh, BoxGeometry, BufferGeometry, BufferAttribute, MeshStandardMaterial, ShaderMaterial,
} from 'three';
import { ROOM_FS, makeRoomBook, roomUniforms, setClock } from '../shared/megacity/near/rooms.js';
import { MAIN, SETS, SET_MAX } from '../shared/megacity/near/sets.js';
import { layRoom, packRoom, itemBoxes, REC } from '../shared/megacity/near/layout.js';
import { MAX_LEAVES } from '../shared/megacity/near/props.js';
import { MAX_PARTS } from '../shared/megacity/near/turned.js';
import { LAMPS, LAMP_FROM, lampBox } from '../shared/megacity/near/lamps.js';
import { makeFolk } from '../shared/megacity/near/folk.js';
import { makeTv } from './tv.js';
import { ORDER, pagesOf, sectionsOf } from './sheet-order.js';
import { sofas } from './sheet-room.js';
import { patchRoom, patchTower, programOf, stripRoom } from './sheet-patch.js';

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
/** @typedef {{ item: Item, card: HTMLElement, view: HTMLCanvasElement, ink: CanvasRenderingContext2D, seen: boolean, stale: boolean, yaw: number, t: number, live: number, place: any }} Cell */
/** @type {Cell[]} */
const cells = [];
/** Each tile's cell, and each item's. @type {Map<any, Cell>} */
const cellOf = new Map();
const inkOf = view => /** @type {CanvasRenderingContext2D} */ (view.getContext('2d'));
// Tiles stand still. Only the large view moves: under the pointer, or with Turn on.
/** @type {Cell} */
const big = { item: ORDER[0].item, card: $('big'), view: $('big'), ink: inkOf($('big')), seen: true, stale: true, yaw: 0, t: 0.8, live: 0, place: null };
let turning = false, over = false, by = 'room', page = pagesOf('room')[0][0], chosen = /** @type {Cell | null} */ (null);
const seen = new IntersectionObserver(list => { for (const e of list) { const c = cells.find(x => x.view === e.target); if (!c) continue; c.seen = c.stale = e.isIntersecting; if (!c.seen) c.view.width = c.view.height = 1; } }, { rootMargin: '300px' });
const el = (tag, text = '', props = {}) => Object.assign(document.createElement(tag), { textContent: text }, props);
const LABEL = { keep: 'Keep', redo: 'Redo', cut: 'Cut' };

/** Writes an item's mark on its tile and, when chosen, on the panel. @param {Cell} c */
function showMark(c) {
  const m = marks[c.item.id] ?? {}, tag = m.mark ?? (m.note ? 'note' : '');
  if (tag) { c.card.dataset.mark = tag; c.card.dataset.label = `${LABEL[m.mark] ?? ''}${m.mark && m.note ? ', ' : ''}${m.note ? (m.mark ? 'note' : 'Note') : ''}`; } else { delete c.card.dataset.mark; delete c.card.dataset.label; }
  if (c === chosen) for (const b of $('marks').children) b.setAttribute('aria-pressed', String(m.mark === b.dataset.m));
}
/** Puts an item in the large view. @param {Cell} c */
function choose(c) {
  chosen?.card.setAttribute('aria-pressed', 'false');
  chosen = c;
  c.card.setAttribute('aria-pressed', 'true');
  Object.assign(big, { item: c.item, place: null, yaw: 0, t: 0.8, live: 0, stale: true });
  $('name').textContent = c.item.name;
  $('pair').hidden = !sofas.includes(c.item);
  $('compare').href = `./sheet-compare.html?item=${encodeURIComponent(c.item.id)}#${page}`;
  big.view.setAttribute('aria-label', c.item.name);
  $('about').textContent = `${c.item.id}. ${c.item.how}.${c.item.note ? ` ${c.item.note}.` : ''}`;
  $('note').value = marks[c.item.id]?.note ?? '';
  showMark(c);
}
/** The tiles on the page, in their order there. */
const shown = () => [...document.querySelectorAll('.tile:not([hidden])')].map(t => /** @type {Cell} */ (cellOf.get(t)));
function filter() {
  const want = $('show').value;
  for (const c of cells) c.card.hidden = want !== 'all' && (marks[c.item.id]?.mark ?? 'none') !== want;
  for (const s of document.querySelectorAll('section')) s.hidden = !s.querySelector('.tile:not([hidden])');
  const list = shown();
  $('none').hidden = list.length > 0;
  if (list.length && (!chosen || !list.includes(chosen))) choose(list[0]);
}
/** Lists the pages of the room view or the object view. */
function listPages() {
  for (const b of $('by').children) b.setAttribute('aria-pressed', String(b.dataset.by === by));
  $('nav').replaceChildren(...[...pagesOf(/** @type {'room' | 'type'} */ (by)), ['all', 'Everything']].map(([key, name]) => {
    const b = el('button', name, { onclick: () => openPage(key) });
    b.dataset.g = key;
    b.setAttribute('aria-current', String(key === page));
    return b;
  }));
}
/** Shows one page: its tiles move into its sections. @param {string} key */
function openPage(key) {
  page = key;
  if (key !== 'all') by = key.split('-')[0];
  listPages();
  for (const s of document.querySelectorAll('section')) s.remove();
  for (const { name, items } of sectionsOf(key)) {
    const section = el('section'), grid = el('div', '', { className: 'grid' });
    grid.append(...items.map(it => /** @type {Cell} */ (cellOf.get(it)).card));
    section.append(el('h2', name), grid);
    $('main').append(section);
  }
  history.replaceState(null, '', `#${key}`);
  scrollTo(0, 0);
  filter();
  if (chosen) $('compare').hash = page;
  needRooms();
}
const isPage = (/** @type {string} */ key) => key === 'all' || sectionsOf(key).length > 0;
for (const { item } of ORDER) {
  const card = el('button', '', { className: 'tile', type: 'button' }), view = /** @type {HTMLCanvasElement} */ (/** @type {any} */ (el('canvas', '', { width: 1, height: 1 })));
  view.setAttribute('aria-hidden', 'true');
  card.setAttribute('aria-pressed', 'false');
  const cell = { item, card, view, ink: inkOf(view), seen: false, stale: true, yaw: 0, t: 0.8, live: 0, place: null };
  card.onclick = () => choose(cell);
  card.append(view, el('span', item.name));
  cells.push(cell);
  cellOf.set(card, cell).set(item, cell);
  showMark(cell);
  seen.observe(view);
}
// The same item stays in view when the sheet turns from rooms to objects.
for (const b of $('by').children) b.onclick = () => {
  if (by === b.dataset.by && page !== 'all') return;
  by = b.dataset.by;
  const at = ORDER.find(o => o.item === chosen?.item) ?? ORDER[0], was = chosen;
  openPage(`${by}-${by === 'room' ? at.room : at.type}`);
  if (was && shown().includes(was)) { choose(was); was.card.scrollIntoView({ block: 'nearest' }); }
};
$('show').onchange = filter;
addEventListener('hashchange', () => { const key = location.hash.slice(1); if (key !== page && isPage(key)) openPage(key); });

/* ---------- the panel ---------- */
/** @param {string} m */
function mark(m) {
  if (!chosen) return;
  const id = chosen.item.id, was = marks[id] ?? {};
  marks[id] = { ...was, mark: was.mark === m ? undefined : m };
  save();
  showMark(chosen);
}
for (const b of $('marks').children) b.onclick = () => mark(b.dataset.m);
$('note').oninput = () => { if (!chosen) return; const id = chosen.item.id; marks[id] = { ...marks[id], note: $('note').value.trim() || undefined }; save(); showMark(chosen); };
$('turn').onclick = () => { turning = !turning; $('turn').setAttribute('aria-pressed', String(turning)); $('turn').textContent = turning ? 'Stop' : 'Turn'; };
{
  let from = 0, down = false;
  const v = big.view;
  v.onpointerdown = e => { down = true; from = e.clientX; v.setPointerCapture(e.pointerId); };
  v.onpointermove = e => { if (!down) return; big.yaw -= (e.clientX - from) * 0.012; from = e.clientX; big.stale = true; };
  v.onpointerup = v.onpointercancel = () => { down = false; };
  v.onpointerenter = e => { over = e.pointerType === 'mouse' && !still.matches; };
  v.onpointerleave = () => { over = false; };
}
// K, R and C mark the item; the arrows step through the tiles.
addEventListener('keydown', e => {
  const at = /** @type {HTMLElement} */ (e.target);
  if (e.ctrlKey || e.metaKey || e.altKey || at.matches('textarea, select, input')) return;
  const m = { k: 'keep', r: 'redo', c: 'cut' }[e.key.toLowerCase()];
  if (m) return mark(m);
  const list = shown(), i = chosen ? list.indexOf(chosen) : -1;
  if (i < 0 || !/^Arrow/.test(e.key)) return;
  const top = list[i].card.offsetTop;
  // Up and down go to the nearest tile of the next row.
  const next = e.key === 'ArrowRight' ? list[i + 1] : e.key === 'ArrowLeft' ? list[i - 1] : (() => {
    const x = list[i].card.offsetLeft, way = e.key === 'ArrowDown' ? 1 : -1, rest = way > 0 ? list.slice(i + 1) : list.slice(0, i).reverse();
    const line = rest.find(c => c.card.offsetTop !== top)?.card.offsetTop;
    return rest.filter(c => c.card.offsetTop === line).sort((a, b) => Math.abs(a.card.offsetLeft - x) - Math.abs(b.card.offsetLeft - x))[0];
  })();
  e.preventDefault();
  if (!next) return;
  choose(next);
  next.card.focus({ preventScroll: true });
  next.card.scrollIntoView({ block: 'nearest' });
});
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
addEventListener('resize', () => { for (const c of [...cells, big]) c.stale = true; });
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
const R = { uRec: F(Array.from({ length: REC }, () => new Vector4())), uArt: V4(), uPick: V4(), uShopK: F(-1), uRoom: V4(), uSeed: F(12), uKind: F(2), uPxM: F(0.002), uEye: V3(), uAim: V3(), uRight: V3(), uUp: V3() };
// One program for each use of a room, each with its own scene and ready flag.
const rooms = /** @type {Record<string, { mat: any, scene: Scene, ready: boolean, failed: string }>} */ ({});
const tri = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const HELP = 'Drag the large view to turn it. Keys: arrows to step, K keep, R redo, C cut.', WAIT = 'Preparing the rooms. The first visit can take some minutes.';
/** The programs of the open page. */
const wanted = () => [...new Set(shown().map(c => programOf(c.item)).filter(Boolean))];
const roomsReady = () => wanted().every(key => rooms[key]?.ready);
/** Compiles the programs that the open page needs. */
function needRooms() {
  for (const key of wanted()) if (!rooms[key]) { try { startRooms(key); } catch (err) { console.error(err); return say(String(/** @type {Error} */ (err).message), true); } }
  const bad = wanted().some(key => rooms[key].failed);
  say(bad ? 'The room shader does not compile. The console has the error.' : roomsReady() ? HELP : WAIT, bad);
}
/** @param {string} key */
function startRooms(key) {
  const mine = rooms[key] = { mat: /** @type {any} */ (null), scene: new Scene(), ready: false, failed: '' };
  mine.mat = new ShaderMaterial({
    uniforms: { ...roomUniforms(book, clock, new Vector4(), new Vector4(), F(new Color())), uMains: F(1), uRmLQ: F(1), uRmLSet: F(SET_MAX), uRmLNB: F(40), uRmLS: F(6), uRmLW: F(2), uRmLP: F(MAX_LEAVES), uRmLT: F(MAX_PARTS), ...R },
    vertexShader: 'varying vec2 vAt; varying vec3 vRoomP, vRoomV; varying vec2 vRoomA; void main() { vAt = position.xy; vRoomP = vRoomV = vec3(0.0); vRoomA = vec2(1.0, 0.0); gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `${stripRoom(patchRoom(ROOM_FS), /** @type {any} */ (key))}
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
  // The room moves a start outside it, so the ray starts at its box.
  vec3 from = uEye + d * (max(max(lo.x, lo.y), max(lo.z, 0.0)) + 1e-4);
  rmUse = uRoom.w; rmShop = 0.0; rmFunk = 0.0; rmPx = uPxM; rmR2 = 0.37; rmTowerK = 1.0;
  vec3 c = rmRoom(from, d, vec4(0.0, uRoom.x, 0.0, uRoom.y), vec4(0.0), vec4(1.5, 0.0, 0.0, 0.0), 0.0, uRoom.z, vec4(uKind, 0.0, 0.0, 1.0), uSeed);
  gl_FragColor = vec4(clamp(c, 0.0, 12.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    depthTest: false, depthWrite: false,
  });
  const quad = new Mesh(tri, mine.mat);
  quad.frustumCulled = false;
  mine.scene.add(quad);
  renderer.compileAsync(mine.scene, camera).then(() => {
    renderer.debug.onShaderError = (gl, _p, _v, fs) => { mine.failed = gl.getShaderInfoLog(fs) || 'link error'; console.error(mine.failed); };
    renderer.render(mine.scene, camera);
    mine.ready = true;
    for (const c of [...cells, big]) c.stale = true;
    needRooms();
  });
}

const rec = new Float32Array(REC * 4);
/** One item as the room's whole layout. @param {Item} it @param {any} p Its place. */
function setRecord(it, p) {
  if (p.lay) { packRoom(p.lay, rec, 0); R.uRec.value.forEach((v, i) => v.fromArray(rec, i * 4)); return; }
  const { W, D, H } = p, cx = W / 2, z0 = 0.12 - D, deep = D - 0.12, f = it.fix ?? 9, on = it.sill ?? [-1, 0];
  const own = LAMPS[f - LAMP_FROM];
  const lamp = own ? [cx + own.at[0], own.on === 'ceiling' ? H + own.at[1] : own.on === 'floor' ? own.at[1] : 1.6 + own.at[1], own.on === 'wall' ? z0 + own.at[2] : -deep * 0.62 + own.at[2]] : f < 7 ? [cx, H - [0.45, 0.6, 0.55, 0.5, 0.7, 0.6, 0.5][f], -deep * 0.62] : f === 11 ? [cx, 1.42, z0 + 0.3] : f === 12 ? [cx + (cx - 0.12) * 0.3, 1.85, -deep * 0.55]
    : f === 13 ? [cx, 1.45, -deep * 0.75] : f === 14 ? [cx, 1.05, -deep * 0.8] : f === 15 ? [0.54, 1.06, -D / 2 - 0.6] : f === 17 ? [cx, 1.85, z0 + 0.4] : f === 18 ? [cx, 1.5, z0 + 0.1] : f > 9 ? [cx, H - 0.4, z0 + 0.25] : [cx, H, -deep / 2];
  const who = it.who ?? -1, whoZ = who === 35 ? z0 + 0.4 : who === 33 || who === 34 ? -1.4 : -0.95;
  packRoom({
    items: p.set[3] < 0 ? [] : [{ row: p.set[3], x: p.set[0], y: p.set[1], z: p.set[2], span: p.span, mir: p.side, turn: p.side || !!p.turn }],
    door: p.door, tv: p.tv, lamp: [f, ...lamp], art: [it.art?.[0] ?? -1, cx], who: [who, cx, whoZ, 1],
    sill: [0, on[0] === 0 ? 1 + on[1] : on[0] === 1 ? 11 + on[1] : on[0] === 2 ? 32 : 0, 0, 0, 0, 0, 0, 0], cat: 0, counter: W / 2 - 0.12, disco: !!it.disco, rare: '', claims: [],
  }, rec, 0);
  R.uRec.value.forEach((v, i) => v.fromArray(rec, i * 4));
}

/** Where a room item stands, and how the eye goes round it. @param {Item} it */
function roomPlace(it) {
  const shop = it.use === 0 || it.use === 6 || it.row === 74;
  // A furnished room: Sonder's own layout places every piece.
  if (it.home) {
    const { width: W, depth: D } = it.home;
    return { W, D: D + 0.12, H: 2.75, side: false, span: W - 0.24, use: it.use, lay: layRoom(it.home, 1, 3), at: new Vector3(W / 2, 0.95, -D * 0.5), r: Math.hypot(W, D) * 0.36, yaw: 0, swing: 0.4, el: 17 };
  }
  // A whole office floor: the ray picks its desks.
  if (it.use === 7) return { W: 11, D: 9.5, H: 2.9, side: false, span: 10.76, use: 7, set: [0, 0, 0, -1], tv: [0, 0, 0, 0], door: [0, 0, 0, 0], at: new Vector3(5.5, it.up ? 2.2 : 1.15, -4.2), r: it.up ? 1.9 : 2.1, yaw: 0, swing: 0.35, el: it.up ? -7 : 7 };
  // A whole shop or lobby: the shader deals its places.
  if (it.shop !== undefined) {
    const hall = it.use === 6, W = hall ? 12 : 10, D = hall ? 11 : 7;
    return { W, D, H: hall ? 3.1 : 3, side: false, span: W - 0.24, use: it.use ?? 0, set: [0, 0, 0, -1], tv: [0, 0, 0, 0], door: [0, 0, 0, 0], at: new Vector3(W / 2, 1.1, -D * 0.5), r: hall ? 4.1 : 3.6, yaw: 0, swing: 0.35, el: 11 };
  }
  const W = shop ? 7.5 : it.sill ? 4.5 : it.at ? 4.4 : 5, D = it.at === 'back' && it.row === 78 ? 4 : it.row === 56 ? 5 : it.sill ? 4 : 5, H = 2.65;
  const x0 = 0.12, x1 = W - 0.12, z0 = 0.12 - D, cx = W / 2, zc = -D / 2;
  // A side-wall kitchen turns onto its wall, as the homes place it.
  const side = it.at === 'left' || it.at === 'right';
  const p = { W, D, H, side, span: side ? 3.2 : W - 0.24, use: it.use ?? 1, set: [0, 0, 0, -1], tv: [0, 0, 0, 0], door: [0, 0, 0, 0], at: new Vector3(cx, 1.2, zc), r: 1.4, yaw: 0, swing: 0.95, el: 14 };
  if (it.row !== undefined) {
    const at = it.at === 'wall' ? [x0, 0, zc] : [cx, 0, it.at === 'back' ? 0 : zc];
    // A piece that stands clear of its slot's middle steps off the wall.
    if (it.at === 'wall') at[0] += 0.02 - Math.min(0.02, ...SETS[it.row].map(b => b[0]));
    const rear = it.at === 'rear';
    if (rear) at[2] = z0;
    if (side) at[0] = it.at === 'left' ? x0 : x1;
    // The bookcase hangs off its side wall.
    if (it.row === 85) at[0] = cx - 0.7;
    p.set = [at[0], at[1], at[2], it.row];
    if (MAIN.tv.includes(it.row)) p.tv = [zc, 0.75, -1, 1];
    if (it.row === 78) p.tv = [cx, 0.75, 0, 1];
    const box = new Box3(), v = new Vector3(), w = x1 - x0;
    p.turn = rear;
    if (side || rear) for (const b of itemBoxes({ row: it.row, x: at[0], y: 0, z: at[2], span: p.span, mir: side, turn: true }, D - 0.12)) { box.expandByPoint(v.set(b[0], b[2], b[4])); box.expandByPoint(v.set(b[1], b[3], b[5])); }
    else for (const [a, b, y, y1, z, z1, m, anchor = 0, fa = 0, fb = 0] of SETS[it.row]) {
      const base = anchor === 1 ? z0 : anchor === 2 ? 0 : at[2];
      if (m >= 100) { box.expandByPoint(v.set(at[0] + a - b, y - b, base + z - b)); box.expandByPoint(v.set(at[0] + a + b, y + b, base + z + b)); } else {
        box.expandByPoint(v.set(at[0] + a + fa * w, y, base + z));
        box.expandByPoint(v.set(at[0] + b + fb * w, y1, base + z1));
      }
    }
    box.min.clamp(v.set(x0, 0, z0), new Vector3(x1, H, 0));
    box.max.clamp(v.set(x0, 0, z0), new Vector3(x1, H, 0));
    box.getCenter(p.at);
    p.r = Math.max(0.16, box.getSize(v).length() / 2);
    if (it.at === 'wall' || it.at === 'left') p.yaw = Math.PI / 2;
    if (it.at === 'right') p.yaw = -Math.PI / 2;
    if (!it.at) p.swing = 0;
    if (shop) p.swing = 0.5;
  } else if (it.disco) { p.at.set(cx, 1.5, zc); p.r = 2; p.swing = 0; } else if (it.who !== undefined) { p.at.set(cx, 1, it.who === 35 ? z0 + 0.4 : it.who === 33 || it.who === 34 ? -1.4 : -0.95); p.r = it.who > 19 && it.who < 24 ? 0.7 : 1.2; p.at.y = it.who > 19 && it.who < 24 ? 0.35 : 1; p.el = 6; p.swing = 0.7; } else if (it.sill) {
    const star = it.sill[0] === 2;
    p.at.set((1 + (star ? 0.72 : 0.29)) * 1.5, star ? H - 0.45 : it.sill[0] === 1 ? 0.78 : 0.6, -0.2);
    p.r = star ? 0.5 : it.sill[0] === 1 ? 0.62 : 0.42;
    p.el = 5;
  } else if (LAMPS[(it.fix ?? 0) - LAMP_FROM]) {
    // The view frames the fixture's own box; a hanging one keeps some ceiling.
    const l = LAMPS[/** @type {number} */ (it.fix) - LAMP_FROM], [a, b] = lampBox(l), top = Math.min(b[1], 0.02), hang = l.on === 'ceiling', y0 = hang ? H : l.on === 'floor' ? 0 : 1.6;
    const hi = hang ? top : b[1], lo = l.name.startsWith('Neon') ? -0.26 : a[1], tall = hi - lo, wide = Math.max(b[0], -a[0]) * 2;
    p.at.set(cx, y0 + (hi + lo) / 2 + (l.on === 'floor' ? 0.04 : 0), l.on === 'wall' ? z0 + 0.06 : -(D - 0.12) * 0.62);
    p.r = Math.max(0.3, Math.hypot(tall, wide) * 0.56); p.el = hang ? (tall < 0.5 ? -16 : -5) : l.on === 'floor' ? 5 : 3; p.swing = l.on === 'wall' ? 0.7 : 0;
  } else if (it.fix !== undefined) {
    const f = it.fix, drop = [0.45, 0.6, 0.55, 0.5, 0.7, 0.6, 0.5][f];
    if (f < 7) { p.at.set(cx, H - drop * (f < 4 ? 0.62 : f < 6 ? 0.8 : 0.85), -(D - 0.12) * 0.62); p.r = f < 2 ? 0.5 : f < 6 ? 0.6 : 0.4; p.el = -4; p.swing = 0; } else if (f === 7) { p.at.set(cx - (x1 - x0) / 4, H - 0.02, -(D - 0.12) / 2); p.r = 0.32; p.el = -32; } else if (f === 10) { p.at.set(cx, H - 0.6, z0 + 0.2); p.r = 1.75; p.el = -5; p.swing = 0.6; } else if (f === 11) { p.set = [cx, 0, 0, 79]; p.at.set(cx, 1.15, z0 + 0.3); p.r = 1.75; p.el = 4; p.swing = 0.6; } else if (f === 8) { p.at.set(cx, H - 0.5, -(D - 0.12) * 0.35); p.r = 1.35; p.el = -7; } else if (f === 9) { p.at.set(cx, H - 0.06, -(D - 0.12) / 2); p.r = 0.5; p.el = -12; } else if (f === 15) { p.set = [x0, 0, zc, 87]; p.at.set(0.6, 0.95, zc - 0.55); p.r = 0.42; p.el = 10; p.yaw = 0.95; p.swing = 0.5; } else if (f === 14) { p.at.set(cx, 0.62, -(D - 0.12) * 0.8); p.r = 0.72; p.el = 10; p.swing = 0; } else if (f === 12) { p.at.set(cx + (cx - 0.12) * 0.3 + 0.42, 1.08, -(D - 0.12) * 0.55); p.r = 1.3; p.swing = 0; } else if (f < 16 && f > 12) { p.at.set(cx, 0.8, -(D - 0.12) * (f === 13 ? 0.75 : f === 14 ? 0.8 : 0.45)); p.r = 1.05; p.swing = 0; } else if (f === 16) { p.at.set(cx, H - 0.4, z0); p.r = 0.95; p.el = -3; } else { p.at.set(cx, f === 18 ? 1.45 : 1.3, z0 + 0.2); p.r = f === 18 ? 0.55 : 1.15; p.el = f === 18 ? 0 : -2; }
  } else if (it.art) {
    if (it.id.startsWith('ceiling')) { p.at.set(cx, H - 0.2, zc); p.r = 2.2; p.el = -35; } else if (it.art[0] < 0) { p.at.set(cx, 1.3, z0); p.r = 1.7; } else { p.at.set(cx, it.id === 'hang 1' ? 1.75 : 1.55, z0); p.r = it.art[0] > 0.9 ? 0.5 : it.art[0] > 0.66 ? 0.56 : 0.9; p.el = 4; p.swing = 0.7; }
  } else if (it.door) { p.door = [cx - (it.wide ? 0.7 : 0.45), cx + (it.wide ? 0.7 : 0.45), it.door[0], it.door[1]]; p.at.set(cx, 1.2, z0); p.r = 1.35; p.el = 2; p.swing = 0.6; }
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
  const b = { at: new Vector3(0, 0, 0), normal: new Vector3(0, 0, 1), width: w, face: -1, floor: 0, col0: 0, cols: 1, mid: 0, pitch: 1.5, show: it.show, version: it.version, lamp: it.lamp, back: 4, wall: 9, deep: 7, main: true };
  const made = it.roof ? tower.balconyDecor(keep, [], 4, [], it.roof === 'terrace' ? [b] : [], it.roof === 'service' ? [b] : []) : tower.balconyDecor(keep, [b], 3);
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
  if (!px || (real ? !tower : !rooms[programOf(it)]?.ready)) return false;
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
  R.uShopK.value = it.shop ?? -1;
  R.uRoom.value.set(p.W, p.D, p.H, p.use);
  // An office floor and a furnished room hold many sets; every other cell holds one.
  const { mat, scene } = rooms[programOf(it)];
  mat.uniforms.uRmLQ.value = p.use === 7 || p.lay || it.shop !== undefined ? 8 : 1;
  setRecord(it, p);
  R.uArt.value.set(it.art?.[1] ?? 0, it.art?.[2] ?? 0.9, it.art?.[3] ?? 0.95, it.art?.[4] ?? 0.05);
  R.uPick.value.set(it.paint ?? 3, it.pattern ?? 0.1, it.door?.[2] ?? 0, it.sill?.[1] ?? it.style ?? 0);
  // Neutral light shows the colours; lamps and figures keep a warm room.
  R.uKind.value = it.fix !== undefined || it.who !== undefined || it.home ? 1 : 2;
  R.uSeed.value = it.kind === undefined && it.use !== 7 && !it.home && it.shop === undefined ? 12 : it.seed ?? 12;
  R.uPxM.value = Math.max(dist * TAN / px, 0.0008);
  renderer.render(scene, camera);
  return copy(c, px);
}
function copy(c, px) {
  if (c.view.width !== px) c.view.width = c.view.height = px;
  c.ink.clearRect(0, 0, px, px);
  c.ink.drawImage(renderer.domElement, 0, 0);
  return true;
}
// The still of a TV needs one frame of its loop.
setTimeout(() => { tv.draw(); for (const c of [...cells, big]) c.stale = true; }, 4000);
let last = 0, playing = false;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000), tick = now - last > 30, live = turning || over;
  if (tick) last = now;
  if (live !== playing) { playing = live; tv.play(live); }
  if (tick && live) { big.live += dt; big.t += dt; big.stale = true; folk.step(20 + big.live); tv.draw(now); }
  if (big.stale && draw(big)) big.stale = false;
  // New tiles draw a few per frame, so a scroll never waits.
  let left = 6;
  for (const c of cells) if (left && c.stale && c.seen && !c.card.hidden && draw(c)) { c.stale = false; left--; }
}
openPage(isPage(location.hash.slice(1)) ? location.hash.slice(1) : page);
const back = new URLSearchParams(location.search).get('item');
const selected = back && shown().find(c => c.item.id === back);
if (selected) choose(selected);
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('qa')) Object.assign(globalThis, { __sheet: { cells, renderer, roomPlace, openPage, get ready() { return roomsReady(); }, redraw() { for (const c of cells) c.stale = true; } } });
