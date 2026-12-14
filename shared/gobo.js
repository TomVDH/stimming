// Shared gobo: the shadow of leaves in the sun, as a mask for raw WebGL2.
// It comes from Leaf shadows: the same tree, wind and sun-disc blur.
// The mask is transmittance, 0 to 1 a channel: multiply it into the sun term.
//
// The shadow has four controls; 1 is Leaf shadows' own value:
//   cover    growLeaves(seed, { cover }): how much of the crown holds leaves.
//   soft     render({ soft }): the leaves' distance for the blur; high is softer.
//   depth    render({ depth }): how much light a leaf or a stick stops.
//   size     goboSun(az, el, size): the sun's disc; a big sun blurs more.
// The sun's direction sets the slant: low sun stretches each dapple.
//
// Use, in a raw WebGL2 toy with float targets:
//   const sun = goboSun(58, 28);              // azimuth and elevation, degrees
//   const tree = growLeaves(7);               // once; the seed picks the tree
//   const wind = goboWind(tree);              // the branch springs and the phases
//   const gobo = await goboRenderer(gl, { tree, sun });
//   gobo.resize(view, pxM);                   // view in metres; pxM: metres a pixel
//   wind.advance(dt, { amb: breeze });        // each frame
//   gobo.render({ br: wind.pack(), pt: wind.pt, pf: wind.pf });
//   then, in your lit pass: sunTerm *= goboT(uGoboFar, uGoboNear, uGoboRect, p);
// Bind gobo.far, gobo.near and gobo.rect to those three uniforms.
// p is the surface point in the gobo's metres; GOBO holds goboT().
//
// Units are metres on the lit surface: x right, y up, 0 at the view centre.
// The leaf tree covers about x -2.2 to 2.2 and y -1.9 to 1.9.
// render() leaves blending off and its own program and framebuffer bound.
import { TRI_VS, program, linked, target, free, bind, tri, to } from './gl.js';

/* ---------- the sun ---------- */
// The sun's angular radius in radians.
const SUN_R = 0.00465;

/**
 * The sun on the surface, from the surface's normal.
 * az: degrees to the left of the normal. el: degrees up.
 * size: the disc against the real sun's.
 * @param {number} az
 * @param {number} el
 * @param {number} [size]
 */
export function goboSun(az, el, size = 1) {
  const A = az * Math.PI / 180, E = el * Math.PI / 180;
  /** @type {[number, number, number]} */
  const dir = [-Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)];
  // A dapple stretches along the light's run across the surface.
  const flat = Math.hypot(dir[0], dir[1]);
  /** @type {[number, number]} */
  const slant = [-dir[0] / flat, -dir[1] / flat];
  // The sun's disc from distance d: minor and major radii in metres.
  /** @param {number} d @returns {[number, number]} */
  const R = SUN_R * size;
  const discAt = d => { const r = d * R / dir[2]; return [r, r / dir[2]]; };
  return { dir, slant, discAt };
}
/** Leaf shadows' late sun: 58 degrees left, 28 degrees up. */
export const LEAF_SUN = goboSun(58, 28);

/* ---------- the layers ---------- */
/**
 * d: metres from the surface. scale: the mask's size against the canvas.
 * taps: blur taps; 0 draws its own penumbra in the leaf pass.
 * @typedef {{ d: number, scale: number, taps: number }} GoboLayer
 */
/** @type {GoboLayer[]} Two crown layers, a mid branch, a near sprig. */
export const LEAF_LAYERS = [
  { d: 5.5, scale: 0.25, taps: 64 },
  { d: 3.6, scale: 0.25, taps: 48 },
  { d: 1.3, scale: 0.5, taps: 32 },
  { d: 0.55, scale: 1, taps: 0 },
];
// Leaf through-light: about a tenth of the sun, yellow-green.
export const LEAF_TAU = [0.11, 0.15, 0.035];
// The shader holds this many branches.
const MAX_BRANCHES = 24;

/* ---------- random ---------- */
/** @param {number} seed */
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
const fract = (/** @type {number} */ x) => x - Math.floor(x);
/** @param {number} x @param {number} y */
function h2(x, y) {
  let a = fract(x * 0.1031), b = fract(y * 0.1031), c = fract(x * 0.1031);
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d;
  return fract((a + b) * c);
}
/** Value noise, 0 to 1. @param {number} x @param {number} y */
export function vn2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy) + (h2(ix + 1, iy) - h2(ix, iy)) * fx;
  const b = h2(ix, iy + 1) + (h2(ix + 1, iy + 1) - h2(ix, iy + 1)) * fx;
  return a + (b - a) * fy;
}

/* ---------- the tree ---------- */
/**
 * A branch: a damped spring about its pivot.
 * @typedef {{ layer: number, px: number, py: number, w: number, z: number, lean: number, gain: number, th: number, v: number, amp: number, seed: number, cx?: number, ph?: number }} GoboBranch
 * @typedef {{ branches: GoboBranch[], layers: { data: Float32Array, count: number }[] }} GoboTree
 */
// One instance: three vec4s.
// A: x, y, length, angle. B: twig pivot x, y, branch, seed. C: kind, width, bend, flutter.
// Kind 0 is a leaf; kind 1 is a stick, its width the base half-thickness, its bend the tip's.
// Kinds 2 to 7 are leaf shapes: oak, maple, birch, palm leaflet, fern pinnule, blossom.
// Leaf kinds for growLeaves. code: the shader shape. size: leaf length scale.
// gap: spacing scale along a shoot. wr: blade width over length, 0 keeps the default.
// The near twig: pair puts leaves in opposite pairs; stalk is the leaf stalk in metres;
// node is the gap between nodes; thick scales the twig.
// frond: the near layer is a palm or fern frond, not a twig. blossom: flower clusters at the nodes.
// crown: the leaf of the far layers, when it differs.
/** @typedef {{ code: number, size: number, wr: number }} GoboCrownLeaf */
/** @type {Record<string, { code: number, size: number, gap: number, wr: number, pair?: boolean, stalk?: number, node?: number, thick?: number, frond?: string, blossom?: boolean, crown?: GoboCrownLeaf }>} */
export const LEAF_KINDS = {
  default: { code: 0, size: 1, gap: 1, wr: 0 },
  oak: { code: 2, size: 1.35, gap: 1.1, wr: 0.56 },
  maple: { code: 3, size: 1.25, gap: 1.35, wr: 0.9, pair: true, stalk: 0.055, node: 0.15, thick: 1.3 },
  birch: { code: 4, size: 0.7, gap: 0.9, wr: 0.66 },
  palm: { code: 5, size: 1, gap: 1, wr: 0.11, frond: 'palm', crown: { code: 5, size: 2.4, wr: 0.12 } },
  fern: { code: 6, size: 1, gap: 1, wr: 0.5, frond: 'fern', crown: { code: 0, size: 1, wr: 0 } },
  blossom: { code: 7, size: 1, gap: 1, wr: 1, blossom: true, crown: { code: 7, size: 0.4, wr: 1 } },
};
/**
 * Leaf shadows' tree: a crown in two layers, a mid branch, a near sprig.
 * The crown shades the upper left; the sun falls open to the lower right.
 * cover scales the crown's density: 1 is Leaf shadows' crown.
 * kind picks a leaf from LEAF_KINDS; 'default' is Leaf shadows' own leaf.
 * @param {number} [seed]
 * @param {{ cover?: number, kind?: string }} [o]
 * @returns {GoboTree}
 */
export function growLeaves(seed = 7, { cover = 1, kind = 'default' } = {}) {
  const rnd = rng(seed);
  const K = LEAF_KINDS[kind] ?? LEAF_KINDS.default;
  /** @type {GoboBranch[]} */
  const branches = [];
  /** @type {number[][][]} */
  const layers = LEAF_LAYERS.map(() => []);
  /** @param {number} layer @param {number} px @param {number} py @param {{ w: number, lean: number, z?: number, gain?: number }} o */
  const branch = (layer, px, py, o) => {
    branches.push({ layer, px, py, w: o.w, z: o.z ?? 0.12, lean: o.lean, gain: o.gain ?? 1, th: 0, v: 0, amp: 0, seed: rnd() });
    return branches.length - 1;
  };
  // The far layers take the crown leaf when the kind names one.
  /** @param {number} L */
  const kindAt = L => (L < 3 && K.crown) || K;
  // o.code draws another shape here; o.bend sets the blade's curve.
  /** @param {number} L @param {number} x @param {number} y @param {number} len @param {number} ang @param {number} tx @param {number} ty @param {number} b @param {{ wr?: number, flutter?: number, code?: number, bend?: number }} [o] */
  const leaf = (L, x, y, len, ang, tx, ty, b, o = {}) => {
    const C = kindAt(L), s = rnd(), wr = o.wr ?? 0.5 + 0.12 * rnd();
    const own = o.code === undefined;
    const bend = (rnd() - 0.5) * 0.18;
    layers[L].push([
      x, y, len * (own ? C.size : 1), ang, tx, ty, b, s,
      own ? C.code : o.code, own && C.wr ? C.wr * wr / 0.56 : wr, o.bend ?? bend, o.flutter ?? 1,
    ]);
  };
  // A stick with sway 0 is a main stem; a shoot's stem bobs with its leaves.
  /** @param {number} L @param {number} x @param {number} y @param {number} len @param {number} ang @param {number} tx @param {number} ty @param {number} b @param {number} t0 @param {number} t1 */
  const stick = (L, x, y, len, ang, tx, ty, b, t0, t1, sway = 0, flat = false) => layers[L].push([
    x, y, len, ang, tx, ty, b, rnd(), flat ? 1.2 : 1, t0, t1, sway,
  ]);
  // A shoot: a stem with leaves on alternate sides, then one at the tip.
  /** @param {number} L @param {number} x @param {number} y @param {number} dir @param {number} len @param {number} b @param {{ leafLen?: number, stem?: number, gap?: number, wr?: number }} [o] */
  function shoot(L, x, y, dir, len, b, { leafLen = 0.075, stem = 0.0015, gap = 0.05, wr } = {}) {
    if (stem > 0) stick(L, x, y, len, dir, x, y, b, stem, stem * 0.6, 1);
    let side = rnd() < 0.5 ? 1 : -1;
    for (let s = len * (0.25 + 0.15 * rnd()); s < len; s += gap * kindAt(L).size * K.gap * (0.8 + 0.4 * rnd())) {
      const k = s / len;
      const px = x + Math.cos(dir) * s, py = y + Math.sin(dir) * s;
      // Leaves grow larger toward the middle of the shoot.
      const l = leafLen * (0.7 + 0.45 * Math.sin(Math.PI * Math.min(1, k * 1.1))) * (0.85 + 0.3 * rnd());
      leaf(L, px, py, l, dir + side * (0.6 + 0.5 * rnd()), x, y, b, { wr: wr && wr + 0.1 * rnd() });
      side = -side;
    }
    leaf(L, x + Math.cos(dir) * len, y + Math.sin(dir) * len, leafLen * (0.8 + 0.3 * rnd()), dir + (rnd() - 0.5) * 0.4, x, y, b);
  }

  /** @param {number} x @param {number} y */
  const dens = (x, y) => 0.78 - 0.34 * x + 0.42 * y + 0.7 * (vn2(x * 1.3 + 3, y * 1.3 + 7) - 0.5);
  // Leaves grow in rosettes at the twig tips.
  // The gaps between rosettes are the pinholes.
  /** @param {number} L @param {number[][]} pivots @param {{ space: number, radius: number, leafLen: number }} o */
  const crown = (L, pivots, { space, radius, leafLen }) => {
    const ids = pivots.map(([px, py, w, lean]) => branch(L, px, py, { w, lean }));
    // One limb: a soft dark band, partly hidden in the leaves.
    {
      let x = -1.9 + rnd() * 0.5, y = 0.5 + rnd() * 0.8, a = -0.15 - rnd() * 0.35, t = 0.04;
      const b = ids[0];
      for (let k = 0; k < 3; k++) {
        const l = 0.35 + rnd() * 0.25;
        stick(L, x, y, l, a, x, y, b, t, t * 0.78);
        x += Math.cos(a) * l; y += Math.sin(a) * l; a += (rnd() - 0.5) * 0.6; t *= 0.78;
      }
    }
    for (let gy = -1.9; gy < 1.9; gy += space) for (let gx = -2.2; gx < 2.2; gx += space) {
      const x = gx + (rnd() - 0.5) * space * 0.9, y = gy + (rnd() - 0.5) * space * 0.9;
      const d = dens(x, y);
      if (rnd() > d * cover) continue;
      // Thin crown makes small rosettes; thick crown makes full ones.
      const r = radius * (0.55 + 0.55 * Math.min(1, d)) * (0.75 + 0.5 * rnd());
      let b = ids[0], best = 1e9;
      for (const id of ids) { const e = Math.abs(branches[id].px - x) + rnd() * 0.5; if (e < best) { best = e; b = id; } }
      const n = 6 + Math.floor(rnd() * 4), a0 = rnd() * 6.28;
      for (let k = 0; k < n; k++) {
        const dir = a0 + k * 6.28 / n + (rnd() - 0.5) * 0.7;
        shoot(L, x, y, dir, r * (0.7 + 0.4 * rnd()), b, { leafLen, stem: 0, gap: leafLen * 0.32, wr: 0.62 });
      }
    }
  };
  // Crown pivots hang above the frame: x, y, angular frequency, lean per unit wind.
  crown(0, [[-2.4, 2.6, 2.1, 0.022], [-1.5, 3.0, 1.8, 0.02], [-0.6, 2.8, 2.3, 0.024], [0.3, 3.1, 1.9, 0.02], [1.2, 2.7, 2.2, 0.023], [2.1, 3.0, 2.0, 0.021]], { space: 0.3, radius: 0.16, leafLen: 0.085 });
  crown(1, [[-2.2, 2.2, 2.6, 0.03], [-1.0, 2.4, 2.4, 0.028], [0.2, 2.3, 2.8, 0.032], [1.4, 2.1, 2.5, 0.03]], { space: 0.26, radius: 0.12, leafLen: 0.075 });

  // The mid branch reaches in from the left, low in the frame.
  {
    const b = branch(2, -2.1, -0.3, { w: 3.1, lean: 0.035, gain: 1.1 });
    let x = -1.55, y = -0.32, a = -0.05, t = 0.011;
    for (let k = 0; k < 5; k++) {
      const l = 0.22 + rnd() * 0.05;
      stick(2, x, y, l, a, x, y, b, t, t * 0.85);
      // Side shoots up and down.
      for (let j = 0; j < 2; j++) {
        const s = l * (0.3 + 0.5 * j + 0.1 * rnd());
        const sx = x + Math.cos(a) * s, sy = y + Math.sin(a) * s;
        const side = (k + j) % 2 ? 1 : -1;
        shoot(2, sx, sy, a + side * (0.6 + 0.5 * rnd()), 0.16 + rnd() * 0.1, b, { leafLen: 0.11, stem: 0.0025, gap: 0.055 });
      }
      x += Math.cos(a) * l; y += Math.sin(a) * l; a += (rnd() - 0.4) * 0.3; t *= 0.85;
    }
    shoot(2, x, y, a, 0.18, b, { leafLen: 0.115, stem: 0.0025 });
  }

  // The near sprig hangs in from the upper right, into the open sun.
  // A real twig: it droops in a smooth curve and tapers along its length.
  // Each node has a small kink, a bud, and a leaf on a stalk.
  {
    const b = branch(3, 1.6, 1.25, { w: 3.8, lean: 0.05, gain: 1.3 });
    /** @param {number} a */
    const toHang = a => { let d = -Math.PI / 2 - a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
    // depth 0 is the main twig: rigid, only the branch moves it.
    // depth 1 is a side twig: it bobs about its own base.
    /** @param {number} x @param {number} y @param {number} a @param {number} len @param {number} t0 @param {number} t1 @param {number} depth */
    const twig = (x, y, a, len, t0, t1, depth) => {
      const px = x, py = y, sway = depth ? 1 : 0;
      const droop = depth ? 0.7 : 0.12;
      let s = 0, node = 0, side = rnd() < 0.5 ? 1 : -1;
      for (;;) {
        const L = Math.min(len - s, (depth ? 0.07 : K.node ?? 0.1) * (0.8 + 0.4 * rnd()));
        // Three pieces per internode, so the twig bends smoothly.
        for (let k = 0; k < 3; k++) {
          const l = L / 3, r0 = t0 + (t1 - t0) * s / len, r1 = t0 + (t1 - t0) * (s + l) / len;
          stick(3, x, y, l, a, depth ? px : x, depth ? py : y, b, r0, r1, sway, true);
          x += Math.cos(a) * l; y += Math.sin(a) * l; s += l;
          a += toHang(a) * droop * l + (rnd() - 0.5) * 0.04;
        }
        if (s >= len - 1e-4) break;
        node++;
        const r = t0 + (t1 - t0) * s / len;
        // The twig turns a little away from each leaf; opposite leaves keep it straight.
        if (!K.pair) a -= side * (0.07 + 0.06 * rnd());
        // A bud in the leaf axil.
        stick(3, x, y, r * 2.4, a + side * 0.55, depth ? px : x, depth ? py : y, b, r * 0.85, r * 0.45, sway);
        // The leaf stalk, then the leaf, which bobs about the node.
        // Opposite kinds put a second leaf on the other side.
        const qx = depth ? px : x, qy = depth ? py : y;
        // Blossom: a cluster of flowers on short stalks; a young leaf at every third node.
        if (K.blossom) {
          const n = 3 + Math.floor(rnd() * 3);
          for (let f = 0; f < n; f++) {
            const fa = a + side * 0.4 + (f - (n - 1) / 2) * 0.55 + (rnd() - 0.5) * 0.3, fl = 0.025 + 0.025 * rnd();
            stick(3, x, y, fl, fa, qx, qy, b, 0.0009, 0.0007, 1);
            leaf(3, x + Math.cos(fa) * fl, y + Math.sin(fa) * fl, 0.045 + 0.012 * rnd(), fa + rnd() * 6.28, qx, qy, b, { flutter: 0.5 });
          }
          if (node % 3 === 0) leaf(3, x, y, 0.07 + 0.02 * rnd(), a - side * 0.8, qx, qy, b, { flutter: 0.8, code: 0 });
        } else for (const sd of K.pair ? [side, -side] : [side]) {
          const pa = a + sd * (0.75 + 0.35 * rnd()), pl = (K.stalk ?? 0.02) * (1 + 0.9 * rnd());
          stick(3, x, y, pl, pa, qx, qy, b, K.stalk ? 0.0021 : 0.0017, K.stalk ? 0.0014 : 0.0012, 1);
          leaf(3, x + Math.cos(pa) * pl, y + Math.sin(pa) * pl, (depth ? 0.08 : 0.1) + 0.025 * rnd(), pa + sd * 0.2, qx, qy, b, { flutter: 0.8 });
        }
        // Side twigs from a few nodes, on the far side from the leaf.
        if (!depth && (node === 2 || node === 4 || node === 6)) twig(x, y, a - side * (0.6 + 0.25 * rnd()), 0.2 + 0.14 * rnd(), r * 0.62, 0.0018, 1);
        side = -side;
      }
      // The tip: a bud and two young leaves.
      const qx = depth ? px : x, qy = depth ? py : y;
      stick(3, x, y, 0.014, a, qx, qy, b, t1 * 1.25, t1 * 0.45, sway);
      leaf(3, x, y, 0.06 + 0.015 * rnd(), a + 0.45, qx, qy, b, { flutter: 0.8, code: K.blossom ? 0 : undefined });
      leaf(3, x, y, 0.05 + 0.015 * rnd(), a - 0.5, qx, qy, b, { flutter: 0.8, code: K.blossom ? 0 : undefined });
    };

    // A frond's rachis: flat-ended pieces that droop and taper; calls at(x, y, a, k) every step metres.
    /** @param {number} x @param {number} y @param {number} a @param {number} len @param {number} t0 @param {number} t1 @param {number} droop @param {number} step @param {(x: number, y: number, a: number, k: number) => void} at */
    const rachis = (x, y, a, len, t0, t1, droop, step, at) => {
      for (let s = 0; s < len; s += step) {
        const l = Math.min(step, len - s), k = s / len;
        stick(3, x, y, l, a, x, y, b, t0 + (t1 - t0) * k, t0 + (t1 - t0) * (s + l) / len, 0, true);
        x += Math.cos(a) * l; y += Math.sin(a) * l;
        a += toHang(a) * droop * l;
        at(x, y, a, (s + l) / len);
      }
    };

    if (K.frond === 'palm') {
      // A palm frond arches in: long narrow leaflets in a V along both sides, longest mid-frond.
      rachis(1.45, 1.15, -2.72, 1.6, 0.011, 0.0035, 0.3, 0.04, (x, y, a, k) => {
        if (k < 0.12) return;
        for (const sd of [1, -1]) {
          const la = a + sd * (0.62 + 0.25 * k) + (rnd() - 0.5) * 0.12;
          const len = (0.1 + 0.26 * Math.sin(Math.PI * Math.min(1, (k - 0.1) * 1.05))) * (0.9 + 0.2 * rnd());
          leaf(3, x, y, len, la, x, y, b, { flutter: 0.6, bend: -sd * 0.09 });
        }
      });
    } else if (K.frond === 'fern') {
      // A fern frond: pinnae alternate along the rachis, shorter toward the tip;
      // each pinna carries small rounded pinnules on both sides and bobs about its base.
      let side = 1;
      rachis(1.2, 0.72, -2.9, 1.3, 0.0055, 0.0015, 0.2, 0.05, (x, y, a, k) => {
        if (k > 0.97) return;
        const pa = a + side * (0.95 + 0.15 * rnd()), pl = 0.035 + 0.25 * Math.pow(1 - k, 0.9);
        stick(3, x, y, pl, pa, x, y, b, 0.0013, 0.0007, 1);
        for (let d = 0.016; d < pl; d += 0.016) {
          const j = d / pl, sx = x + Math.cos(pa) * d, sy = y + Math.sin(pa) * d;
          const ll = 0.045 * (1 - 0.65 * j) * (0.55 + 0.45 * (1 - k));
          for (const sd of [1, -1]) leaf(3, sx, sy, ll, pa + sd * (1.05 + 0.1 * rnd()), x, y, b, { flutter: 0.4 });
        }
        side = -side;
      });
    } else twig(1.3, 1.0, -2.62, 1.45, 0.009 * (K.thick ?? 1), 0.0022 * (K.thick ?? 1), 0);
  }

  return {
    branches,
    layers: layers.map(list => {
      const A = new Float32Array(list.length * 12);
      list.forEach((r, i) => A.set(r, i * 12));
      return { data: A, count: list.length };
    }),
  };
}

/* ---------- the wind ---------- */
/**
 * The gust field along x at time phase g, 0 to 1. Gusts run left to right.
 * @param {number} x
 * @param {number} g
 */
export function gustAt(x, g) {
  const a = x * 0.35 - g;
  return 0.6 * vn2(a, 1.7) + 0.4 * vn2(a * 2.3 + 11, 5.3);
}
/**
 * A gust front: its x in metres, its strength, its age in seconds.
 * @typedef {{ x: number, a: number, age: number }} GoboFront
 */
/**
 * The wind on a branch at x, from the breeze and any gust front in flight.
 * @param {number} x
 * @param {number} breeze
 * @param {number} g
 * @param {GoboFront[]} fronts
 */
export function windAt(x, breeze, g, fronts) {
  const k = gustAt(x, g);
  // A stronger breeze is also gustier.
  let w = breeze * (0.35 + 1.4 * Math.pow(k, 2.2 - 1.2 * breeze));
  for (const f of fronts) {
    const u = x - f.x;
    // A sharp leading edge and a long tail behind it.
    w += f.a * (u > 0 ? Math.exp(-((u / 0.35) ** 2)) : Math.exp(u / 1.6));
  }
  return w;
}

/**
 * The tree's motion: each branch a damped spring, plus three phases.
 * gph runs the gusts along x; pt bobs the twigs; pf flutters the leaves.
 * @param {GoboTree} tree
 * @param {{ gustV?: number, gustTau?: number }} [o] Gust speed in m/s, and its fade time in s.
 */
export function goboWind(tree, { gustV = 2.3, gustTau = 3.2 } = {}) {
  if (tree.branches.length > MAX_BRANCHES) throw new Error(`gobo: ${tree.branches.length} branches; the shader holds ${MAX_BRANCHES}`);
  // Each branch reads the wind where its leaves are, not at its pivot.
  const sum = tree.branches.map(() => [0, 0]);
  for (const L of tree.layers) for (let i = 0; i < L.count; i++) { const s = sum[L.data[i * 12 + 6]]; s[0] += L.data[i * 12]; s[1]++; }
  tree.branches.forEach((b, i) => { b.cx = sum[i][1] ? sum[i][0] / sum[i][1] : b.px; b.ph = b.seed * 6.28; });
  const out = new Float32Array(MAX_BRANCHES * 4);
  /** @type {GoboFront[]} */
  const fronts = [];
  const w = {
    gph: 3, pt: 0, pf: 0, fronts,
    /**
     * Steps the springs only.
     * amb: the breeze, 0 to 1. settle: 0 awake, 1 asleep. calm: reduced motion.
     * @param {number} dt
     * @param {number} amb
     * @param {{ settle?: number, calm?: boolean }} [o]
     */
    springs(dt, amb, { settle = 0, calm = false } = {}) {
      let sum = 0, n = 0, maxV = 0;
      for (const b of tree.branches) {
        const W = windAt(/** @type {number} */ (b.cx), amb, w.gph, fronts);
        b.amp += (W - b.amp) * Math.min(1, dt * 2.5);
        b.ph = /** @type {number} */ (b.ph) + dt * b.w * (0.85 + 0.3 * b.seed);
        const buffet = 0.6 * Math.sin(b.ph) + 0.4 * Math.sin(b.ph * 2.31 + 1);
        const target = b.lean * W * (1 + 0.9 * buffet);
        // Substeps keep the spring stable at any frame time.
        const steps = Math.ceil(dt / (1 / 120));
        const h = dt / steps;
        // Asleep or calm: more damping, so the branch settles in about 2 s.
        const z = b.z + 0.55 * settle + (calm ? 0.3 : 0);
        for (let k = 0; k < steps; k++) {
          b.v += (b.w * b.w * (target - b.th) - 2 * z * b.w * b.v) * h;
          b.th += b.v * h;
        }
        sum += b.amp * (b.layer < 2 ? 1 : 0.5); n += b.layer < 2 ? 1 : 0.5;
        maxV = Math.max(maxV, Math.abs(b.v), Math.abs(b.th) * b.w * 0.2, b.amp);
      }
      return { mean: sum / n, motion: maxV };
    },
    /**
     * One frame: the gust phase, the fronts, the springs, then the twig and leaf phases.
     * right: a front past this x drops. pace: under 1 slows the sway.
     * @param {number} dt
     * @param {{ amb: number, settle?: number, calm?: boolean, pace?: number, right?: number }} o
     */
    advance(dt, { amb, settle = 0, calm = false, pace = 1, right = Infinity }) {
      w.gph += dt * (0.22 + 0.55 * amb);
      for (const f of fronts) { f.x += gustV * dt; f.a *= Math.exp(-dt / gustTau); f.age += dt; }
      while (fronts.length && (fronts[0].a < 0.02 || fronts[0].x > right)) fronts.shift();
      const r = w.springs(dt, amb, { settle, calm });
      w.pt += dt * pace * (1.3 + 2.4 * r.mean);
      w.pf += dt * pace * (4.5 + 9 * r.mean);
      return r;
    },
    /**
     * Sends a gust front from x. The four newest fronts stay.
     * @param {number} x
     * @param {number} a
     */
    gust(x, a) {
      fronts.push({ x, a, age: 0 });
      while (fronts.length > 4) fronts.shift();
    },
    /** The branches for the leaf pass: pivot x, y, angle, amplitude. */
    pack() {
      tree.branches.forEach((b, i) => out.set([b.px, b.py, b.th, b.amp * b.gain], i * 4));
      return out;
    },
  };
  return w;
}

/* ---------- the shaders ---------- */
const HEAD = `#version 300 es
precision highp float;
`;

const LEAF_VS = `${HEAD}
layout(location = 0) in vec4 aA;
layout(location = 1) in vec4 aB;
layout(location = 2) in vec4 aC;
uniform vec4 uBr[${MAX_BRANCHES}];
// The mask's lower-left corner and size, in metres.
uniform vec4 uView;
uniform float uPt, uPf, uPad;
out vec2 vL;
out vec4 vS;
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
void main() {
  vec4 br = uBr[int(aB.z)];
  float s = aB.w, A = br.w;
  // A twig bobs about its base, faster than the branch.
  // The phase comes from the base, so a shoot's stem and leaves move as one.
  float st = fract(sin(dot(aB.xy, vec2(127.1, 311.7))) * 43758.5453);
  float th = A * (0.09 * sin(uPt * (0.8 + 0.4 * st) + st * 31.0) + 0.035 * sin(uPt * 2.3 + st * 17.0));
  // A main stem is rigid: only its branch moves it.
  bool stick = abs(aC.x - 1.0) < 0.5;
  if (stick) th *= aC.w;
  vec2 base = rot(aA.xy - aB.xy, th) + aB.xy;
  base = rot(base - br.xy, br.z) + br.xy;
  float ang = aA.w + th + br.z, len = aA.z, hw, bend;
  if (!stick) {
    // Flutter: a leaf twists, and turns edge-on to let the sun through.
    // A cap keeps the crown's cover in a strong wind.
    float fl = aC.w * min(A, 1.1);
    ang += fl * 0.35 * sin(uPf * (0.8 + 0.5 * fract(s * 7.1)) + s * 53.0);
    float flip = fl * 0.85 * sin(uPf * (1.05 + 0.6 * fract(s * 13.7)) + s * 91.0);
    float wsc = max(0.2, abs(cos(flip)));
    hw = 0.5 * aC.y * len * wsc;
    bend = aC.z * len * wsc;
  } else {
    hw = aC.y;
    bend = aC.z;
  }
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  float u = mix(-uPad - hw, len + uPad + hw, c.x);
  float v = mix(-1.0, 1.0, c.y) * (max(hw, bend) + abs(bend) + uPad);
  vec2 dir = vec2(cos(ang), sin(ang));
  vec2 p = base + dir * u + vec2(-dir.y, dir.x) * v;
  vL = vec2(u, v);
  vS = vec4(len, hw, aC.x, bend);
  gl_Position = vec4((p - uView.xy) / uView.zw * 2.0 - 1.0, 0.0, 1.0);
}`;

const LEAF_FS = `${HEAD}
in vec2 vL;
in vec4 vS;
// The edge width in metres: a pixel, or the near layer's penumbra.
uniform float uAA;
uniform vec3 uTau;
// The share of light a stick stops.
uniform float uStick;
out vec4 o;
void main() {
  float len = vS.x, hw = vS.y, u = vL.x, v = vL.y;
  float k = vS.z;
  if (k < 0.5) {
    // An ovate blade with a drawn-out tip, on a short stalk.
    float bt = (u / len - 0.18) / 0.82;
    float vb = v - vS.w * bt * bt;
    // Outside the blade, w is negative, so no edge strip runs past the tip.
    float w = (bt > 0.0 && bt < 1.0) ? hw * pow(bt, 0.55) * pow(1.0 - bt, 0.9) / 0.381 : -1.0;
    float blade = 1.0 - smoothstep(-uAA, uAA, abs(vb) - w);
    float ps = 0.0011;
    float pet = (1.0 - smoothstep(-uAA, uAA, abs(v) - ps)) * min(1.0, 2.0 * ps / uAA) * step(0.0, u) * step(u, len * 0.2);
    float cov = max(blade, pet);
    o = vec4(mix(vec3(1.0), uTau, cov), 1.0);
  } else if (k > 1.5) {
    float blade, stalk;
    if (k > 2.5 && k < 3.5 || k > 6.5) {
      // Maple and blossom: five lobes round a centre.
      bool maple = k < 3.5;
      float c = maple ? 0.52 : 0.5, R = maple ? 0.48 : 0.5;
      vec2 q = vec2((u - c * len) / (R * len), (v - vS.w * 0.5) / max(hw, 1e-5));
      float th = atan(q.y, q.x), lobe = abs(cos(2.5 * th));
      float r;
      if (maple) {
        // Pointed lobes, the two lowest smaller, a toothed edge.
        // Broad lobes with a few large teeth, as a Norway maple.
        r = (0.58 + 0.3 * pow(lobe, 1.2) + 0.12 * pow(lobe, 12.0)) * (1.0 - 0.28 * smoothstep(1.8, 2.7, abs(th)));
        r *= 1.0 - 0.07 * pow(abs(sin(th * 12.5)), 3.0);
      } else {
        // Round petals, each with a small notch at its tip.
        r = (0.5 + 0.5 * pow(lobe, 0.45)) * (1.0 - 0.14 * pow(lobe, 40.0));
      }
      blade = 1.0 - smoothstep(-uAA, uAA, (length(q) - r) * min(R * len, hw));
      stalk = maple ? (c - R * 0.36) : 0.0;
    } else {
      // Oak, birch, palm leaflet, fern pinnule: a blade by width along its length.
      float t0 = k < 2.5 ? 0.1 : k < 4.5 ? 0.2 : k < 5.5 ? 0.02 : 0.0;
      vec2 ab = k < 2.5 ? vec2(0.95, 0.5) : k < 4.5 ? vec2(0.4, 1.15) : k < 5.5 ? vec2(0.45, 0.9) : vec2(0.25, 0.35);
      float m = pow(ab.x / (ab.x + ab.y), ab.x) * pow(ab.y / (ab.x + ab.y), ab.y);
      float bt = (u / len - t0) / (1.0 - t0);
      float vb = v - vS.w * bt * bt;
      float w = -1.0;
      if (bt > 0.0 && bt < 1.0) {
        w = hw * pow(bt, ab.x) * pow(1.0 - bt, ab.y) / m;
        // Oak: round lobes with narrow notches; the two sides alternate.
        if (k < 2.5) w *= 0.5 + 0.5 * pow(abs(sin(3.14159 * (4.0 * bt + (vb > 0.0 ? 0.5 : 0.0)))), 0.45);
        // Birch: a fine saw-tooth edge.
        else if (k < 4.5) w *= 1.0 - 0.1 * pow(fract(bt * 15.0), 1.5);
        // Fern: a gently scalloped edge.
        else if (k > 5.5) w *= 0.86 + 0.14 * abs(sin(3.14159 * 3.0 * bt));
      }
      blade = 1.0 - smoothstep(-uAA, uAA, abs(vb) - w);
      stalk = t0;
    }
    float ps = 0.0011;
    float pet = (1.0 - smoothstep(-uAA, uAA, abs(v) - ps)) * min(1.0, 2.0 * ps / uAA) * step(0.0, u) * step(u, len * stalk);
    o = vec4(mix(vec3(1.0), uTau, max(blade, pet)), 1.0);
  } else {
    // A stick tapers from base to tip and has round ends.
    // Kind 1.2 has flat ends, so the pieces of a curved twig butt without overlap.
    float r = mix(hw, vS.w, clamp(u / len, 0.0, 1.0));
    float d = vS.z > 1.1 ? (u >= 0.0 && u < len ? abs(v) - r : 1.0) : length(vec2(u - clamp(u, 0.0, len), v)) - r;
    float cov = (1.0 - smoothstep(-uAA, uAA, d)) * min(1.0, 2.0 * r / uAA);
    o = vec4(vec3(1.0 - cov * uStick), 1.0);
  }
}`;

// The sun's disc on the surface, an ellipse, with limb darkening.
// Equal-area taps on a golden-angle spiral.
// uLod above 0 reads each tap from a mip as wide as the gap between taps.
const BLUR_FS = `${HEAD}
in vec2 vUv;
uniform sampler2D uSrc, uPrev;
uniform vec2 uMaj, uMin;
uniform int uN;
uniform float uPrevK, uLod;
out vec4 o;
void main() {
  vec3 acc = vec3(0.0);
  float ws = 0.0;
  for (int i = 0; i < 64; i++) {
    if (i >= uN) break;
    float r = sqrt((float(i) + 0.5) / float(uN)), a = float(i) * 2.39996323;
    vec2 d = uMaj * (r * cos(a)) + uMin * (r * sin(a));
    float w = 1.0 - 0.6 * (1.0 - sqrt(max(0.0, 1.0 - r * r)));
    acc += (uLod > 0.0 ? textureLod(uSrc, vUv + d, uLod) : texture(uSrc, vUv + d)).rgb * w;
    ws += w;
  }
  vec3 T = acc / ws;
  // The layer nearer the sun dims what reaches this one.
  if (uPrevK > 0.5) T *= texture(uPrev, vUv).rgb;
  o = vec4(T, 1.0);
}`;

// Paste GOBO into the lit pass. It declares no uniforms.
// rect is the mask's lower-left corner and size in metres: gobo.rect.
export const GOBO = /* glsl */`
vec3 goboT(sampler2D far, sampler2D near, vec4 rect, vec2 p) {
  vec2 mu = (p - rect.xy) / rect.zw;
  return texture(far, mu).rgb * texture(near, mu).rgb;
}
`;

/* ---------- the renderer ---------- */
// The masks reach past the view, so a blur at the edge reads leaves.
const MARGIN = 0.16;

/**
 * The leaf pass and the sun-disc blur.
 * Filter 'v1' is Leaf shadows' own: RGBA8 masks, taps at full detail.
 * Filter 'clean': half-float masks, and taps from mips, so a soft shadow has no speckle.
 * Far layers (taps above 0) blur and multiply in order into gobo.far.
 * Near layers (taps 0) draw their own penumbra into gobo.near.
 * @param {WebGL2RenderingContext} gl
 * @param {{ tree: GoboTree, layers?: GoboLayer[], sun?: ReturnType<typeof goboSun>, tau?: number[] }} o
 */
export async function goboRenderer(gl, { tree, layers = LEAF_LAYERS, sun = LEAF_SUN, tau = LEAF_TAU }) {
  const far = layers.map((L, i) => i).filter(i => layers[i].taps > 0);
  const nearAt = layers.findIndex(L => !L.taps);
  if (!far.length) throw new Error('gobo: no far layer');
  const P = await linked(gl, {
    leaf: program(gl, LEAF_VS, LEAF_FS, ['aA', 'aB', 'aC']),
    blur: program(gl, TRI_VS, BLUR_FS),
  });
  const empty = gl.createVertexArray();
  // One vertex array a layer: twelve floats an instance.
  /** @param {GoboTree} t */
  const build = t => t.layers.map(({ data, count }) => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return { vao, buf, count };
  });
  let vaos = build(tree);
  const drop = () => { for (const v of vaos) { gl.deleteVertexArray(v.vao); gl.deleteBuffer(v.buf); } };

  /** @typedef {{ masks: any[], blurs: any[], near: any }} GoboSet */
  /** @type {Record<string, GoboSet>} One set of masks per filter, made on first use. */
  let sets = {};
  /** @type {GoboSet | null} The set the last render() drew. */
  let last = null;
  let rect = { x: 0, y: 0, w: 1, h: 1 }, pxM = 0;
  // A white 4 x 4 mask stands in when no layer is near.
  /** @param {number} format */
  const white = format => { const t = target(gl, 4, 4, { format }); to(gl, t); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); return t; };
  /** @param {string} f */
  const make = f => {
    const clean = f === 'clean', format = clean ? gl.RGBA16F : gl.RGBA8;
    const masks = layers.map(L => {
      const mw = Math.max(4, Math.round(rect.w / pxM * L.scale)), mh = Math.max(4, Math.round(rect.h / pxM * L.scale));
      return target(gl, mw, mh, { format, mips: clean && L.taps > 0 });
    });
    const blurs = far.map(i => target(gl, masks[i].w, masks[i].h, { format }));
    return { masks, blurs, near: nearAt < 0 ? white(format) : masks[nearAt] };
  };
  const freeAll = () => {
    for (const st of Object.values(sets)) {
      [...st.masks, ...st.blurs].forEach(t => t && free(gl, t));
      if (nearAt < 0 && st.near) free(gl, st.near);
    }
    sets = {}; last = null;
  };

  const g = {
    /** The far mask, blurred and multiplied: null before the first render(). */
    get far() { return last && last.blurs[last.blurs.length - 1]; },
    /** The near mask, crisp to its own penumbra. */
    get near() { return last && last.near; },
    /** The masks' lower-left corner and size, in metres. */
    get rect() { return rect; },
    /**
     * Sizes the masks to the view.
     * @param {{ x: number, y: number, w: number, h: number }} v The view in metres.
     * @param {number} m Metres a canvas pixel.
     */
    resize(v, m) {
      freeAll();
      rect = { x: v.x - MARGIN, y: v.y - MARGIN, w: v.w + 2 * MARGIN, h: v.h + 2 * MARGIN };
      pxM = m;
    },
    /**
     * Draws the masks.
     * br: wind.pack(). pt, pf: the wind's phases. taps: 0 to 1 scales the blur taps.
     * sun: a goboSun() for this frame, in place of the one given at build.
     * soft: scales each layer's distance for the blur. depth: 0 to 1, the light a leaf stops.
     * filter: 'v1' (the default) or 'clean'.
     * only: one layer index, for a check.
     * lean: each layer moves by its distance times lean, as a swaying lamp moves it.
     * @param {{ br: Float32Array, pt: number, pf: number, taps?: number, sun?: ReturnType<typeof goboSun>, soft?: number, depth?: number, filter?: string, only?: number, lean?: number[] }} s
     */
    render(s) {
      if (!pxM) return;
      const f = s.filter === 'clean' ? 'clean' : 'v1', clean = f === 'clean';
      const st = sets[f] ??= make(f), { masks, blurs, near } = st;
      last = st;
      const sn = s.sun ?? sun, soft = s.soft ?? 1, k = s.depth ?? 1;
      // Depth 1 keeps the leaf colour exact.
      const tauK = k === 1 ? tau : tau.map(x => 1 - (1 - x) * k);
      // The masks: clear to full light, then multiply each leaf in.
      const l = P.leaf;
      gl.useProgram(l.p);
      gl.uniform4fv(l.u.uBr, s.br);
      gl.uniform4f(l.u.uView, rect.x, rect.y, rect.w, rect.h);
      gl.uniform1f(l.u.uPt, s.pt);
      gl.uniform1f(l.u.uPf, s.pf);
      gl.uniform3fv(l.u.uTau, tauK);
      gl.uniform1f(l.u.uStick, k);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
      layers.forEach((L, i) => {
        // Near layers after the first draw into its mask.
        const t = L.taps ? masks[i] : near;
        to(gl, t);
        if (L.taps || i === nearAt) { gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
        const px = rect.w / t.w;
        // A near layer draws its own penumbra; the others blur later.
        const pen = L.taps ? 0 : sn.discAt(L.d * soft)[0];
        gl.uniform1f(l.u.uAA, px * 0.75 + pen);
        gl.uniform1f(l.u.uPad, px * 1.5 + pen);
        if (s.only !== undefined && s.only !== i) return;
        if (!vaos[i]) return;
        const ln = s.lean ?? [0, 0];
        gl.uniform4f(l.u.uView, rect.x - ln[0] * L.d, rect.y - ln[1] * L.d, rect.w, rect.h);
        gl.bindVertexArray(vaos[i].vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, vaos[i].count);
      });
      gl.disable(gl.BLEND);
      // Clean: each far mask gets its mips, so a tap can read an average.
      if (clean) for (const i of far) { gl.bindTexture(gl.TEXTURE_2D, masks[i].tex); gl.generateMipmap(gl.TEXTURE_2D); }

      // The far layers: each blurs by its disc, times the one before.
      const b = P.blur;
      gl.useProgram(b.p);
      gl.bindVertexArray(empty);
      far.forEach((li, k) => {
        const [rn, rj] = sn.discAt(layers[li].d * soft), sl = sn.slant;
        bind(gl, b, 'uSrc', 0, masks[li]);
        bind(gl, b, 'uPrev', 1, k ? blurs[k - 1] : masks[li]);
        gl.uniform1f(b.u.uPrevK, k ? 1 : 0);
        gl.uniform2f(b.u.uMaj, sl[0] * rj / rect.w, sl[1] * rj / rect.h);
        gl.uniform2f(b.u.uMin, -sl[1] * rn / rect.w, sl[0] * rn / rect.h);
        const n = Math.max(8, Math.round(layers[li].taps * (s.taps ?? 1)));
        gl.uniform1i(b.u.uN, n);
        // The gap between taps, in mask texels, sets the mip.
        const mw = masks[li].w / rect.w, gap = Math.sqrt(rn * mw * rj * mw * Math.PI / n);
        gl.uniform1f(b.u.uLod, clean ? Math.max(0, Math.log2(gap)) : 0);
        tri(gl, blurs[k]);
      });
    },
    /**
     * Swaps in a new tree, as growLeaves() with another cover gives.
     * @param {GoboTree} t
     */
    setTree(t) { drop(); vaos = build(t); },
    /** Frees the masks and the buffers. */
    dispose() {
      freeAll();
      drop();
      gl.deleteVertexArray(empty);
      gl.deleteProgram(P.leaf.p);
      gl.deleteProgram(P.blur.p);
    },
  };
  return g;
}
