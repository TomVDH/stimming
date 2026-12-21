import * as THREE from 'three';
import { initPage, sound, audioKit, oklchRgb, css as okCss, onQuality, pixelRatio, stage, pageReady } from '../../shared/stim.js';
stage('libs');
import { intro as playIntro } from '../../shared/intro.js';
import { OUTPUT } from '../../shared/output.js';
// The guard patches the bloom's high pass, so it loads first.
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { bloomPass, type Bloom } from '../../shared/three-post.js';
import { createPhoton2D, PHOTON2D_DEFAULTS, type Photon2D } from '../../shared/photon2d.js';
import { moduleRows, PHOTON_VIEWS } from '../../shared/devrows.js';
import { fxPreset, fxStored } from '../../shared/fx-presets.js';
import { createHandles, onRing as onHandleRing, arcHit as handleArcHit, arcValue, type HandleArc, type HandleRing } from '../../shared/handles.js';
import type { SettingRow } from '../../shared/stim.js';

type Kind = 'source' | 'gem' | 'prism' | 'lens' | 'dlens' | 'drop' | 'mirror' | 'convex' | 'concave' | 'sensor' | 'gram';
type RGB = [number, number, number];
type WeightedBin = [number, number];
type Point = [number, number, number];
interface Salt {
  id: string; label: string; sym: string; col: RGB; lines: number[][];
  ks: WeightedBin[]; ci: number;
}
interface Geometry {
  hw: number; hh: number; v: Float64Array; n: Float64Array; ex: number; ey: number;
  R: number; al: number; ax: number; ay: number; bx: number; by: number; a: number; e: number;
  th: number; cosA: number; cx: number; cy: number; axx: number; axy: number; A: number; Rb: number;
  L: number; s0: number;
}
interface Piece {
  cut: number; spin: number; focus: number; bright: number;
  kind: Kind; w: number; h: number; side: number; a: number; t: number; tc: number; rl: number;
  len: number; th: number; rc: number; u: number; v: number; rot: number; k: number;
  x: number; y: number; r: number; g: Geometry; snap: number | null;
  z: number; z0: number; zp: number; base: boolean; dying: boolean;
  acc: Float32Array; pc: HTMLCanvasElement | true; px: CanvasRenderingContext2D; img: ImageData;
  pipAt: Point; pipStamp: number; big: boolean; slot: number; glass: number;
}
interface Strip {
  c: HTMLCanvasElement; x: CanvasRenderingContext2D; img: ImageData;
  oc: HTMLCanvasElement; ox: CanvasRenderingContext2D; oimg: ImageData; on: boolean;
}
interface Carry { kind: Kind; id: number; x0: number; y0: number; p: Piece | null; seg: Float64Array; }
interface Drag {
  velocity: number; lastTurn: number; travel: number;
  i: number; id: number; turn: boolean; shift: boolean; ox: number; oy: number; raw: number; aPrev: number;
  size: boolean; k0: number; d0: number; lamp?: 'focus' | 'bright';
}
interface Twist {
  i: number; raw: number; aPrev: number; mx: number; my: number; px: number; py: number; d0: number; k0: number;
}
interface ViewTween { t: number; dur: number; from: Point; }
interface Tween { t: number; dur: number; items: [Piece, Point, Point][]; }
interface Pan { id: number; x0: number; y0: number; vx: number; vy: number; on: boolean; }
interface Pinch { d0: number; z0: number; wx: number; wy: number; }
interface Tap { x: number; y: number; }
interface LastTap extends Tap { t: number; }
interface GLState {
  r: THREE.WebGLRenderer; cam: THREE.Camera; beams: THREE.Scene; pass: THREE.Scene;
  t: THREE.WebGLRenderTarget[]; dust: THREE.CanvasTexture | null; type: THREE.TextureDataType;
  ib: THREE.InstancedInterleavedBuffer; segG: THREE.InstancedBufferGeometry;
  segU: {
    uRes: { value: THREE.Vector2 }; uHalf: { value: number }; uMode: { value: number };
    uWs: { value: number }; uPr: { value: number };
  };
  seg: THREE.Mesh; sb: THREE.InterleavedBuffer; shG: THREE.BufferGeometry;
  shU: { uRes: { value: THREE.Vector2 }; uK: { value: number } }; sheet: THREE.Mesh;
  bloom: Bloom; copy: THREE.RawShaderMaterial; comp: THREE.RawShaderMaterial;
  full: THREE.Mesh;
}

// The intro holds until the page, its font and the first frame are in.
playIntro({ ready: pageReady() });
// Tray pictures: one drawing kit, in the line style of Planetarium's (Tom, 2026-12-14).
// A 16-unit box holds two weights: a line and a hair.
const LINE = 0.5, HAIR = 0.3;
const SV = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${LINE}" stroke-linecap="round" stroke-linejoin="round">`;
type Pt = [number, number];
const n2 = (v: number) => +v.toFixed(2);
const poly = (p: Pt[]) => `<path d="M${p.map(([x, y]) => `${n2(x)} ${n2(y)}`).join('L')}z"/>`;
// Points on a circle, angles in degrees, y down.
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt; });
// The shade side of a body: hair lines at 45 degrees, cut to the shape.
const hatch = (p: Pt[], gap = 0.85) => {
  const cs = p.map(([x, y]) => x + y);
  let d = '';
  for (let c = Math.min(...cs) + gap / 2; c < Math.max(...cs); c += gap) {
    const hit: Pt[] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], fa = a[0] + a[1] - c, fb = b[0] + b[1] - c;
      if ((fa < 0) !== (fb < 0)) { const t = fa / (fa - fb); hit.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
    hit.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i + 1 < hit.length; i += 2) d += `M${n2(hit[i][0])} ${n2(hit[i][1])}L${n2(hit[i + 1][0])} ${n2(hit[i + 1][1])}`;
  }
  return `<path d="${d}" stroke-width="${HAIR}"/>`;
};
// A mirror's back: short hair ticks behind the face.
const ticks = (p: Pt[], dx: number, dy: number) => `<path d="${p.map(([x, y]) => `M${n2(x)} ${n2(y)}l${dx} ${dy}`).join('')}" stroke-width="${HAIR}"/>`;
const hair = (d: string, c = '') => `<path d="${d}" stroke-width="${HAIR}"${c ? ` stroke="${c}"` : ''}/>`;
const block = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="currentColor" stroke="none"/>`;
// The bodies, each with its right half in shade.
const TRI: Pt[] = [[8, 2.6], [13.8, 12.8], [2.2, 12.8]];
const LENS_R = arc(0.92, 8, 9.28, -40.3, 40.3), LENS_L = arc(15.08, 8, 9.28, 139.7, 220.3);
const DISC_R = arc(8, 8, 5.4, -90, 90);
const DL_R = arc(21.65, 8, 12.05, 209.86, 150.14), DL_L = arc(-5.65, 8, 12.05, 29.86, -29.86);
const CVX = arc(20, 8, 10, 216.87, 143.13, 6), CCV = arc(-1, 8, 10, -36.87, 36.87, 6);
const FLAT: Pt[] = Array.from({ length: 6 }, (_, i) => [11.4 - i * 1.36, 2.8 + i * 2.08] as Pt);
// Each pick in the Piece tray adds one piece.
const jewelIcon = '<path d="M1 6l3-3h8l3 3-7 8zM1 6h14M4 3l1.6 3L8 14l2.4-8L12 3M5.6 6L8 3l2.4 3"/>';
const KINDS: { value: Kind; label: string; icon: string }[] = [
  { value: 'prism', label: 'Prism', icon: poly(TRI) + hatch([TRI[0], TRI[1], [8, 12.8]]) },
  { value: 'gem', label: 'Gem', icon: jewelIcon },
  { value: 'source', label: 'Lamp', icon: '<rect x="1" y="5.5" width="7" height="5" rx="1"/><path d="M6 5.5v5M9 6l6-3M9 8h6M9 10l6 3"/>' },
  { value: 'lens', label: 'Convex lens', icon: poly([...LENS_R, ...LENS_L]) + hatch(LENS_R) },
  { value: 'drop', label: 'Water drop', icon: '<circle cx="8" cy="8" r="5.4"/>' + hatch(DISC_R) },
  { value: 'dlens', label: 'Concave lens', icon: poly([...DL_R, ...DL_L]) + hatch([[8, 2], ...DL_R, [8, 14]]) },
  { value: 'mirror', label: 'Mirror', icon: `<path d="M11.4 2.8L4.6 13.2" stroke-width="${LINE * 1.6}"/>` + ticks(FLAT, 1.3, 0.2) },
  { value: 'convex', label: 'Convex mirror', icon: hair('M1.5 8h8.5') + `<path d="M${CVX.map(p => p.map(n2).join(' ')).join('L')}" stroke-width="${LINE * 1.6}"/>` + ticks(CVX, 1.2, 0.7) },
  { value: 'concave', label: 'Concave mirror', icon: hair('M1.5 8h7.5') + `<path d="M${CCV.map(p => p.map(n2).join(' ')).join('L')}" stroke-width="${LINE * 1.6}"/>` + ticks(CCV, 1.2, 0.7) },
  { value: 'sensor', label: 'Sensor pad', icon: '<rect x="1.5" y="10.6" width="8" height="2.8"/>' + hatch([[1.5, 10.6], [9.5, 10.6], [9.5, 13.4], [1.5, 13.4]], 0.7) + '<circle cx="11.6" cy="5.4" r="3.2"/>' + hair('M11.6 5.4l1.7-1.7M11.6 1.6v0.7M15.4 5.4h-0.7M7.8 5.4h0.7') },
  { value: 'gram', label: 'Spectrogram', icon: '<rect x="1.5" y="2" width="13" height="7"/>' + hair('M4.5 3.4v4.2M7.2 3.4v4.2M8.1 3.4v4.2M12 3.4v4.2M3 11h10') + block(1.5, 12.6, 13, 1.1) },
];
// The lamp shines white light, one laser line or one element's lines.
// A number is one wavelength bin; -1 is the full spectrum.
// Line data: [nm, strength, band width in nm].
const SALTS = [
  { id: 'li', label: 'Lithium', sym: 'Li', col: [0.56, 0.21, 24], lines: [[670.8, 1], [610.4, 0.25], [460.3, 0.08]] },
  { id: 'na', label: 'Sodium', sym: 'Na', col: [0.82, 0.17, 80], lines: [[589.0, 1], [589.6, 0.5]] },
  { id: 'k', label: 'Potassium', sym: 'K', col: [0.68, 0.12, 310], lines: [[766.5, 0.8], [769.9, 0.5], [404.4, 0.35], [404.7, 0.2]] },
  { id: 'cu', label: 'Copper', sym: 'Cu', col: [0.74, 0.15, 170],
    lines: [[510.5, 0.5], [515.3, 0.6], [521.8, 0.7], [428, 0.35, 6], [435, 0.4, 6], [443, 0.35, 6], [452, 0.3, 6], [488, 0.3, 5], [498, 0.35, 5], [535, 0.4, 14]] },
  { id: 'sr', label: 'Strontium', sym: 'Sr', col: [0.6, 0.21, 28],
    lines: [[460.7, 0.3], [606, 0.6, 8], [646, 0.7, 6], [659, 0.8, 5], [668, 0.9, 6], [682, 0.6, 6], [636, 0.4, 5], [674, 0.5, 4]] },
  { id: 'ca', label: 'Calcium', sym: 'Ca', col: [0.66, 0.17, 45], lines: [[422.7, 0.5], [554, 0.6, 8], [602, 0.5, 6], [622, 1, 7], [646, 0.35, 6]] },
  { id: 'ba', label: 'Barium', sym: 'Ba', col: [0.86, 0.13, 125],
    lines: [[553.5, 1], [455.4, 0.2], [493.4, 0.2], [487, 0.3, 5], [513, 0.5, 6], [524, 0.55, 6], [534, 0.45, 6]] },
] as Salt[];
// Tray icons for the light: a beam, a laser line, or a flame symbol.
const RAY = ['oklch(0.66 0.22 28)', 'oklch(0.86 0.17 95)', 'oklch(0.78 0.2 145)', 'oklch(0.66 0.16 250)', 'oklch(0.58 0.22 300)'];
// A small prism with its shade side, for the pictures that hold one.
const SMALL: Pt[] = [[7.6, 3.2], [11.4, 10.8], [3.8, 10.8]];
const small = poly(SMALL) + hatch([SMALL[0], SMALL[1], [7.6, 10.8]], 0.75);
const rayFan = (x: number, y: number, w: number, len = 5.6) => RAY.map((c, i) => hair(`M${x} ${y}l${len} ${(((i - 2) / 2) * w).toFixed(2)}`, c)).join('');
const beamIcon = (c: string) => `${SV}${block(1.2, 6.2, 4.2, 3.6)}<path d="M5.4 7.2h1v1.6h-1"/><path d="M6.8 8h8" stroke="${c}" stroke-width="${LINE * 1.3}"/>${hair('M8.2 6.9h4.6M8.2 9.1h4.6', c)}</svg>`;
const whiteIcon = `${SV}${hair('M0.8 9.2l5.4-1.4')}${small}${rayFan(9.6, 7.4, 2.4)}</svg>`;
const flameIcon = (sym: string, c: string) => `${SV}<circle cx="8" cy="8" r="6.2" stroke="${c}"/><circle cx="8" cy="8" r="5.1" stroke="${c}" stroke-width="${HAIR}" stroke-dasharray="0.5 1"/><text x="8" y="10" text-anchor="middle" font-size="5.6" font-weight="600" fill="${c}" stroke="none">${sym}</text></svg>`;
const LIGHTS = [
  { value: '-1', label: 'White light', dot: 'oklch(0.97 0.01 90)', group: 'White', preview: whiteIcon },
  { value: '20', label: 'Red laser', dot: 'oklch(0.64 0.24 28)', group: 'Lasers', preview: beamIcon('oklch(0.64 0.24 28)') },
  { value: '10', label: 'Green laser', dot: 'oklch(0.82 0.24 142)', group: 'Lasers', preview: beamIcon('oklch(0.82 0.24 142)') },
  { value: '1', label: 'Violet laser', dot: 'oklch(0.58 0.24 300)', group: 'Lasers', preview: beamIcon('oklch(0.58 0.24 300)') },
  ...SALTS.map(e => ({ value: e.id, label: `${e.label} lamp`, dot: okCss(e.col), group: 'Flame lamps', preview: flameIcon(e.sym, okCss(e.col)) })),
];
// Each view shows the same table another way.
const LOOKS = [
  { value: 'lit', label: 'Lit', about: 'The glass and the light in their natural colours.',
    preview: whiteIcon },
  { value: 'waves', label: 'Waves', about: 'Hold still as the picture builds, one colour at a time. Overlapping waves leave bright and dark bands.',
    preview: `${SV}<path d="M1 5c1.2-2 2.3-2 3.5 0s2.3 2 3.5 0 2.3-2 3.5 0 2.3 2 3.5 0"/><path d="M1 10c1.2-2 2.3-2 3.5 0s2.3 2 3.5 0 2.3-2 3.5 0 2.3 2 3.5 0" stroke-width="${HAIR}"/></svg>` },
  { value: 'paths', label: 'Ray paths', about: 'Tap a coloured ray to follow its wavelength through the glass. Tap empty space to show all rays.',
    preview: `${SV}<path d="M1 8h5l4-2 5-4M6 8h4l5 1M6 8l4 2 5 4"/><circle cx="6" cy="8" r=".85" fill="currentColor"/></svg>` },
  { value: 'false', label: 'False colour', about: 'Each colour of the rainbow gets its own shade on a smooth scale, so neighbouring colours are easy to tell apart.',
    preview: `${SV}<path d="M2 12.5L8 3.5l6 9z"/>${['oklch(0.4 0.16 290)', 'oklch(0.58 0.14 230)', 'oklch(0.72 0.15 165)', 'oklch(0.85 0.16 110)', 'oklch(0.94 0.12 95)'].map((c, i) => `<path d="M${3 + i * 2.5} 14.5h2" stroke="${c}" stroke-width="1.2" stroke-linecap="butt"/>`).join('')}</svg>` },
  { value: 'index', label: 'Refractive index', about: 'Each piece of glass is tinted by how strongly it bends light, and its value is written on it.',
    preview: `${SV}${[[1.5, 'oklch(0.45 0.1 250)'], [6, 'oklch(0.62 0.13 200)'], [10.5, 'oklch(0.8 0.15 140)']].map(([x, c], i) => `<path d="M${(x as number) + 2} ${4 + i}l2.2 ${10 - i}h-4.4z" fill="${c}" fill-opacity="0.35" stroke="${c}"/>`).join('')}</svg>` },
  { value: 'pol', label: 'Polarisation', about: 'Light that bounces off glass turns cyan, and light that passes through turns faintly pink. At one exact angle the bounced light is entirely cyan.',
    preview: `${SV}<path d="M1 4l6 4" stroke="white"/><path d="M7 8l8-5" stroke="oklch(0.82 0.14 200)"/><path d="M7 8l8 4" stroke="oklch(0.7 0.2 340)"/><path d="M1 12h14" stroke-width="${HAIR}"/></svg>` },
  { value: 'heat', label: 'Intensity', about: 'Each beam is coloured by how much light it carries, from dark red for faint beams to white for the brightest.',
    preview: `${SV}${['oklch(0.3 0.12 20)', 'oklch(0.5 0.2 30)', 'oklch(0.72 0.18 55)', 'oklch(0.9 0.14 95)', 'oklch(0.98 0.03 100)'].map((c, i) => `<path d="M${1.5 + i * 2.8} ${13 - i * 2.2}v${1 + i * 2.2}" stroke="${c}" stroke-width="1.3" stroke-linecap="butt"/>`).join('')}</svg>` },
  { value: 'rays', label: 'Wireframe', about: 'Every piece is drawn as a simple outline.',
    preview: `${SV}<path d="M8 2.2l6.2 11H1.8z" stroke-dasharray="0.9 0.7"/><path d="M1 8h4.6l5 2.4M5.6 8l5 3.6" stroke-width="${HAIR}"/>${[3, 8, 13].map(x => `<circle cx="${x}" cy="15" r="0.5" fill="currentColor" stroke="none"/>`).join('')}</svg>` },
];
// The view keeps its own key; the old wire toggle seeds it once.
const LOOK_KEY = 'stimming.prism.view';
const readLook = () => {
  try {
    const v = localStorage.getItem(LOOK_KEY);
    if (v && LOOKS.some(x => x.value === v)) return v;
    return localStorage.getItem('stimming.prism.wire') === '1' ? 'rays' : 'lit';
  } catch { return 'lit'; }
};
let look = readLook();
let beforeWaves = 'lit';
let pathBin = -1;
// The bar icon: Star Chart's filter in its mount.
// The bar icon for Piece: a prism (Tom, 2026-12-14).
const PIECE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.6l8 13.8H4z"/><path d="M12 4.6v13.8"/></svg>';
const FILTER = '<svg class="sl-turn" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M8.6 10.2a4 4 0 0 1 2.6-2.4"/></svg>';
const lookLabel = () => `View: ${LOOKS.find(v => v.value === look)!.label}`;
interface LookTray { toggle(): void; sync(): void; }
const lookTray = () => { try { return ui.action('view')?.tray as LookTray | null ?? null; } catch { return null; } };
function setLook(v: string) {
  pathBin = -1;
  if (look !== 'waves') beforeWaves = look;
  look = v;
  wire = v === 'rays';
  geomDirty = true;
  try { localStorage.setItem(LOOK_KEY, v); } catch { /* storage is optional */ }
  const act = ui.action('view');
  if (act) act.label = lookLabel();
  lookTray()?.sync();
  wake();
}
// Sellmeier terms per glass: [B, C] pairs, wavelength in micrometres.
const GLASSES = [
  { value: 'water', label: 'Water', about: 'Bends light the least and spreads the colours only a little.', t: [[0.5684027565, 0.005101829712], [0.1726177391, 0.01821153936], [0.02086189578, 0.02620722293], [0.1130748688, 10.69792721]] },
  { value: 'crown', label: 'Crown', about: 'Ordinary window and lens glass, with a moderate bend and a narrow rainbow.', t: [[1.03961212, 0.00600069867], [0.231792344, 0.0200179144], [1.01046945, 103.560653]] },
  { value: 'flint', label: 'Flint', about: 'Glass with lead in it, which bends light more and spreads the colours wider than crown glass.', t: [[1.34533359, 0.00997743871], [0.209073176, 0.0470450767], [0.937357162, 111.886764]] },
  { value: 'dense', label: 'Dense flint', about: 'Heavy lead glass that spreads the colours wider than any other glass here.', t: [[1.73759695, 0.013188707], [0.313747346, 0.0623068142], [1.89878101, 155.23629]] },
  { value: 'diamond', label: 'Diamond', about: 'Bends light more than any glass, so light often bounces around inside before it gets out.', t: [[0.3306, 0.030625], [4.3356, 0.011236]] },
];
// A tray icon: the glass shape and a fan as wide as its dispersion.
const GT: Pt[] = [[6, 3], [10.2, 11.5], [1.8, 11.5]];
const gtri = poly(GT) + hatch([GT[0], GT[1], [6, 11.5]], 0.75);
const DROP: Pt[] = [[6, 2.5], [7.6, 4.8], [8.9, 7], [9.6, 9.3], [9.3, 11], [8.2, 12.4], [6, 12.9]];
const GLASS_ICON: Record<string, string> = {
  crown: gtri + rayFan(9, 8.4, 0.8, 5.5),
  flint: gtri + rayFan(9, 8.4, 1.6, 5.5),
  dense: gtri + rayFan(9, 8.4, 2.6, 5.5),
  water: `<path d="M6 2.5c2.6 3.4 3.6 5.2 3.6 6.8a3.6 3.6 0 0 1-7.2 0c0-1.6 1-3.4 3.6-6.8z"/>${hatch(DROP, 0.75)}${rayFan(9.6, 9, 1, 5.5)}`,
  diamond: `<path d="M3 5.5l1.8-2.5h5.4L12 5.5 7.5 13z"/>${hair('M3 5.5h9M5.6 5.5l1.9 7.5 1.9-7.5M4.8 3l0.8 2.5 1.9-2.5 1.9 2.5 0.8-2.5')}`,
};
const glassIcon = (v: string) => `${SV}${GLASS_ICON[v]}</svg>`;
// Glasses run by refractive index; crown is the default.
const CROWN = 1;
const sellmeier = (t: number[][], l: number) => Math.sqrt(1 + t.reduce((a, [B, C]) => a + (B * l * l) / (l * l - C), 0));
const EXPERIMENTS = [
  { value: 'split', label: 'Split', about: 'One prism splits white light into a band of colours.',
    preview: `${SV}<path d="M7 4l4 7H3z"/><path d="M1 9l4.5-1.5M8.5 8l6 2M8.5 8l6 4"/></svg>` },
  { value: 'recombine', label: 'Recombine', about: 'A second prism, turned the other way, bends the colours back together into white light.',
    preview: `${SV}<path d="M4.5 3l3 5.5h-6zM11.5 13.5l-3-5.5h6z"/><path d="M1 7l2-.5M13 9.5l2.5-.5"/></svg>` },
  { value: 'tir', label: 'Reflect inside', about: 'The light meets the back of the prism too steeply to leave, so all of it reflects inside the glass.',
    preview: `${SV}<path d="M8 2.5l6 10.5H2z"/><path d="M1 6.5l6 2 2.5 4.5"/></svg>` },
  { value: 'rainbow', label: 'Rainbow', about: 'Light enters a drop of water, reflects once off its back and leaves split into colours, as it does in a rainbow.',
    preview: `${SV}<circle cx="9" cy="8" r="5"/><path d="M1 4.5l7.5-.3 5 4.5-7.5 4"/></svg>` },
  { value: 'screen', label: 'Spectrum', about: 'A screen catches the band of colours and shows which colours the lamp gives off.',
    preview: `${SV}<path d="M5 4l3 5.5H2z"/><path d="M7 7l6 2M7 7l6 4"/><path d="M14 6.5v6.5"/></svg>` },
  { value: 'jewels', label: 'Jewelry Box', about: 'Three lamps shine through cut gems. Flick a ring to spin the colours, then tap the gem to stop.',
    preview: `${SV}${jewelIcon}</svg>` },
];
// A click already toggles a ribbon tray; only a key press should.
let byKey = false;
addEventListener('keydown', () => { byKey = true; setTimeout(() => { byKey = false; }); }, true);
const isGlass = (p: Piece | undefined) => !!p && (p.kind === 'gem' || p.kind === 'prism' || p.kind === 'lens' || p.kind === 'dlens' || p.kind === 'drop');
// The picked glass piece shows its own glass; otherwise the last pick.
const glassOf = () => (isGlass(pieces[sel]) ? pieces[sel].glass : glassPick);
const glassLabel = () => `${FILTER}<span>${GLASSES[glassOf()].label}</span>`;
const glassTray = () => { try { return ui.action('glass')?.tray as LookTray | null ?? null; } catch { return null; } };
function setGlass(v: string) {
  const i = Math.max(0, GLASSES.findIndex(g => g.value === v));
  if (isGlass(pieces[sel])) pieces[sel].glass = i;
  else { glassPick = i; for (const p of pieces) if (isGlass(p)) p.glass = i; }
  syncGlass();
  geomDirty = true;
  wake();
}
function syncGlass() {
  const act = ui.action('glass');
  if (act) act.label = glassLabel();
}
// Photon2D values: the module's default, then the preset, then Dev.
const phoVals: Record<string, number> = { ...PHOTON2D_DEFAULTS, ...fxPreset('prism', 'photon2d'), ...fxStored('prism', 'photon2d', Object.keys(PHOTON2D_DEFAULTS)) };
// The Waves view's own choices; Dev keeps the solver's tuning.
// The FX lab has time-dependent views. Prism shows only the steady result.
const WAVE_KEYS = ['pol', 'view', 'live', 'show', 'pulse', 'pulseLen'];
const DEFAULT_SHARP = 0.7, DEFAULT_WIDTH = 2.25;
const phoSet = { width: DEFAULT_WIDTH, sharp: DEFAULT_SHARP };
let sharpT = 0;
// Saved rows come back on load without their handlers, so read them here.
try {
  const got = (k: string) => localStorage.getItem(`stimming.prism.${k}`);
  const num = (k: string, d: number) => { const v = Number(got(k)); return got(k) != null && Number.isFinite(v) ? v : d; };
  phoSet.width = num('wavewidth', DEFAULT_WIDTH);
  phoSet.sharp = Math.min(1, Math.max(0, num('wavesharp', DEFAULT_SHARP)));
  if (got('wavepol') === '0' || got('wavepol') === '1') phoVals.pol = Number(got('wavepol'));
} catch { /* storage is optional */ }
const waveRows: SettingRow[] = [
  { id: 'wavepol', group: 'Waves', label: 'Polarisation', type: 'choice', persist: true, value: String(phoVals.pol),
    hint: 'The direction the light vibrates in. Flat light hardly reflects at one exact angle.',
    options: [{ value: '0', label: 'Upright' }, { value: '1', label: 'Flat' }], onPick: x => { phoVals.pol = +x; phoTune(); } },
  { id: 'wavewidth', group: 'Waves', label: 'Beam width', type: 'slider', persist: true, min: 0.5, max: 4, step: 0.05, value: DEFAULT_WIDTH,
    hint: 'A narrow beam spreads out more as it travels.', onInput: x => { phoSet.width = x; phoTune(); } },
];
// Sharpness trades build time for a finer picture, so it sits under Performance.
const wavePerf: SettingRow[] = [
  // A finer grid fits more wavelengths across the table.
  // The grid is built again only once the slider rests.
  { id: 'wavesharp', label: 'Beam sharpness', type: 'slider', persist: true, min: 0, max: 1, step: 0.05, value: DEFAULT_SHARP,
    hint: 'A sharper beam spreads less, but the picture takes longer to build.',
    onInput: x => { clearTimeout(sharpT); sharpT = window.setTimeout(() => { phoSet.sharp = x; phoTune(); }, 250); } },
];
const ui = initPage({ id: 'prism', bar: {
  settings: waveRows,
  performance: wavePerf,
  dev: [
    { id: 'photon2d.view', group: 'Photon2D', label: 'Picture', type: 'choice', persist: true, value: String(phoVals.view),
      options: PHOTON_VIEWS.map((label, i) => ({ label, value: String(i) })),
      onPick: v => { phoVals.view = Number(v); phoDisplay(); } },
    ...moduleRows('photon2d', phoVals, (key: string) => key === 'exposure' ? phoDisplay() : phoTune(),
      { only: Object.keys(PHOTON2D_DEFAULTS).filter(k => !WAVE_KEYS.includes(k)) }) as SettingRow[],
  ],
  choice: { label: 'Light', display: 'stepper', ribbon: true, value: '-1', options: LIGHTS, onPick: v => setLight(v) },
  actions: [
    // A tile drops the piece into the light; a drag up places it.
    { verb: 'add', noun: 'Piece', label: `${PIECE}<span>Piece</span>`, key: 'A', onPress: () => { if (byKey) palette.toggle(); }, tray: {
      ribbon: true, title: 'Pieces', closeKey: 'A', get: () => '',
      options: KINDS.map(k => ({ value: k.value, label: k.label, preview: `${SV}${k.icon}</svg>` })),
      onPick: v => { addPiece(v as Kind); panel.focus({ preventScroll: true }); } } },
    // The Glass tray sets the picked piece, or every glass piece.
    { verb: 'glass', label: `${FILTER}<span>${GLASSES[CROWN].label}</span>`, key: 'G', onPress: () => { if (byKey) glassTray()?.toggle(); }, tray: {
      ribbon: true, title: 'Glass', options: GLASSES.map(({ value, label, about }) => ({ value, label, about, preview: glassIcon(value) })), closeKey: 'G',
      get: () => GLASSES[glassOf()].value, onPick: v => { setGlass(v); panel.focus({ preventScroll: true }); } } },
    // The View tray picks how the table draws (Tom, 2026-12-13).
    { verb: 'view', label: lookLabel(), tray: {
      ribbon: true, title: 'View', options: LOOKS, get: () => look, onPick: v => { setLook(v); panel.focus({ preventScroll: true }); } } },
    // An experiment rebuilds the table from the opening layout.
    { verb: 'experiment', noun: 'Experiment', key: 'X', onPress: () => { if (byKey) (ui.action('experiment')?.tray as LookTray | null)?.toggle(); }, tray: {
      ribbon: true, title: 'Experiments', options: EXPERIMENTS, closeKey: 'X', get: () => '', onPick: v => { loadExperiment(v); panel.focus({ preventScroll: true }); } } },
    // Reset puts the table back as it opened (Tom, 2026-12-13).
    { verb: 'reset', key: 'R', onPress: () => reset() },
  ],
  reset: () => reset(),
  quality: true,
  keys: [['drag', 'move a piece'], ['drag ring', 'turn a piece'], ['scroll', 'size, zoom'], ['delete', 'remove the piece']],
  // How to play names pointer and touch input only, by what it acts on (Tom, 2026-12-14).
  // The bar's own buttons and their keys explain themselves, so they stay out.
  help: [['drag', 'Move', 'Piece'], ['drag ring', 'Turn, by its ring', 'Piece'], ['flick ring', 'Spin, then tap to stop', 'Piece'], ['scroll', 'Size', 'Piece'], ['drag', 'Remove: drag it off the table', 'Piece'],
    ['drag', 'Move', 'View'], ['scroll', 'Zoom', 'View'], ['double-click', 'Reset', 'View']],
} });
const panel = document.getElementById('stage')!, canvas = panel.querySelector('canvas')!;
// The Pieces tray is the bar's ribbon; the palette only reaches it.
const palette = {
  toggle: () => (ui.action('add')?.tray as LookTray | null | undefined)?.toggle(),
  close: () => ui.action('add')?.tray?.open?.(false),
};
// Piece leads the bar, then Glass, then Light (Tom, 2026-12-14).
// The bar mounts late, so one observer waits for the button.
{
  const lead = () => {
    const b = [...document.querySelectorAll<HTMLElement>('.sg-bar .sg-act')].find(e => e.textContent?.trim() === 'Piece');
    // Glass stands second: its button holds the filter icon.
    if (b) { b.parentElement!.prepend(b); const g = b.parentElement!.querySelector<HTMLElement>('.sg-act:has(.sl-turn)'); if (g) b.after(g); }
    return !!b;
  };
  if (!lead()) {
    const seek = new MutationObserver(() => { if (lead()) seek.disconnect(); });
    seek.observe(document.body, { childList: true, subtree: true });
  }
}
// A laser is one wavelength bin, so it never splits.
let lightBin = -1, wire = look === 'rays';
const dropB = panel.querySelector<HTMLButtonElement>('.drop')!;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; phoTune(); });
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Seeded random keeps the dust the same across resizes.
const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash2 = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(ix, iy), hash2(ix + 1, iy), sx), lerp(hash2(ix, iy + 1), hash2(ix + 1, iy + 1), sx), sy);
}
function fbm(x: number, y: number, o: number) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < o; i++) { v += a * vnoise(x * f + i * 17.3, y * f - i * 9.1); f *= 2.03; a *= 0.5; }
  return v / (1 - 0.5 ** o);
}

/* ---------- colour: OKLCH in, sRGB out ---------- */
// The shared helpers fit each colour into sRGB.
const enc = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * clamp(v) ** (1 / 2.4) - 0.055);
const rgb = (L: number, C: number, h: number): number[] => oklchRgb(L, C, h).map(v => Math.round(v * 255));
const css = (L: number, C: number, h: number, a = 1) => okCss([L, C, h], a);

/* ---------- light: 24 wavelengths, Sellmeier glass ---------- */
const NK = 24, L0 = 0.405, L1 = 0.69;
// Element lines follow the 24 bins and white in every table.
// A band is three lines across its width.
const XL: number[] = [];
for (const e of SALTS) {
  e.ks = [];
  const add = (nm: number, w: number) => { e.ks.push([NK + 1 + XL.length, 0.3 + 0.7 * w]); XL.push(nm / 1000); };
  for (const [nm, w, bw] of [...e.lines].sort((a, b) => a[0] - b[0])) {
    if (bw) for (const d of [-1, 0, 1]) add(nm + (d * bw) / 3, w * 0.7); else add(nm, w);
  }
  e.ks.sort((a, b) => XL[a[0] - NK - 1] - XL[b[0] - NK - 1]);
}
const NT = NK + 1 + XL.length;
const LAM = Float64Array.from({ length: NT }, (_, k) => (k < NK ? L0 + ((L1 - L0) * k) / (NK - 1) : k === NK ? 0.55 : XL[k - NK - 1]));
// Real dispersion is too narrow to see on a desk.
// One factor widens every glass alike, so crown fans as it did before.
const DX = 0.112 / (sellmeier(GLASSES[CROWN].t, L0) - sellmeier(GLASSES[CROWN].t, L1));
const NWG = GLASSES.map(g => sellmeier(g.t, 0.55));
const physicalIndex = GLASSES.map(g => LAM.map(l => sellmeier(g.t, l)));
const NIG = physicalIndex.map((ns, i) => ns.map(n => NWG[i] + DX * (n - NWG[i])));
const NW = NWG[CROWN];
// COL holds one sRGB colour per wavelength.
// The last entry is white.
// LINC holds linear light per wavelength.
// Each LINC channel sums to one.
const COL: number[][] = [], CORE: number[][] = [], LINC: number[][] = [], COLL: number[][] = [], CORL: number[][] = [];
{
  const g = (x: number, m: number, s1: number, s2: number) => { const t = (x - m) / (x < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
  const raw: number[][] = [], sum = [0, 0, 0];
  for (const l of LAM.subarray(0, NK)) {
    const n = l * 1000;
    const X = 1.056 * g(n, 599.8, 37.9, 31) + 0.362 * g(n, 442, 16, 26.7) - 0.065 * g(n, 501.1, 20.4, 26.2);
    const Y = 0.821 * g(n, 568.8, 46.9, 40.5) + 0.286 * g(n, 530.9, 16.3, 31.1);
    const Z = 1.217 * g(n, 437, 11.8, 36) + 0.681 * g(n, 459, 26, 13.8);
    const c = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map(v => Math.max(0, v));
    raw.push(c);
    c.forEach((v, i) => (sum[i] += v));
  }
  // Equal channel sums make the spectrum recombine to white.
  const m = Math.max(...sum);
  let top = 0;
  for (const c of raw) for (let i = 0; i < 3; i++) top = Math.max(top, (c[i] *= m / sum[i]));
  for (const c of raw) {
    LINC.push(c.map(v => v / m));
    const e = c.map(v => enc((v / top) ** 0.8));
    const hi = Math.max(...e), lift = 0.55 + 0.45 * hi;
    COL.push(e.map(v => Math.round((v / hi) * lift * 255)));
  }
  COL.push([255, 255, 255]);
  LINC.push([1, 1, 1]);
  // A line keeps its hue; the far ends hold red and violet.
  const sm = (x: number) => x * x * (3 - 2 * x), RED = [1, 0, 0], VIO = [0.55, 0, 1];
  for (const l of XL) {
    const n = l * 1000;
    const X = 1.056 * g(n, 599.8, 37.9, 31) + 0.362 * g(n, 442, 16, 26.7) - 0.065 * g(n, 501.1, 20.4, 26.2);
    const Y = 0.821 * g(n, 568.8, 46.9, 40.5) + 0.286 * g(n, 530.9, 16.3, 31.1);
    const Z = 1.217 * g(n, 437, 11.8, 36) + 0.681 * g(n, 459, 26, 13.8);
    const c = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map(v => Math.max(0, v));
    const pk = Math.max(...c, 1e-5), r = sm(clamp((n - 690) / 30)), v = sm(clamp((415 - n) / 20));
    const lin = c.map((x, i) => lerp(lerp(x / pk, RED[i], r), VIO[i], v));
    LINC.push(lin.map(x => x * 0.22));
    COL.push(lin.map(x => Math.round(enc(x) * 255)));
  }
  // Each element lamp has one beam colour, its flame colour.
  for (const e of SALTS) { e.ci = COL.length; COL.push(rgb(...e.col)); LINC.push(oklchRgb(...e.col).map(x => x ** 2.2)); }
  for (const c of COL) CORE.push(c.map(v => Math.round(lerp(v, 255, 0.4))));
  // The GPU sums light in linear values and encodes once at the end.
  for (const c of COL) COLL.push(c.map(v => (v / 255) ** 2.2));
  for (const c of CORE) CORL.push(c.map(v => (v / 255) ** 2.2));
}
const WHITE = NK;
// The lamp's unsplit beam: its colour, and the lines it splits into.
const WSPLIT: WeightedBin[] = Array.from({ length: NK }, (_, k) => [k, 1]);
let WCI = WHITE, WLIN = LINC[WHITE], SPLIT = WSPLIT, elem: Salt | null = null;
function setLight(v: string) {
  pathBin = -1;
  elem = SALTS.find(e => e.id === v) || null;
  lightBin = elem ? -1 : +v;
  WCI = elem ? elem.ci : WHITE;
  WLIN = LINC[WCI];
  SPLIT = elem ? elem.ks : WSPLIT;
  geomDirty = true;
  wake();
}

/* ---------- the pieces ---------- */
// Sizes are fractions of S, the short side of the table.
const SPEC = {
  source: { w: 0.11, h: 0.05 },
  gem: { a: 0.115 },
  prism: { side: 0.2 },
  lens: { a: 0.12, t: 0.08 },
  dlens: { a: 0.12, tc: 0.016, rl: 0.2 },
  drop: { a: 0.11 },
  mirror: { len: 0.24, th: 0.02 },
  convex: { a: 0.12, rc: 0.34, th: 0.024 },
  concave: { a: 0.12, rc: 0.34, th: 0.024 },
  sensor: { len: 0.2, th: 0.028 },
  gram: { len: 0.24, th: 0.028 },
};
const NAMES: Record<string, string> = { gem: 'gem', source: 'lamp', prism: 'prism', lens: 'convex lens', dlens: 'concave lens', drop: 'water drop', mirror: 'flat mirror', convex: 'convex mirror', concave: 'concave mirror', sensor: 'sensor pad', gram: 'spectrogram' };
// Pads catch light on their front face: the sensor pad and the spectrogram.
const isPad = (p: Piece) => p.kind === 'sensor' || p.kind === 'gram';
const BASE_SIDE = 0.3, MAXADD = 16, BEAM = 0.028;
const curved = (p: Piece) => p.kind === 'convex' || p.kind === 'concave';
// New glass pieces take the last glass picked.
let glassPick = CROWN;
const make = (kind: Kind, extra: Partial<Piece> = {}): Piece => ({
  cut: 0, spin: 0, focus: 0, bright: 1,
  kind, glass: glassPick, ...SPEC[kind], u: 0.5, v: 0.5, rot: 0, k: 1, x: 0, y: 0, r: 0, g: {}, snap: null, z: 1, z0: 1, zp: 1, base: false, dying: false, ...extra,
} as Piece);
let pieces: Piece[] = [make('source', { base: true }), make('prism', { side: BASE_SIDE, base: true })];
// The view zooms and pans the table: screen = table * VZ + (VX, VY).
// S0 is the short side at rest; S follows the zoom.
let VZ = 1, VX = 0, VY = 0, S0 = 1;
// The opening layout still uses 0..1. The extra table surrounds it equally.
const ZMIN = 0.6, ZMAX = 3, MARGIN = (1 / ZMIN - 1) / 2;
const wu = (x: number) => (x - VX) / (VZ * W), wv = (y: number) => (y - VY) / (VZ * H);
let W = 0, H = 0, S = 1, pr = 1, cw = 0, ch = 0, ready = false, lowDpr = false, baseMoved = false, safeT = 0, safeB = 0, pipB = 0;

function corners(p: Piece, hw: number, hh: number) {
  const c = Math.cos(p.rot), s = Math.sin(p.rot), v = new Float64Array(8);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => {
    v[2 * i] = p.x + c * a * hw - s * b * hh;
    v[2 * i + 1] = p.y + s * a * hw + c * b * hh;
  });
  return v;
}
// Each edge gets a unit normal that points out of the shape.
function normals(v: Float64Array) {
  const n = v.length / 2, out = new Float64Array(v.length);
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { cx += v[2 * i] / n; cy += v[2 * i + 1] / n; }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ex = v[2 * j] - v[2 * i], ey = v[2 * j + 1] - v[2 * i + 1], l = Math.hypot(ex, ey);
    let nx = ey / l, ny = -ex / l;
    if ((v[2 * i] - cx) * nx + (v[2 * i + 1] - cy) * ny < 0) { nx = -nx; ny = -ny; }
    out[2 * i] = nx;
    out[2 * i + 1] = ny;
  }
  return out;
}
// Each polished edge is a refracting face in both the ray and wave views.
const CUTS: Pt[][] = [
  [[-0.98,-0.22],[-0.58,-0.66],[0.58,-0.66],[0.98,-0.22],[0,1]],
  [[-0.74,-0.63],[0.74,-0.63],[0.96,-0.4],[0.96,0.4],[0.74,0.63],[-0.74,0.63],[-0.96,0.4],[-0.96,-0.4]],
  Array.from({ length: 7 }, (_, j) => [Math.sin(j * TAU / 7), -Math.cos(j * TAU / 7)] as Pt),
];
// Local -y is the front of mirrors and pads.
// The knob sits on the front.
function build(p: Piece) {
  p.x = p.u * W * VZ + VX;
  p.y = p.v * H * VZ + VY;
  const g = p.g, c = Math.cos(p.rot), s = Math.sin(p.rot), Sz = S * Math.max(0.02, p.z) * p.k;
  if (p.kind === 'source') {
    g.hw = (p.w * Sz) / 2;
    g.hh = (p.h * Sz) / 2;
    g.v = corners(p, g.hw, g.hh);
    g.n = normals(g.v);
    g.ex = p.x + c * (g.hw + 0.5);
    g.ey = p.y + s * (g.hw + 0.5);
    p.r = Math.hypot(g.hw, g.hh);
  } else if (p.kind === 'gem') {
    const cut = CUTS[p.cut], r = p.a * Sz;
    g.v = new Float64Array(cut.length * 2);
    cut.forEach(([x, y], j) => {
      g.v[2 * j] = p.x + r * (x * c - y * s);
      g.v[2 * j + 1] = p.y + r * (x * s + y * c);
    });
    g.n = normals(g.v);
    p.r = 1.05 * r;
  } else if (p.kind === 'prism') {
    const R = (p.side * Sz) / Math.sqrt(3);
    g.v = new Float64Array(6);
    for (let i = 0; i < 3; i++) {
      const a = p.rot - Math.PI / 2 + (i * TAU) / 3;
      g.v[2 * i] = p.x + R * Math.cos(a);
      g.v[2 * i + 1] = p.y + R * Math.sin(a);
    }
    g.n = normals(g.v);
    p.r = R;
  } else if (p.kind === 'lens') {
    // The lens is the overlap of two discs of radius R.
    const a = p.a * Sz, T = p.t * Sz, R = (a * a + (T * T) / 4) / T, off = R - T / 2;
    g.R = R;
    g.al = Math.asin(a / R);
    g.ax = p.x + c * off;
    g.ay = p.y + s * off;
    g.bx = p.x - c * off;
    g.by = p.y - s * off;
    p.r = a;
  } else if (p.kind === 'drop') {
    // A drop is one disc of water.
    g.R = p.a * Sz;
    p.r = g.R;
  } else if (p.kind === 'dlens') {
    // The concave lens is a slab with a disc cut from each face.
    const a = p.a * Sz, R = p.rl * Sz, off = (p.tc * Sz) / 2 + R;
    g.R = R;
    g.a = a;
    g.al = Math.asin(a / R);
    g.e = off - Math.sqrt(R * R - a * a);
    g.ax = p.x + c * off;
    g.ay = p.y + s * off;
    g.bx = p.x - c * off;
    g.by = p.y - s * off;
    p.r = Math.hypot(a, g.e);
  } else if (curved(p)) {
    // A curved mirror is a circular arc with a backing.
    const a = p.a * Sz, R = p.rc * Sz, th = Math.max(3, p.th * Sz), cav = p.kind === 'concave' ? 1 : -1;
    const nfx = s, nfy = -c;
    g.R = R;
    g.th = th;
    g.al = Math.asin(Math.min(0.95, a / R));
    g.cosA = Math.cos(g.al);
    g.cx = p.x + nfx * R * cav;
    g.cy = p.y + nfy * R * cav;
    g.axx = -nfx * cav;
    g.axy = -nfy * cav;
    g.A = Math.atan2(g.axy, g.axx);
    g.Rb = R + th * cav;
    p.r = Math.hypot(a, R * (1 - g.cosA) + th);
  } else {
    g.L = (p.len * Sz) / 2;
    g.th = Math.max(3, p.th * Sz);
    g.v = corners(p, g.L, g.th / 2);
    g.n = normals(g.v);
    p.r = Math.hypot(g.L, g.th / 2);
    // The beam width in pad units sets the size of a lit spot.
    if (p.kind === 'sensor') g.s0 = (BEAM * S) / 2.4 / g.L;
  }
}

/* ---------- ray tracing ---------- */
const EPS = 1e-4, IMIN = 0.012, MAXD = 48, MAXS = 6000, SK = 12, SG = 11, SHK = 7, MAXH = 4000;
// A glint holds x, y, bin, strength, piece and the surface normal.
// An edge hit holds x, y, side, bin, strength and the incidence cosine.
const GS = 7, ES = 6;
const STK = new Float64Array(SK * 2048), SEG = new Float64Array(MAXS * SG), GLI = new Float32Array(3000 * GS), EDG = new Float32Array(1500 * ES);
const SH = new Float64Array(MAXH * SHK), GAP = new Float32Array(MAXH);
const fin = new Float64Array(NT);
let sp = 0, nSeg = 0, nGl = 0, nEd = 0, nSH = 0, nFam = 0, spread = 0, hT = 0, hNX = 0, hNY = 0, hI = -1, hS = 0, eSide = 0;
// A ray's signature hashes every surface event along its path.
const mix = (s: number, c: number) => (Math.imul(s ^ Math.imul(c + 1, 0x9e3779b1), 0x85ebca6b) ^ (s >>> 15)) >>> 0;
// pol is the s share of the ray in hand; 0.5 is unpolarised.
// A push takes pushP, which bend() sets per branch.
let pol = 0.5, pushP = 0.5;
function push(x: number, y: number, dx: number, dy: number, k: number, I: number, d: number, ins: number, prim: number, fam: number, sig: number) {
  if (sp >= 2048) return;
  const o = sp++ * SK;
  STK[o + 11] = pushP;
  STK[o] = x; STK[o + 1] = y; STK[o + 2] = dx; STK[o + 3] = dy; STK[o + 4] = k; STK[o + 5] = I;
  STK[o + 6] = d; STK[o + 7] = ins; STK[o + 8] = prim; STK[o + 9] = fam; STK[o + 10] = sig;
}
function seg(x0: number, y0: number, x1: number, y1: number, k: number, I: number, ins: number, fam: number, sig: number, end: number) {
  if (nSeg >= MAXS) return;
  const o = nSeg++ * SG;
  SEG[o] = x0; SEG[o + 1] = y0; SEG[o + 2] = x1; SEG[o + 3] = y1; SEG[o + 4] = k;
  SEG[o + 5] = I; SEG[o + 6] = ins; SEG[o + 7] = fam; SEG[o + 8] = sig; SEG[o + 9] = end; SEG[o + 10] = pol;
}
function glint(x: number, y: number, k: number, I: number, i: number) {
  if (nGl >= 3000) return;
  const o = nGl++ * GS;
  GLI[o] = x; GLI[o + 1] = y; GLI[o + 2] = k; GLI[o + 3] = I; GLI[o + 4] = i; GLI[o + 5] = hNX; GLI[o + 6] = hNY;
}
function polyHit(v: Float64Array, n: Float64Array, i: number, ox: number, oy: number, dx: number, dy: number) {
  const m = v.length / 2;
  for (let e = 0; e < m; e++) {
    const f = (e + 1) % m, ax = v[2 * e], ay = v[2 * e + 1], ex = v[2 * f] - ax, ey = v[2 * f + 1] - ay;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const wx = ax - ox, wy = ay - oy, t = (wx * ey - wy * ex) / den, s = (wx * dy - wy * dx) / den;
    if (t > EPS && t < hT && s >= 0 && s <= 1) { hT = t; hNX = n[2 * e]; hNY = n[2 * e + 1]; hI = i; hS = e; }
  }
}
// A circle hit counts only inside the other disc.
function arcHit(t: number, cx: number, cy: number, R: number, qx: number, qy: number, i: number, f: number, ox: number, oy: number, dx: number, dy: number) {
  if (t <= EPS || t >= hT) return;
  const x = ox + t * dx, y = oy + t * dy;
  if ((x - qx) ** 2 + (y - qy) ** 2 > R * R * (1 + 1e-9)) return;
  hT = t; hNX = (x - cx) / R; hNY = (y - cy) / R; hI = i; hS = f;
}
function circHit(cx: number, cy: number, R: number, qx: number, qy: number, i: number, f: number, ox: number, oy: number, dx: number, dy: number) {
  const fx = ox - cx, fy = oy - cy, b = fx * dx + fy * dy, disc = b * b - (fx * fx + fy * fy - R * R);
  if (disc <= 0) return;
  const q = Math.sqrt(disc);
  arcHit(-b - q, cx, cy, R, qx, qy, i, f, ox, oy, dx, dy);
  arcHit(-b + q, cx, cy, R, qx, qy, i, f, ox, oy, dx, dy);
}
// A full disc: the outward normal points away from the centre.
function discHit(cx: number, cy: number, R: number, i: number, ox: number, oy: number, dx: number, dy: number) {
  const fx = ox - cx, fy = oy - cy, b = fx * dx + fy * dy, disc = b * b - (fx * fx + fy * fy - R * R);
  if (disc <= 0) return;
  const q = Math.sqrt(disc);
  for (const t of [-b - q, -b + q]) {
    if (t <= EPS || t >= hT) continue;
    hT = t; hNX = (ox + t * dx - cx) / R; hNY = (oy + t * dy - cy) / R; hI = i; hS = 0;
    return;
  }
}
// An arc hit counts only inside the arc's angular span.
function spanHit(cx: number, cy: number, R: number, axx: number, axy: number, cosA: number, i: number, f: number, ox: number, oy: number, dx: number, dy: number) {
  const fx = ox - cx, fy = oy - cy, b = fx * dx + fy * dy, disc = b * b - (fx * fx + fy * fy - R * R);
  if (disc <= 0) return;
  const q = Math.sqrt(disc);
  let t = -b - q;
  for (let n = 0; n < 2; n++, t = -b + q) {
    if (t <= EPS || t >= hT) continue;
    const nx = (ox + t * dx - cx) / R, ny = (oy + t * dy - cy) / R;
    if (nx * axx + ny * axy >= cosA) { hT = t; hNX = nx; hNY = ny; hI = i; hS = f; return; }
  }
}
// A cut face counts only on the lens side, within the aperture.
// Its outward normal points to the disc centre.
function cutHit(p: Piece, cx: number, cy: number, side: number, i: number, f: number, ox: number, oy: number, dx: number, dy: number) {
  const g = p.g, R = g.R, fx = ox - cx, fy = oy - cy, b = fx * dx + fy * dy, disc = b * b - (fx * fx + fy * fy - R * R);
  if (disc <= 0) return;
  const q = Math.sqrt(disc), ux = Math.cos(p.rot), uy = Math.sin(p.rot);
  for (const t of [-b - q, -b + q]) {
    if (t <= EPS || t >= hT) continue;
    const x = ox + t * dx - cx, y = oy + t * dy - cy;
    if ((x * ux + y * uy) * side > 0 || Math.abs(-x * uy + y * ux) > g.a) continue;
    hT = t; hNX = -x / R; hNY = -y / R; hI = i; hS = f;
  }
}
// The two flat rims close the slab.
function rimHit(p: Piece, i: number, ox: number, oy: number, dx: number, dy: number) {
  const g = p.g, ux = Math.cos(p.rot), uy = Math.sin(p.rot), vx = -uy, vy = ux;
  const rx = ox - p.x, ry = oy - p.y, pv = rx * vx + ry * vy, dv = dx * vx + dy * vy;
  if (Math.abs(dv) < 1e-12) return;
  for (const side of [1, -1]) {
    const t = (side * g.a - pv) / dv;
    if (t <= EPS || t >= hT) continue;
    if (Math.abs((rx + t * dx) * ux + (ry + t * dy) * uy) > g.e) continue;
    hT = t; hNX = vx * side; hNY = vy * side; hI = i; hS = side > 0 ? 2 : 3;
  }
}
function nearest(ox: number, oy: number, dx: number, dy: number) {
  hT = Infinity;
  hI = -1;
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i], g = p.g, fx = ox - p.x, fy = oy - p.y, b = fx * dx + fy * dy;
    const c = fx * fx + fy * fy - (p.r + 1) ** 2;
    // A bounding circle skips pieces the ray cannot reach.
    if (c > 0 && (b > 0 || b * b < c)) continue;
    if (p.kind === 'lens') {
      circHit(g.ax, g.ay, g.R, g.bx, g.by, i, 0, ox, oy, dx, dy);
      circHit(g.bx, g.by, g.R, g.ax, g.ay, i, 1, ox, oy, dx, dy);
    } else if (p.kind === 'drop') {
      discHit(p.x, p.y, g.R, i, ox, oy, dx, dy);
    } else if (p.kind === 'dlens') {
      cutHit(p, g.ax, g.ay, 1, i, 0, ox, oy, dx, dy);
      cutHit(p, g.bx, g.by, -1, i, 1, ox, oy, dx, dy);
      rimHit(p, i, ox, oy, dx, dy);
    } else if (curved(p)) {
      spanHit(g.cx, g.cy, g.R, g.axx, g.axy, g.cosA, i, 0, ox, oy, dx, dy);
      spanHit(g.cx, g.cy, g.Rb, g.axx, g.axy, g.cosA, i, 1, ox, oy, dx, dy);
    } else polyHit(g.v, g.n, i, ox, oy, dx, dy);
  }
}
// Keep the opening layout's edges, extending them wherever more table is visible.
function toEdge(ox: number, oy: number, dx: number, dy: number) {
  let t = Infinity;
  const x0 = Math.min(0, VX), y0 = Math.min(0, VY);
  const x1 = Math.max(W, VX + W * VZ), y1 = Math.max(H, VY + H * VZ);
  if (dx > 1e-9) { const u = (x1 - ox) / dx; if (u < t) { t = u; eSide = 1; } }
  else if (dx < -1e-9) { const u = (x0 - ox) / dx; if (u < t) { t = u; eSide = 3; } }
  if (dy > 1e-9) { const u = (y1 - oy) / dy; if (u < t) { t = u; eSide = 2; } }
  else if (dy < -1e-9) { const u = (y0 - oy) / dy; if (u < t) { t = u; eSide = 0; } }
  return Math.max(0, t);
}
function fresnel(n1: number, n2: number, ci: number) {
  const st2 = (n1 / n2) ** 2 * (1 - ci * ci);
  if (st2 >= 1) return 1;
  const ct = Math.sqrt(1 - st2);
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
  return 0.5 * (rs * rs + rp * rp);
}
// The s share of the light a surface reflects.
function fresS(n1: number, n2: number, ci: number) {
  const st2 = (n1 / n2) ** 2 * (1 - ci * ci);
  if (st2 >= 1) return pol;
  const ct = Math.sqrt(1 - st2);
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
  const a = pol * rs * rs, b = (1 - pol) * rp * rp;
  return a / (a + b || 1);
}
// Light refracts by Snell's law and loses a Fresnel share.
// Past the critical angle, light reflects fully.
function bend(gl: number, hx: number, hy: number, dx: number, dy: number, nx: number, ny: number, ci: number, enter: boolean, k: number, I: number, d: number, prim: number, part: boolean, fam: number, sig: number, code: number) {
  const indices = look === 'waves' || look === 'paths' ? physicalIndex : NIG;
  const n = indices[gl][k], eta = enter ? 1 / n : n, st2 = eta * eta * (1 - ci * ci);
  const rx = dx + 2 * ci * nx, ry = dy + 2 * ci * ny;
  if (st2 >= 1) { push(hx, hy, rx, ry, k, I, d + 1, 1, prim, fam, mix(sig, code + 2)); return; }
  const ct = Math.sqrt(1 - st2), m = eta * ci - ct;
  let tx = eta * dx + m * nx, ty = eta * dy + m * ny;
  const l = Math.hypot(tx, ty);
  tx /= l;
  ty /= l;
  const n1 = enter ? 1 : n, n2 = enter ? n : 1;
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
  const Rs = rs * rs, Rp = rp * rp, R = 0.5 * (Rs + Rp);
  // Each branch keeps its own s share; at Brewster's angle the reflection is pure s.
  const ts = pol * (1 - Rs), tp = (1 - pol) * (1 - Rp), qs = pol * Rs, qp = (1 - pol) * Rp;
  pushP = ts / (ts + tp || 1);
  push(hx, hy, tx, ty, k, I * (1 - R), d + 1, enter ? 1 : 0, prim, fam, mix(sig, code));
  pushP = qs / (qs + qp || 1);
  if (part && I * R > IMIN) push(hx, hy, rx, ry, k, I * R, d + 1, enter ? 0 : 1, 0, fam, mix(sig, code + 1));
  pushP = pol;
}
function trace() {
  nSeg = nGl = nEd = nSH = sp = nFam = 0;
  fin.fill(NaN);
  const k0 = lightBin;
  pol = pushP = 0.5;
  for (let i = pieces.length - 1; i >= 0; i--) {
    const s = pieces[i];
    if (s.kind !== 'source' || s.dying) continue;
    push(s.g.ex, s.g.ey, Math.cos(s.rot), Math.sin(s.rot), k0, s.bright * s.z, 0, 0, i === 0 ? 1 : 0, k0 < 0 ? -1 : nFam++, 0);
  }
  while (sp > 0) {
    const o = --sp * SK;
    const ox = STK[o], oy = STK[o + 1], dx = STK[o + 2], dy = STK[o + 3], k = STK[o + 4], I = STK[o + 5];
    const d = STK[o + 6], ins = STK[o + 7], prim = STK[o + 8], fam = STK[o + 9], sig = STK[o + 10];
    pol = pushP = STK[o + 11];
    nearest(ox, oy, dx, dy);
    if (hI < 0) {
      const t = toEdge(ox, oy, dx, dy), x = ox + t * dx, y = oy + t * dy;
      seg(ox, oy, x, y, k, I, ins, fam, sig, 1000 + eSide);
      if (nEd < 1500) {
        const e = nEd++ * ES;
        EDG[e] = x; EDG[e + 1] = y; EDG[e + 2] = eSide; EDG[e + 3] = k; EDG[e + 4] = I; EDG[e + 5] = Math.abs(eSide & 1 ? dx : dy);
      }
      if (prim && k >= 0) fin[k] = Math.atan2(dy, dx);
      continue;
    }
    const hx = ox + hT * dx, hy = oy + hT * dy, p = pieces[hI], code = (hI * 8 + hS) * 4;
    seg(ox, oy, hx, hy, k, I, ins, fam, sig, hI * 8 + hS);
    if (nSeg >= MAXS || d >= MAXD) continue;
    if (p.kind === 'source') { glint(hx, hy, k, I * 0.5, hI); continue; }
    if (isPad(p)) {
      // The front face records where light lands.
      // The other faces absorb light.
      if (hS === 0 && nSH < MAXH) {
        const h = nSH++ * SHK;
        SH[h] = hI;
        SH[h + 1] = ((hx - p.x) * Math.cos(p.rot) + (hy - p.y) * Math.sin(p.rot)) / p.g.L;
        SH[h + 2] = k; SH[h + 3] = I; SH[h + 4] = Math.abs(dx * hNX + dy * hNY); SH[h + 5] = fam; SH[h + 6] = sig;
      }
      continue;
    }
    if (p.kind === 'mirror') {
      const dn = dx * hNX + dy * hNY;
      glint(hx, hy, k, I, hI);
      push(hx, hy, dx - 2 * dn * hNX, dy - 2 * dn * hNY, k, I * 0.94, d + 1, ins, prim, fam, mix(sig, code + 3));
      continue;
    }
    if (curved(p)) {
      // Only the silvered face reflects.
      // The backing absorbs light.
      const dn = dx * hNX + dy * hNY;
      if (hS === 0 && (p.kind === 'concave' ? dn > 0 : dn < 0)) {
        glint(hx, hy, k, I, hI);
        push(hx, hy, dx - 2 * dn * hNX, dy - 2 * dn * hNY, k, I * 0.94, d + 1, ins, prim, fam, mix(sig, code + 3));
      }
      continue;
    }
    let nx = hNX, ny = hNY, ci = -(dx * nx + dy * ny);
    const enter = ci > 0;
    if (!enter) { nx = -nx; ny = -ny; ci = -ci; }
    glint(hx, hy, k, I, hI);
    if (k < 0) {
      // White light splits into the spectrum at its first glass surface.
      const nw = NWG[p.glass], R = fresnel(enter ? 1 : nw, enter ? nw : 1, ci), f = nFam++;
      pushP = fresS(enter ? 1 : nw, enter ? nw : 1, ci);
      if (I * R > IMIN) push(hx, hy, dx + 2 * ci * nx, dy + 2 * ci * ny, -1, I * R, d + 1, ins, 0, -1, 0);
      pushP = pol;
      for (const [j, wt] of SPLIT) bend(p.glass, hx, hy, dx, dy, nx, ny, ci, enter, j, I * wt, d, prim, false, f, 0, code);
      continue;
    }
    bend(p.glass, hx, hy, dx, dy, nx, ny, ci, enter, k, I, d, prim, true, fam, sig, code);
  }
  const a = fin[SPLIT[0][0]], b = fin[SPLIT[SPLIT.length - 1][0]];
  spread = Number.isNaN(a) || Number.isNaN(b) ? 0 : Math.abs(wrapA(a - b));
}

/* ---------- sensor pads: exposure along the face ---------- */
// Bins span the pad and a margin.
// The picture is square.
const NBIN = 160, SPAN = 1.3, BINW = (2 * SPAN) / NBIN, GAIN = 2.4, LMAX = 8;
const PROF = new Float32Array(NBIN);
// The table maps exposure to an encoded, saturating level.
const LUT = new Uint8ClampedArray(2048);
for (let i = 0; i < 2048; i++) LUT[i] = Math.round(enc(1 - Math.exp((-i / 2047) * LMAX)) * 255);
function expose() {
  for (const p of pieces) if (p.kind === 'sensor') (p.acc ||= new Float32Array(NBIN * 3)).fill(0);
  if (!nSH) return;
  // Neighbouring wavelengths on one path spread to meet each other.
  const grp = new Map<string, Int32Array>();
  GAP.fill(0, 0, nSH);
  for (let h = 0; h < nSH; h++) {
    const o = h * SHK;
    if (SH[o + 2] < 0 || SH[o + 2] >= NK || pieces[SH[o]].kind !== 'sensor') continue;
    const key = `${SH[o]}:${SH[o + 5]}:${SH[o + 6]}`;
    let g = grp.get(key);
    if (!g) grp.set(key, (g = new Int32Array(NK).fill(-1)));
    g[SH[o + 2]] = h;
  }
  for (const g of grp.values()) for (let k = 0; k < NK; k++) {
    const h = g[k];
    if (h < 0) continue;
    const s = SH[h * SHK + 1];
    let sum = 0, n = 0;
    if (k > 0 && g[k - 1] >= 0) { sum += Math.abs(s - SH[g[k - 1] * SHK + 1]); n++; }
    if (k < NK - 1 && g[k + 1] >= 0) { sum += Math.abs(s - SH[g[k + 1] * SHK + 1]); n++; }
    GAP[h] = n ? sum / n : 0;
  }
  // Each hit lays a Gaussian.
  // Slant widens the Gaussian and keeps its energy.
  for (let h = 0; h < nSH; h++) {
    const o = h * SHK, p = pieces[SH[o]], k = SH[o + 2], acc = p.acc, s0 = p.g.s0;
    if (p.kind !== 'sensor') continue;
    const sd = Math.hypot(s0 / Math.max(0.12, SH[o + 4]), GAP[h] * 0.6), amp = (SH[o + 3] * s0) / sd;
    const w = k < 0 ? WLIN : LINC[k], c = (SH[o + 1] + SPAN) / BINW - 0.5, rad = (3 * sd) / BINW, inv = BINW / sd;
    const lo = Math.max(0, Math.ceil(c - rad)), hi = Math.min(NBIN - 1, Math.floor(c + rad));
    for (let b = lo; b <= hi; b++) {
      const t = (b - c) * inv, e = amp * Math.exp(-0.5 * t * t);
      acc[3 * b] += e * w[0];
      acc[3 * b + 1] += e * w[1];
      acc[3 * b + 2] += e * w[2];
    }
  }
}
// The picture shows the pad face head-on.
// Slant stretches the round beam spot.
function develop(p: Piece) {
  if (!p.pc) {
    p.pc = document.createElement('canvas');
    p.pc.width = p.pc.height = NBIN;
    p.px = (p.pc as HTMLCanvasElement).getContext('2d') as CanvasRenderingContext2D;
    p.img = p.px.createImageData(NBIN, NBIN);
    for (let i = 3; i < p.img.data.length; i += 4) p.img.data[i] = 255;
  }
  const acc = p.acc, d = p.img.data, s0 = p.g.s0, q = 2047 / LMAX;
  for (let r = 0; r < NBIN; r++) { const v = ((r + 0.5) * BINW - SPAN) / s0; PROF[r] = Math.exp(-0.5 * v * v) * GAIN * q; }
  for (let r = 0; r < NBIN; r++) {
    const f = PROF[r];
    let o = r * NBIN * 4;
    for (let b = 0; b < NBIN; b++, o += 4) {
      if (f < 0.05) { d[o] = d[o + 1] = d[o + 2] = 0; continue; }
      d[o] = LUT[Math.min(2047, (acc[3 * b] * f) | 0)];
      d[o + 1] = LUT[Math.min(2047, (acc[3 * b + 1] * f) | 0)];
      d[o + 2] = LUT[Math.min(2047, (acc[3 * b + 2] * f) | 0)];
    }
  }
  p.px.putImageData(p.img, 0, 0);
}

/* ---------- canvases ---------- */
const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
const mk = (): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); return [c, c.getContext('2d') as CanvasRenderingContext2D]; };
const [dustC, dX] = mk(), bgC = document.createElement('canvas');
// The table reads its pixels back once for grain, then becomes a bitmap.
const bgX = bgC.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
// A soft round sprite per colour serves glints and edge light.
const SPR: (HTMLCanvasElement | ImageBitmap)[] = COL.map(c => {
  const [s, x] = mk();
  s.width = s.height = 128;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, `rgba(${c.join(',')},${Math.exp(-((i / 16) ** 2) * 5.5) * (1 - i / 16)})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return s;
});
// Bitmaps stay on the GPU, so each sprite uploads once.
SPR.forEach((s, i) => window.createImageBitmap?.(s).then(b => { SPR[i] = b; }, () => {}));
// A sheet takes the mean colour of its two wavelengths.
const SHC = Array.from({ length: NK - 1 }, (_, k) => COLL[k].map((v, i) => (v + COLL[k + 1][i]) / 2));
// False colour: wavelength on an even ramp, dark violet to pale yellow.
// Lightness climbs with wavelength, so order reads without hue.
const FC = (t: number) => oklchRgb(0.36 + 0.58 * t, 0.15 - 0.03 * t, 295 - 200 * t).map(x => Math.max(0, x) ** 2.2);
const FCL = COLL.map((c, i) => (i === WHITE || i >= NT ? c : FC(clamp((LAM[i] - L0) / (L1 - L0)))));
const FCC = FCL.map(c => c.map(v => lerp(v, 1, 0.3)));
const FSH = Array.from({ length: NK - 1 }, (_, k) => FCL[k].map((v, i) => (v + FCL[k + 1][i]) / 2));
const RIMIN = css(0.72, 0.09, 215, 0.03);
const FOC = (a: number) => `rgba(${rgb(0.84, 0.13, 205).join(',')},${a})`;
// The shared handles, at mouse and touch sizes; Prism's ink fills the arcs.
const HD = [createHandles({ ink: FOC }), createHandles({ ink: FOC, coarse: true })];
const EDGE = rgb(0.95, 0.045, 205);
const edge = (a: number) => `rgba(${EDGE.join(',')},${a})`;
const LDX = -0.6, LDY = -0.8;
// Stencil tones: flat fills, two values per part.
const TONE: Record<string, string> = {
  concave: css(0.44, 0.1, 330), convex: css(0.46, 0.08, 200), face: css(0.92, 0.012, 235),
  pad: css(0.3, 0.012, 266), padFace: css(0.15, 0.01, 270), sens: css(0.87, 0.18, 128), gram: css(0.8, 0.15, 305),
  pipBg: css(0.09, 0.006, 270), pipCard: css(0.17, 0.01, 268), pipLine: css(0.25, 0.012, 268),
};

// The table is black, with a faint pool of light.
function buildTable() {
  const c = bgX, w = cw, h = ch;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createRadialGradient(w * 0.44, h * 0.42, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.62);
  g.addColorStop(0, css(0.155, 0.012, 272));
  g.addColorStop(0.5, css(0.115, 0.009, 272));
  g.addColorStop(1, css(0.07, 0.006, 272));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Grain hides gradient banding.
  const img = c.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 2.6;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
}
// Smoke and dust motes at full resolution show where light passes.
function buildDust() {
  const w = dustC.width, h = dustC.height, c = dX, q = 4, dp = w / W;
  const [t, tx] = mk(), tw = Math.ceil(w / q), th = Math.ceil(h / q);
  t.width = tw;
  t.height = th;
  const img = tx.createImageData(tw, th), sc = q / (dp * 0.2 * S0);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    // Warped noise draws slow wisps of smoke.
    const X = x * sc, Y = y * sc;
    const wx = fbm(X * 0.7 + 3.1, Y * 0.7, 3), wy = fbm(X * 0.7 - 5.2, Y * 0.7 + 1.7, 3);
    const n = fbm(X + 1.8 * wx, Y * 1.5 + 1.8 * wy, 4), s = sstep(0.3, 0.8, n);
    const v = Math.round(255 * (0.08 + 0.5 * s * s + 0.06 * n)), o = (y * tw + x) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
    img.data[o + 3] = 255;
  }
  tx.putImageData(img, 0, 0);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(t, 0, 0, w, h);
  const R = rng(20261103), area = (w * h) / (dp * dp), sz = Math.max(1, dp * 0.9);
  c.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 6; b++) {
    const v = Math.round(255 * (0.16 + 0.15 * b));
    c.fillStyle = `rgb(${v},${v},${v})`;
    for (let i = 0; i < area / 240 / (1 + b * 1.6); i++) {
      const s = (R() < 0.2 ? 1.7 : 1) * sz;
      c.fillRect(R() * w, R() * h, s, s);
    }
  }
  // A few large motes sit out of focus.
  for (let i = 0; i < area / 9000; i++) {
    const r = (2 + 7 * R() ** 2) * dp;
    c.globalAlpha = 0.12 + 0.22 * R();
    c.drawImage(SPR[WHITE], R() * w - r, R() * h - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
  // The haze weight is baked in, so the frame skips one pass.
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = 'rgb(184,184,184)';
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
}
// The table becomes a bitmap once it is built.
let bgB: ImageBitmap | null = null, bakeN = 0;
function bake() {
  const n = ++bakeN;
  bgB?.close?.();
  bgB = null;
  window.createImageBitmap?.(bgC).then(b => { if (n === bakeN) bgB = b; else b.close?.(); }, () => {});
}

/* ---------- edge light: a soft bleed where light meets the frame ---------- */
// Each side holds one strip: along the edge, then depth into the table.
// The blur widens with depth, so the light fans out as it fades.
const EB = 384, ER = 48, HR = 24, ESD = [0.006, 0.04, 0.1], EDEP = 0.12;
const EPR = ESD.map(() => new Float32Array(EB * 3));
const EFO = Float32Array.from({ length: ER }, (_, r) => {
  const d = r / (ER - 1);
  return (Math.exp(-d / 0.05) + 0.5 * Math.exp(-d / 0.35)) * (1 - d) ** 2;
});
const STRIP: Strip[] = [0, 1, 2, 3].map(() => {
  const [c, x] = mk();
  c.width = EB;
  c.height = ER;
  const img = x.createImageData(EB, ER);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  // The outer strip carries its light in alpha for the page behind.
  const [oc, ox] = mk();
  oc.width = EB;
  oc.height = HR;
  return { c, x, img, oc, ox, oimg: ox.createImageData(EB, HR), on: false };
});
function bleed() {
  for (let s = 0; s < 4; s++) {
    const st = STRIP[s], bw = (s & 1 ? H : W) / EB;
    EPR.forEach(a => a.fill(0));
    st.on = false;
    for (let n = 0; n < nEd; n++) {
      const o = n * ES;
      if (EDG[o + 2] !== s || EDG[o + 4] < 0.01) continue;
      // A zoom pushes some table edges off screen; their light stays unseen.
      if (EDG[o] < -1 || EDG[o] > W + 1 || EDG[o + 1] < -1 || EDG[o + 1] > H + 1) continue;
      st.on = true;
      // Head-on light lands tight and bright; grazing light smears along the edge.
      const ci = EDG[o + 5], spread = 1 + 1.4 * (1 - ci);
      const k = EDG[o + 3], col = COL[k < 0 ? WCI : k], w = (k < 0 ? 0.45 : 0.2) * (0.4 + 0.6 * ci) * EDG[o + 4] / 255;
      const c = (s & 1 ? EDG[o + 1] : EDG[o]) / bw - 0.5;
      // Wider blurs lose some energy, so the bleed stays faint.
      for (let j = 0; j < 3; j++) {
        const sd = Math.max(0.6, (ESD[j] * S * spread) / bw), amp = w * Math.min(1, (ESD[0] * S) / bw / sd) ** 0.5, P = EPR[j];
        const lo = Math.max(0, Math.ceil(c - 3 * sd)), hi = Math.min(EB - 1, Math.floor(c + 3 * sd));
        for (let b = lo; b <= hi; b++) {
          const t = (b - c) / sd, e = amp * Math.exp(-0.5 * t * t);
          P[3 * b] += e * col[0];
          P[3 * b + 1] += e * col[1];
          P[3 * b + 2] += e * col[2];
        }
      }
    }
    if (!st.on) continue;
    // Rows blend from the sharp profile at the rim to the wide one.
    const d = st.img.data, [A, B, C] = EPR;
    for (let r = 0; r < ER; r++) {
      const t = r / (ER - 1), f = EFO[r] * 2.4;
      const wa = t < 0.15 ? 1 - t / 0.15 : 0, wc = t < 0.15 ? 0 : (t - 0.15) / 0.85, wb = 1 - wa - wc;
      let o = r * EB * 4;
      for (let b = 0; b < EB * 3; b += 3, o += 4) {
        d[o] = 255 * (1 - Math.exp(-f * (wa * A[b] + wb * B[b] + wc * C[b])));
        d[o + 1] = 255 * (1 - Math.exp(-f * (wa * A[b + 1] + wb * B[b + 1] + wc * C[b + 1])));
        d[o + 2] = 255 * (1 - Math.exp(-f * (wa * A[b + 2] + wb * B[b + 2] + wc * C[b + 2])));
      }
    }
    st.x.putImageData(st.img, 0, 0);
    // Outside the frame only the wide blurs remain.
    // The halo stays dimmer than the light inside the frame.
    const q = st.oimg.data;
    for (let r = 0; r < HR; r++) {
      const t = r / (HR - 1), f = 8 * Math.exp(-t / 0.3) * (1 - t) ** 2;
      let o = r * EB * 4;
      for (let b = 0; b < EB * 3; b += 3, o += 4) {
        const R = 1 - Math.exp(-f * ((1 - t) * B[b] + t * C[b]));
        const G = 1 - Math.exp(-f * ((1 - t) * B[b + 1] + t * C[b + 1]));
        const Bl = 1 - Math.exp(-f * ((1 - t) * B[b + 2] + t * C[b + 2]));
        const a = Math.max(R, G, Bl, 1e-4);
        q[o] = (255 * R) / a;
        q[o + 1] = (255 * G) / a;
        q[o + 2] = (255 * Bl) / a;
        q[o + 3] = 255 * a * 0.5;
      }
    }
    st.ox.putImageData(st.oimg, 0, 0);
  }
  drawHalo();
}
const halo = document.querySelector<HTMLCanvasElement>('.halo')!, hX = halo.getContext('2d') as CanvasRenderingContext2D;
const HM = 84, HQ = 0.5;
// The halo sits behind the stage and reaches HM pixels past it.
// Its sides stop at the viewport, so the page never scrolls sideways.
let hl = HM, hr = HM;
function placeHalo() {
  const r = panel.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  const l = Math.floor(clamp(r.left, 0, HM)), rr = Math.floor(clamp(vw - r.right, 0, HM));
  const w = W + l + rr, h = H + 2 * HM;
  // The shell's frame sits between main and the stage, so offsets come from rects.
  const o = halo.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0 };
  halo.style.transform = `translate(${r.left - o.left - l}px, ${r.top - o.top - HM}px)`;
  const cw2 = Math.ceil(w * HQ), ch2 = Math.ceil(h * HQ);
  if (halo.width === cw2 && halo.height === ch2 && l === hl && rr === hr) return;
  hl = l;
  hr = rr;
  halo.style.width = `${w}px`;
  halo.style.height = `${h}px`;
  halo.width = cw2;
  halo.height = ch2;
  geomDirty = true;
}
function drawHalo() {
  const k = halo.width / (W + hl + hr);
  hX.setTransform(1, 0, 0, 1, 0, 0);
  hX.clearRect(0, 0, halo.width, halo.height);
  hX.globalCompositeOperation = 'lighter';
  for (let s = 0; s < 4; s++) {
    if (!STRIP[s].on) continue;
    const [tx, ty, ix, iy, ox, oy] = SIDE[s];
    hX.setTransform(k * tx, k * ty, -k * ix, -k * iy, k * (hl + ox * W), k * (HM + oy * H));
    hX.drawImage(STRIP[s].oc, 0, 0, s & 1 ? H : W, HM);
  }
}
// Each side maps strip x along the edge and strip y inward.
const SIDE = [[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, 1, 0], [1, 0, 0, -1, 0, 1], [0, 1, 1, 0, 0, 0]];

/* ---------- drawing ---------- */
// Each beam segment packs into one instance: ends, colour, core, flags.
// Flags hold 1 inside glass plus 2 for white light.
const INST = new Float32Array(MAXS * 12), SHV = new Float32Array(MAXS * 30), groups = new Map<number, Int32Array>();
let nInst = 0, nShv = 0;
// Polarisation colour: cyan for s, magenta for p, white between.
const POL_S = oklchRgb(0.82, 0.14, 200).map(x => Math.max(0, x) ** 2.2), POL_P = oklchRgb(0.7, 0.2, 340).map(x => Math.max(0, x) ** 2.2);
const polCol = (q: number) => { const t = clamp(Math.abs(q - 0.5) * 2.4), e = q > 0.5 ? POL_S : POL_P; return e.map(v => lerp(0.9, v, t)); };
// Intensity on a log scale: 1% of the lamp is dark red, the full lamp is white.
const HEAT = [[0.22, 0.08, 15], [0.42, 0.18, 25], [0.6, 0.21, 40], [0.78, 0.17, 65], [0.92, 0.13, 95], [0.99, 0.02, 100]].map(([l, c, h]) => oklchRgb(l, c, h).map(x => Math.max(0, x) ** 2.2));
const heatCol = (I: number) => {
  const t = clamp(1 + Math.log10(Math.max(I, 1e-3)) / 2) * (HEAT.length - 1), i = Math.min(HEAT.length - 2, Math.floor(t)), f = t - i;
  return HEAT[i].map((v, j) => lerp(v, HEAT[i + 1][j], f));
};
function pack() {
  nInst = 0;
  const fc = look === 'false', pv = look === 'pol', hv = look === 'heat', dim = look === 'index' ? 0.35 : 1;
  for (let i = 0; i < nSeg; i++) {
    const o = i * SG, a = SEG[o + 5] ** 0.8 * dim;
    if (a < 0.04 * dim) continue;
    const k = SEG[o + 4], ci = k < 0 ? WCI : k, col = hv ? heatCol(SEG[o + 5]) : pv ? polCol(SEG[o + 10]) : (fc ? FCL : COLL)[ci], core = pv || hv ? col.map(v => lerp(v, 1, 0.35)) : (fc ? FCC : CORL)[ci], q = nInst++ * 12;
    INST[q] = SEG[o]; INST[q + 1] = SEG[o + 1]; INST[q + 2] = SEG[o + 2]; INST[q + 3] = SEG[o + 3];
    INST[q + 4] = col[0]; INST[q + 5] = col[1]; INST[q + 6] = col[2]; INST[q + 7] = a;
    INST[q + 8] = core[0]; INST[q + 9] = core[1]; INST[q + 10] = core[2];
    INST[q + 11] = SEG[o + 6] + (k < 0 ? 2 : 0);
  }
  // Neighbouring wavelengths on the same path bound a sheet of colour.
  groups.clear();
  for (let i = 0; i < nSeg; i++) {
    const o = i * SG, k = SEG[o + 4];
    if (k < 0 || k >= NK) continue;
    const key = SEG[o + 7] * 4294967296 + SEG[o + 8];
    let g = groups.get(key);
    if (!g) groups.set(key, (g = new Int32Array(NK).fill(-1)));
    g[k] = i;
  }
  const ws = clamp(S / 600, 0.75, 1.25);
  nShv = 0;
  for (const g of groups.values()) for (let k = 0; k < NK - 1; k++) {
    const a = g[k] * SG, b = g[k + 1] * SG;
    if (a < 0 || b < 0 || SEG[a + 9] !== SEG[b + 9]) continue;
    // Brightness follows energy density, so widening fans fade.
    const w = (Math.hypot(SEG[a] - SEG[b], SEG[a + 1] - SEG[b + 1]) + Math.hypot(SEG[a + 2] - SEG[b + 2], SEG[a + 3] - SEG[b + 3])) / 2;
    const I = (SEG[a + 5] + SEG[b + 5]) / 2, v = (1 - Math.exp((-6 * ws * I) / Math.max(1, w))) * Math.min(1, I / 0.3) ** 0.6;
    if (v < 0.04 || nShv >= MAXS * 6) continue;
    const c = (hv ? heatCol(I).map(x => x * 0.5) : pv ? polCol((SEG[a + 10] + SEG[b + 10]) / 2).map(x => x * 0.5) : (fc ? FSH : SHC)[k]).map(x => x * dim);
    for (const j of [a, a + 2, b + 2, a, b + 2, b]) {
      const q = nShv++ * 5;
      SHV[q] = SEG[j]; SHV[q + 1] = SEG[j + 1];
      SHV[q + 2] = c[0] * v; SHV[q + 3] = c[1] * v; SHV[q + 4] = c[2] * v;
    }
  }
  if (!G) return;
  for (const [b, n] of [[G.ib, nInst * 12], [G.sb, nShv * 5]] as [THREE.InterleavedBuffer, number][]) {
    b.clearUpdateRanges();
    b.addUpdateRange(0, Math.max(1, n));
    b.needsUpdate = true;
  }
  G.segG.instanceCount = nInst;
  G.seg.visible = nInst > 0;
  G.shG.setDrawRange(0, nShv);
  G.sheet.visible = nShv > 0;
  lightDirty = true;
}

/* ---------- light: three.js draws beams, glow, bloom and haze ---------- */
const glc = panel.querySelector<HTMLCanvasElement>('canvas.light')!, overC = panel.querySelector<HTMLCanvasElement>('canvas.over')!;
const over = overC.getContext('2d') as CanvasRenderingContext2D;
let G = null as unknown as GLState, lightDirty = true;
// A segment is a quad around its line, with room for caps.
const VS_SEG = `in vec3 position;
in vec4 aSeg;
in vec4 aCol;
in vec4 aCore;
uniform vec2 uRes;
uniform float uHalf;
out vec2 vP;
flat out float vLen;
flat out vec4 vCol, vCore;
void main() {
  vec2 d = aSeg.zw - aSeg.xy;
  float L = length(d);
  vec2 t = L > 1e-4 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  float s = mix(-uHalf, L + uHalf, position.x), q = position.y * uHalf;
  vP = vec2(s, q);
  vLen = L;
  vCol = aCol;
  vCore = aCore;
  vec2 p = (aSeg.xy + t * s + n * q) / uRes * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;
// Mode 0 draws the mid line and the hot core; mode 1 draws the glow.
const FS_SEG = `precision highp float;
in vec2 vP;
flat in float vLen;
flat in vec4 vCol, vCore;
uniform int uMode;
uniform float uWs, uPr;
out vec4 o;
float cover(float w, float d) { return clamp((0.5 * w - d) * uPr + 0.5, 0.0, 1.0); }
void main() {
  float s = vP.x, d = vP.y;
  float e = s < 0.0 ? length(vec2(s, d)) : s > vLen ? length(vec2(s - vLen, d)) : abs(d);
  float a = vCol.a, wt = step(1.5, vCore.a), g = 1.0 + 0.5 * (vCore.a - 2.0 * wt);
  vec3 c;
  if (uMode == 0) {
    float mid = clamp(a * mix(0.08, 0.3, wt) * g, 0.0, 1.0) * cover(3.6 * uWs, e);
    float core = clamp(a * mix(0.32, 1.0, wt) * smoothstep(0.1, 0.5, a), 0.0, 1.0) * cover(1.25 * uWs, e);
    c = vCol.rgb * mid + vCore.rgb * core;
  } else {
    float r = 4.0 * uWs;
    c = vCol.rgb * clamp(a * mix(0.12, 0.5, wt) * g, 0.0, 1.0) * (1.0 - smoothstep(r - 2.0, r + 2.0, e));
  }
  o = vec4(c, 0.0);
}`;
const VS_SHEET = `in vec3 position;
in vec3 aC;
uniform vec2 uRes;
out vec3 vC;
void main() {
  vC = aC;
  vec2 p = position.xy / uRes * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;
const FS_SHEET = `precision highp float;
in vec3 vC;
uniform float uK;
out vec4 o;
void main() { o = vec4(vC * uK, 0.0); }`;
// One triangle covers the screen.
const VS_FULL = `in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
// A straight copy of one target into another.
const FS_COPY = `precision highp float;
in vec2 vUv;
uniform sampler2D uT;
out vec4 o;
void main() { o = texture(uT, vUv); }`;
// Lines, glow, bloom and dust-lit haze add up in linear light.
// The page blend adds the light onto the table.
const FS_COMP = `precision highp float;
in vec2 vUv;
uniform sampler2D uL, uG, uB, uD;
out vec4 o;
${OUTPUT}
void main() {
  vec3 g = texture(uG, vUv).rgb;
  // Haze lights only where the bare glow is; the bloom stays clean.
  vec3 c = texture(uL, vUv).rgb + texture(uB, vUv).rgb * 0.42 + g * texture(uD, vUv).rgb;
  // The shared knee rolls bright light off; dither stops dark banding.
  c = ouDither(ouSrgb(ouKnee(c)), gl_FragCoord.xy);
  o = vec4(c, max(c.r, max(c.g, c.b)));
}`;
// Additive passes sum the light; the rest overwrite their target.
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true };
const raw = (vertexShader: string, fragmentShader: string, uniforms: Record<string, { value: unknown }>, add?: boolean) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false,
  // Quads face either way, so both sides draw.
  side: THREE.DoubleSide,
  ...(add ? ADD : { blending: THREE.NoBlending }),
});
const U = <T,>(v: T) => ({ value: v });
function initGL() {
  try {
    const r = new THREE.WebGLRenderer({ canvas: glc, alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    r.autoClear = false;
    r.setClearColor(0x000000, 0);
    G = { r, cam: new THREE.Camera(), beams: new THREE.Scene(), pass: new THREE.Scene(), t: [], dust: null } as unknown as GLState;
    // Half floats keep bright overlaps from clipping before the end.
    G.type = r.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    // Segments: one quad, many instances.
    const segG = new THREE.InstancedBufferGeometry();
    segG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3));
    segG.setIndex([0, 1, 2, 2, 1, 3]);
    G.ib = new THREE.InstancedInterleavedBuffer(INST, 12).setUsage(THREE.DynamicDrawUsage);
    ['aSeg', 'aCol', 'aCore'].forEach((n, i) => segG.setAttribute(n, new THREE.InterleavedBufferAttribute(G.ib, 4, i * 4)));
    segG.instanceCount = 0;
    G.segG = segG;
    G.segU = { uRes: U(new THREE.Vector2()), uHalf: U(0), uMode: U(0), uWs: U(1), uPr: U(1) };
    G.seg = new THREE.Mesh(segG, raw(VS_SEG, FS_SEG, G.segU, true));
    // Sheets: flat triangles between neighbouring wavelengths.
    const shG = new THREE.BufferGeometry();
    G.sb = new THREE.InterleavedBuffer(SHV, 5).setUsage(THREE.DynamicDrawUsage);
    shG.setAttribute('position', new THREE.InterleavedBufferAttribute(G.sb, 2, 0));
    shG.setAttribute('aC', new THREE.InterleavedBufferAttribute(G.sb, 3, 2));
    shG.setDrawRange(0, 0);
    G.shG = shG;
    G.shU = { uRes: U(new THREE.Vector2()), uK: U(0.42) };
    G.sheet = new THREE.Mesh(shG, raw(VS_SHEET, FS_SHEET, G.shU, true));
    for (const m of [G.sheet, G.seg]) { m.frustumCulled = false; G.beams.add(m); }
    // Screen passes share one triangle and swap materials.
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    G.comp = raw(VS_FULL, FS_COMP, { uL: U(null), uG: U(null), uB: U(null), uD: U(null) });
    G.copy = raw(VS_FULL, FS_COPY, { uT: U(null) });
    G.full = new THREE.Mesh(tri, G.comp);
    // The shared bloom adds onto the glow target.
    // Override: beam glow is not HDR, so a narrow knee lets it all bloom.
    G.bloom = bloomPass(THREE, UnrealBloomPass, { strength: 0.5, radius: 0.55, threshold: 0, knee: 0.01, renderer: r });
    G.full.frustumCulled = false;
    G.pass.add(G.full);
    return true;
  } catch (err) {
    console.warn(err);
    G = null as unknown as GLState;
    return false;
  }
}
// Targets: lines at full size, glow at half, glow plus bloom at half.
function sizeGL() {
  if (!G) return;
  G.r.setPixelRatio(1);
  G.r.setSize(cw, ch, false);
  const dims: [number, number][] = [1, 2, 2].map(d => [Math.max(1, Math.ceil(cw / d)), Math.max(1, Math.ceil(ch / d))]);
  if (!G.t.length) {
    G.t = dims.map(([w, h]) => new THREE.WebGLRenderTarget(w, h, {
      type: G.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false,
    }));
  } else G.t.forEach((t, i) => t.setSize(...dims[i]));
  G.bloom.setSize(cw, ch);
  // The smoke texture is rebuilt at each new size.
  G.dust?.dispose();
  G.dust = new THREE.CanvasTexture(dustC);
  G.dust.colorSpace = THREE.NoColorSpace;
  G.dust.minFilter = THREE.LinearFilter;
  G.dust.generateMipmaps = false;
  lightDirty = true;
}
// Async compile keeps the shader builds off the main thread.
async function warmGL() {
  const jobs = [G.r.compileAsync(G.beams, G.cam)];
  for (const m of [G.copy, G.comp]) { G.full.material = m; jobs.push(G.r.compileAsync(G.pass, G.cam)); }
  try { await Promise.all(jobs); } catch (err) { /* first render compiles instead */ }
}
function pass(mat: THREE.RawShaderMaterial, tg: THREE.WebGLRenderTarget | null) {
  G.full.material = mat;
  G.r.setRenderTarget(tg);
  G.r.render(G.pass, G.cam);
}
function drawLight() {
  const r = G.r, [L, Gw, B] = G.t, ws = clamp(S / 600, 0.75, 1.25);
  G.segU.uRes.value.set(W, H);
  G.shU.uRes.value.set(W, H);
  G.segU.uWs.value = ws;
  for (const [tg, mode, k] of [[L, 0, 0.42], [Gw, 1, 0.35]] as [THREE.WebGLRenderTarget, number, number][]) {
    G.shU.uK.value = k;
    G.segU.uMode.value = mode;
    G.segU.uHalf.value = mode ? 4 * ws + 3 : 1.8 * ws + 1.5;
    G.segU.uPr.value = tg.width / W;
    r.setRenderTarget(tg);
    r.clear();
    r.render(G.beams, G.cam);
  }
  // The shared bloom blends onto a copy, so Gw stays bare glow.
  G.copy.uniforms.uT.value = Gw.texture;
  pass(G.copy, B);
  G.bloom.render(r, B, B, 0, false);
  const u = G.comp.uniforms;
  u.uL.value = L.texture;
  u.uG.value = Gw.texture;
  u.uB.value = B.texture;
  u.uD.value = G.dust;
  pass(G.comp, null);
}
// three.js rebuilds its state after a lost context.
glc.addEventListener('webglcontextrestored', () => {
  geomDirty = true;
  lightDirty = true;
  wake();
});
function glassPath(c: CanvasRenderingContext2D, p: Piece) {
  const g = p.g;
  c.beginPath();
  if (p.kind === 'drop') c.arc(p.x, p.y, g.R, 0, TAU);
  else if (p.kind === 'lens') {
    c.arc(g.ax, g.ay, g.R, p.rot + Math.PI - g.al, p.rot + Math.PI + g.al);
    c.arc(g.bx, g.by, g.R, p.rot - g.al, p.rot + g.al);
  } else if (p.kind === 'dlens') {
    const ux = Math.cos(p.rot), uy = Math.sin(p.rot), vx = -uy, vy = ux;
    c.moveTo(p.x - ux * g.e - vx * g.a, p.y - uy * g.e - vy * g.a);
    c.lineTo(p.x + ux * g.e - vx * g.a, p.y + uy * g.e - vy * g.a);
    c.arc(g.ax, g.ay, g.R, p.rot + Math.PI + g.al, p.rot + Math.PI - g.al, true);
    c.lineTo(p.x - ux * g.e + vx * g.a, p.y - uy * g.e + vy * g.a);
    c.arc(g.bx, g.by, g.R, p.rot + g.al, p.rot - g.al, true);
  } else {
    c.moveTo(g.v[0], g.v[1]);
    for (let i = 2; i < g.v.length; i += 2) c.lineTo(g.v[i], g.v[i + 1]);
  }
  c.closePath();
}
// The local frame puts the piece at the origin, turned with it.
function local(p: Piece) {
  const co = Math.cos(p.rot), si = Math.sin(p.rot);
  ctx.setTransform(pr * co, pr * si, -pr * si, pr * co, pr * p.x, pr * p.y);
}
const SHEEN: [number, string][] = [[0, css(0.97, 0.02, 220, 0.34)], [0.3, css(0.9, 0.03, 220, 0.05)], [0.6, css(0.8, 0.05, 230, 0)], [1, css(0.82, 0.06, 240, 0.12)]];
// Thick glass holds more tint.
const THIN = css(0.7, 0.06, 212, 0.09), MIDT = css(0.52, 0.07, 228, 0.14), DEEP = css(0.4, 0.085, 258, 0.22);
function thickFill(c: CanvasRenderingContext2D, p: Piece) {
  const g = p.g;
  if (p.kind === 'prism') {
    // Vertex 0 is the apex; the glass thickens toward the base.
    const gr = c.createLinearGradient(g.v[0], g.v[1], (g.v[2] + g.v[4]) / 2, (g.v[3] + g.v[5]) / 2);
    gr.addColorStop(0, THIN); gr.addColorStop(0.55, MIDT); gr.addColorStop(1, DEEP);
    return gr;
  }
  // A convex lens is thick in the middle; a concave lens at the rim.
  const gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
  const st = p.kind === 'lens' || p.kind === 'drop' ? [DEEP, MIDT, THIN] : [THIN, MIDT, DEEP];
  st.forEach((s, j) => gr.addColorStop(j / 2, s));
  return gr;
}
// The index view shades glass by n at 550 nm, water to diamond.
const N_LO = 1.3, N_HI = 2.45;
const nRamp = (n: number, a: number) => { const t = clamp((n - N_LO) / (N_HI - N_LO)); return css(0.42 + 0.45 * t, 0.1 + 0.06 * t, 255 - 130 * t, a); };
function indexBody(p: Piece) {
  const c = ctx, n = NWG[p.glass];
  glassPath(c, p);
  c.fillStyle = nRamp(n, 0.55);
  c.fill();
  c.lineWidth = Math.max(1.5, 0.03 * p.r);
  c.strokeStyle = nRamp(n, 1);
  c.stroke();
  // The label sits at the centre of the glass.
  const cx = p.kind === 'prism' ? (p.g.v[0] + p.g.v[2] + p.g.v[4]) / 3 : p.x, cy = p.kind === 'prism' ? (p.g.v[1] + p.g.v[3] + p.g.v[5]) / 3 : p.y;
  const fs = clamp(0.16 * p.r, 10, 22);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(255,255,255,0.92)';
  c.font = `700 ${fs}px "Iosevka Term Slab", ui-monospace, monospace`;
  c.fillText(`n ${n.toFixed(2)}`, cx, cy - fs * 0.45);
  c.font = `600 ${fs * 0.62}px "Iosevka Term Slab", ui-monospace, monospace`;
  c.fillStyle = 'rgba(255,255,255,0.62)';
  c.fillText(GLASSES[p.glass].label.toUpperCase(), cx, cy + fs * 0.55);
}
// The crown breaks into alternating triangular facets around a flat table.
function facets(c: CanvasRenderingContext2D, p: Piece) {
  const { v, n } = p.g, count = v.length / 2;
  const hue = [282, 171, 348][p.cut];
  const point = (j: number, t: number): Pt => [
    p.x + t * (v[j * 2] - p.x), p.y + t * (v[j * 2 + 1] - p.y),
  ];
  c.save();
  c.lineWidth = 0.7;
  c.strokeStyle = edge(0.24);
  for (let j = 0; j < count; j++) {
    const k = (j + 1) % count;
    const shine = 0.5 + 0.5 * (LDX * n[j * 2] + LDY * n[j * 2 + 1]);
    const a = point(j, 1), b = point(k, 1), d = point(j, 0.46), e = point(k, 0.46);
    const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const tri = (x: Pt, y: Pt, z: Pt, light: number) => {
      c.beginPath(); c.moveTo(...x); c.lineTo(...y); c.lineTo(...z); c.closePath();
      c.fillStyle = css(0.34 + light * 0.62, 0.15 - light * 0.09, hue + j * 4, 0.54);
      c.fill(); c.stroke();
    };
    tri(a, mid, d, shine ** 3);
    tri(d, mid, e, 0.12 + 0.7 * (1 - shine));
    tri(e, mid, b, (1 - shine) ** 4);
  }
  c.beginPath();
  for (let j = 0; j < count; j++) c.lineTo(...point(j, 0.46));
  c.closePath();
  c.fillStyle = css(0.58, 0.17, hue, 0.32); c.fill(); c.stroke();
  c.restore();
}
function glassBody(p: Piece, i: number) {
  const c = ctx;
  if (look === 'index') { indexBody(p); return; }
  glassPath(c, p);
  c.fillStyle = thickFill(c, p);
  c.fill();
  if (p.kind === 'gem') facets(c, p);
  // An inner rim and the passing light brighten the glass.
  c.save();
  c.clip();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = RIMIN;
  for (const w of [0.34, 0.2, 0.09]) {
    c.lineWidth = w * p.r * (p.kind === 'prism' ? 1 : 0.8);
    c.stroke();
  }
  // The key light glints on the near faces.
  // The far faces show its faint inner reflection.
  const r = p.r, sh = c.createLinearGradient(p.x + LDX * r, p.y + LDY * r, p.x - LDX * r, p.y - LDY * r);
  SHEEN.forEach(([t, s]) => sh.addColorStop(t, s));
  c.strokeStyle = sh;
  c.lineWidth = Math.max(1.5, 0.07 * r);
  c.stroke();
  const big = 0.17 * S;
  for (let n = 0; n < nGl; n++) {
    const o = n * GS;
    if (GLI[o + 4] !== i) continue;
    const a = GLI[o + 3] ** 0.8, k = GLI[o + 2];
    if (a < 0.2) continue;
    c.globalAlpha = a * (k < 0 ? 0.16 : 0.022);
    c.drawImage(SPR[k < 0 ? WCI : k], GLI[o] - big, GLI[o + 1] - big, big * 2, big * 2);
  }
  c.restore();
}
function mirrorBody(p: Piece) {
  const c = ctx, g = p.g, nx = -Math.sin(p.rot), ny = Math.cos(p.rot), t = g.th / 2;
  const gr = c.createLinearGradient(p.x - nx * t, p.y - ny * t, p.x + nx * t, p.y + ny * t);
  gr.addColorStop(0, css(0.4, 0.02, 255));
  gr.addColorStop(0.28, css(0.8, 0.025, 240));
  gr.addColorStop(0.5, css(0.97, 0.012, 225));
  gr.addColorStop(0.72, css(0.7, 0.025, 245));
  gr.addColorStop(1, css(0.3, 0.025, 258));
  glassPath(c, p);
  c.fillStyle = gr;
  c.fill();
}
// A curved mirror has four backing ribs and a silver face.
function arcBody(p: Piece) {
  const c = ctx, g = p.g, n = 4, gap = Math.min(0.08, 3 / g.R), len = (2 * g.al - gap * (n - 1)) / n;
  c.fillStyle = TONE[p.kind];
  c.beginPath();
  for (let j = 0; j < n; j++) {
    const a0 = g.A - g.al + j * (len + gap), a1 = a0 + len;
    c.moveTo(g.cx + Math.cos(a0) * g.R, g.cy + Math.sin(a0) * g.R);
    c.arc(g.cx, g.cy, g.R, a0, a1);
    c.arc(g.cx, g.cy, g.Rb, a1, a0, true);
    c.closePath();
  }
  c.fill();
  c.strokeStyle = TONE.face;
  c.lineWidth = Math.max(1.8, 0.004 * S);
  c.lineCap = 'butt';
  c.beginPath();
  c.arc(g.cx, g.cy, g.R, g.A - g.al, g.A + g.al);
  c.stroke();
}
// A sensor pad: a slab, a dark sensing face, lime end caps.
function padBody(p: Piece) {
  const c = ctx, g = p.g, L = g.L, hh = g.th / 2, cap = L * 0.1;
  local(p);
  const slab = new Path2D();
  slab.rect(-L, -hh, 2 * L, 2 * hh);
  // Three slots cut through the back of the slab.
  for (let j = -1; j <= 1; j++) slab.rect(j * L * 0.4 - L * 0.03, hh * 0.25, L * 0.06, hh * 0.45);
  c.fillStyle = TONE.pad;
  c.fill(slab, 'evenodd');
  c.fillStyle = TONE.padFace;
  c.fillRect(-L + cap, -hh, 2 * (L - cap), hh * 0.9);
  c.fillStyle = p.kind === 'gram' ? TONE.gram : TONE.sens;
  c.fillRect(-L, -hh, cap, 2 * hh);
  c.fillRect(L - cap, -hh, cap, 2 * hh);
  c.setTransform(pr, 0, 0, pr, 0, 0);
}
// Wireframe draws each piece as thin outlines with vertex marks.
const WIRE = css(0.9, 0.04, 235, 0.85), WIRE_DIM = css(0.9, 0.04, 235, 0.28);
function outline(c: CanvasRenderingContext2D, p: Piece) {
  const g = p.g;
  if (curved(p)) {
    c.beginPath();
    c.arc(g.cx, g.cy, g.R, g.A - g.al, g.A + g.al);
    c.arc(g.cx, g.cy, g.Rb, g.A + g.al, g.A - g.al, true);
    c.closePath();
  } else glassPath(c, p);
}
function marks(c: CanvasRenderingContext2D, xs: ArrayLike<number>) {
  c.fillStyle = WIRE;
  for (let j = 0; j < xs.length; j += 2) c.fillRect(xs[j] - 2, xs[j + 1] - 2, 4, 4);
}
function wireBody(p: Piece) {
  const c = ctx, g = p.g;
  c.setTransform(pr, 0, 0, pr, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.lineWidth = 1.25;
  c.lineJoin = 'miter';
  c.strokeStyle = p.kind === 'sensor' ? TONE.sens : p.kind === 'gram' ? TONE.gram : WIRE;
  outline(c, p);
  c.stroke();
  // Lenses and curved mirrors show their axis as a dashed line.
  if (p.kind === 'lens' || p.kind === 'dlens' || curved(p)) {
    const ux = curved(p) ? g.axx : Math.cos(p.rot), uy = curved(p) ? g.axy : Math.sin(p.rot), L = p.r * 1.7;
    c.strokeStyle = WIRE_DIM;
    c.lineWidth = 1;
    c.setLineDash([3, 5]);
    c.beginPath();
    c.moveTo(p.x - ux * L, p.y - uy * L);
    c.lineTo(p.x + ux * L, p.y + uy * L);
    c.stroke();
    c.setLineDash([]);
  }
  if (p.kind === 'prism') {
    // An inset copy gives the glass its depth.
    const v = g.v, ins = 0.8;
    c.strokeStyle = WIRE_DIM;
    c.beginPath();
    for (let e = 0; e < 3; e++) c.lineTo(p.x + (v[2 * e] - p.x) * ins, p.y + (v[2 * e + 1] - p.y) * ins);
    c.closePath();
    c.stroke();
    marks(c, v);
  } else if (g.v) marks(c, g.v);
  else marks(c, [p.x, p.y]);
}
function drawBody(p: Piece, i: number) {
  if (p.kind === 'source') return;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  if (wire) return wireBody(p);
  if (isGlass(p)) glassBody(p, i);
  else if (p.kind === 'mirror') mirrorBody(p);
  else if (isPad(p)) padBody(p);
  else arcBody(p);
}
// Two bright faces and a travelling glint make the chrome read.
function chrome(p: Piece, half: number, path: () => void) {
  const c = ctx, ux = Math.cos(p.rot), uy = Math.sin(p.rot);
  const gr = c.createLinearGradient(p.x - ux * half, p.y - uy * half, p.x + ux * half, p.y + uy * half);
  const k = clamp(0.5 - 0.35 * (ux * LDX + uy * LDY));
  gr.addColorStop(0, 'rgba(255,255,255,0.05)');
  gr.addColorStop(clamp(k - 0.18), 'rgba(255,255,255,0.08)');
  gr.addColorStop(k, 'rgba(255,255,255,0.5)');
  gr.addColorStop(clamp(k + 0.18), 'rgba(255,255,255,0.08)');
  gr.addColorStop(1, 'rgba(255,255,255,0.05)');
  c.lineWidth = 1;
  c.strokeStyle = gr;
  path();
  c.stroke();
}
function rims(p: Piece) {
  if (p.kind === 'source') return;
  const c = ctx, g = p.g;
  if (wire && !isPad(p)) return;
  if (p.kind === 'gram') return;
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 1;
  c.lineCap = 'round';
  if (p.kind === 'mirror') { chrome(p, g.L, () => glassPath(c, p)); return; }
  if (curved(p)) {
    chrome(p, p.r, () => { c.beginPath(); c.arc(g.cx, g.cy, g.R, g.A - g.al, g.A + g.al); });
    return;
  }
  if (p.kind === 'sensor') {
    // The face shows its exposure as a strip of light.
    if (!p.pc) return;
    local(p);
    c.imageSmoothingEnabled = true;
    c.drawImage(p.pc as HTMLCanvasElement, (NBIN / 2) * (1 - 1 / SPAN), NBIN / 2, NBIN / SPAN, 1, -g.L, -g.th / 2, 2 * g.L, g.th * 0.45);
    c.setTransform(pr, 0, 0, pr, 0, 0);
    return;
  }
  if (p.kind === 'prism') {
    const v = g.v, n = g.n;
    c.lineWidth = 1.15;
    for (let e = 0; e < 3; e++) {
      const f = (e + 1) % 3, dl = n[2 * e] * LDX + n[2 * e + 1] * LDY, lam = Math.max(0, dl);
      // Schlick's Fresnel: a face at a graze to the light catches more.
      const fr = 0.04 + 0.96 * (1 - Math.abs(dl)) ** 5;
      c.strokeStyle = edge(0.16 + 0.5 * lam + 0.34 * fr);
      c.beginPath();
      c.moveTo(v[2 * e], v[2 * e + 1]);
      c.lineTo(v[2 * f], v[2 * f + 1]);
      c.stroke();
    }
    // An inset outline gives the glass its thickness.
    const ins = Math.max(0.3, 1 - (0.028 * S) / (p.r / 2));
    c.strokeStyle = edge(0.06);
    c.lineWidth = 1;
    c.beginPath();
    for (let e = 0; e < 3; e++) c.lineTo(p.x + (v[2 * e] - p.x) * ins, p.y + (v[2 * e + 1] - p.y) * ins);
    c.closePath();
    c.stroke();
    const r = 0.016 * S * p.z;
    for (let e = 0; e < 3; e++) {
      const vx = v[2 * e] - p.x, vy = v[2 * e + 1] - p.y, lam = Math.max(0, -(vx * LDX + vy * LDY) / p.r);
      c.globalAlpha = 0.25 + 0.5 * (1 - lam);
      c.drawImage(SPR[WHITE], v[2 * e] - r, v[2 * e + 1] - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
    return;
  }
  const gr = c.createLinearGradient(p.x + LDX * p.r, p.y + LDY * p.r, p.x - LDX * p.r, p.y - LDY * p.r);
  gr.addColorStop(0, edge(0.85));
  gr.addColorStop(0.45, edge(0.28));
  gr.addColorStop(1, edge(0.16));
  c.lineWidth = 1.15;
  c.strokeStyle = gr;
  glassPath(c, p);
  c.stroke();
  // A crescent of light rides inside the lit face.
  c.save();
  c.translate(p.x, p.y);
  c.scale(0.8, 0.86);
  c.translate(-p.x, -p.y);
  const gc = c.createLinearGradient(p.x + LDX * p.r, p.y + LDY * p.r, p.x, p.y);
  gc.addColorStop(0, edge(0.32));
  gc.addColorStop(1, edge(0));
  c.strokeStyle = gc;
  c.lineWidth = 1.2;
  glassPath(c, p);
  c.stroke();
  c.restore();
}
// Corner radii run clockwise from the top left.
function rrect(q: Path2D, x: number, y: number, w: number, h: number, [a, b, c, d]: [number, number, number, number]) {
  q.moveTo(x + a, y);
  q.arcTo(x + w, y, x + w, y + h, b);
  q.arcTo(x + w, y + h, x, y + h, c);
  q.arcTo(x, y + h, x, y, d);
  q.arcTo(x, y, x + w, y, a);
  q.closePath();
}
// The lamp is a shaded housing with fins and a bright bezel.
function drawSource(p: Piece) {
  const c = over, g = p.g, hw = g.hw, hh = g.hh, co = Math.cos(p.rot), si = Math.sin(p.rot);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.setTransform(pr * co, pr * si, -pr * si, pr * co, pr * p.x, pr * p.y);
  const rr = hh * 0.42, path = new Path2D();
  rrect(path, -hw, -hh, hw * 2, hh * 2, [rr, rr, rr, rr]);
  if (wire) {
    // The wire lamp is its outline, fins, bezel and lens.
    c.lineWidth = 1.25 / pr;
    c.strokeStyle = WIRE;
    c.stroke(path);
    c.beginPath();
    for (let i = 0; i < 4; i++) { const x = -hw * (0.78 - i * 0.14); c.moveTo(x, -hh * 0.62); c.lineTo(x, hh * 0.62); }
    c.moveTo(hw * 0.5, -hh);
    c.lineTo(hw * 0.5, hh);
    c.stroke();
    c.beginPath();
    c.ellipse(hw * 0.97, 0, hh * 0.16, hh * 0.5, 0, 0, TAU);
    c.stroke();
  } else {
  const gr = c.createLinearGradient(0, -hh, 0, hh);
  gr.addColorStop(0, css(0.4, 0.02, 255));
  gr.addColorStop(0.18, css(0.29, 0.018, 260));
  gr.addColorStop(0.7, css(0.19, 0.015, 264));
  gr.addColorStop(1, css(0.13, 0.012, 266));
  c.fillStyle = gr;
  c.fill(path);
  // Each fin is a dark groove with a lit edge.
  c.lineWidth = 1;
  c.strokeStyle = css(0.1, 0.012, 266, 0.9);
  c.beginPath();
  for (let i = 0; i < 4; i++) { const x = -hw * (0.78 - i * 0.14); c.moveTo(x, -hh * 0.62); c.lineTo(x, hh * 0.62); }
  c.stroke();
  c.strokeStyle = css(0.5, 0.02, 250, 0.35);
  c.beginPath();
  for (let i = 0; i < 4; i++) { const x = -hw * (0.78 - i * 0.14) + 1; c.moveTo(x, -hh * 0.62); c.lineTo(x, hh * 0.62); }
  c.stroke();
  const bz = c.createLinearGradient(0, -hh, 0, hh);
  bz.addColorStop(0, css(0.62, 0.02, 245));
  bz.addColorStop(0.5, css(0.36, 0.02, 255));
  bz.addColorStop(1, css(0.22, 0.02, 262));
  c.fillStyle = bz;
  const bez = new Path2D();
  rrect(bez, hw * 0.5, -hh, hw * 0.5, hh * 2, [0, rr, rr, 0]);
  c.fill(bez);
  c.strokeStyle = css(0.82, 0.03, 235, 0.3);
  c.stroke(path);
  c.fillStyle = css(0.12, 0.01, 265);
  c.beginPath();
  c.ellipse(hw * 0.97, 0, hh * 0.16, hh * 0.5, 0, 0, TAU);
  c.fill();
  c.fillStyle = css(0.98, 0.02, 95);
  c.beginPath();
  c.ellipse(hw * 0.98, 0, hh * 0.09, hh * 0.32, 0, 0, TAU);
  c.fill();
  }
  // The aperture glows where the beam leaves.
  c.globalCompositeOperation = 'lighter';
  c.setTransform(pr, 0, 0, pr, 0, 0);
  for (const [r, a] of [[0.045, 0.9], [0.13, 0.22]]) {
    const R = r * S;
    c.globalAlpha = a;
    c.drawImage(SPR[WCI], g.ex - R, g.ey - R, R * 2, R * 2);
  }
  c.globalAlpha = 1;
}
// Pictures stack from the top left corner, under the shell's top row.
const pipR = () => clamp(0.12 * S, 54, 92);
// The picture rides behind its pad, where no light lands.
// A tap on the picture enlarges it.
// It sits outside the selection ring, on the spot that covers the least light.
// The back of the pad wins a tie.
const PIP_SIDES = [-Math.PI / 2, -Math.PI / 4, (-3 * Math.PI) / 4, 0, Math.PI, Math.PI / 4, (3 * Math.PI) / 4, Math.PI / 2];
let pipStamp = 0;
function litNear(x: number, y: number, r: number) {
  let sum = 0;
  for (let i = 0; i < nSeg; i++) {
    const o = i * SG, I = SEG[o + 5];
    if (I < 0.05) continue;
    const ax = SEG[o], ay = SEG[o + 1], dx = SEG[o + 2] - ax, dy = SEG[o + 3] - ay, ll = dx * dx + dy * dy || 1;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / ll);
    if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < r) sum += I;
  }
  return sum;
}
function pipAt(p: Piece): Point {
  if (p.pipAt && p.pipStamp === pipStamp) return p.pipAt;
  const rp0 = pipR() * clamp(p.k, 0.75, 1.4), rp = p.big ? Math.max(rp0, Math.min(rp0 * 2.2, 0.3 * S)) : rp0, d0 = ringR(p) + rp + 8, m = rp + 10;
  const top = Math.max(m, safeT + m), bot = Math.max(top, H - pipB - m);
  let best = null as unknown as Point, cost = Infinity;
  for (const f of [1, 1.6]) {
    PIP_SIDES.forEach((a, j) => {
      const t = p.rot + a, d = d0 * f;
      const x = clamp(p.x + Math.cos(t) * d, m, Math.max(m, W - m)), y = clamp(p.y + Math.sin(t) * d, top, bot);
      // A spot over the pad's ring costs most, then light it hides.
      const c = (Math.hypot(x - p.x, y - p.y) < d0 - 2 ? 100 : 0) + litNear(x, y, rp + 4) * 10 + j * 0.01 + (f - 1) * 0.5;
      if (c < cost) { cost = c; best = [x, y, rp]; }
    });
  }
  p.pipAt = best;
  p.pipStamp = pipStamp;
  return best;
}
// The readout names the band of light that lands on the pad.
function pipBand(p: Piece) {
  const i = pieces.indexOf(p), w = new Float32Array(NT);
  let white = 0, top = 0;
  for (let h = 0; h < nSH; h++) {
    const o = h * SHK;
    if (SH[o] !== i) continue;
    if (SH[o + 2] < 0) white += SH[o + 3]; else w[SH[o + 2]] += SH[o + 3];
  }
  for (let k = 0; k < NT; k++) top = Math.max(top, w[k]);
  if (white > top * 3 && white > 0.02) return elem ? elem.label.toUpperCase() : 'WHITE';
  if (top < 0.01) return '';
  let lo = Infinity, hi = 0;
  for (let k = 0; k < NT; k++) if (w[k] > top * 0.15) { lo = Math.min(lo, LAM[k]); hi = Math.max(hi, LAM[k]); }
  const a = Math.round(lo * 1000), b = Math.round(hi * 1000), tag = elem ? `${elem.sym} ` : '';
  return a === b ? `${tag}${a} NM` : `${tag}${a}–${b} NM`;
}
function drawPip(p: Piece) {
  if (!p.pc) return;
  const c = over, g = p.g, [x, y, rp] = pipAt(p), ink = p.kind === 'gram' ? TONE.gram : TONE.sens;
  if (rp < 4) return;
  c.setTransform(pr, 0, 0, pr, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  // A thin lime lead joins the pad to its picture.
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
  if (d > rp + g.th) {
    c.strokeStyle = ink;
    c.globalAlpha = 0.45;
    c.lineWidth = 1.25;
    c.lineCap = 'butt';
    c.beginPath();
    c.moveTo(p.x + (dx / d) * g.th * 0.6, p.y + (dy / d) * g.th * 0.6);
    c.lineTo(x - (dx / d) * (rp + 6), y - (dy / d) * (rp + 6));
    c.stroke();
    c.globalAlpha = 1;
  }
  c.fillStyle = TONE.pipBg;
  c.beginPath();
  c.arc(x, y, rp, 0, TAU);
  c.fill();
  // The card fills the span of the pad.
  // The reticle is cut into the card.
  const k = rp / SPAN, cx = x - k, cy = y - 0.72 * k;
  c.fillStyle = TONE.pipCard;
  c.fillRect(cx, cy, 2 * k, 1.44 * k);
  c.save();
  c.beginPath();
  c.rect(cx, cy, 2 * k, 1.44 * k);
  c.clip();
  c.strokeStyle = TONE.pipLine;
  c.lineWidth = 1;
  c.beginPath();
  // The spectrogram draws its own scale instead of the reticle.
  const gap = p.kind === 'gram' ? Infinity : rp * 0.1;
  if (gap < Infinity) {
    c.moveTo(cx, y); c.lineTo(x - gap, y); c.moveTo(x + gap, y); c.lineTo(cx + 2 * k, y);
    c.moveTo(x, cy); c.lineTo(x, y - gap); c.moveTo(x, y + gap); c.lineTo(x, cy + 1.44 * k);
    for (let j = -4; j <= 4; j++) { if (!j) continue; const tx = x + (j / 5) * k; c.moveTo(tx, y - 3); c.lineTo(tx, y + 3); }
  }
  c.stroke();
  c.globalCompositeOperation = 'lighter';
  if (p.kind === 'gram') gramLines(p, cx, cy, 2 * k, 1.44 * k);
  else {
    // Exposure adds light.
    // A wider copy is the scatter off the card.
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(p.pc as HTMLCanvasElement, x - rp, y - rp, rp * 2, rp * 2);
    c.globalAlpha = 0.22;
    c.drawImage(p.pc as HTMLCanvasElement, x - rp * 1.25, y - rp * 1.25, rp * 2.5, rp * 2.5);
  }
  c.restore();
  // The frame is a band with four cuts, in the pad's ink.
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.strokeStyle = ink;
  c.lineWidth = 4;
  const cut = 6 / rp;
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2 - Math.PI / 4;
    c.beginPath();
    c.arc(x, y, rp + 2, a + cut, a + Math.PI / 2 - cut);
    c.stroke();
  }
  const band = pipBand(p);
  if (!band) return;
  c.font = `600 ${p.big ? 12 : 10}px "Iosevka Term Slab", ui-monospace, monospace`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.fillText(band, x, y + rp * 0.82);
}
// The spectrogram: one sharp line per wavelength that lands, violet left.
// Ticks stand every 50 nm.
function gramLines(p: Piece, x0: number, y0: number, w: number, h: number) {
  const c = over, i = pieces.indexOf(p), bin = new Float32Array(NT);
  for (let n = 0; n < nSH; n++) {
    const o = n * SHK;
    if (SH[o] !== i) continue;
    if (SH[o + 2] < 0) for (const [k, wt] of SPLIT) bin[k] += SH[o + 3] * wt; else bin[SH[o + 2]] += SH[o + 3];
  }
  // The scale widens for lines past the visible bins.
  let l0 = LAM[0], l1 = LAM[NK - 1];
  if (elem) for (const [k] of elem.ks) { l0 = Math.min(l0, LAM[k] - 0.01); l1 = Math.max(l1, LAM[k] + 0.01); }
  const px = (l: number) => x0 + w * 0.06 + (w * 0.88 * (l - l0)) / (l1 - l0);
  const top = y0 + h * 0.14, bot = y0 + h * 0.72, lw = Math.max(1.2, (w * 0.88) / NK * 0.42);
  c.lineCap = 'butt';
  for (let k = 0; k < NT; k++) {
    const v = 1 - Math.exp(-bin[k] * 5);
    if (v < 0.01 || k === NK) continue;
    const [r, gg, b] = COL[k], xk = px(LAM[k]), lk = k > NK ? Math.max(1.2, lw * 0.5) : lw;
    c.globalAlpha = v;
    c.strokeStyle = `rgb(${r},${gg},${b})`;
    c.lineWidth = lk;
    c.beginPath(); c.moveTo(xk, top); c.lineTo(xk, bot); c.stroke();
    c.globalAlpha = v * 0.35;
    c.lineWidth = lk * 3.2;
    c.beginPath(); c.moveTo(xk, top); c.lineTo(xk, bot); c.stroke();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = TONE.pipLine;
  c.lineWidth = 1;
  c.beginPath();
  for (let l = 0.45; l < l1; l += 0.05) { const xk = px(l); c.moveTo(xk, bot + 2); c.lineTo(xk, bot + 6); }
  c.moveTo(px(l0), bot + 2); c.lineTo(px(l1), bot + 2);
  c.stroke();
}
// The picture under the pointer, if any.
function pipHit(x: number, y: number) {
  for (let i = pieces.length - 1; i > 0; i--) {
    const q = pieces[i];
    if (!isPad(q) || !q.pc || q.dying) continue;
    const [px, py, rp] = pipAt(q);
    if (Math.hypot(x - px, y - py) < rp + 4) return q;
  }
  return null;
}
const ringR = (p: Piece) => p.r + Math.max(12, 0.045 * S);
const knobA = (p: Piece) => (p.kind === 'source' ? p.rot + Math.PI : p.rot - Math.PI / 2);
const ringOf = (p: Piece): HandleRing => ({ x: p.x, y: p.y, R: ringR(p) });
/* ---------- the lamp's focus and brightness arcs ---------- */
// Tom, 2026-12-13: arcs on the lamp's ring set brightness and focus.
// Brightness sits on one side, focus on the other; the focus dot only shows.
// Focus 0 is a straight beam; 1 brings the light to a point at the ring.
const LAMP_KEY = 'stimming.prism.lamp', BR0 = 0.25, BR1 = 2, ARC = 0.9, FAR = 1.5;
try {
  const v = JSON.parse(localStorage.getItem(LAMP_KEY) || '{}');
  pieces[0].focus = clamp(+v.f || 0);
  pieces[0].bright = clamp(+v.b || 1, BR0, BR1);
} catch { /* storage is optional */ }
const saveLamp = (p: Piece) => { try { localStorage.setItem(LAMP_KEY, JSON.stringify({ f: p.focus, b: p.bright })); } catch { /* storage is optional */ } };
// The focus distance from the lamp's centre, in units of S; 0 is none.
const lampFocusAt = (p: Piece) => (p.focus > 0 ? ringR(p) / S + (1 - p.focus) * FAR : 0);
function focusAt(p: Piece) {
  const t = Math.max(ringR(p), lampFocusAt(p) * S);
  return [p.x + Math.cos(p.rot) * t, p.y + Math.sin(p.rot) * t];
}
// Each arc spans a side of the ring, centred square to the beam.
// The focus arc fills the other way, so both grow toward the beam.
const LAMP_MODES = ['bright', 'focus'] as const;
const lampArcs = (p: Piece): HandleArc[] => [
  { mid: p.rot - Math.PI / 2, span: ARC, dir: 1, v: (p.bright - BR0) / (BR1 - BR0), label: 'LIGHT' },
  { mid: p.rot + Math.PI / 2, span: ARC, dir: -1, v: p.focus, label: 'FOCUS' },
];
function lampHit(p: Piece, x: number, y: number, band: number): 'focus' | 'bright' | null {
  if (p.kind !== 'source') return null;
  return LAMP_MODES[handleArcHit(ringOf(p), lampArcs(p), x, y, band)] ?? null;
}
function lampDrag(p: Piece, mode: 'focus' | 'bright', x: number, y: number) {
  const v = arcValue(ringOf(p), lampArcs(p)[LAMP_MODES.indexOf(mode)], x, y);
  if (mode === 'bright') p.bright = BR0 + v * (BR1 - BR0);
  else p.focus = v < 0.02 ? 0 : v;
  if (p.base) saveLamp(p);
  phoTune();
  geomDirty = true;
  wake();
}
function lampRing(p: Piece, A: number) {
  const c = over, r = ringOf(p);
  for (const s of lampArcs(p)) HD[+coarse].arc(c, r, s, A);
  if (p.focus <= 0) return;
  // The focus point shows where the light comes to a point.
  const [fx, fy] = focusAt(p), h = HD[+coarse].box;
  c.save();
  c.lineWidth = 1;
  c.strokeStyle = FOC(0.5 * A);
  c.setLineDash([3, 4]);
  c.beginPath();
  c.moveTo(p.g.ex, p.g.ey);
  c.lineTo(fx, fy);
  c.stroke();
  c.setLineDash([]);
  c.lineCap = 'square';
  c.beginPath();
  c.moveTo(fx - h, fy); c.lineTo(fx + h, fy);
  c.moveTo(fx, fy - h); c.lineTo(fx, fy + h);
  c.lineWidth = 3.5;
  c.strokeStyle = `rgba(7,6,12,${0.7 * A})`;
  c.stroke();
  c.lineWidth = 1.5;
  c.strokeStyle = `rgba(255,255,255,${A})`;
  c.stroke();
  c.restore();
}
// The size grip rides the ring opposite the remove button.
function gripAt(p: Piece) {
  if (p.kind === 'source') return null;
  const R = ringR(p), ka = knobA(p), from = p.slot ?? 0;
  for (const j of [3 - from, ...[0, 1, 2, 3].filter(j => j !== from && j !== 3 - from)]) {
    const a = SLOTS[j], x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R;
    if (Math.abs(wrapA(a - ka)) > 0.5 && x > 12 && x < W - 12 && y > 12 && y < H - 12) return [x, y, a];
  }
  return null;
}
function ring(p: Piece) {
  const c = over, A = ringA, r = ringOf(p), ka = knobA(p), hd = HD[+coarse];
  c.setTransform(pr, 0, 0, pr, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  hd.ring(c, r, A);
  // The readout gives the piece's turn in whole degrees.
  const deg = Math.round(((p.rot / D2R) % 360 + 360) % 360) % 360;
  hd.ticks(c, r, ka, p.snap !== null, turnA, A, `${deg}°`);
  if (p.kind === 'source') lampRing(p, A);
  hd.knob(c, r, ka, A, turnA > 0.01);
  const gp = gripAt(p);
  if (gp) hd.grip(c, gp[0], gp[1], gp[2], A);
}
// Edge strips and small glints add onto the table under the light.
function edgeLight() {
  const c = ctx, dep = EDEP * S;
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = true;
  for (let s = 0; s < 4; s++) {
    if (!STRIP[s].on) continue;
    const [tx, ty, ix, iy, ox, oy] = SIDE[s];
    c.setTransform(pr * tx, pr * ty, pr * ix, pr * iy, pr * ox * W, pr * oy * H);
    c.drawImage(STRIP[s].c, 0, 0, s & 1 ? H : W, dep);
  }
  c.setTransform(pr, 0, 0, pr, 0, 0);
  const r0 = 0.02 * S;
  for (let n = 0; n < nGl; n++) {
    const o = n * GS, a = GLI[o + 3] ** 0.8, k = GLI[o + 2];
    if (a < 0.2) continue;
    const r = r0 * (0.5 + 0.5 * a);
    if (k < 0) {
      c.globalAlpha = a * 0.45;
      c.drawImage(SPR[WCI], GLI[o] - r, GLI[o + 1] - r, r * 2, r * 2);
      continue;
    }
    // A coloured exit streaks along the face, in its own wavelength.
    const nx = GLI[o + 5], ny = GLI[o + 6];
    c.setTransform(pr * -ny * 2.6, pr * nx * 2.6, pr * nx * 0.55, pr * ny * 0.55, pr * GLI[o], pr * GLI[o + 1]);
    c.globalAlpha = a * 0.13;
    c.drawImage(SPR[k], -r, -r, r * 2, r * 2);
  }
  c.setTransform(pr, 0, 0, pr, 0, 0);
  c.globalAlpha = 1;
}
// Each shown picture gets one glass ring.
const pipsEl = panel.querySelector<HTMLElement>('.pips')!, glass: HTMLElement[] = [];
function placeGlass() {
  const shown = pieces.filter(q => isPad(q) && q.pc);
  while (glass.length < shown.length) glass.push(pipsEl.appendChild(document.createElement('i')));
  glass.forEach((el, k) => {
    const q = shown[k];
    el.hidden = !q;
    if (!q) return;
    const [x, y, rp] = pipAt(q), R = rp + 34, key = `${x}|${y}|${rp}`;
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    el.style.width = el.style.height = `${R * 2}px`;
    el.style.transform = `translate(${x - R}px, ${y - R}px)`;
    el.style.setProperty('--hole', `${((rp + 3) / R) * 100}%`);
  });
}
// The wire table carries a faint dot grid.
let gridPat: CanvasPattern | null = null, gridPr = 0;
function dotGrid(c: CanvasRenderingContext2D) {
  if (!gridPat || gridPr !== pr) {
    const [t, tx] = mk(), step = Math.round(28 * pr), d = Math.max(1, Math.round(pr));
    t.width = t.height = step;
    tx.fillStyle = css(0.9, 0.03, 240, 0.13);
    tx.fillRect(0, 0, d, d);
    gridPat = c.createPattern(t, 'repeat') as CanvasPattern;
    gridPr = pr;
  }
  c.fillStyle = gridPat;
  c.fillRect(0, 0, cw, ch);
}
// Pick against the traced segments so reflections can be inspected too.
function pickPath(x: number, y: number) {
  let bin = -1, best = 14;
  for (let o = 0; o < nSeg * SG; o += SG) {
    const k = SEG[o + 4];
    if (k < 0 || k === WHITE || k >= NT) continue;
    const ax = SEG[o], ay = SEG[o + 1], dx = SEG[o + 2] - ax, dy = SEG[o + 3] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    const dist = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    if (dist < best) { best = dist; bin = k; }
  }
  return bin;
}

function drawPaths(c: CanvasRenderingContext2D) {
  c.save();
  c.globalCompositeOperation = 'source-over';
  c.lineCap = 'round';
  let longest = 0, tx = 0, ty = 0;
  // Draw the selected wavelength last, over the other branches.
  for (let pass = 0; pass <= Number(pathBin >= 0); pass++) {
    for (let o = 0; o < nSeg * SG; o += SG) {
      const k = SEG[o + 4], chosen = pathBin >= 0 && k === pathBin;
      if (chosen !== (pass === 1)) continue;
      const x = SEG[o], y = SEG[o + 1], u = SEG[o + 2], v = SEG[o + 3];
      const colour = (chosen ? CORE : COL)[k < 0 ? WCI : k];
      c.strokeStyle = c.fillStyle = `rgb(${colour.join(',')})`;
      const dim = pathBin >= 0 && !chosen && k >= 0;
      c.globalAlpha = Math.min(1, Math.sqrt(SEG[o + 5]) * 1.35) * (dim ? 0.14 : 1);
      c.lineWidth = chosen ? 2 : k < 0 ? 1.4 : 0.9;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
      if (!chosen) continue;
      if (SEG[o + 9] < 1000) {
        c.beginPath();
        c.arc(u, v, 2.6, 0, Math.PI * 2);
        c.fill();
      }
      const weight = Math.hypot(u - x, v - y) * SEG[o + 5];
      if (weight > longest) { longest = weight; tx = (x + u) / 2; ty = (y + v) / 2; }
    }
  }
  if (longest) {
    c.globalAlpha = 1;
    c.font = '12px monospace';
    c.textAlign = 'center';
    c.lineWidth = 4;
    c.strokeStyle = '#080910';
    c.fillStyle = `rgb(${CORE[pathBin].join(',')})`;
    const nm = `${Math.round(LAM[pathBin] * 1000)} nm`;
    tx = clamp(tx, 32, W - 32);
    ty = clamp(ty - 12, safeT + 16, H - safeB - 8);
    c.strokeText(nm, tx, ty);
    c.fillText(nm, tx, ty);
  } else pathBin = -1;
  c.restore();
}
let geomDirty = true, slowN = 0, tableDirty = true;
function canSolve() {
  if (look !== 'waves' || phoFail) return false;
  return !ptrs.size && !tween && !viewTween && !carry && !pieces.some(p => p.spin || p.zp < 1);
}
function render() {
  pipStamp++;
  if (geomDirty) {
    pieces.forEach(build);
    trace();
    expose();
    for (const p of pieces) if (p.kind === 'sensor') develop(p); else if (p.kind === 'gram') p.pc ||= true;
    if (look !== 'paths') { pack(); bleed(); }
    geomDirty = false;
    voiceTrack();
    phoDirty = true;
  }
  const beams = look !== 'paths' && !(canSolve() && !phoDirty && photon?.completed);
  halo.hidden = !beams;
  const c = ctx, n = pieces.length;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'copy';
  c.globalAlpha = 1;
  c.drawImage(bgB || bgC, 0, 0);
  if (wire) dotGrid(c);
  c.setTransform(pr, 0, 0, pr, 0, 0);
  for (let i = 1; i < n; i++) drawBody(pieces[i], i);
  c.setTransform(pr, 0, 0, pr, 0, 0);
  for (let i = 1; i < n; i++) rims(pieces[i]);
  if (look === 'paths') drawPaths(c);
  else if (beams) {
    edgeLight();
    if (G && lightDirty) { drawLight(); lightDirty = false; }
  }
  // The lamp, pictures and ring sit over the light.
  over.setTransform(1, 0, 0, 1, 0, 0);
  over.clearRect(0, 0, cw, ch);
  for (const p of pieces) if (p.kind === 'source') drawSource(p);
  for (let i = 1; i < n; i++) if (isPad(pieces[i])) drawPip(pieces[i]);
  placeGlass();
  if (sel >= 0 && ringA > 0) ring(pieces[sel]);
  placeDrop();
}

/* ---------- the remove button ---------- */
// It rides the selection ring at a diagonal clear of the knob.
const SLOTS = [-Math.PI / 4, (-3 * Math.PI) / 4, Math.PI / 4, (3 * Math.PI) / 4];
let dropOn = false, dropFor: Piece | null = null;
function placeDrop() {
  const p = sel >= 0 ? pieces[sel] : null, show = !!p && p !== pieces[0] && !p.dying && ringA > 0.3;
  if (show !== dropOn) { dropOn = show; dropB.hidden = !show; }
  if (!show) return;
  if (dropFor !== p) {
    dropFor = p;
    dropB.setAttribute('aria-label', `Remove the ${NAMES[p.kind]}`);
    dropB.title = `Remove the ${NAMES[p.kind]}`;
  }
  const R = ringR(p), ka = knobA(p);
  const at = (j: number): [number, number] => [p.x + Math.cos(SLOTS[j]) * R, p.y + Math.sin(SLOTS[j]) * R];
  const ok = (j: number) => { const [x, y] = at(j); return x > 16 && x < W - 16 && y > 16 && y < H - 16 && Math.abs(wrapA(SLOTS[j] - ka)) > 0.5; };
  if (p.slot === undefined || !ok(p.slot)) {
    p.slot = 0;
    for (let j = 0; j < 4; j++) if (ok(j)) { p.slot = j; break; }
  }
  const [x, y] = at(p.slot);
  dropB.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

/* ---------- sound: Tone.js voices on the shared audio kit ---------- */
const LEAD = 0.004;
const GESTURE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'q', 'Q', 'e', 'E', 'Tab', ' ', 'Enter', 'Delete', 'Backspace']);
const kit = audioKit({ keys: GESTURE_KEYS });
// Prism plays by default, very quietly (Tom, 2026-12-13).
try { if (localStorage.getItem('stimming.prism.sound') === null) ui.sound.set(true); } catch { /* storage is optional */ }
let V: ReturnType<typeof buildVoices> | null = null, T = null as unknown as typeof import('tone'), toneLoad: Promise<void> | null = null, tickNext = 0, toneT = 0;
const jit = (x: number) => 1 + (Math.random() * 2 - 1) * x;
// Once the table settles, the context sleeps until the next gesture.
const rest = () => kit.rest(() => !raf && !ptrs.size);
// The first live call starts the load; voices answer once it lands.
function voices() {
  if (!kit.live()) return null;
  if (V) return V;
  toneLoad ||= kit.tone().then(m => {
    toneLoad = null;
    if (m && !V) { T = m; V = buildVoices(); }
  });
  return null;
}
function buildVoices() {
  // One sine with a beating octave shimmer sings while light moves.
  const pan = new T.Panner(0).connect(kit.out as GainNode), g = new T.Gain(0).connect(pan);
  const lp = new T.Filter({ type: 'lowpass', frequency: 2000, Q: 0.3 }).connect(g);
  const sh = new T.Gain(0.2).connect(lp), sp2 = new T.Gain(0).connect(lp);
  const osc = (f: number, dst: import('tone').ToneAudioNode) => new T.Oscillator(f, 'sine').connect(dst).start();
  const o1 = osc(400, lp), o2 = osc(801.6, sh), o3 = osc(798.7, sh), o4 = osc(1206, sp2);
  // A slow tremolo makes the shimmer breathe.
  const depth = new T.Gain(0.08).connect(sh.gain);
  osc(5.2, depth);
  // A soft glass tone: a gentle FM bell with a slow attack, no click.
  const tp = new T.Panner(0).connect(kit.out as GainNode);
  const tf = new T.Filter({ type: 'lowpass', frequency: 2600, Q: 0.2 }).connect(tp);
  const bell = new T.PolySynth(T.FMSynth, {
    harmonicity: 3.01, modulationIndex: 1.1,
    oscillator: { type: 'sine' }, modulation: { type: 'sine' },
    envelope: { attack: 0.02, decay: 1.4, sustain: 0, release: 0.8 },
    modulationEnvelope: { attack: 0.02, decay: 0.45, sustain: 0, release: 0.4 },
  }).connect(tf);
  bell.maxPolyphony = 6;
  bell.volume.value = -31;
  return { g, lp, sh, sp2, pan, o1, o2, o3, o4, depth, tp, bell };
}
let moved = 0, movedAt = 0, moveX = 0;
function voiceTrack() {
  const v = voices();
  if (!v) return;
  const now = performance.now(), dt = Math.max(0.016, (now - movedAt) / 1000);
  movedAt = now;
  const sp = clamp(spread / 0.55), speed = clamp(moved / dt / 1.6);
  moved = 0;
  const f = 300 * 2 ** (1.25 * sp) * jit(0.004), t = (kit.ac as AudioContext).currentTime, br = 0.15 + 0.85 * sp;
  v.o1.frequency.setTargetAtTime(f, t, 0.05);
  v.o2.frequency.setTargetAtTime(f * 2 + 1.6, t, 0.05);
  v.o3.frequency.setTargetAtTime(f * 2 - 1.3, t, 0.05);
  v.o4.frequency.setTargetAtTime(f * 3.01, t, 0.05);
  v.sh.gain.setTargetAtTime(0.1 + 0.3 * br, t, 0.08);
  v.depth.gain.setTargetAtTime(0.05 + 0.12 * br, t, 0.08);
  v.sp2.gain.setTargetAtTime(0.12 * br * br, t, 0.08);
  v.lp.frequency.setTargetAtTime(f * (2.5 + 7 * br), t, 0.08);
  v.pan.pan.setTargetAtTime(clamp((moveX / W) * 2 - 1, -1, 1) * 0.5, t, 0.1);
  v.g.gain.setTargetAtTime(0.01 + 0.018 * speed, t, 0.05);
  clearTimeout(toneT);
  toneT = setTimeout(hush, 110);
}
function hush() {
  if (V && kit.ac) V.g.gain.setTargetAtTime(0, (kit.ac as AudioContext).currentTime, 0.25);
}
// Glass tones sit on a pentatonic scale from C5.
// A laser shifts the scale: red sits low, violet high.
const PENTA = [0, 2, 4, 7, 9];
let toneStep = 0;
function glassNote(pitch: number) {
  const shift = lightBin < 0 ? 0 : Math.round(((NK - 1 - lightBin) / (NK - 1)) * 4);
  const deg = pitch < 1 ? 0 : (toneStep++ % 5) + shift, oct = Math.floor(deg / 5) + (pitch < 0.6 ? -1 : 0);
  return 523.25 * 2 ** ((PENTA[deg % 5] + 12 * oct) / 12);
}
// A soft glass tone marks each 15 degree detent.
// A lower tone marks a piece placed or taken away.
function tick(x: number, pitch = 1) {
  const v = voices();
  if (!v) return;
  const now = (kit.ac as AudioContext).currentTime;
  if (now < tickNext) return;
  tickNext = now + 0.09;
  const t = now + LEAD, vel = clamp(0.5 * jit(0.06) * (pitch < 1 ? 1.4 : 1));
  v.tp.pan.setValueAtTime(clamp((x / W) * 2 - 1, -1, 1) * 0.5, t);
  v.bell.triggerAttackRelease(glassNote(pitch), 0.2, t, vel);
}

/* ---------- the scene: opening layout, adding and removing ---------- */
// The opening scene: the lamp sits left, the prism in the middle.
// The beam meets the left face at minimum deviation.
// The spectrum leaves to the right.
// A tall stage turns the scene, so the fan runs down the long side.
const PHI_TALL = 1.2;
function composition(): Point[] {
  const tall = H > W * 1.15, phi = tall ? PHI_TALL : 0, R = (BASE_SIDE * S0) / Math.sqrt(3);
  const cx = W * 0.5, cy = (safeT + H - safeB) * 0.5;
  const dir = Math.PI / 6 - Math.asin(NW * 0.5), dist = tall ? 0.3 * (H - safeT - safeB) : 0.36 * W;
  const mx = (R / 2) * Math.cos((7 * Math.PI) / 6), my = (R / 2) * Math.sin((7 * Math.PI) / 6);
  const sx = mx - Math.cos(dir) * dist, sy = my - Math.sin(dir) * dist, cp = Math.cos(phi), sn = Math.sin(phi);
  const m = (SPEC.source.w * S0) / 2 + 10;
  const X = clamp(cx + sx * cp - sy * sn, m, W - m), Y = clamp(cy + sx * sn + sy * cp, m, H - m);
  return [[X / W, Y / H, dir + phi], [cx / W, cy / H, phi]];
}
const basePrism = () => pieces.find(p => p.base && p.kind === 'prism' && !p.dying);
const liveAdded = () => pieces.reduce((n, p) => n + (!p.base && !p.dying ? 1 : 0), 0);
const lamps = () => pieces.filter(p => p.kind === 'source' && !p.dying);
const roomFor = (kind: Kind) => liveAdded() < MAXADD && (kind !== 'source' || lamps().length < 4);
const pristine = () => !baseMoved && !!basePrism() && !liveAdded();
function applyLayout() {
  const [a, b] = composition(), src = pieces[0], pz = basePrism();
  [src.u, src.v, src.rot] = a;
  src.snap = null;
  if (pz) { [pz.u, pz.v, pz.rot] = b; pz.snap = null; pz.k = 1; }
  geomDirty = true;
}
function sync() {
  const n = liveAdded();
  ui.action('add').disabled = n >= MAXADD;
}
const backOut = (t: number) => { const u = t - 1; return 1 + 2.5 * u * u * u + 1.5 * u * u; };
// A new piece drops into the light, turned to meet it.
function spot(kind: Kind) {
  if (kind === 'source') {
    // Start at an open edge, aimed through the nearest glass to the centre.
    const cx = W / 2, cy = (safeT + H - safeB) / 2;
    const target = pieces.filter(p => isGlass(p) && !p.dying)
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
    let best = [cx, cy, 0], clearance = -Infinity;
    for (let i = 0; i < 16; i++) {
      const a = (i + 1) * TAU / 16;
      const x = cx + W * 0.38 * Math.cos(a), y = cy + (H - safeB - safeT) * 0.38 * Math.sin(a);
      const gap = Math.min(...pieces.filter(p => !p.dying).map(p => Math.hypot(x - p.x, y - p.y) - p.r));
      if (gap <= clearance) continue;
      clearance = gap;
      best = [x, y, Math.atan2((target?.y ?? cy) - y, (target?.x ?? cx) - x)];
    }
    return best;
  }
  const tmp = make(kind);
  tmp.u = tmp.v = 0.5;
  build(tmp);
  const rr = tmp.r, m = rr + 0.03 * S, cx = W / 2, cy = (safeT + H - safeB) / 2;
  // A piece still growing in counts at its full size.
  const clear = (x: number, y: number) => pieces.reduce((g, q) => (q.dying ? g : Math.min(g, Math.hypot(q.x - x, q.y - y) - q.r / Math.max(0.02, q.z) - rr)), Infinity);
  const free = (x: number, y: number) => x > m && x < W - m && y > safeT + m && y < H - safeB - rr * 0.5 && clear(x, y) > 0.04 * S;
  const cands: [number, number][] = [];
  // The lamp's own beam stays clear while it feeds a piece.
  for (let i = SEG[9] < 1000 ? 1 : 0; i < nSeg; i++) {
    const o = i * SG, I = SEG[o + 5], k = SEG[o + 4], len = Math.hypot(SEG[o + 2] - SEG[o], SEG[o + 3] - SEG[o + 1]);
    if (I < 0.12 || len < 2.2 * rr) continue;
    const mid = k < 0 ? 1.3 : k > NK ? 1 : 1 - Math.abs(k - (NK - 1) / 2) / NK;
    cands.push([len * I * mid * (SEG[o + 9] >= 1000 ? 2 : 1), i]);
  }
  cands.sort((a, b) => b[0] - a[0]);
  // Sensors sit far down the light, so later pieces fit in front.
  const ts = kind === 'sensor' || kind === 'gram' ? [0.72, 0.62, 0.82, 0.5] : [0.45, 0.35, 0.58, 0.28, 0.7];
  // A spot shades a piece when that piece sits further along the same light.
  // A growing piece counts at its full size, since the trace still sees it small.
  const shades = (x: number, y: number, ux: number, uy: number, len: number) => pieces.some(q => {
    if (q.dying || q.kind === 'source') return false;
    const rx = q.x - x, ry = q.y - y, along = rx * ux + ry * uy, qr = q.r / Math.max(0.02, q.z);
    return along > 0 && along < len + qr && Math.abs(rx * uy - ry * ux) < qr + rr;
  });
  // A spot off the light must not cut a beam that feeds a piece.
  // The lamp's own beam always counts.
  const cuts = (x: number, y: number) => {
    for (let i = 0; i < nSeg; i++) {
      const o = i * SG;
      if (i && (SEG[o + 9] >= 1000 || SEG[o + 5] < 0.05)) continue;
      const ax = SEG[o], ay = SEG[o + 1], dx = SEG[o + 2] - ax, dy = SEG[o + 3] - ay, ll = dx * dx + dy * dy || 1;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / ll);
      if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < rr + 0.02 * S) return true;
    }
    return false;
  };
  const inLight = (strict: boolean) => {
    for (const [, i] of cands.slice(0, 40)) {
      const o = i * SG, dx = SEG[o + 2] - SEG[o], dy = SEG[o + 3] - SEG[o + 1], len = Math.hypot(dx, dy);
      for (const t of ts) {
        const x = SEG[o] + dx * t, y = SEG[o + 1] + dy * t;
        if (!free(x, y) || (strict && shades(x, y, dx / len, dy / len, len * (1 - t)))) continue;
        return [x, y, aim(kind, Math.atan2(dy, dx), x, y, cx, cy)];
      }
    }
    return null;
  };
  // Order: lit and shading nothing, then dark and cutting nothing, then any.
  const lit = inLight(true);
  if (lit) return lit;
  const R = rng((Math.random() * 1e9) | 0);
  // A full table takes the roomiest of the tries, never the centre.
  let best = [cx, cy, 0], room = -Infinity;
  for (let n = 0; n < 80; n++) {
    const x = m + R() * (W - 2 * m), y = safeT + m + R() * Math.max(1, H - safeT - safeB - 2 * m), a = R() * TAU;
    const cut = cuts(x, y);
    if (free(x, y) && !cut) return [x, y, a];
    const g = clear(x, y) - (cut ? S : 0);
    if (g > room) { room = g; best = [x, y, a]; }
  }
  return inLight(false) ?? best;
}
// Each kind turns so its output heads toward the open table.
function aim(kind: Kind, th: number, x: number, y: number, cx: number, cy: number) {
  if (kind === 'source') return Math.atan2(cy - y, cx - x);
  const tx = cx - x, ty = cy - y, toward = (a: number) => Math.cos(a) * tx + Math.sin(a) * ty;
  const pickA = (a: number, b: number, outA: number, outB: number) => (toward(outA) >= toward(outB) ? a : b);
  if (kind === 'sensor' || kind === 'gram') return th - Math.PI / 2;
  if (kind === 'lens' || kind === 'dlens' || kind === 'drop') return th;
  if (kind === 'mirror') return pickA(th + Math.PI / 4, th - Math.PI / 4, th + Math.PI / 2, th - Math.PI / 2);
  if (kind === 'prism') return pickA(th + 0.4, th + Math.PI - 0.4, th + 0.8, th - 0.8);
  const tilt = 0.45;
  return pickA(th - Math.PI / 2 + tilt, th - Math.PI / 2 - tilt, th + Math.PI + 2 * tilt, th + Math.PI - 2 * tilt);
}
function addPiece(kind: Kind) {
  if (!ready || !roomFor(kind)) return;
  measureBar();
  const p = make(kind), [x, y, rot] = spot(kind);
  p.u = wu(x);
  p.v = wv(y);
  p.rot = rot;
  p.z = reduce ? 1 : 0.02;
  p.zp = reduce ? 1 : 0;
  // The next add in this frame sees this piece's place.
  build(p);
  pieces.push(p);
  select(pieces.length - 1);
  geomDirty = true;
  moveX = x;
  tick(x, 0.55);
  sync();
  wake();
}
/* ---------- carry: drag a piece out of the tray ---------- */
// A press on a tray cell becomes a carry after 10 px.
// The piece turns to meet the light it sits in, from a snapshot.
let carry: Carry | null = null, carryEnd = 0;
function carryAim(kind: Kind, x: number, y: number) {
  const L = (carry as Carry).seg;
  let best = Infinity, th = pieces[0].rot;
  for (let o = 0; o < L.length; o += SG) {
    if (L[o + 5] < 0.12) continue;
    const ax = L[o], ay = L[o + 1], dx = L[o + 2] - ax, dy = L[o + 3] - ay, ll = dx * dx + dy * dy || 1;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / ll), d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    if (d < best) { best = d; th = Math.atan2(dy, dx); }
  }
  return aim(kind, th, x, y, W / 2, (safeT + H - safeB) / 2);
}
function carryStart(e: PointerEvent) {
  const kind = (carry as Carry).kind;
  if (!ready || !roomFor(kind)) { carry = null; return; }
  measureBar();
  (carry as Carry).seg = SEG.slice(0, nSeg * SG);
  const [x, y] = at(e), p = make(kind);
  p.u = wu(x);
  p.v = wv(y);
  p.rot = carryAim(kind, x, y);
  p.z = reduce ? 1 : 0.02;
  p.zp = reduce ? 1 : 0;
  build(p);
  pieces.push(p);
  (carry as Carry).p = p;
  select(pieces.length - 1);
  document.documentElement.dataset.carry = '';
  geomDirty = true;
  moveX = x;
  tick(x, 0.55);
  sync();
  wake();
}
function carryEndAt(e: PointerEvent, drop: boolean) {
  const c = carry;
  carry = null;
  if (!c?.p) return;
  carryEnd = performance.now();
  delete document.documentElement.dataset.carry;
  palette.close();
  const r = panel.getBoundingClientRect(), inside = drop && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  // A drop off the table takes the piece away again.
  if (!inside) remove(pieces.indexOf(c.p));
  panel.focus({ preventScroll: true });
}
document.addEventListener('pointerdown', e => {
  const b = (e.target as Element).closest?.('.sgt-tile[data-value]') as HTMLElement | null;
  // Only a piece tile carries; light, view and glass tiles do not.
  if (!b || !KINDS.some(k => k.value === b.dataset.value) || (e.pointerType === 'mouse' && e.button !== 0)) return;
  carry = { kind: b.dataset.value as Kind, id: e.pointerId, x0: e.clientX, y0: e.clientY, p: null } as Carry;
});
addEventListener('pointermove', e => {
  if (!carry || e.pointerId !== carry.id) return;
  if (!carry.p) {
    if (Math.hypot(e.clientX - carry.x0, e.clientY - carry.y0) < 10) return;
    // A sideways drag scrolls the ribbon; it never carries.
    if (Math.abs(e.clientX - carry.x0) > Math.abs(e.clientY - carry.y0)) { carry = null; return; }
    carryStart(e);
    if (!carry) return;
  }
  e.preventDefault();
  const [x, y] = at(e), p = carry.p as Piece;
  moveTo(p, x, y);
  const rot = carryAim(p.kind, p.x, p.y);
  if (rot !== p.rot) { p.rot = rot; p.snap = null; changed(p, 0); }
});
addEventListener('pointerup', e => { if (carry && e.pointerId === carry.id) { if (carry.p) carryEndAt(e, true); else carry = null; } });
addEventListener('pointercancel', e => { if (carry && e.pointerId === carry.id) carryEndAt(e, false); });
// The release after a carry is not a tap on the tray.
document.addEventListener('click', e => {
  if (performance.now() - carryEnd < 400 && (e.target as Element).closest?.('.sgt-ribbon, .sg-tray')) { e.stopPropagation(); e.preventDefault(); }
}, true);
function kill(p: Piece) {
  if (p.dying || p === pieces[0]) return;
  p.spin = 0;
  p.dying = true;
  p.z0 = p.z;
  p.zp = reduce ? 1 : 0;
  geomDirty = true;
  tick(p.x, 0.42);
}
function remove(i: number) {
  const p = pieces[i];
  if (!p || p === pieces[0] || p.dying) return;
  if (sel === i) select(-1);
  kill(p);
  sync();
  wake();
}
// Pieces grow in with a small overshoot and shrink out.
function stepPop(dt: number) {
  let busy = false;
  for (const p of pieces) {
    if (p.zp >= 1) continue;
    p.zp = Math.min(1, p.zp + dt / (p.dying ? 0.2 : 0.38));
    p.z = p.dying ? Math.max(0.02, p.z0 * (1 - p.zp * p.zp)) : backOut(p.zp);
    busy = true;
  }
  if (busy) geomDirty = true;
  if (pieces.some(p => p.dying && p.zp >= 1)) sweep();
  return busy;
}
// Gone pieces leave the list.
// Held indices follow their pieces.
function sweep() {
  const sp = sel >= 0 ? pieces[sel] : null, dp = drag ? pieces[drag.i] : null, tp = twist ? pieces[twist.i] : null;
  pieces = pieces.filter(p => !(p.dying && p.zp >= 1));
  sel = sp ? pieces.indexOf(sp) : -1;
  if (drag && (drag.i = pieces.indexOf(dp as Piece)) < 0) drag = null;
  if (twist && (twist.i = pieces.indexOf(tp as Piece)) < 0) twist = null;
  geomDirty = true;
  sync();
}

/* ---------- motion: placing, turning, detents ---------- */
const SNAP = 15 * D2R, DET = 1.6 * D2R;
function changed(p: Piece, amt: number) {
  geomDirty = true;
  moved += amt;
  moveX = p.x;
  if (p.base && !baseMoved) { baseMoved = true; sync(); }
  wake();
}
function setRot(p: Piece, raw: number) {
  const m = Math.round(raw / SNAP) * SNAP, on = Math.abs(raw - m) < DET, r = on ? m : raw;
  const key = on ? Math.round(wrapA(m) / SNAP) : null;
  if (on && p.snap !== key) tick(p.x);
  p.snap = key;
  const d = Math.abs(r - p.rot);
  p.rot = r;
  turning();
  changed(p, d);
}
// Pieces scale from 0.4 to 3 times; the lamp keeps its size.
const KMIN = 0.4, KMAX = 3;
function setSize(p: Piece, k: number) {
  if (p.kind === 'source') return;
  const nk = clamp(k, KMIN, KMAX), d = Math.abs(nk - p.k) * 0.2;
  if (!d) return;
  p.k = nk;
  changed(p, d);
}
function moveTo(p: Piece, x: number, y: number) {
  // Pieces stay on the table, which runs past the screen when zoomed.
  const m = 0.03 * S;
  const nx = clamp(x, VX - MARGIN * W * VZ + m, VX + (1 + MARGIN) * W * VZ - m);
  const ny = clamp(y, VY - MARGIN * H * VZ + m, VY + (1 + MARGIN) * H * VZ - m);
  const d = Math.hypot(nx - p.x, ny - p.y) / S;
  p.x = nx;
  p.y = ny;
  p.u = wu(nx);
  p.v = wv(ny);
  changed(p, d);
}
let sel = -1, ringA = 0, turnA = 0, turnUntil = 0, tween: Tween | null = null, coarse = matchMedia('(pointer: coarse)').matches;
function turning() { turnUntil = performance.now() + 700; }
function select(i: number) {
  if (i === sel) return;
  sel = i;
  syncGlass();
  ringA = reduce ? 1 : 0;
  turnA = 0;
  wake();
}
/* ---------- view: zoom and pan ---------- */
// The view never shows past the table's edge.
let viewTween: ViewTween | null = null, zoomChip: HTMLButtonElement | null = null;
function setView(z: number, x: number, y: number, quiet?: boolean) {
  VZ = clamp(z, ZMIN, ZMAX);
  const min = 1 - (1 + MARGIN) * VZ, max = MARGIN * VZ;
  VX = clamp(x, W * min, W * max);
  VY = clamp(y, H * min, H * max);
  S = S0 * VZ;
  geomDirty = true;
  if (zoomChip) {
    zoomChip.hidden = Math.abs(VZ - 1) < 0.001 && Math.abs(VX) < 1 && Math.abs(VY) < 1;
    zoomChip.firstChild!.textContent = `${VZ.toFixed(1)}×`;
    zoomChip.style.top = `${Math.round(safeT + 8)}px`;
  }
  if (!quiet) wake();
}
// A zoom keeps the table point under (sx, sy) in place.
function zoomAt(z: number, sx: number, sy: number) {
  const nz = clamp(z, ZMIN, ZMAX), wx = (sx - VX) / VZ, wy = (sy - VY) / VZ;
  viewTween = null;
  setView(nz, sx - wx * nz, sy - wy * nz);
}
function resetView() {
  if (VZ === 1 && !VX && !VY) return;
  viewTween = { t: 0, dur: reduce ? 0.01 : 0.35, from: [VZ, VX, VY] };
  wake();
}
function stepView(dt: number) {
  (viewTween as ViewTween).t = Math.min(1, (viewTween as ViewTween).t + dt / (viewTween as ViewTween).dur);
  const e = 1 - (1 - (viewTween as ViewTween).t) ** 3, [z, x, y] = (viewTween as ViewTween).from;
  setView(lerp(z, 1, e), lerp(x, 0, e), lerp(y, 0, e), true);
  if ((viewTween as ViewTween).t >= 1) viewTween = null;
}
function reset() {
  for (const p of pieces) p.spin = 0;
  if (pathBin >= 0) { pathBin = -1; wake(); }
  if (look === 'waves') setLook('lit');
  resetView();
  if (!ready || (pristine() && !tween)) return;
  select(-1);
  pieces.forEach(p => { if (!p.base) kill(p); });
  const [a, b] = composition();
  let pz = basePrism();
  if (!pz) {
    // A removed base prism grows back in its place.
    pz = make('prism', { side: BASE_SIDE, base: true });
    [pz.u, pz.v, pz.rot] = b;
    pz.z = reduce ? 1 : 0.02;
    pz.zp = reduce ? 1 : 0;
    pieces.splice(1, 0, pz);
    drag = twist = null;
  }
  pz.k = 1;
  const src = pieces[0];
  tween = { t: 0, dur: reduce ? 0.2 : 0.8, items: [[src, [src.u, src.v, src.rot], a], [pz, [pz.u, pz.v, pz.rot], b]] };
  sync();
  wake();
}
// Experiments start from the opening layout, laid out in the base prism's frame.
// At minimum deviation light enters mid left face and leaves mid right face.
function loadExperiment(v: string) {
  pathBin = -1;
  if (!ready) return;
  for (const p of pieces) p.spin = 0;
  resetView();
  select(-1);
  tween = null;
  drag = twist = null;
  pieces.forEach(p => { if (!p.base) kill(p); });
  let pz = basePrism();
  if (!pz) {
    pz = make('prism', { side: BASE_SIDE, base: true });
    pz.z = reduce ? 1 : 0.02;
    pz.zp = reduce ? 1 : 0;
    pieces.splice(1, 0, pz);
  }
  const [a, b] = composition(), src = pieces[0];
  [src.u, src.v, src.rot] = a;
  [pz.u, pz.v, pz.rot] = b;
  src.snap = pz.snap = null;
  pz.k = 1;
  const phi = b[2], cx = b[0] * W, cy = b[1] * H, R = (BASE_SIDE * S0) / Math.sqrt(3), cp = Math.cos(phi), sn = Math.sin(phi);
  const inc = Math.asin(NWG[pz.glass] * 0.5);
  const put = (p: Piece, x: number, y: number) => { p.u = (cx + x * cp - y * sn) / W; p.v = (cy + x * sn + y * cp) / H; };
  if (v === 'jewels') {
    kill(pz);
    // Turn the whole arrangement a quarter turn on a portrait table.
    const portrait = H > W;
    const place = (p: Piece, x: number, y: number, rot: number) => {
      p.u = 0.5 + (portrait ? -y : x) * S0 / W;
      p.v = 0.48 + (portrait ? x : y) * S0 / H;
      p.rot = rot + (portrait ? Math.PI / 2 : 0);
    };
    const set = [
      // Lamp, gem, cut angle, size, glass.
      [-0.41, 0.14, -0.04, 0.04, 0.16, 1.35, 2],
      [0.40, -0.24, 0.18, -0.18, -0.48, 0.91, 3],
      [-0.32, -0.28, 0.01, 0.31, 0.37, 0.85, 1],
    ];
    set.forEach(([x, y, gx, gy, rot, k, glass], cut) => {
      const lamp = cut ? make('source', { bright: 0.78 }) : src;
      const gem = make('gem', { cut, k, glass });
      place(lamp, x, y, cut === 2 ? 0.716 : Math.atan2(gy - y, gx - x));
      place(gem, gx, gy, rot);
      if (cut) pieces.push(lamp);
      pieces.push(gem);
    });
  } else if (v === 'tir') {
    // The beam enters square to the face and meets the back face at 60 degrees.
    pz.rot = phi - inc;
  } else if (v === 'rainbow') {
    // The beam strikes the drop high, where the colours leave most strongly.
    const th = a[2], sx = a[0] * W - cx, sy = a[1] * H - cy, ux = Math.cos(th), uy = Math.sin(th), L = -(sx * ux + sy * uy);
    const q = make('drop', { glass: 0 }), rd = q.a * S0, b = 0.86 * rd;
    q.u = (cx + sx + ux * L - uy * b) / W;
    q.v = (cy + sy + uy * L + ux * b) / H;
    q.rot = th;
    q.z = reduce ? 1 : 0.02;
    q.zp = reduce ? 1 : 0;
    pieces.push(q);
    kill(pz);
  } else if (v === 'screen') {
    // The screen stands square to the fan, well down the light.
    const ex = (R / 2) * Math.cos(-Math.PI / 6), ey = (R / 2) * Math.sin(-Math.PI / 6), ou = inc - Math.PI / 6, d = 0.3 * S0;
    const q = make('gram');
    put(q, ex + d * Math.cos(ou), ey + d * Math.sin(ou));
    q.rot = aim('gram', ou + phi, 0, 0, 0, 0);
    q.z = reduce ? 1 : 0.02;
    q.zp = reduce ? 1 : 0;
    pieces.push(q);
  } else if (v === 'recombine') {
    // The second prism turns half a circle, so its faces mirror the first.
    const ex = (R / 2) * Math.cos(-Math.PI / 6), ey = (R / 2) * Math.sin(-Math.PI / 6), ou = inc - Math.PI / 6, gap = 0.04 * S0;
    const q = make('prism', { side: BASE_SIDE, glass: pz.glass });
    put(q, ex + gap * Math.cos(ou) - (R / 2) * Math.cos((5 * Math.PI) / 6), ey + gap * Math.sin(ou) - (R / 2) * Math.sin((5 * Math.PI) / 6));
    q.rot = phi + Math.PI;
    q.z = reduce ? 1 : 0.02;
    q.zp = reduce ? 1 : 0;
    pieces.push(q);
  }
  baseMoved = v !== 'split';
  pieces.forEach(build);
  trace();
  geomDirty = true;
  select(-1);
  tick(W / 2, 0.55);
  sync();
  wake();
}
function stepTween(dt: number) {
  (tween as Tween).t = Math.min(1, (tween as Tween).t + dt / (tween as Tween).dur);
  const e = 1 - (1 - (tween as Tween).t) ** 3;
  for (const [p, [u, v, r], [U, V, A]] of (tween as Tween).items) {
    const px = p.x;
    p.u = lerp(u, U, e);
    p.v = lerp(v, V, e);
    p.rot = r + wrapA(A - r) * e;
    p.snap = null;
    moved += Math.abs(p.u * W - px) / S;
  }
  moveX = W / 2;
  geomDirty = true;
  if ((tween as Tween).t >= 1) { tween = null; baseMoved = false; sync(); }
}

/* ---------- waves: light as waves on a GPU grid ---------- */
// The Waves view runs the shared Photon2D solver (stimming-wl8s).
// Rays answer a drag. Each completed wavelength adds to the still image.
let photon: Photon2D | null = null;
const waveCanvas = document.createElement('canvas');
waveCanvas.className = 'wave on';
waveCanvas.style.display = 'none';
waveCanvas.setAttribute('aria-hidden', 'true');
waveCanvas.addEventListener('webglcontextlost', () => { phoFail = true; photon = null; wake(); });
glc.before(waveCanvas);
let phoDirty = true, phoFail = false, phoSteps = 32, phoLast = 0;
const medC = document.createElement('canvas'), medX = medC.getContext('2d')!;
// Colour and exposure only change how we read the field.
function phoDisplay() {
  if (!photon) return;
  photon.params.view = phoVals.view;
  photon.params.exposure = phoVals.exposure;
  if (look === 'waves' && photon.settled) photon.step(0);
}
// A physics setting runs the waves again.
function phoTune() {
  phoDirty = true;
  wake();
}
function phoEnsure() {
  const mp = lerp(0.25e6, 0.8e6, phoSet.sharp) * (lowDpr ? 0.6 : 1);
  const gw = Math.round(Math.sqrt((mp * W) / H)), gh = Math.round((gw * H) / W);
  if (photon && photon.width === gw && photon.height === gh) return photon;
  photon?.dispose();
  photon = createPhoton2D(waveCanvas, { width: gw, height: gh });
  if (!photon) phoFail = true;
  phoDirty = true;
  return photon;
}
// The medium map: glass by its id, mirrors reflect, pads and the lamp absorb.
function phoLoad(w: Photon2D) {
  const k = w.width / W, c = medX;
  Object.assign(w.params, phoVals, { live: 0, show: 0, pulse: 0 });
  const nw = 9;
  const lines = elem ? elem.ks.map(([b, wt]) => ({ um: LAM[b], weight: wt }))
    : lightBin >= 0 ? [{ um: LAM[lightBin], weight: 1 }]
    : Array.from({ length: nw }, (_, i) => ({ um: L0 + ((L1 - L0) * i) / (nw - 1), weight: 1 }));
  // The in-glass wavelength is λ/n. Keep at least five cells across the shortest.
  const shortest = Math.min(...lines.map(l => l.um));
  const highest = Math.max(1, ...pieces.filter(isGlass).map(p => sellmeier(GLASSES[p.glass].t, shortest)));
  w.params.cellsPerWave = Math.max(phoVals.cellsPerWave, 5 * 0.55 * highest / shortest);
  if (medC.width !== w.width) medC.width = w.width;
  if (medC.height !== w.height) medC.height = w.height;
  c.resetTransform();
  c.fillStyle = '#000';
  c.fillRect(0, 0, w.width, w.height);
  c.setTransform(k, 0, 0, k, 0, 0);
  for (const p of pieces) {
    if (p.dying) continue;
    c.fillStyle = isGlass(p) ? `rgb(255,${50 * p.glass},0)` : p.kind === 'mirror' || curved(p) ? 'rgb(0,0,255)' : 'rgb(0,255,0)';
    outline(c, p);
    c.fill();
  }
  w.medium(medC);
  w.glass(um => GLASSES.map(g => sellmeier(g.t, um)));
  // The beam fills the lamp's face; a narrow beam spreads more.
  w.sources(lamps().map(s => {
    const dx = Math.cos(s.rot), dy = Math.sin(s.rot);
    const width = Math.max(0.5 * w.params.cellsPerWave, (s.g.hh / 2) * k * phoSet.width);
    const fd = lampFocusAt(s), focus = fd > 0 ? Math.max(1, fd * S - s.g.hw) * k : 0;
    return { x: s.g.ex * k + dx * 4, y: s.g.ey * k + dy * 4, dx, dy, width, focus, amp: Math.sqrt(s.bright) };
  }));
  w.spectrum(lines, { white: !elem && lightBin < 0, stepped: true });
  w.restart();
}
function showWaves(active: boolean) {
  waveCanvas.style.display = active ? '' : 'none';
  glc.style.visibility = active || look === 'paths' ? 'hidden' : '';
}
function phoRun() {
  const w = canSolve() ? phoEnsure() : null;
  if (!w) {
    showWaves(false);
    phoLast = 0;
    return false;
  }
  if (phoDirty) { phoLoad(w); phoDirty = false; }
  if (w.settled) { showWaves(true); return false; }
  const previous = w.completed;
  // Steps per frame follow the frame time, so a drag stays smooth.
  const now = performance.now(), gap = phoLast ? now - phoLast : 16;
  phoLast = now;
  // A slow frame cuts the steps at once; a quick one adds a few.
  phoSteps = clamp(phoSteps * clamp(25 / gap, 0.4, 1.06), 24, 240);
  const busy = w.step(Math.round(phoSteps));
  if (!previous && w.completed) render();
  showWaves(w.completed > 0);
  if (!busy) phoLast = 0;
  return busy;
}

/* ---------- one loop, only while something moves ---------- */
let raf = 0, last = 0, onScreen = true;
function wake() {
  tableDirty = true;
  if (!raf && ready && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
// Long gaps between close frames drop the pixel ratio.
let gapAvg = 16, lastDraw = 0;
function watch(ms: number) {
  const gap = ms - lastDraw;
  lastDraw = ms;
  if (gap > 100 || lowDpr) return;
  gapAvg = lerp(gapAvg, gap, 0.1);
  if (gapAvg < 26 || ++slowN < 24) return;
  slowN = 0;
  gapAvg = 16;
  lowDpr = true;
  fit();
}
function frame(ms: number) {
  raf = 0;
  if (!onScreen || document.hidden) return;
  // Refinement has its own step budget. Resizing here discards the accumulated light.
  if (tableDirty || geomDirty) watch(ms);
  else lastDraw = ms;
  const dt = Math.min(Math.max(0, (ms - last) / 1000), 1 / 30);
  last = ms;
  let busy = false;
  if (tween) { stepTween(dt); busy = true; }
  if (viewTween) { stepView(dt); busy = true; }
  if (stepPop(dt)) busy = true;
  for (const p of pieces) {
    if (!p.spin) continue;
    if (reduce || Math.abs(p.spin) < 0.055) { p.spin = 0; continue; }
    p.rot = wrapA(p.rot + p.spin * dt);
    p.spin *= Math.exp(-0.42 * dt);
    geomDirty = busy = true;
  }
  if (sel >= 0 && ringA < 1) { ringA = reduce ? 1 : Math.min(1, ringA + dt / 0.18); busy = true; }
  const want = performance.now() < turnUntil ? 1 : 0;
  if (turnA !== want) { turnA = reduce ? want : clamp(turnA + (want ? dt / 0.12 : -dt / 0.35)); busy = true; }
  if (turnA > 0 && want) busy = true;
  // The solver owns its canvas. Refining the light needs no table redraw.
  if (tableDirty || busy || geomDirty) render();
  tableDirty = busy;
  if (phoRun()) busy = true;
  if (busy && !raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  else rest();
}

/* ---------- input ---------- */
let rect: DOMRect | null = null;
addEventListener('scroll', () => { rect = null; }, { passive: true });
function at(e: MouseEvent) {
  const r = rect || (rect = panel.getBoundingClientRect());
  return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
}
function inside(p: Piece, x: number, y: number, pad: number) {
  const g = p.g;
  if (p.kind === 'drop') return Math.hypot(x - p.x, y - p.y) < g.R + pad;
  if (p.kind === 'lens') return Math.hypot(x - g.ax, y - g.ay) < g.R + pad && Math.hypot(x - g.bx, y - g.by) < g.R + pad;
  if (p.kind === 'dlens') {
    const rx = x - p.x, ry = y - p.y, co = Math.cos(p.rot), si = Math.sin(p.rot);
    if (Math.abs(rx * co + ry * si) > g.e + pad || Math.abs(-rx * si + ry * co) > g.a + pad) return false;
    return Math.hypot(x - g.ax, y - g.ay) > g.R - pad && Math.hypot(x - g.bx, y - g.by) > g.R - pad;
  }
  if (curved(p)) {
    const d = Math.hypot(x - g.cx, y - g.cy), e = pad + 5;
    if (d < Math.min(g.R, g.Rb) - e || d > Math.max(g.R, g.Rb) + e) return false;
    return ((x - g.cx) * g.axx + (y - g.cy) * g.axy) / d >= Math.cos(g.al + e / g.R);
  }
  const n = g.n, v = g.v, extra = p.kind === 'mirror' || isPad(p) ? Math.max(0, 9 - g.th / 2) : 0;
  for (let e = 0; e < v.length / 2; e++) if ((x - v[2 * e]) * n[2 * e] + (y - v[2 * e + 1]) * n[2 * e + 1] > pad + extra) return false;
  return true;
}
// The lamp draws on top, so it picks first.
// The newest piece picks next.
function pick(x: number, y: number, pad: number) {
  if (inside(pieces[0], x, y, pad)) return 0;
  for (let i = pieces.length - 1; i > 0; i--) if (!pieces[i].dying && inside(pieces[i], x, y, pad)) return i;
  return -1;
}
const onRing = (p: Piece, x: number, y: number, band: number) => onHandleRing(ringOf(p), x, y, band);
const ptrs = new Map<number, { x: number; y: number; x0: number; y0: number }>();
let drag: Drag | null = null, twist: Twist | null = null, tapDown: Tap | null = null, pan: Pan | null = null, lastTap: LastTap | null = null;
function startDrag(i: number, x: number, y: number, id: number, turn: boolean, shift: boolean) {
  const p = pieces[i];
  p.spin = 0;
  drag = { i, id, turn, shift, ox: p.x - x, oy: p.y - y, raw: p.rot, aPrev: Math.atan2(y - p.y, x - p.x),
    lastTurn: performance.now(), velocity: 0, travel: 0 } as Drag;
  if (turn) turning();
  panel.style.cursor = 'grabbing';
}
// The grip scales the piece by the pointer's distance from its centre.
function startSize(i: number, x: number, y: number, id: number) {
  const p = pieces[i];
  drag = { i, id, size: true, k0: p.k, d0: Math.max(4, Math.hypot(x - p.x, y - p.y)) } as Drag;
  panel.style.cursor = 'nwse-resize';
}
// Two fingers on a piece turn and size it; on bare table they zoom and pan.
let pinch: Pinch | null = null;
function startTwist() {
  const [a, b] = [...ptrs.values()];
  let i = drag && !drag.size ? drag.i : pick(a.x, a.y, 18);
  if (i < 0) i = pick(b.x, b.y, 18);
  drag = null;
  pan = null;
  if (i <= 0) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    pinch = { d0: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), z0: VZ, wx: (mx - VX) / VZ, wy: (my - VY) / VZ };
    viewTween = null;
    return;
  }
  select(i);
  const p = pieces[i];
  twist = { i, raw: p.rot, aPrev: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, px: p.x, py: p.y, d0: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), k0: p.k };
  turning();
}
panel.addEventListener('pointerdown', e => {
  if (!ready) return;
  // A right or middle drag pans a zoomed view from anywhere.
  if (e.pointerType === 'mouse' && e.button !== 0) {
    if ((e.button === 1 || e.button === 2) && VZ > ZMIN && !ptrs.size) {
      e.preventDefault();
      try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
      const [x, y] = at(e);
      ptrs.set(e.pointerId, { x, y, x0: x, y0: y });
      pan = { id: e.pointerId, x0: x, y0: y, vx: VX, vy: VY, on: false };
    }
    return;
  }
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  const [x, y] = at(e);
  ptrs.set(e.pointerId, { x, y, x0: x, y0: y });
  coarse = e.pointerType !== 'mouse';
  if (ptrs.size === 2) { tapDown = null; startTwist(); return; }
  if (ptrs.size > 2) return;
  const pad = coarse ? 14 : 4;
  const gp = sel > 0 ? gripAt(pieces[sel]) : null;
  if (gp && ringA > 0.3 && Math.hypot(x - gp[0], y - gp[1]) < (coarse ? 22 : 12)) { startSize(sel, x, y, e.pointerId); return; }
  const lh = sel >= 0 && ringA > 0.3 ? lampHit(pieces[sel], x, y, coarse ? 20 : 10) : null;
  if (lh) { drag = { i: sel, id: e.pointerId, lamp: lh } as Drag; lampDrag(pieces[sel], lh, x, y); return; }
  if (sel >= 0 && onRing(pieces[sel], x, y, coarse ? 20 : 10)) { startDrag(sel, x, y, e.pointerId, true, false); return; }
  const pq = pipHit(x, y);
  // An enlarged picture lets go of its pad, so the ring does not sit under it.
  if (pq) { tapDown = null; pq.big = !pq.big; if (pq.big && pieces[sel] === pq) select(-1); tick(x, pq.big ? 1.2 : 0.9); geomDirty = true; wake(); return; }
  const i = pick(x, y, pad);
  if (i < 0) {
    tapDown = { x, y };
    if (VZ > ZMIN) pan = { id: e.pointerId, x0: x, y0: y, vx: VX, vy: VY, on: false };
    return;
  }
  tapDown = null;
  select(i);
  startDrag(i, x, y, e.pointerId, e.shiftKey, e.shiftKey);
});
panel.addEventListener('pointermove', e => {
  const q = ptrs.get(e.pointerId);
  if (!q) {
    // A mouse hover shows what can be grabbed.
    if (e.pointerType !== 'mouse' || !ready || e.target === dropB || dropB.contains(e.target as Node | null)) return;
    const [x, y] = at(e), gp = sel > 0 ? gripAt(pieces[sel]) : null;
    if (gp && Math.hypot(x - gp[0], y - gp[1]) < 12) { panel.style.cursor = 'nwse-resize'; return; }
    if (sel >= 0 && lampHit(pieces[sel], x, y, 10)) { panel.style.cursor = 'pointer'; return; }
    const pq = pipHit(x, y);
    if (pq) { panel.style.cursor = pq.big ? 'zoom-out' : 'zoom-in'; return; }
    const hot = pick(x, y, 4) >= 0 || (sel >= 0 && onRing(pieces[sel], x, y, 10));
    panel.style.cursor = hot ? 'grab' : '';
    return;
  }
  [q.x, q.y] = at(e);
  if (pinch) {
    if (ptrs.size < 2) return;
    const [a, b] = [...ptrs.values()], z = clamp(pinch.z0 * Math.hypot(b.x - a.x, b.y - a.y) / pinch.d0, ZMIN, ZMAX);
    setView(z, (a.x + b.x) / 2 - pinch.wx * z, (a.y + b.y) / 2 - pinch.wy * z);
    return;
  }
  // A drag on bare table pans a zoomed view.
  if (pan && pan.id === e.pointerId) {
    if (!pan.on && Math.hypot(q.x - pan.x0, q.y - pan.y0) > 6) { pan.on = true; panel.style.cursor = 'grabbing'; }
    if (pan.on) { viewTween = null; setView(VZ, pan.vx + q.x - pan.x0, pan.vy + q.y - pan.y0); }
    return;
  }
  if (twist) {
    if (ptrs.size < 2) return;
    const [a, b] = [...ptrs.values()], p = pieces[twist.i], ang = Math.atan2(b.y - a.y, b.x - a.x);
    twist.raw += wrapA(ang - twist.aPrev);
    twist.aPrev = ang;
    moveTo(p, twist.px + (a.x + b.x) / 2 - twist.mx, twist.py + (a.y + b.y) / 2 - twist.my);
    setRot(p, twist.raw);
    // The pinch spread scales the piece.
    setSize(p, twist.k0 * Math.hypot(b.x - a.x, b.y - a.y) / twist.d0);
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  const p = pieces[drag.i];
  if (drag.size) { setSize(p, drag.k0 * Math.hypot(q.x - p.x, q.y - p.y) / drag.d0); return; }
  if (drag.lamp) { lampDrag(p, drag.lamp, q.x, q.y); return; }
  // Shift held mid-drag swaps between moving and turning.
  if (drag.shift !== e.shiftKey && e.pointerType === 'mouse' && (drag.shift || !drag.turn)) {
    startDrag(drag.i, q.x, q.y, drag.id, e.shiftKey, e.shiftKey);
    return;
  }
  if (drag.turn) {
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    const now = performance.now(), delta = wrapA(a - drag.aPrev);
    drag.travel += Math.abs(delta);
    drag.velocity = lerp(drag.velocity, delta * 1000 / Math.max(8, now - drag.lastTurn), 0.55);
    drag.lastTurn = now;
    drag.raw += delta;
    drag.aPrev = a;
    setRot(p, drag.raw);
  } else moveTo(p, q.x + drag.ox, q.y + drag.oy);
});
function lift(e: PointerEvent) {
  const q = ptrs.get(e.pointerId);
  if (!q) return;
  ptrs.delete(e.pointerId);
  if (twist && ptrs.size < 2) twist = null;
  if (pinch && ptrs.size < 2) pinch = null;
  if (pan && pan.id === e.pointerId) { if (pan.on) { tapDown = null; panel.style.cursor = ''; } pan = null; }
  if (drag && drag.id === e.pointerId) {
    if (drag.turn && !reduce && e.type === 'pointerup' && drag.travel > 0.34 &&
        performance.now() - drag.lastTurn < 85 && Math.abs(drag.velocity) > 3.8) {
      const p = pieces[drag.i];
      p.spin = clamp(drag.velocity * 0.32, -3.5, 3.5);
      p.snap = null;
    }
    drag = null;
    panel.style.cursor = e.pointerType === 'mouse' ? 'grab' : '';
  }
  // A tap on bare table clears the selection; a double tap resets the view.
  if (tapDown && !ptrs.size && Math.hypot(q.x - tapDown.x, q.y - tapDown.y) < 8) {
    if (look === 'paths' && e.type === 'pointerup') pathBin = pickPath(q.x, q.y);
    select(-1);
    const now = performance.now();
    if (lastTap && now - lastTap.t < 320 && Math.hypot(q.x - lastTap.x, q.y - lastTap.y) < 24) { resetView(); lastTap = null; }
    else lastTap = { t: now, x: q.x, y: q.y };
  }
  if (!ptrs.size) tapDown = null;
  wake();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => panel.addEventListener(t, lift as EventListener));
panel.addEventListener('contextmenu', e => e.preventDefault());
// The remove button keeps its press away from the table.
dropB.addEventListener('pointerdown', e => e.stopPropagation());
dropB.addEventListener('mousedown', e => e.preventDefault());
dropB.addEventListener('click', e => {
  e.stopPropagation();
  remove(sel);
  panel.focus({ preventScroll: true });
});
panel.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey || !ready) return;
  // Tab walks the pieces, then lets focus leave the table.
  const n = pieces.length, next = sel < 0 ? (e.shiftKey ? n - 1 : 0) : sel + (e.shiftKey ? -1 : 1);
  if (next < 0 || next >= n) { select(-1); return; }
  e.preventDefault();
  select(next);
});
panel.addEventListener('blur', e => { if (!ptrs.size && !panel.contains(e.relatedTarget as Node | null)) select(-1); });
// The wheel over a piece resizes it.
panel.addEventListener('wheel', e => {
  if (!ready) return;
  const [x, y] = at(e), i = pick(x, y, 6);
  // The wheel over bare table zooms the view.
  if (i <= 0) {
    e.preventDefault();
    zoomAt(VZ * Math.exp(-clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.003)), x, y);
    return;
  }
  e.preventDefault();
  if (sel !== i) select(i);
  setSize(pieces[i], pieces[i].k * Math.exp(-clamp(e.deltaY, -60, 60) * 0.004));
}, { passive: false });
const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || !ready) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable], button, a')) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel > 0) { e.preventDefault(); remove(sel); return; }
  const k = e.key.toLowerCase(), arrow = ARROWS[e.key];
  if (k === 'w') {
    if (!e.repeat) setLook(look === 'waves' ? beforeWaves : 'waves');
    return;
  }
  const grow = e.key === '+' || e.key === '=' ? 1 : e.key === '-' || e.key === '_' ? -1 : 0;
  if (e.key === '0') { resetView(); return; }
  if (!arrow && !grow && k !== 'q' && k !== 'e' && e.key !== 'Escape') return;
  if (e.key === 'Escape') { select(-1); return; }
  e.preventDefault();
  if (grow && sel <= 0) { zoomAt(VZ * (grow > 0 ? 1.15 : 1 / 1.15), W / 2, H / 2); return; }
  if (sel < 0) select(0);
  const p = pieces[sel];
  if (grow) setSize(p, p.k * (grow > 0 ? 1.08 : 1 / 1.08));
  else if (arrow) {
    const st = (e.shiftKey ? 0.06 : 0.015) * S;
    moveTo(p, p.x + arrow[0] * st, p.y + arrow[1] * st);
  } else setRot(p, p.rot + (k === 'e' ? 1 : -1) * (e.shiftKey ? 15 : 3) * D2R);
});
// The kit wakes and sleeps the context; a mute also stops the hum.
sound.onChange(on => { if (!on) hush(); });

/* ---------- size and start ---------- */
// safeT and safeB are strips kept clear at the top and the foot.
// Bar v2's corner rows set them; Bar v3 covers none, so they stay 0.
function measureBar() {
  safeT = 0;
  safeB = 0;
  const was = pipB;
  pipB = 0;
  if (pipB !== was) pipStamp++;
}
function fit(force?: boolean) {
  const w = panel.clientWidth, h = panel.clientHeight;
  if (!w || !h) return;
  rect = null;
  const p = pixelRatio(w, h, { budget: 2.2e6, low: lowDpr });
  const nw = Math.floor(w * p), nh = Math.floor(h * p);
  if (w !== W || h !== H) {
    const x = W ? VX * w / W : 0, y = H ? VY * h / H : 0;
    W = w; H = h; S0 = Math.min(w, h);
    setView(VZ, x, y, true);
  }
  measureBar();
  placeHalo();
  if (pristine() && !tween) applyLayout();
  if (force === true || nw !== cw || nh !== ch || !bgC.width) {
    cw = canvas.width = bgC.width = overC.width = nw;
    ch = canvas.height = bgC.height = overC.height = nh;
    // Smoke runs at half size; the light blurs it anyway.
    dustC.width = Math.ceil(nw / 2);
    dustC.height = Math.ceil(nh / 2);
    pr = cw / W;
    buildTable();
    buildDust();
    bake();
    sizeGL();
  } else pr = cw / W;
  if (ready) { render(); if (look === 'waves') wake(); }
}
function failed() {
  panel.querySelector<HTMLElement>('.fail')!.hidden = false;
  panel.querySelectorAll('canvas').forEach(c => { c.hidden = true; });
  ui.hideControls();
}
async function boot() {
  stage('build');
  if (!ctx || !ctx.createRadialGradient || !initGL()) return failed();
  zoomChip = document.createElement('button');
  zoomChip.type = 'button';
  zoomChip.className = 'zoomchip';
  zoomChip.hidden = true;
  zoomChip.title = 'Reset the zoom (0 or double-tap)';
  zoomChip.innerHTML = '<span>1.0×</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3"/><path d="M3.5 2.5v2.6h2.6"/></svg>';
  zoomChip.addEventListener('pointerdown', e => e.stopPropagation());
  zoomChip.addEventListener('click', () => { resetView(); panel.focus({ preventScroll: true }); });
  panel.append(zoomChip);
  fit();
  await warmGL();
  ready = true;
  sync();
  render();
  requestAnimationFrame(() => { panel.querySelectorAll('canvas').forEach(c => c.classList.add('on')); stage('first-frame'); });
  // Resizes settle before the smoke and dust rebuild.
  let fitT = 0;
  new ResizeObserver(() => { clearTimeout(fitT); fitT = setTimeout(fit, 140); }).observe(panel);
  // A new quality setting clears the slow-frame step.
  onQuality(() => { lowDpr = false; slowN = 0; gapAvg = 16; lastDraw = 0; fit(); });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(panel);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
}
boot();
