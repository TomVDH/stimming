// The corner building above the shop: brick, deep windows, a bracketed cornice, the flat's door and stair.
// HOUSE in measures.ts holds its outer size.
import { CubicBezierCurve, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Path, PlaneGeometry, Shape, SphereGeometry, Vector2, type Material, type Mesh } from 'three/webgpu';
import { BOARDS, CUT, FLUE, FRONT, HOUSE, STAIR } from '../measures.ts';
import { roadSign } from './print.ts';
import { GLASS, OPENINGS, SASH, type Opening } from './flat.ts';
import { dressSill } from './sills.ts';
import { M, box, icicles, live, matte, put, type Span } from './kit.ts';
import { stone } from './houses.ts';
import { BRICK } from './brick.ts';
import { curvedStair } from './stairs.ts';
import { sillSnow, snowCap } from './loft.ts';
import type { Site } from '../snow/crystals.ts';

const { side: S, h: H, floor2: F } = HOUSE;
/** The wall's depth round a window, in metres. */
const REVEAL = GLASS + .02;
const wall = BRICK.shop, tin = matte(0.36, 0.045, 160, 0.6), sash = matte(0.6, 0.02, 90, 0.6);

/** The glass of one opening. Its frame: x from the left edge, y from the flat's floor, z out. */
export interface Pane { open: Opening; mesh: Mesh }

/** The round lip of a snow cap, from its foot up to its top. */
const lip = (z0: number, z1: number, high: number) => {
  const r = Math.min(0.6 * (z1 - z0), high);
  return new CubicBezierCurve(new Vector2(z1, 0), new Vector2(z1 + r * 0.25, high * 0.35), new Vector2(z1 - r * 0.1, high * 0.9), new Vector2(z1 - r, high)).getPoints(6);
};
/** Snow on a ledge. It lies from z0 out to z1. */
function cap(g: Group, [x0, x1]: Span, y: number, [z0, z1]: Span, high: number) {
  // The outline's x runs out from the wall.
  const s = new Shape([new Vector2(z0, 0), ...lip(z0, z1, high), new Vector2(z0, high)]);
  put(g, new ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }), M.snow, x1, y, 0).rotation.y = -Math.PI / 2;
}

/** A brick wall with holes for its openings. */
function skin(g: Group, x0: number, x1: number, list: Opening[]) {
  const face = new Shape();
  face.moveTo(x0, F); face.lineTo(x1, F); face.lineTo(x1, H); face.lineTo(x0, H); face.closePath();
  for (const { x, w, y: [y0, y1] } of list) {
    const p = new Path(), a = x - w / 2, b = x + w / 2;
    p.moveTo(a, y0); p.lineTo(a, y1); p.lineTo(b, y1); p.lineTo(b, y0); p.closePath();
    face.holes.push(p);
  }
  put(g, new ExtrudeGeometry(face, { depth: REVEAL, bevelEnabled: false }), wall, 0, 0, -REVEAL);
}

/** The stone, the wood and the glass of one opening. */
function fit(g: Group, open: Opening, sites: Site[]): Pane {
  const { x, w, y: [y0, y1], door } = open, a = x - w / 2, b = x + w / 2, foot = door ? F + 0.95 : y0;
  const wood = (p: Span, q: Span, out: number, mat: Material = sash) => box(g, mat, p, q, [-SASH, out - SASH]);
  // The stone over it, with a drip edge that holds a little snow.
  box(g, stone, [a - 0.14, b + 0.14], [y1, y1 + 0.2], [-0.06, 0.03]);
  box(g, M.frame, [x - .098, x + .098], [y1 - .018, y1 + .2], [0, .055]);
  box(g, stone, [a - .1, b + .1], [y1 - .028, y1 + .01], [-.06, .045]);
  box(g, stone, [a - 0.17, b + 0.17], [y1 + 0.2, y1 + 0.25], [-0.06, 0.07]);
  cap(g, [a - 0.16, b + 0.16], y1 + 0.25, [0, 0.065], 0.035);
  for (const p of [a, b - .055]) box(g, sash, [p, p + .055], [y0, y1], [-REVEAL, .1 - SASH]);
  box(g, sash, [a + .055, b - .055], [y1 - .07, y1], [-REVEAL, .1 - SASH]);
  if (door) {
    // A panelled door with glass over it.
    box(g, M.paint, [a + .055, b - .055], [y0, foot], [-REVEAL, .05 - SASH]);
    for (const s of [0, 1]) wood([a + 0.13 + s * 0.37, a + 0.44 + s * 0.37], [y0 + 0.14, foot - 0.12], 0.07, M.paint);
    for (const p of [a + 0.055, b - 0.145]) wood([p, p + 0.09], [foot, 5.5], 0.05, M.paint);
    wood([a + 0.055, b - 0.055], [5.42, 5.56], 0.07, M.paint);
    for (const p of [x - .13, x + .13]) wood([p - .012, p + .012], [5.56, y1 - .07], .04);
    wood([x - .014, x + .014], [foot, 5.42], .04, M.paint);
    box(g, M.trim, [b - .14, b - .071], [y0 + .82, y0 + 1.05], [-.155, -.139]);
    put(g, new SphereGeometry(.036, 10, 7), M.trim, b - .106, y0 + .87, -.11);
    box(g, M.iron, [x - .16, x + .16], [foot - .175, foot - .106], [-.135, -.117]);
    box(g, M.trim, [x - .148, x + .148], [foot - .148, foot - .108], [-.121, -.11]);
    box(g, stone, [a - 0.1, b + 0.1], [F - 0.02, y0], [-REVEAL, 0.06]);
  } else {
    // The upper sash stands in front of the lower one.
    const mid = (y0 + y1) / 2;
    // Three lights above one clear lower sash.
    for (const p of [x - .135, x + .135]) wood([p - .011, p + .011], [mid, y1 - .07], .042);
    for (const p of [a + 0.055, b - 0.095]) { wood([p, p + 0.04], [mid, y1 - 0.07], 0.065); wood([p, p + 0.04], [y0, mid], 0.035); }
    wood([a + .055, b - .055], [mid - .025, mid + .03], .07);
    box(g, sash, [a + .055, b - .055], [y0, y0 + .085], [-REVEAL, .045 - SASH]);
    box(g, M.trim, [x - .036, x + .036], [mid + .03, mid + .053], [-.215, -.162]);
    dressSill(g, open, y0 + .085);
    box(g, stone, [a - 0.12, b + 0.12], [y0 - 0.14, y0], [-REVEAL, 0.09]);
    sillSnow(g, sites, (u, v, h) => [x + (w / 2 + .1) * u, y0 + h, -.02 + v * .123], .106, x * 7);
  }
  const high = y1 - foot, geo = new PlaneGeometry(w, high).translate(w / 2, foot + high / 2 - F, 0), mesh = live(put(g, geo, M.dark, a, F, -GLASS));
  mesh.castShadow = false;
  return { open, mesh };
}

/** A band of moulding round both streets: the front holds the corner. */
function band(front: Group, side: Group, mat: Material, [y0, y1]: Span, out: number, from = -S) {
  box(front, mat, [from, out], [y0, y1], [-0.05, out]);
  box(side, mat, [0.05, S], [y0, y1], [-0.05, out]);
}

/** A pressed-tin cornice. Its lip hangs at HOUSE.h, 0.34 m out from the wall. */
function crown(front: Group, side: Group) {
  band(front, side, tin, [H - 0.62, H], 0.05);
  band(front, side, tin, [H - 0.68, H - 0.6], 0.1);
  band(front, side, tin, [H - 0.14, H - 0.1], 0.09);
  band(front, side, tin, [H, H + 0.06], 0.34);
  band(front, side, tin, [H + 0.06, H + 0.14], 0.39);
  band(front, side, tin, [H + 0.14, H + 0.18], 0.43);
  for (const g of [front, side]) {
    const x0 = g === front ? -S : 0, n = 10, step = (S - 0.24) / n;
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.06 + i * step;
      // A bracket: a block, a scroll and a foot.
      box(g, tin, [x, x + 0.12], [H - 0.3, H], [0, 0.29]);
      box(g, tin, [x + 0.015, x + 0.105], [H - 0.5, H - 0.3], [0, 0.15]);
      put(g, new CylinderGeometry(0.085, 0.085, 0.12, 14), tin, x + 0.06, H - 0.27, 0.205).rotation.z = Math.PI / 2;
      put(g, new CylinderGeometry(0.05, 0.05, 0.1, 12), tin, x + 0.06, H - 0.5, 0.1).rotation.z = Math.PI / 2;
      if (i === n) break;
      // A raised panel between two brackets, and the dentils over it.
      const p = x + 0.2, q = x + step - 0.08;
      box(g, tin, [p, q], [H - 0.52, H - 0.22], [0.04, 0.065]);
      box(g, tin, [p + 0.05, q - 0.05], [H - 0.47, H - 0.27], [0.06, 0.085]);
      for (let k = 0; k < 4; k++) { const d = x + 0.15 + (step - 0.14) * (k + 0.5) / 4; box(g, tin, [d - 0.035, d + 0.035], [H - 0.1, H], [0, 0.14]); }
    }
  }
  icicles(front, -S, 0, H + 0.17, 0.435);
  icicles(side, 0.2, S, H + 0.17, 0.435);
  // Snow on top, round at the corner.
  const y = H + 0.18, high = 0.19, out = 0.42;
  cap(front, [-S, 0], y, [-0.3, out], high);
  cap(side, [0, S], y, [-0.3, out], high);
  put(front, new LatheGeometry([...lip(-0.3, out, high), new Vector2(0, high)], 14, 0, Math.PI / 2), M.snow, 0, y, 0);
}

/** The flat's landing and the stair down to the walk. */
function landing(g: Group) {
  const x0 = -9.45, x1 = STAIR.x, D = STAIR.z + STAIR.half + .025;
  box(g, M.iron, [x0, x1], [F - 0.14, F - 0.02], [0, D]);
  cap(g, [x0 + 0.02, x1 - 0.02], F - 0.02, [0, D - 0.02], 0.1);
  for (const x of [x0 + 0.1, x1 - 0.16]) {
    const span = D - .12, rise = .74, length = Math.hypot(span, rise);
    const s = box(g, M.iron, [x, x + .06], [-.035, .035], [-length / 2, length / 2]);
    s.position.set(x + .03, F - .14 - rise / 2, span / 2);
    s.rotation.x = -Math.atan2(rise, span);
    box(g, M.iron, [x - .026, x + .086], [F - 1, F - .1], [0, .04]);
  }
  for (let x = x0; x < x1; x += 0.115) box(g, M.iron, [x, x + 0.018], [F, F + 0.95], [D - 0.03, D - 0.012]);
  for (let z = 0.06; z < D - 0.05; z += 0.115) box(g, M.iron, [x0, x0 + 0.018], [F, F + 0.95], [z, z + 0.018]);
  box(g, M.iron, [x0, x1], [F + 0.93, F + 0.97], [D - 0.045, D + 0.005]);
  box(g, M.iron, [x0 - 0.01, x0 + 0.035], [F + 0.93, F + 0.97], [0, D]);
  cap(g, [x0, x1], F + 0.97, [D - 0.04, D], 0.035);
  box(g, M.iron, [x0, x0 + .05], [F - .1, F + 1.06], [D - .05, D]);
  box(g, M.iron, [x0, x1], [F + .75, F + .78], [D - .04, D - .01]);
  curvedStair(g);
}

function roadworks(side: Group) {
  for (const { detour, x, z, depth, high, top, lean, tilt } of BOARDS) {
    const stand = new Group(), w = depth / 2, bottom = top - high;
    stand.position.set(-z, .02, x);
    stand.rotation.set(-lean, 0, tilt);
    side.add(stand);
    for (const end of [-1, 1]) {
      const foot = end * (w - .14);
      box(stand, M.steel, [foot - .022, foot + .022], [0, top - .035], [-.05, 0]);
      box(stand, M.iron, [foot - .017, foot + .017], [0, top - .09], [-.092, -.055]);
      box(stand, M.steel, [foot - .038, foot + .038], [bottom - .07, bottom], [-.097, .008]);
      for (const y of [bottom + .05, top - .05]) {
        put(stand, new CylinderGeometry(.014, .014, .009, 6), M.frame, foot, y, .026).rotation.x = Math.PI / 2;
      }
    }
    box(stand, M.steel, [-w, w], [bottom, top], [0, .02]);
    put(stand, new PlaneGeometry(depth, high), roadSign(detour), 0, top - high / 2, .021);
    snowCap(stand, (u, v, h) => [u * (w + .014), top + h, .009 + v * .042], .047, z, true);
  }
}

/** Two services on the side wall, one for each floor. */
function services(g: Group) {
  for (const x of [8.61, 8.99]) {
    put(g, new CylinderGeometry(.024, .024, 3.35, 8), M.steel, x, 1.93, .085);
    for (const y of [.64, 2.32, 3.23]) box(g, tin, [x - .067, x + .067], [y, y + .04], [0, .119]);
    box(g, tin, [x - .161, x + .161], [1.27, 1.82], [0, .156]);
    box(g, M.steel, [x - .147, x + .147], [1.29, 1.786], [.156, .169]);
    for (const [r, z, mat] of [[.113, .178, M.iron], [.098, .21, M.trim], [.083, .24, M.frame]] as const) {
      put(g, new CylinderGeometry(r, r, .035, 16), mat, x, 1.6, z).rotation.x = Math.PI / 2;
    }
    box(g, M.black, [x - .051, x + .051], [1.593, 1.616], [.257, .26]);
    snowCap(g, (u, v, h) => [x + .17 * u, 1.82 + h, .078 + v * .094], .066, x * 9);
  }
  box(g, M.iron, [7.08, 7.92], [.62, 1.24], [0, .04]);
  for (let i = 0; i < 8; i++) {
    const y = .674 + i * .072;
    box(g, tin, [7.101, 7.899], [y, y + .015], [.035, .113]).rotation.x = .56;
  }
  box(g, M.steel, [7.045, 7.955], [1.24, 1.27], [0, .16]);
  snowCap(g, (u, v, h) => [7.5 + .47 * u, 1.27 + h, .085 + .092 * v], .09);
}

/** Builds the corner house round the shop. It gives back the glass of the flat. stairs takes the stair, its landing and the rain pipe. */
export function building(g: Group, front: Group, side: Group, sills: Site[], stairs = front): Pane[] {
  // The ground floor past the shop, on both streets.
  box(g, wall, [-S, -FRONT], [0, F], [-S, 0]);
  box(g, wall, [-FRONT, 0], [0, F], [-S, -FRONT]);
  box(front, stone, [-S, -FRONT - 0.02], [0, 0.5], [-0.02, 0.05]);
  box(side, stone, [FRONT + 0.02, S], [0, 0.5], [-0.02, 0.05]);
  // Upstairs, two brick skins stand round a core.
  box(g, wall, [-S, -REVEAL - 0.02], [F, H], [-S, -REVEAL - 0.02]);
  skin(front, -S, 0, OPENINGS.filter(o => o.wall === 'front'));
  skin(side, REVEAL, S, OPENINGS.filter(o => o.wall === 'side'));
  // The square corner stands out over the cut door: this is its ceiling.
  const under = new Shape([new Vector2(-CUT, 0), new Vector2(0, 0), new Vector2(0, CUT)]);
  put(g, new ExtrudeGeometry(under, { depth: 0.06, bevelEnabled: false }), M.frame, 0, F - 0.05, 0).rotation.x = -Math.PI / 2;
  // A stone course over the shop.
  band(front, side, stone, [F, F + 0.13], 0.06, -7.95);
  band(front, side, stone, [F + 0.13, F + 0.18], 0.1, -7.95);
  cap(front, [-7.95, 0.08], F + 0.18, [0, 0.09], 0.05);
  cap(side, [0, S], F + 0.18, [0, 0.09], 0.05);
  crown(front, side);
  landing(stairs);
  services(side);
  roadworks(side);
  // A rain pipe beside the door.
  box(stairs, tin, [-7.48, -7.28], [H - 0.92, H - 0.68], [0, 0.16]);
  put(stairs, new CylinderGeometry(0.045, 0.045, H - 1.1, 10), tin, -7.38, (H - 0.9) / 2 + 0.1, 0.08);
  for (const y of [1.2, 3.1, 5]) box(stairs, tin, [-7.46, -7.3], [y, y + 0.04], [0, 0.13]);
  // The roof, its chimney and a vent.
  box(g, M.snow, [-S, -0.25], [H, H + 0.26], [-S, -0.25]);
  box(g, wall, [-1.5, -0.7], [H, H + 1.25], [-6.9, -6.1]);
  box(g, stone, [-1.56, -0.64], [H + 1.25, H + 1.34], [-6.96, -6.04]);
  box(g, M.snow, [-1.53, -0.67], [H + 1.34, H + 1.46], [-6.93, -6.07]);
  const { x, y, z, radius } = FLUE;
  put(g, new CylinderGeometry(radius, .2, .34, 20), M.paint, x, y - .17, z);
  put(g, new CylinderGeometry(.18, .18, .06, 20), M.iron, x, y - .03, z);
  put(g, new CylinderGeometry(radius, radius, .01, 20), M.black, x, y, z);
  put(g, new CylinderGeometry(0.06, 0.06, 0.7, 10), M.steel, -5.8, H + 0.55, -3.2);
  return OPENINGS.map(o => fit(o.wall === 'front' ? front : side, o, sills));
}
