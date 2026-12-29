// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1 or later.
// Rays that meet the real models of the shared vehicles, on WebGPURenderer: the TSL half of trace.ts.
// trace.ts makes the same tables for both halves. The host passes the three/tsl namespace.
// The tables are textures, so the renderer's WebGL2 backend runs this too.
//
//   const boxes = makeBoxes(area);               // trace.ts: add(), fixed(), bake(), sun(), update()
//   const rays = makeTrace(TSL, boxes, area);    // after bake(), and after sun() for the shadows
//   rays.nearest(p, d, 40)                       // what a ray meets: a node for each value
//   rays.sunlight(p, toSun, wide, far)           // the share of the sun that gets past the vehicles
//   rays.sync()                                  // each frame, after boxes.update()
import { CELL, FINE, NEAR, OVER, RAYS, SHADE, SUBS, WIDE } from './trace.js';
import { ROLL_Y } from './springs.js';

// A walk through a tree ends after this many steps.
const STEPS = 400;

/** Makes the rays. area is the one that boxes has. */
export function makeTrace(T, boxes, { lo, hi, floors }) {
  const { Break, Fn, If, Loop, abs, all, bool, clamp, cos, cross, div, dot, float, floor, greaterThan, int, ivec2, lessThan, max, min, mix, normalize, sin, sqrt, step, textureLoad, uint, uniform, vec2, vec3, vec4 } = T;
  const U = boxes.uniforms, cols = Math.ceil((hi[0] - lo[0]) / CELL), rows = Math.ceil((hi[1] - lo[1]) / CELL);
  // The textures come and go with bake() and sun(), so sync() gives each node its texture of this frame.
  const pics = {};
  const load = (name, x, y) => {
    if (!U[name].value) throw new Error(`The rays need the table ${name}. Call bake() and sun() first.`);
    return textureLoad(pics[name] ??= T.texture(U[name].value), ivec2(x, y));
  };
  const shared = name => uniform(U[name].value);
  const fixed = shared('uFixed'), sideX = shared('uSideX'), sideY = shared('uSideY'), overLo = shared('uOverLo'), overN = shared('uOverN');
  const tri = i => load('uTris', i.mod(WIDE), i.div(WIDE)), copy = (id, k) => load('uCopies', int(k), id);
  // A byte of a table as a whole number, less 1.
  const number = v => int(v.mul(255).add(0.5)).sub(1);
  // 1 over a direction, with no part at 0.
  const over = d => div(vec3(1), mix(d, vec3(1e-7), step(abs(d), vec3(1e-7))));

  /** x: the nearest triangle before far in the trees from node from to node to, or -1. y: how far it is. any stops at the first one. */
  const walk = any => Fn(([o, d, from, to, far]) => {
    const v = over(d).toVar(), i = int(from).toVar(), end = int(to).toVar(), t = float(far).toVar(), hit = int(-1).toVar();
    Loop({ start: int(0), end: int(STEPS), type: 'int', condition: '<', name: 'walk' }, () => {
      If(i.greaterThanEqual(end), () => { Break(); });
      const a = tri(i.mul(2)).toVar(), b = tri(i.mul(2).add(1)).toVar();
      const p = a.xyz.sub(o).mul(v).toVar(), q = b.xyz.sub(o).mul(v).toVar(), l = min(p, q).toVar(), h = max(p, q).toVar();
      If(max(max(l.x, l.y), max(l.z, 0)).greaterThan(min(min(h.x, h.y), min(h.z, t))), () => { i.assign(int(a.w)); }).Else(() => {
        const leaf = int(b.w).toVar(), first = leaf.div(8).toVar(), count = leaf.mod(8).toVar();
        Loop({ start: int(0), end: count, type: 'int', condition: '<', name: 'leaf' }, ({ leaf: j }) => {
          const at = first.add(int(j).mul(3)).toVar(), e = tri(at.add(1)).xyz.toVar(), f = tri(at.add(2)).xyz.toVar();
          const s = o.sub(tri(at).xyz).toVar(), g = cross(d, f).toVar(), r = cross(s, e).toVar(), det = dot(e, g).toVar(), flat = abs(det).lessThan(1e-9).toVar();
          // A ray along the face never meets it, so its divisor is 1.
          const k = float(1).div(mix(det, float(1), float(flat))).toVar();
          const u = dot(s, g).mul(k).toVar(), w = dot(d, r).mul(k).toVar(), z = dot(f, r).mul(k).toVar();
          If(flat.not().and(u.greaterThanEqual(0)).and(w.greaterThanEqual(0)).and(u.add(w).lessThanEqual(1)).and(z.greaterThanEqual(0.004)).and(z.lessThanEqual(t)), () => { t.assign(z); hit.assign(at); });
        });
        i.addAssign(1);
      });
      if (any) If(hit.greaterThanEqual(0), () => { Break(); });
    });
    return vec2(float(hit), t);
  });
  const near = walk(false), first = walk(true);

  // A vector turned into the frame of a copy, and back out of it.
  const into = (v, way) => vec3(dot(v.xz, way.xy), v.y, dot(v.xz, vec2(way.y.negate(), way.x)));
  const out = (v, way) => vec3(v.x.mul(way.x).sub(v.z.mul(way.y)), v.y, v.x.mul(way.y).add(v.z.mul(way.x)));
  /** Puts the ray o, d in the frame of copy id, with its lean taken out. Gives the copy's way and tree. */
  function local(id, o, d) {
    const way = copy(id, 1).toVar(), s = copy(id, 3).xyz.toVar();
    const lean = v => vec3(v.y.mul(s.y).negate(), v.x.mul(s.y).add(v.z.mul(s.z)), v.y.mul(s.z).negate());
    o.assign(into(o.sub(copy(id, 0).xyz), way));
    d.assign(into(d, way));
    o.subAssign(lean(o.sub(vec3(0, ROLL_Y, 0))).add(vec3(0, s.x, 0)));
    d.subAssign(lean(d));
    return way;
  }
  const turned = Fn(([v, way]) => out(v, way));

  /**
   * What the ray from p along d meets within reach metres: the 16 nearest vehicles, then the place itself.
   * Call it inside an Fn. found is 1 at a hit. at, normal and tone are the place, the way it faces and its colour. t is how far it is.
   */
  function nearest(p, d, reach = 40) {
    const t = float(reach).toVar(), normal = vec3(0, 1, 0).toVar(), tone = vec3(0).toVar(), found = float(0).toVar();
    const c = clamp(ivec2(floor(p.xz.sub(vec2(...lo)).div(CELL))), ivec2(0), ivec2(cols - 1, rows - 1)).toVar();
    const level = floors.reduce((n, y) => n.add(int(step(y, p.y))), int(0)).toVar(), i = int(0).toVar();
    // One walk in the loop keeps the shader small.
    Loop({ start: int(0), end: int(NEAR + 1), type: 'int', condition: '<', name: 'thing' }, () => {
      If(i.greaterThan(NEAR), () => { Break(); });
      const o = vec3(p).toVar(), v = vec3(d).toVar(), paint = vec3(1).toVar(), way = vec4(1, 0, fixed.yz).toVar(), id = int(-1).toVar();
      If(i.lessThan(NEAR), () => {
        id.assign(number(load('uCells', c.x.mul(NEAR).add(i), level.mul(rows).add(c.y)).r));
        // The list ends here, so the place itself is next.
        If(id.lessThan(0), () => { i.assign(NEAR); });
      });
      If(id.greaterThanEqual(0), () => {
        way.assign(local(id, o, v));
        paint.assign(copy(id, 2).rgb);
        // The walk starts at the side that the ray comes from, so the skin hides the inside.
        If(v.z.greaterThan(0), () => { way.zw.addAssign(copy(id, 0).w); });
        // A vehicle never mirrors itself.
        If(all(greaterThan(o, copy(id, 4).xyz.sub(0.05))).and(all(lessThan(o, copy(id, 5).xyz.add(0.05)))), () => { way.w.assign(way.z); });
      });
      const got = near(o, v, way.z, way.w, t).toVar(), hit = int(got.x).toVar();
      If(hit.greaterThanEqual(0), () => {
        const e = tri(hit.add(1)).toVar(), g = normalize(cross(e.xyz, tri(hit.add(2)).xyz)).toVar();
        // The side of the face that the ray sees.
        normal.assign(turned(g.mul(mix(1, -1, step(1e-9, dot(g, v)))), way));
        const pack = int(tri(hit).w).toVar(), q = vec3(float(pack.div(65536)), float(pack.div(256).mod(256)), float(pack.mod(256))).div(255).toVar();
        tone.assign(q.mul(q).mul(mix(vec3(1), paint, step(0.5, e.w))));
        t.assign(got.y);
        found.assign(1);
      });
      i.addAssign(1);
    });
    return { found, t, normal, tone, at: p.add(d.mul(t)) };
  }

  const EVERY = (1 << RAYS) - 1;
  /**
   * How much of the sun gets past the vehicles and the thin parts, 0 to 1.
   * l is the way to the sun, wide its width as a slope, and far the end of the ray.
   * It gives -1 where too many vehicles stand in line with the sun: the host's shadow map serves there.
   */
  const sunlight = Fn(([p, l, wide, far]) => {
    const at = vec2(dot(p, sideX), dot(p, sideY)).sub(overLo).toVar(), c = ivec2(floor(at.div(SHADE))).toVar(), open = float(1).toVar();
    If(c.x.greaterThanEqual(0).and(c.y.greaterThanEqual(0)).and(c.x.lessThan(int(overN.x))).and(c.y.lessThan(int(overN.y))).and(far.greaterThan(0)), () => {
      If(load('uOver', c.x.mul(OVER).add(OVER - 1), c.y).r.greaterThan(0.999), () => { open.assign(-1); }).Else(() => {
        const cell = ivec2(at.div(FINE)).toVar(), subs = load('uSubs', cell.x, cell.y).toVar(), mask = uint(0).toVar(), i = int(0).toVar();
        // The vehicles over the cell come first, then the subtrees of the place.
        Loop({ start: int(0), end: int(OVER + SUBS), type: 'int', condition: '<', name: 'thing' }, () => {
          If(i.greaterThanEqual(OVER + SUBS).or(mask.equal(uint(EVERY))), () => { Break(); });
          const o = vec3(p).toVar(), v = vec3(l).toVar(), X = vec3(sideX).toVar(), Y = vec3(sideY).toVar(), from = int(0).toVar(), end = int(0).toVar(), id = int(-1).toVar();
          If(i.lessThan(OVER), () => {
            id.assign(number(load('uOver', c.x.mul(OVER).add(i), c.y).r));
            If(id.lessThan(0), () => { i.assign(OVER); });
          });
          If(id.greaterThanEqual(0), () => {
            const way = local(id, o, v), r = over(v).toVar(), q = copy(id, 4).xyz.sub(0.2).sub(o).mul(r).toVar(), g = copy(id, 5).xyz.add(0.2).sub(o).mul(r).toVar(), s = min(q, g).toVar(), e = max(q, g).toVar();
            If(max(max(s.x, s.y), max(s.z, 0)).lessThanEqual(min(min(e.x, e.y), min(e.z, far))), () => {
              X.assign(into(X, way));
              Y.assign(into(Y, way));
              from.assign(int(way.z));
              end.assign(int(copy(id, 2).w));
            });
          }).Else(() => {
            const k = i.sub(OVER).toVar(), pick = n => subs.element(n).mul(float(k.equal(n)));
            from.assign(int(pick(0).add(pick(1)).add(pick(2)).add(pick(3))).sub(1));
            If(from.lessThan(0), () => { Break(); });
            end.assign(int(tri(from.mul(2)).w));
          });
          Loop({ start: int(0), end: int(RAYS), type: 'int', condition: '<', name: 'ray' }, ({ ray }) => {
            If(end.lessThanEqual(from), () => { Break(); });
            const bit = uint(1).shiftLeft(uint(ray)).toVar();
            If(mask.bitAnd(bit).equal(uint(0)), () => {
              const k = float(ray).toVar(), h = k.mul(2.399963).toVar(), r = sqrt(k.add(0.5).div(RAYS)).mul(wide);
              If(first(o, v.add(X.mul(cos(h)).add(Y.mul(sin(h))).mul(r)), float(from), float(end), far).x.greaterThanEqual(0), () => { mask.assign(mask.bitOr(bit)); });
            });
          });
          i.addAssign(1);
        });
        let shut = float(0);
        for (let s = 0; s < RAYS; s++) shut = shut.add(float(mask.shiftRight(uint(s)).bitAnd(uint(1))));
        open.assign(float(1).sub(shut.div(RAYS)));
      });
    });
    return open;
  });

  /** Gives the nodes the tables of this frame. */
  function sync() { for (const k in pics) pics[k].value = U[k].value; }
  return { nearest, sunlight, sync };
}
