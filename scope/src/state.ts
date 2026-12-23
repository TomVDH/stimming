// Values that more than one module reads or writes.
import { type Chain, type Knot, type Shape, type Tape, type Target, type Trace, type Vec2, type Voice } from './types.ts';
export const game = {
  spinOn: undefined as unknown as boolean,
  theta0: 0,
  thetaT0: undefined as unknown as number,
  mode: 'knot',
  presetIdx: 0,
  pitch: 110,
  phos: 0,
  pen: undefined as unknown as Shape | null,
  knot: { a: 3, b: 2 } as Knot | null,
  pickCell: [3, 2] as Vec2,
  chain: null as Chain | null,
  hooked: null as AudioContext | null,
  voice: null as Voice | null,
  dirty: true,
  tape: null as Tape | null,
  // The tape runs through its own soft low pass before the shared chain; 6 kHz keeps the top register.
  tapeLp: null as BiquadFilterNode | null,
  // A song turns sound on by itself, and turns it back off when it ends if it was off before.
  autoSound: false,
  // The readouts follow the song ten times a second; a change repaints the HUD.
  readT: 0,
  miniWave: undefined as unknown as boolean,
  /* ---------- the beam's signal ---------- */
  // Traces crossfade like the voices; each one knows its own shape.
  traces: [] as Trace[],
  // The HUD repaints every frame while the art or the scopes move, and once at each edge.
  artKey: '',
  acc: [] as Target[],
  blm: [] as Target[],
  ghost: [] as Target[],
  gi: 0,
  ai: 0,
  dpr: 1,
  CX: 0,
  CY: 0,
  DIV: 1,
  K: 1,
  sigma: 1,
  cssC: [0, 0] as Vec2,
  cssDiv: 1,
  hudTop: 18,
  sizeKey: '',
  barTop: 0,
  barBot: 0,
  /* ---------- passes ---------- */
  // Dust and smudges never move, so they bake into a texture.
  glass: null as { tex: WebGLTexture; fb: WebGLFramebuffer } | null,
  drew: false,
  // ph counts laps at the pitch; it wraps at a multiple of every knot cycle.
  ph: 0,
  sn: 0,
  shown: null as Trace | null,
  lastG: -1 as number,
  ctG: 1,
  stG: 0,
  tS: 0,
  last: [0, 0] as Vec2,
  raf: 0,
  lastFrame: 0,
  lastInput: 0,
  stroke: null as Vec2[] | null,
  picking: false,
  sliding: false,
  KG: 9,
  KC: undefined as unknown as number,
  /* ---------- controls ---------- */
  pitchT: 0,
  // The tube stays dark under the intro and switches on as it clears.
  powerT0: Infinity as number,
};
