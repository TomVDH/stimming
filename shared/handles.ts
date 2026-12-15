// Handles: on-stage selection handles in the Signal Stim look.
// It draws a ring, a turn knob, snap ticks, a size grip and arc sliders.
// It also hit-tests the ring and maps a drag on an arc to a value.
// It draws on a 2D canvas in CSS pixels; the host sets the transform.
// Rules: DESIGN.md, Handles. Bean: stimming-tz6a. Prism is the reference.

/** A selection ring: its centre and radius, in CSS pixels. */
export interface HandleRing { x: number; y: number; R: number }

/** An arc slider on the ring. */
export interface HandleArc {
  /** The angle at the middle of the arc, in radians. */
  mid: number;
  /** Half the arc's length, in radians. */
  span: number;
  /** 1 fills clockwise from the start; -1 fills the other way. */
  dir: 1 | -1;
  /** The value, 0 to 1. */
  v: number;
  /** A short caps word that shows outside the arc. */
  label?: string;
}

export interface HandleOptions {
  /** The toy's ink at an alpha; it fills the arcs. */
  ink: (alpha: number) => string;
  /** Touch sizes: the boxes grow. */
  coarse?: boolean;
}

export interface Handles {
  /** The half size of a box, in CSS pixels. */
  readonly box: number;
  ring(c: CanvasRenderingContext2D, r: HandleRing, A: number): void;
  ticks(c: CanvasRenderingContext2D, r: HandleRing, knob: number, snapped: boolean, T: number, A: number, text?: string): void;
  knob(c: CanvasRenderingContext2D, r: HandleRing, a: number, A: number, hot?: boolean): void;
  grip(c: CanvasRenderingContext2D, x: number, y: number, a: number, A: number): void;
  arc(c: CanvasRenderingContext2D, r: HandleRing, s: HandleArc, A: number): void;
}

const WHITE = '255,255,255';
// The cursor set's dark ink edge.
const EDGE = '7,6,12';
const TAU = Math.PI * 2;
const FONT = '700 10px "Iosevka Term Slab", ui-monospace, monospace';
const rgba = (c: string, a: number) => `rgba(${c},${a})`;

/** Wraps an angle into -PI to PI. */
export const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The point on the ring at angle a, d pixels out. */
export const ringPoint = (r: HandleRing, a: number, d = 0): [number, number] =>
  [r.x + Math.cos(a) * (r.R + d), r.y + Math.sin(a) * (r.R + d)];

/** True when the point is within band pixels of the ring line. */
export const onRing = (r: HandleRing, x: number, y: number, band: number) =>
  Math.abs(Math.hypot(x - r.x, y - r.y) - r.R) < band;

/** The angle of an arc's value point. */
export const arcAngle = (s: HandleArc) => s.mid + s.dir * s.span * (2 * s.v - 1);

/** The index of the arc under the point, or -1. pad widens each arc, in radians. */
export function arcHit(r: HandleRing, arcs: readonly HandleArc[], x: number, y: number, band: number, pad = 0.12) {
  if (!onRing(r, x, y, band)) return -1;
  const a = Math.atan2(y - r.y, x - r.x);
  return arcs.findIndex(s => Math.abs(wrapAngle(a - s.mid)) < s.span + pad);
}

/** The value, 0 to 1, that a pointer at x, y sets on the arc. */
export function arcValue(r: HandleRing, s: Pick<HandleArc, 'mid' | 'span' | 'dir'>, x: number, y: number) {
  const d = Math.max(-s.span, Math.min(s.span, wrapAngle(Math.atan2(y - r.y, x - r.x) - s.mid)));
  return (d * s.dir + s.span) / (2 * s.span);
}

// Strokes the current path over a dark edge two pixels wider.
function edged(c: CanvasRenderingContext2D, w: number, col: string, A: number) {
  c.lineWidth = w + 2;
  c.strokeStyle = rgba(EDGE, 0.7 * A);
  c.stroke();
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
}

// A white square box at x, y, turned to angle a, with a dark edge.
function square(c: CanvasRenderingContext2D, x: number, y: number, a: number, h: number, A: number) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = rgba(EDGE, 0.7 * A);
  c.fillRect(-h - 1, -h - 1, 2 * h + 2, 2 * h + 2);
  c.fillStyle = rgba(WHITE, A);
  c.fillRect(-h, -h, 2 * h, 2 * h);
  c.restore();
}

// Slab caps with a dark edge, centred on 0, 0.
function caps(c: CanvasRenderingContext2D, text: string, A: number) {
  c.font = FONT;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if ('letterSpacing' in c) c.letterSpacing = '0.08em';
  c.lineWidth = 3;
  c.strokeStyle = rgba(EDGE, 0.8 * A);
  c.strokeText(text, 0, 0);
  c.fillStyle = rgba(WHITE, A);
  c.fillText(text, 0, 0);
}

/** Makes the handle drawer for one toy. */
export function createHandles({ ink, coarse = false }: HandleOptions): Handles {
  const H = coarse ? 6.5 : 5;
  return {
    box: H,
    ring(c, r, A) {
      c.save();
      c.beginPath();
      c.arc(r.x, r.y, r.R, 0, TAU);
      edged(c, 1, rgba(WHITE, 0.4 * A), A);
      c.restore();
    },
    // 24 ticks, 15 degrees apart; T fades them while a turn runs.
    ticks(c, r, knob, snapped, T, A, text) {
      if (T <= 0.01) return;
      c.save();
      c.lineCap = 'butt';
      for (let j = 0; j < 24; j++) {
        const a = j * TAU / 24, on = snapped && Math.abs(wrapAngle(knob - a)) < 1e-6;
        const len = on ? 12 : j % 6 ? 4 : 8;
        c.beginPath();
        c.moveTo(...ringPoint(r, a, 5));
        c.lineTo(...ringPoint(r, a, 5 + len));
        edged(c, on ? 2 : 1.5, rgba(WHITE, (on ? 1 : 0.4) * T * A), T * A);
      }
      if (text) {
        c.translate(...ringPoint(r, knob, 30));
        caps(c, text, T * A);
      }
      c.restore();
    },
    // A white box on the ring inside a hairline frame; hot brightens the frame.
    knob(c, r, a, A, hot = false) {
      const [x, y] = ringPoint(r, a), f = H + (hot ? 5 : 4);
      square(c, x, y, a, H, A);
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.rect(-f, -f, 2 * f, 2 * f);
      edged(c, 1, rgba(WHITE, (hot ? 0.9 : 0.5) * A), A);
      c.restore();
    },
    // A white box with an outward chevron on each side, along angle a.
    grip(c, x, y, a, A) {
      square(c, x, y, a, H, A);
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.lineCap = 'square';
      c.lineJoin = 'miter';
      c.beginPath();
      for (const s of [1, -1]) {
        const t = s * (H + 4), u = s * (H + 8);
        c.moveTo(t, -3.5); c.lineTo(u, 0); c.lineTo(t, 3.5);
      }
      edged(c, 1.5, rgba(WHITE, 0.85 * A), A);
      c.restore();
    },
    // A hairline track with end stops, an ink fill and a white box thumb.
    arc(c, r, s, A) {
      const a0 = s.mid - s.dir * s.span, a = arcAngle(s);
      c.save();
      c.lineCap = 'butt';
      c.beginPath();
      c.arc(r.x, r.y, r.R, s.mid - s.span, s.mid + s.span);
      edged(c, 1, rgba(WHITE, 0.3 * A), A);
      for (const e of [s.mid - s.span, s.mid + s.span]) {
        c.beginPath();
        c.moveTo(...ringPoint(r, e, -4));
        c.lineTo(...ringPoint(r, e, 4));
        edged(c, 1.5, rgba(WHITE, 0.6 * A), A);
      }
      if (s.v > 0) {
        c.beginPath();
        c.arc(r.x, r.y, r.R, Math.min(a0, a), Math.max(a0, a));
        edged(c, 4, ink(A), A);
      }
      square(c, ...ringPoint(r, a), a, H, A);
      if (s.label) {
        // The label runs along the ring and never reads upside down.
        let ta = s.mid + Math.PI / 2;
        if (Math.cos(ta) < 0) ta += Math.PI;
        c.translate(...ringPoint(r, s.mid, 16));
        c.rotate(ta);
        caps(c, s.label, 0.7 * A);
      }
      c.restore();
    },
  };
}
