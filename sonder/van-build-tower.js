// @ts-check
// Sonder: the main tower, a CS2 condo model with Sonder's own rooms behind its panes.
// The model is Smilies' Vancouver Condos Pack; its data stays on this machine.
// Bake it first: python sonder/bake/cs2/probe.py
import {
  Vector3, Vector4, Group, PlaneGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial,
  TextureLoader, SRGBColorSpace, DoubleSide, BoxGeometry, InstancedMesh, Matrix4, Color,
} from 'three';
import { surfacePatch, VAN_PAINT } from '../shared/megacity/vancouver.js';
import { roomPatch, roomUniforms } from '../shared/megacity/near/rooms.js';
import { planTower, slidersOf, BASE, FLOOR, FLOORS } from './van-build-plan.js';

const DATA = new URL('./bake/raw/cs2/', import.meta.url).href;

/**
 * Loads the baked model, or null when this machine has none.
 * @returns {Promise<{ T: any, tex: import('three').Texture | null } | null>}
 */
export async function loadBuild() {
  try {
    const res = await fetch(DATA + 'tower.json');
    if (!res.ok) return null;
    const T = await res.json(), tex = await new TextureLoader().loadAsync(DATA + 'body.jpg').catch(() => null);
    if (tex) { tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8; }
    return { T, tex };
  } catch { return null; }
}

// The model's picture says only where metal is and how pale a panel is.
// The colours and the surface are those of our own towers.
function ourPaint(m) {
  m.onBeforeCompile = shader => {
    shader.uniforms.uPale = { value: new Color(VAN_PAINT.wall) };
    shader.uniforms.uDark = { value: new Color(VAN_PAINT.mullion) };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 uPale, uDark;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float bpL = dot(diffuseColor.rgb, vec3(0.3333)), bpD = 1.0 - smoothstep(0.16, 0.26, bpL);
        diffuseColor.rgb = mix(uPale * mix(0.62, 1.12, smoothstep(0.15, 0.75, bpL)), uDark, bpD);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.6, bpD);
        roughnessFactor = mix(roughnessFactor, 0.4, bpD);`);
  };
  m.customProgramCacheKey = () => 'build-paint-2';
  return m;
}

/**
 * Builds the tower and gives every window a life.
 * It answers as a dressed Vancouver tower does (field.js). Each window column is one face.
 * A `lone` face holds one column; its zones say on which floors the window exists.
 * @param {(o: any) => any} keep
 * @param {Record<string, { value: any }>} U Holds uRoomT and uSheen.
 * @param {any} book
 * @param {any} life
 * @param {{ T: any, tex: any }} model
 * @param {{ color?: number, roughness?: number, metalness?: number }} [look] The glass.
 */
export function makeBuildTower(keep, U, book, life, { T, tex }, look = { color: 0x1a2c42, roughness: 0.18, metalness: 0.35 }) {
  const group = new Group(), mat = o => keep(new MeshStandardMaterial(o)), mains = { value: 1 };
  if (tex) keep(tex);
  const add = (geo, m, name) => { const o = new Mesh(keep(geo), m); o.name = name; group.add(o); return o; };
  const solid = surfacePatch(ourPaint(mat({ map: tex, roughness: 0.75 })), 'concrete');
  const clear = mat({ color: 0x9fb6c8, roughness: 0.1, transparent: true, opacity: 0.25, depthWrite: false });
  const lo = new Vector3(Infinity, Infinity, Infinity), hi = new Vector3(-Infinity, -Infinity, -Infinity), V = new Vector3();
  for (const [list, m, name] of /** @type {[any[], any, string][]} */ ([[T.body, solid, 'body'], [T.glass, clear, 'rails']])) for (const part of list) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(part.pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(part.uv, 2));
    g.setIndex(part.idx);
    g.computeVertexNormals();
    add(g, m, name);
    if (name === 'body') for (let i = 0; i < part.pos.length; i += 3) { V.fromArray(part.pos, i); lo.min(V); hi.max(V); }
  }

  // The flats: each window column is one mesh over all its floors.
  const flats = planTower(T.panes), plans = flats.plan, N = flats.cols, faces = [];
  const slot = book.alloc(N, FLOORS), shell = book.setPlan(slot, plans);
  life.add(slot, (f, c) => plans[(f * N + c) * 4 + 3] >= 0, (f, c) => Math.max(plans[(f * N + c) * 4 + 3], 0) % 1024, (f, c) => Math.floor(Math.max(plans[(f * N + c) * 4 + 2], 0) % 256 / 32));
  const homes = book.furnish(slot, plans);
  // A pane with its light and its full rooms; the field picks one.
  const glaze = uniforms => {
    const full = mat(look), lite = mat(look);
    roomPatch(full, uniforms);
    roomPatch(lite, uniforms, true);
    return { full, lite };
  };
  // The model has a bar between every two panes. A pane that has a neighbour
  // stands just proud of its frame and reaches halfway over that bar, so the glass reads as one sheet.
  const PROUD = 0.09, endsOf = c => { const r = c.turn * Math.PI / 2, t = [Math.cos(r), -Math.sin(r)], n = [Math.sin(r), Math.cos(r)]; return [0, 1].map(k => [c.x + t[0] * c.span * k + n[0] * c.offs[k], c.z + t[1] * c.span * k + n[1] * c.offs[k]]); };
  const ends = flats.columns.map(endsOf), near = (ci, k) => {
    let d = Infinity;
    ends.forEach((o, j) => { if (j !== ci && flats.columns[j].high === flats.columns[ci].high) for (const p of o) d = Math.min(d, Math.hypot(p[0] - ends[ci][k][0], p[1] - ends[ci][k][1])); });
    return d < 0.25 ? d / 2 + 0.005 : 0;
  };
  flats.columns.forEach((c, ci) => {
    const pos = [], uv = [], nor = [], idx = [], [n0, n1] = c.offs, len = Math.hypot(c.span, n1 - n0), e0 = near(ci, 0), e1 = near(ci, 1), out = e0 || e1 ? PROUD : 0;
    for (const q of c.quads) {
      const i = pos.length / 3;
      // A pane on the curve stands a little off the room's straight front.
      pos.push(-e0, q.y, n0 + out, c.span + e1, q.y, n1 + out, c.span + e1, q.y + q.h, n1 + out, -e0, q.y + q.h, n0 + out);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++) nor.push((n0 - n1) / len, 0, c.span / len);
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const set = glaze({ ...roomUniforms(book, U.uRoomT, new Vector4(slot.x0 + c.col0, slot.y0, 1, FLOORS), new Vector4(c.span, c.span, FLOOR, 0), U.uSheen, c.turn, new Vector3(shell.x + c.col0 * 2, shell.y, slot.x0)), uMains: mains });
    const mesh = add(g, set.full, 'pane'), rotY = c.turn * Math.PI / 2;
    mesh.position.set(c.x, BASE, c.z);
    mesh.rotation.y = rotY;
    const fl = c.quads.map(q => q.f), from = Math.min(...fl), to = Math.max(...fl) + 1;
    const bay = kind => [{ at: c.span / 2, w: c.span, door: false, kind }];
    faces.push({
      ...set, mesh, rotY, lone: true, flat: Math.max(...c.offs.map(Math.abs)) < 0.01, reach: Math.max(...c.offs.map(Math.abs)) + 0.3,
      origin: new Vector3(c.x, BASE, c.z), normal: new Vector3(Math.sin(rotY), 0, Math.cos(rotY)), tangent: new Vector3(Math.cos(rotY), 0, -Math.sin(rotY)),
      width: c.span, pitch: c.span, glassW: c.span, floorH: FLOOR, floors: FLOORS, pent: 0, col0: c.col0, podium: false, runs: [],
      sill: Math.min(...c.quads.map(q => q.y - q.f * FLOOR)), cols: bay('glass'),
      zones: [[0, from, 'wall'], [from, to, 'glass'], [to, FLOORS + 1, 'wall']].map(([a, b, kind]) => ({ from: a, to: b, cols: bay(kind), runs: [], piers: [] })),
    });
  });
  const quadOf = (p, m) => {
    const o = add(new PlaneGeometry(p.w, p.h).translate(p.w / 2, p.h / 2, 0), m, 'pane');
    o.position.fromArray(p.o);
    o.rotation.y = p.r;
    return o;
  };
  const frosted = mat({ color: 0x3a444c, roughness: 0.9, side: DoubleSide });
  for (const i of flats.screens) quadOf(T.panes[i], frosted);

  // Sliding balcony doors: one leaf stands proud of the glass and runs over the fixed one.
  const bars = [], leaves = [];
  for (const { pane: p, f, id, out, leaf: [u0, u1] } of slidersOf(T.panes)) {
    const at = new Matrix4().makeRotationY(p.r).setPosition(p.o[0], p.o[1], p.o[2]);
    const bar = (list, a, b, y0, y1, n0, n1) => list.push(at.clone().multiply(new Matrix4().makeTranslation((a + b) / 2, (y0 + y1) / 2, out * (n0 + n1) / 2)).multiply(new Matrix4().makeScale(b - a, y1 - y0, n1 - n0)));
    const top = Math.min(p.h - 0.02, 2.12), w = u1 - u0, way = u0 < 0.5 ? 1 : -1, h = Math.abs(Math.sin(f * 127.1 + id * 311.7) * 43758.5453) % 1;
    // A quarter stand open, a fifth are ajar.
    const slid = h < 0.25 ? w * (0.55 + h) : h < 0.45 ? 0.14 : 0, a = u0 + way * slid, b = u1 + way * slid;
    // The head and the track run the full width.
    bar(bars, 0, p.w, top, top + 0.09, 0.03, 0.14);
    bar(bars, 0, p.w, 0, 0.05, 0.03, 0.17);
    bar(bars, a, a + 0.08, 0.05, top, 0.08, 0.13);
    bar(bars, b - 0.08, b, 0.05, top, 0.08, 0.13);
    bar(bars, a, b, top - 0.08, top, 0.08, 0.13);
    bar(bars, a, b, 0.05, 0.2, 0.08, 0.13);
    // The pull handle is on the stile that leads.
    const grip = way > 0 ? a + 0.04 : b - 0.04;
    bar(bars, grip - 0.015, grip + 0.015, 0.85, 1.25, 0.13, 0.18);
    bar(leaves, a + 0.08, b - 0.08, 0.2, top - 0.08, 0.1, 0.11);
  }
  const cube = keep(new BoxGeometry(1, 1, 1));
  for (const [list, m] of /** @type {[Matrix4[], any][]} */ ([
    [bars, mat({ color: 0xb4bcc4, roughness: 0.45, metalness: 0.2 })],
    [leaves, mat({ color: 0x8fa6b8, roughness: 0.1, transparent: true, opacity: 0.12, depthWrite: false })],
  ])) {
    const o = keep(new InstancedMesh(cube, m, list.length));
    // A tap goes through to the window behind.
    o.name = 'rails';
    list.forEach((x, i) => o.setMatrixAt(i, x));
    o.computeBoundingSphere();
    group.add(o);
  }

  // The street and the roof floor keep the rooms that the bake chained.
  const rest = new Set(flats.rest);
  for (const run of T.runs) {
    if (!run.panes.some(i => rest.has(i))) continue;
    const n = run.panes.length, sl = book.alloc(n, 1), sh = book.setPlan(sl, new Float32Array(run.plan.flat()));
    life.add(sl, undefined, (f, c) => run.plan[c][3], (f, c) => Math.floor(run.plan[c][2] / 32));
    run.panes.forEach((pi, c) => {
      if (!rest.has(pi)) return;
      const p = T.panes[pi];
      // The shader keeps a 0.32 m slab band over the pane.
      const set = glaze({ ...roomUniforms(book, U.uRoomT, new Vector4(sl.x0 + c, sl.y0, 1, 1), new Vector4(p.w, p.w, p.h + 0.32, 0), U.uSheen, ((Math.round(p.r / (Math.PI / 2)) % 4) + 4) % 4, new Vector3(sh.x + c * 2, sh.y, sl.x0)), uMains: mains });
      // No floors: the street's windows take no tap.
      faces.push({ ...set, mesh: quadOf(p, set.full), podium: true, floors: 0, cols: [], width: p.w, pitch: p.w, glassW: p.w, floorH: FLOOR, sill: 0, col0: 0, rotY: p.r, origin: new Vector3().fromArray(p.o), normal: new Vector3(Math.sin(p.r), 0, Math.cos(p.r)), tangent: new Vector3(Math.cos(p.r), 0, -Math.sin(p.r)) });
    });
  }
  const cx = (lo.x + hi.x) / 2, cz = (lo.z + hi.z) / 2;
  return { kind: 'build', group, slot, homes, faces, plans, balconies: [], mains, height: hi.y, top: hi.y, podiumH: BASE, podium: { w: hi.x - lo.x, d: hi.z - lo.z, cx, cz }, cx, flats };
}
