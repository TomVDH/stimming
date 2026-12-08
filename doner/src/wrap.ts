// The dürüm on the board: bread, meat, roll, wrap.
// Each Pack tap plays one step; the camera visits the board.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Mesh,
  MeshStandardMaterial, SRGBColorSpace, Vector3,
} from 'three';
import { reduced } from '../../shared/stim.js';
import { BOARD, BOARD_TOP, scene } from './scene/world.ts';
import { take } from './slices.ts';
import { canvas } from './setup.ts';
import { aim, VIEW } from './view.ts';

// The steps, in order; the Pack label names the next one.
export const STEPS = ['Bread', 'Meat', 'Roll', 'Wrap'] as const;
const TAU = Math.PI * 2;
// Bread half length and half width; the tube it rolls into.
// A squarish rim closes the roll at its ends.
const BX = 0.26, BR = 0.2, TUBE = BR / 3.3, SQUARE = 3.2;
const RINGS = 12, SEG = 56;
// Slices that go in one dürüm, and their scale on the bread.
const PIECES = 8, SHRINK = 0.45;
// Seconds the board stays in view after a step.
const HOLD = 2.5;
const BASE = BOARD_TOP + 0.003;

// Draws the flatbread: pale dough with toasted spots.
function breadMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e6cc9c';
  g.fillRect(0, 0, 256, 256);
  for (let n = 0; n < 70; n++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 3 + Math.random() * 12;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = Math.random() < 0.3;
    grad.addColorStop(0, dark ? 'rgba(110,60,25,0.75)' : 'rgba(170,110,50,0.5)');
    grad.addColorStop(1, 'rgba(170,110,50,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
const breadMat = new MeshStandardMaterial({ map: breadMap(), roughness: 0.85, side: DoubleSide });
const paperMat = new MeshStandardMaterial({ color: 0xece6da, roughness: 0.9, side: DoubleSide });
// The paper sleeve: open along x, from 0 to its length.
const SLEEVE = BX + 0.02;
const sleeveGeo = new CylinderGeometry(TUBE + 0.007, TUBE + 0.007, SLEEVE, 32, 1, true).rotateZ(Math.PI / 2).translate(SLEEVE / 2, 0, 0);

// A flatbread, flat in x and z, with a wavy rim.
function breadGeo() {
  const n = 1 + RINGS * SEG, ph = Math.random() * TAU;
  const flat = new Float32Array(n * 2), uv = new Float32Array(n * 2), idx: number[] = [];
  for (let r = 1; r <= RINGS; r++) {
    for (let a = 0; a < SEG; a++) {
      const t = a / SEG * TAU, c = Math.abs(Math.cos(t)) / BX, s = Math.abs(Math.sin(t)) / BR;
      const rim = (1 + 0.035 * Math.sin(3 * t + ph) + 0.02 * Math.sin(7 * t + ph * 2)) / Math.pow(c ** SQUARE + s ** SQUARE, 1 / SQUARE);
      const v = 1 + (r - 1) * SEG + a, rho = rim * r / RINGS;
      flat[v * 2] = rho * Math.cos(t);
      flat[v * 2 + 1] = rho * Math.sin(t);
    }
  }
  for (let v = 0; v < n; v++) { uv[v * 2] = flat[v * 2] / (2 * BX) + 0.5; uv[v * 2 + 1] = flat[v * 2 + 1] / (2 * BR) + 0.5; }
  for (let a = 0; a < SEG; a++) idx.push(0, 1 + (a + 1) % SEG, 1 + a);
  for (let r = 1; r < RINGS; r++) {
    for (let a = 0; a < SEG; a++) {
      const i0 = 1 + (r - 1) * SEG + a, i1 = 1 + (r - 1) * SEG + (a + 1) % SEG;
      const o0 = i0 + SEG, o1 = i1 + SEG;
      idx.push(i0, i1, o0, i1, o1, o0);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(idx);
  return { g, flat };
}

// Bends the bread round x: e 0 is flat, 1 a tube.
function bend(g: BufferGeometry, flat: Float32Array, e: number) {
  const at = g.getAttribute('position') as BufferAttribute, pos = at.array as Float32Array;
  const k = e / TUBE;
  for (let v = 0; v < flat.length / 2; v++) {
    const x = flat[v * 2], z = flat[v * 2 + 1];
    let y = 0, zz = z;
    if (k > 1e-4) {
      const th = k * z;
      // The far side laps over the near side, a little outside it.
      const r = 1 / k + (z > 0 ? 0.004 * Math.min(1, Math.max(0, (th - 2.6) / 0.6)) : 0);
      y = 1 / k - r * Math.cos(th);
      zz = r * Math.sin(th);
    }
    pos[v * 3] = x;
    pos[v * 3 + 1] = y;
    pos[v * 3 + 2] = zz;
  }
  at.needsUpdate = true;
  g.computeVertexNormals();
}

interface Piece { m: Mesh; from: Vector3; to: Vector3; turn: number; delay: number; }
interface Durum { bread: Mesh; flat: Float32Array; meat: Piece[]; sleeve: Mesh | null; }
let next = 0;
let dur: Durum | null = null;
// The dürüms sliding off the board.
const leaving: Mesh[][] = [];
let busy: { step: string; t: number; dur: number } | null = null;
let hold = 0, goal = 0;

const parts = (d: Durum) => [d.bread, ...d.meat.map(p => p.m), ...(d.sleeve ? [d.sleeve] : [])];

// Plays the next step; returns the label for the step after it.
export function pack() {
  if (busy) return STEPS[next];
  const step = STEPS[next];
  if (step === 'Bread') {
    if (dur) leaving.push(parts(dur));
    const { g, flat } = breadGeo();
    bend(g, flat, 0);
    const bread = new Mesh(g, breadMat);
    bread.position.set(BOARD.x, BASE + 0.3, BOARD.z);
    scene.add(bread);
    dur = { bread, flat, meat: [], sleeve: null };
    busy = { step, t: 0, dur: 0.45 };
  } else if (step === 'Meat') {
    const got = take(PIECES);
    // An empty tray gives no meat; the step waits.
    if (!got.length || !dur) return step;
    got.forEach(({ m, h }, n) => {
      const pos = m.geometry.getAttribute('position').array as Float32Array, c = new Vector3();
      for (let v = 0; v < pos.length; v += 3) c.set(c.x + pos[v], c.y + pos[v + 1], c.z + pos[v + 2]);
      c.divideScalar(pos.length / 3);
      m.geometry.translate(-c.x, -c.y, -c.z);
      m.position.copy(c);
      // The slices line up along the bread, heaped a little.
      const along = got.length > 1 ? (n / (got.length - 1) - 0.5) * 0.24 : 0;
      const to = new Vector3(BOARD.x + along, BASE + 0.02 + n * 0.004, BOARD.z + (Math.random() - 0.5) * 0.02);
      const turn = Math.atan2(Math.sin(Math.PI / 2 - h), Math.cos(Math.PI / 2 - h));
      dur!.meat.push({ m, from: c, to, turn, delay: n * 0.07 });
    });
    busy = { step, t: 0, dur: 0.55 + 0.07 * (got.length - 1) };
  } else if (step === 'Roll') {
    busy = { step, t: 0, dur: 0.9 };
  } else if (dur) {
    const s = new Mesh(sleeveGeo, paperMat);
    s.position.set(BOARD.x - BX - 0.01, BASE + TUBE, BOARD.z);
    s.scale.set(0.01, 1, 1);
    scene.add(s);
    dur.sleeve = s;
    busy = { step, t: 0, dur: 0.7 };
  }
  next = (next + 1) % STEPS.length;
  goal = 1;
  return STEPS[next];
}

const smooth = (f: number) => f * f * (3 - 2 * f);

function play(dt: number) {
  const b = busy!, d = dur!;
  b.t += dt;
  const f = Math.min(1, b.t / b.dur), e = smooth(f);
  if (b.step === 'Bread') {
    // The bread drops flat onto the board.
    d.bread.position.y = BASE + 0.3 * (1 - f * f);
  } else if (b.step === 'Meat') {
    for (const p of d.meat) {
      const q = smooth(Math.min(1, Math.max(0, (b.t - p.delay) / 0.55)));
      p.m.position.lerpVectors(p.from, p.to, q);
      p.m.position.y += 0.22 * Math.sin(Math.PI * q);
      p.m.rotation.y = p.turn * q;
      p.m.scale.setScalar(1 + (SHRINK - 1) * q);
    }
  } else if (b.step === 'Roll') {
    bend(d.bread.geometry, d.flat, e);
    // The meat packs into the middle of the tube.
    for (const p of d.meat) {
      p.m.position.y = p.to.y + (BASE + TUBE * 0.8 - p.to.y) * e;
      p.m.position.z = p.to.z + (BOARD.z - p.to.z) * e;
      p.m.scale.y = SHRINK * (1 - 0.3 * e);
    }
  } else if (d.sleeve) {
    // The paper slides on and closes tight round the roll.
    d.sleeve.scale.set(Math.max(0.01, e), 1.15 - 0.15 * e, 1.15 - 0.15 * e);
  }
  if (f >= 1) { busy = null; hold = HOLD; }
}

export function stepWrap(dt: number) {
  if (busy) play(dt);
  else if (hold > 0 && (hold -= dt) <= 0) goal = 0;
  for (let i = leaving.length - 1; i >= 0; i--) {
    const list = leaving[i];
    for (const m of list) m.position.x += dt * 1.6;
    if (list[0].position.x > BOARD.x + 1.4) {
      for (const m of list) { scene.remove(m); if (m.geometry !== sleeveGeo) m.geometry.dispose(); }
      leaving.splice(i, 1);
    }
  }
  const k = reduced() ? goal : VIEW.k + (goal - VIEW.k) * (1 - Math.exp(-dt * 2.5));
  if (k !== VIEW.k) { VIEW.k = Math.abs(goal - k) < 1e-3 ? goal : k; aim(); }
}

export const wrapBusy = () => !!busy || leaving.length > 0 || hold > 0 || VIEW.k !== goal;

// A touch on the stage sends the camera back to the spit.
canvas.addEventListener('pointerdown', () => { if (!busy) { hold = 0; goal = 0; } });

// Reset clears the board; returns the first label.
export function clearWrap() {
  for (const list of [...leaving, ...(dur ? [parts(dur)] : [])]) {
    for (const m of list) { scene.remove(m); if (m.geometry !== sleeveGeo) m.geometry.dispose(); }
  }
  leaving.length = 0;
  dur = null;
  busy = null;
  next = 0;
  hold = 0;
  goal = 0;
  return STEPS[0];
}
