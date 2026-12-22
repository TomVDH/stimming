// The night's lights: one level for each, the shop's beams and the shadow of its windows.
// The set, the fog and the flakes all read their light from here.
import { CanvasTexture, Color, SRGBColorSpace, Vector3 } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { fxPreset } from '../../shared/fx-presets.js';
import { CUT, FRONT } from './measures.ts';
import { ok } from './color.ts';
import { fitPrint, QUARTIER, type Print, type Slot } from './posters.ts';

type N = any;
const { Fn, If, float, log2, max, mix, select, smoothstep, texture, uniform, vec2, vec3 } = TSL as unknown as Record<string, N>;

/** The bounce light's values: the shared rows `gi`. A missing one takes the module's default. */
export const GIV: Record<string, number> = fxPreset('depanneur', 'gi');
export const SSR: Record<string, number> = { res: .5, reach: 26, amount: .65, quality: .33, nonMetal: 0, denoise: 0, ...fxPreset('depanneur', 'ssr') };

/** Each level is a share of the set's own light. shadow is 0 to 1; soft is in metres. */
export const LEVEL = {
  street: uniform(1), shop: uniform(1), sky: uniform(1), snow: uniform(.4),
  shadow: uniform(.9), soft: uniform(.1), density: uniform(.62), airGlow: uniform(.29),
};
/** Objects on this layer throw a shadow in the shop's beams. */
export const CASTS = 1;
/** The share of the ceiling tubes that burn. */
export const TUBES: { value: number } & N = uniform(1);

/** The colours: the street lamps, and the shop's tubes. */
export const SODIUM = ok(0.82, 0.12, 62), TUBE = ok(0.96, 0.035, 130);
export const rgb = (c: Color, k = 1): N => vec3(c.r * k, c.g * k, c.b * k);

type Span = [number, number];
/** Glass in a wall. x runs along the wall and y up, in metres. */
export interface Pane {
  /** The wall's origin in the world, and its turn about y. */
  at: Span; turn: number;
  x: Span; y: Span;
  /** The opaque parts in front of the light, as spans in x and y. */
  bars: [Span, Span][];
  sheets: Slot[];
  /** The middle of the tubes behind the glass: along, up, and metres inside. */
  from: [number, number, number];
  /** Candela through this glass. */
  k: number;
}

const a = CUT + 0.3, b = FRONT - 0.3, mid = (a + b) / 2, w = CUT * Math.SQRT1_2, post = (x: number): [Span, Span] => [[x - 0.04, x + 0.04], [0.65, 2.75]];
export const FRONT_PANE: Pane = { at: [0, 0], turn: 0, x: [-b, -a], y: [0.7, 2.75], bars: [post(-mid), [[-4, -2.51], [2, 2.64]]],
  sheets: [[-5.82, 1.9, .72, 1, 0], [-4.98, 2.12, .76, .76, 1], [-3.7, 1.49, .79, .81, 2]], from: [-mid, 2.78, 1.5], k: 150 };
export const SIDE_PANE: Pane = { at: [0, 0], turn: Math.PI / 2, x: [a, b], y: [0.7, 2.75], bars: [post(mid)],
  sheets: [[2.96, 2.07, .83, .81, 3], [3.84, 1.72, .6, .69, 4], [5.52, 2.09, .95, .79, 5]], from: [mid, 2.78, 1.7], k: 150 };
/** The door and the pane on each side of it, across the corner. */
export const DOOR_PANE: Pane = {
  at: [-CUT / 2, -CUT / 2], turn: Math.PI / 4, x: [-w, w], y: [0.3, 2.6],
  bars: [...[-0.55, 0.55].map((x): [Span, Span] => [[x - 0.05, x + 0.05], [0.3, 2.6]]), [[-w, -0.55], [0.3, 0.65]], [[0.55, w], [0.3, 0.65]], [[-0.55, 0.55], [1.15, 1.21]]],
  sheets: [[.92, 1.56, .4, .44, 6]], from: [0, 2.7, 2.1], k: 170,
};

// The mask: what the glass lets through, with a dark margin round it.
const PX = 96, MARGIN = 1;
/** Paper in front of a tube lets this much of its light through. */
const PAPER = 0.4;
function paint(p: Pane) {
  const c = document.createElement('canvas'), wide = p.x[1] - p.x[0], high = p.y[1] - p.y[0];
  c.width = Math.round((wide + MARGIN * 2) * PX); c.height = Math.round((high + MARGIN * 2) * PX);
  const g = c.getContext('2d')!, box = (color: string, [x0, x1]: Span, [y0, y1]: Span) => {
    g.fillStyle = color;
    g.fillRect((x0 - p.x[0] + MARGIN) * PX, (p.y[1] - y1 + MARGIN) * PX, (x1 - x0) * PX, (y1 - y0) * PX);
  };
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  const open = uniform(new Color());
  const repaint = (prints: Print[]) => {
    // The soft pool and the sharp shadow both follow the actual paper.
    const mean = new Color(1, 1, 1);
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    box('#fff', p.x, p.y);
    for (const slot of p.sheets) {
      const paper = fitPrint(slot, prints[slot[4]]);
      if (!paper) continue;
      const { x, y, w, h, ink } = paper, tint = new Color(ink).multiplyScalar(PAPER);
      box(`#${tint.getHexString(SRGBColorSpace)}`, [x, x + w], [y, y + h]);
      mean.add(tint.sub(new Color(1, 1, 1)).multiplyScalar(w * h / (wide * high)));
    }
    for (const [x, y] of p.bars) box('#000', x, y);
    open.value.copy(mean);
    map.needsUpdate = true;
  };
  repaint(QUARTIER);
  return { map: texture(map), open, repaint };
}

/** Light that leaves through one pane, as if from one point behind the glass. */
export interface Beam {
  pane: Pane;
  repaint(prints: Print[]): void;
  /** The point behind the glass, and the way out of the wall. */
  from: Vector3; out: Vector3;
  /** What the glass lets through toward p, 0 to 1 per channel. It is 0 behind the wall. fine takes four taps. */
  cast(p: N, fine?: boolean): N;
  /** Blown snow takes a wider sample than a solid surface. */
  air(p: N): N;
}

function beam(pane: Pane): Beam {
  const [ox, oz] = pane.at, c = Math.cos(pane.turn), s = Math.sin(pane.turn), [lx, ly, deep] = pane.from;
  const world = (x: number, y: number, z: number) => new Vector3(ox + x * c + z * s, y, oz - x * s + z * c);
  const { map, open, repaint } = paint(pane);
  const lo = vec2(pane.x[0] - MARGIN, pane.y[0] - MARGIN), size = vec2(pane.x[1] - pane.x[0] + MARGIN * 2, pane.y[1] - pane.y[0] + MARGIN * 2);
  const edge = (v: N, [v0, v1]: Span, r: number) => smoothstep(v0 - r, v0 + r, v).mul(float(1).sub(smoothstep(v1 - r, v1 + r, v)));
  const cast = (fine: boolean, air = false) => Fn(([p]: [N]) => {
    const v = p.sub(vec3(ox, 0, oz)), z = v.x.mul(s).add(v.z.mul(c)).toVar(), sum = vec3(0).toVar();
    If(z.greaterThan(0), () => {
      // The ray from the tubes to p crosses the glass here.
      const t = float(deep).div(z.add(deep)).toVar(), hit = mix(vec2(lx, ly), vec2(v.x.mul(c).sub(v.z.mul(s)), p.y), t).toVar();
      // A wide source blurs the shadow more, the further it falls.
      const spread = float(1).sub(t);
      const wide = (air ? LEVEL.soft.add(.54).mul(spread).add(.22) : LEVEL.soft.mul(spread)).toVar();
      const lod = log2(max(wide.mul(fine ? PX / 2 : PX), 1)).toVar();
      const tap = (x: number, y: number) => map.sample(hit.add(vec2(x, y).mul(wide)).sub(lo).div(size)).level(lod).rgb;
      const crisp = fine ? tap(-0.12, -0.3).add(tap(0.3, -0.12)).add(tap(0.12, 0.3)).add(tap(-0.3, 0.12)).mul(0.25) : tap(0, 0);
      const pool = open.mul(edge(hit.x, pane.x, air ? .88 : .6)).mul(edge(hit.y, pane.y, air ? .74 : .45));
      // Each beam fades in separately where the three windows meet.
      sum.assign(air ? mix(pool, crisp, LEVEL.shadow.mul(.32)).mul(smoothstep(0, .95, z)) : mix(pool, crisp, LEVEL.shadow));
    });
    return sum;
  });
  const both = [cast(false), cast(true)], air = cast(false, true);
  return { pane, repaint, from: world(lx, ly, -deep), out: new Vector3(s, 0, c), cast: (p, fine = false) => both[Number(fine)](p), air: p => air(p) };
}
/** The shop's beams: the front street, the side street, the door. */
export const BEAMS = [FRONT_PANE, SIDE_PANE, DOOR_PANE].map(beam);

/** Metres from p to the nearest wall on the corner, seen from above; below 0 inside the houses. */
export const outside = (p: N): N => max(max(p.x, p.z), p.x.add(p.z).add(CUT).mul(Math.SQRT1_2));
/** 1 inside the shop, 0 outside. */
export const indoors = (p: N): N => select(p.x.lessThan(0).and(p.z.lessThan(0)).and(p.x.add(p.z).lessThan(-CUT)).and(p.y.lessThan(3.2)), float(1), float(0));

/**
 * 1 where a lamp sees p, 0 behind the block on the corner.
 * The houses fill x < 0 and z < 0, and stand taller than the lamps.
 */
export const round = (p: N, { x, z }: { x: number; z: number }): N => {
  const across = p.x.sub(x), same = x > 0 ? p.x.greaterThanEqual(0) : p.x.lessThanEqual(0);
  // Where the ray crosses x = 0: beside the corner, or through the wall.
  return select(same, float(1), smoothstep(-0.5, 0.5, p.x.mul(z).sub(p.z.mul(x)).div(across)));
};
