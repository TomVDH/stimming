// Draws the measured sheet of the compact sedan: node docs/plans/compact-sedan.mjs docs/plans/compact-sedan.svg
// Units are metres. x runs forward, y up, z across.
import { writeFileSync } from 'node:fs';
// Side view. Each entry: colour class, closed or open, points. A smooth curve runs through the points; C starts a corner.
const C = null;
export const side = {
  body: ['paint', [[2.06, .70], [1.98, .755], [1.78, .806], [1.5, .858], [1.18, .897], [.95, .917], C, [.95, .917], [.55, 1.145], [.205, 1.335], C, [.205, 1.335], [.05, 1.365], [-.15, 1.383], [-.45, 1.39], [-.8, 1.383], [-1.1, 1.355], C, [-1.1, 1.355], [-1.45, 1.2], [-1.76, 1.055], C, [-1.76, 1.052], [-2.0, 1.046], [-2.1, 1.036], [-2.165, 1.0], C, [-2.165, 1.0], [-2.19, .93], [-2.2, .8], [-2.205, .64], C, [-2.205, .64], [-2.27, .625], [-2.3, .58], [-2.305, .5], [-2.295, .42], [-2.26, .35], [-2.2, .3], [-2.0, .265], [-1.662, .235], C, [-1.662, .298], [-1.662, .34], [-1.605, .49], [-1.49, .6], [-1.31, .65], [-1.13, .6], [-1.015, .49], [-.958, .34], [-.95, .2], C, [.955, .2], [.958, .34], [1.015, .49], [1.13, .6], [1.31, .65], [1.49, .6], [1.605, .49], [1.662, .34], [1.662, .235], C, [2.08, .265], [2.13, .31], [2.17, .39], [2.182, .46], [2.175, .52], [2.13, .56], [2.07, .585], C, [2.07, .585], [2.075, .63], [2.06, .70]]],
  glassFront: ['glass', [[.93, .925], [.55, 1.14], [.21, 1.325], C, [.13, 1.31], [.4, 1.17], [.72, .905]]],
  glassRear: ['glass', [[-1.12, 1.342], [-1.45, 1.193], [-1.755, 1.05], C, [-1.64, 1.045], [-1.4, 1.165], [-1.1, 1.32]]],
  frame: ['frame', [[.715, .888], [.45, 1.115], [.2, 1.255], [.0, 1.31], [-.3, 1.335], [-.6, 1.335], [-.82, 1.315], [-.97, 1.265], [-1.12, 1.155], [-1.21, 1.05], [-1.235, .99], [-1.222, .932], C, [-.3, .918], [.715, .888]]],
  windowA: ['glass', [[.655, .905], [.43, 1.095], [.2, 1.225], [.02, 1.28], [-.28, 1.303], C, [-.28, 1.303], [-.205, .925], C, [-.205, .925], [.655, .905]]],
  windowB: ['glass', [[-.405, 1.306], [-.6, 1.306], [-.8, 1.288], [-.965, 1.232], C, [-.965, 1.232], [-.965, .94], C, [-.965, .94], [-.36, .928], C, [-.36, .928], [-.405, 1.306]]],
  windowC: ['glass', [[-.995, 1.215], [-1.1, 1.135], [-1.175, 1.04], [-1.195, .985], [-1.185, .948], C, [-1.185, .948], [-.995, .942], C, [-.995, .942], [-.995, 1.215]]],
  sill: ['dark', [[.955, .275], [-.945, .268], C, [-.945, .195], [.955, .2], C, [.955, .275]]],
  rub: ['paint', [[.935, .508], [.92, .526], [.9, .528], C, [-.9, .528], [-.925, .524], [-.935, .508], [-.92, .492], C, [-.9, .49], [.9, .49], C, [.9, .49], [.925, .494], [.935, .508]]],
  headLens: ['clear', [[2.06, .7], [1.95, .703], [1.76, .7], [1.715, .69], [1.7, .665], [1.705, .62], [1.712, .587], C, [1.712, .585], [2.07, .585], C, [2.07, .585], [2.075, .63], [2.06, .7]]],
  headAmber: ['amber', [[1.835, .69], [1.755, .689], [1.728, .682], [1.716, .661], [1.72, .62], [1.726, .597], C, [1.726, .597], [1.84, .597], C, [1.84, .597], [1.835, .69]]],
  tailRed: ['red', [[-2.02, .925], [-1.985, .87], [-1.957, .782], C, [-1.957, .782], [-2.2, .775], C, [-2.2, .775], [-2.196, .86], [-2.185, .932], C, [-2.185, .932], [-2.1, .938], [-2.02, .925]]],
  tailClear: ['clear', [[-1.957, .782], [-1.945, .735], [-1.952, .715], [-1.98, .708], C, [-1.98, .708], [-2.2, .708], C, [-2.2, .708], [-2.2, .775], C, [-2.2, .775], [-1.957, .782]]],
  mirror: ['paint', [[.545, .925], [.4, .925], [.383, .96], [.39, 1.03], [.42, 1.06], [.52, 1.058], [.553, 1.02], [.555, .96], [.545, .925]]],
};
// The cabin through the side glass: the seats, their headrests and the wheel.
export const cabin = [
  [[-.02, .92], [-.1, 1.02], [-.16, 1.13], [-.24, 1.14], [-.26, 1.05], [-.24, .92]], [[-.165, 1.15], [-.17, 1.235], [-.24, 1.24], [-.255, 1.155]],
  [[-.8, .93], [-.9, 1.03], [-1.0, 1.1], [-1.1, 1.08], [-1.16, .95]], [[.43, .905], [.36, .98], [.34, .975], [.4, .905]],
];
export const sideLines = {
  crease: [[-1.98, .842], [-1.2, .84], [-.8, .832], [-.3, .82], [.1, .803], [.5, .79], [1.0, .775], [1.4, .757], [1.6, .742]],
  bright: [C, [-1.222, .932], [-1.235, .99], [-1.21, 1.05], [-1.12, 1.155], [-.97, 1.265], [-.82, 1.315], [-.6, 1.335], [-.3, 1.335], [0, 1.31], [.2, 1.255], [.45, 1.115], [.7, .9], C, [.715, .888], [-.3, .918], [-1.222, .932]],
  rubLight: [[.915, .518], [-.915, .518]],
  doorFront: [[.735, .88], [.77, .8], [.798, .66], [.8, .45], [.785, .35], [.76, .275]],
  doorMiddle: [[-.28, .915], [-.262, .78], [-.246, .62], [-.246, .4], [-.26, .272]],
  doorRear: [[-1.205, .932], [-1.235, .83], [-1.235, .72], [-1.21, .655], [-1.1, .6], [-1.0, .5], [-.94, .36], [-.925, .27]],
  bonnet: [[.98, .885], [1.4, .84], [1.75, .775], [1.95, .715]],
  bumperFront: [[2.07, .585], [1.845, .582], [1.5, .59]], bumperRear: [[-1.49, .602], [-1.53, .614], [-1.9, .612], [-2.205, .64]],
  foldFront: [[2.17, .39], [1.95, .4], [1.76, .37], [1.7, .345]], foldRear: [[-1.72, .355], [-2.0, .368], [-2.285, .385]], foldRear2: [[-1.76, .375], [-1.84, .41], [-2.29, .425]],
  tailSeam: [[-1.98, .708], [-1.98, .613]],
  flap: [[-1.43, .87], [-1.55, .87], [-1.582, .84], [-1.586, .74], [-1.565, .71], [-1.46, .708], [-1.425, .735], [-1.41, .84], [-1.43, .87]],
  handleA: [[-.02, .765], [-.04, .795], [-.14, .797], [-.178, .77], [-.14, .733], [-.04, .733], [-.02, .765]], handleB: [[-.99, .783], [-1.01, .813], [-1.11, .815], [-1.15, .788], [-1.11, .751], [-1.01, .751], [-.99, .783]],
};
// Front view, the half on the right of the page: z from the middle. The other half is its mirror.
// The shape follows the maker's front drawing of January 1997, and straight photos of the nose.
export const front = {
  tyre: ['dark', [[.65, .3], [.645, .03], [.665, 0], C, [.665, 0], [.82, 0], [.842, .03], [.838, .42], C, [.838, .42], [.65, .42]]],
  mirror: ['paint', [[.745, .915], [.83, .893], [.92, .895], [.965, .92], [.978, .965], [.962, 1.015], [.92, 1.04], [.85, 1.045], [.81, 1.03], [.795, .96], [.745, .95]]],
  body: ['paint', [[0, 1.392], [.3, 1.39], [.42, 1.383], [.512, 1.365], C, [.512, 1.365], [.564, 1.303], [.659, 1.11], [.743, .943], C, [.743, .943], [.775, .876], [.822, .8], [.842, .735], [.847, .66], [.848, .5], [.843, .38], [.825, .29], [.79, .245], [.74, .233], C, [.74, .233], [.4, .228], [0, .226]]],
  glass: ['glass', [[0, 1.345], [.3, 1.34], [.44, 1.328], [.475, 1.31], [.53, 1.22], [.62, 1.04], [.69, .91], C, [.69, .905], [.4, .9], [0, .905]]],
  cowl: ['frame', [[0, .912], [.4, .907], [.69, .908], C, [.69, .895], [.4, .885], [0, .89]]],
  headLens: ['clear', [[.369, .664], [.45, .674], [.55, .683], [.65, .689], [.72, .689], [.755, .684], [.776, .668], [.787, .636], [.794, .595], [.795, .577], C, [.795, .575], [.7, .569], [.6, .566], [.345, .566], C, [.345, .566], [.369, .664]]],
  headStrip: ['clear', [[.369, .664], [.4, .668], C, [.4, .668], [.384, .63], [.377, .595], [.378, .566], C, [.345, .566], [.369, .664]]],
  headAmber: ['amber', [[.714, .679], [.74, .677], [.76, .668], [.773, .642], [.783, .6], [.784, .589], [.777, .584], [.745, .58], [.714, .577], [.708, .584], [.708, .67], [.714, .679]]],
  grilleFrame: ['bright', [[0, .668], [.317, .668], C, [.317, .668], [.302, .61], [.284, .57], [.26, .552], C, [.26, .552], [0, .55]]],
  grille: ['frame', [[0, .655], [.3, .655], C, [.3, .655], [.286, .605], [.27, .575], [.252, .564], C, [.252, .564], [0, .563]]],
  slot: ['frame', [[0, .416], [.35, .416], C, [.35, .416], [.35, .362], C, [.35, .362], [0, .36]]],
  turn: ['amber', [[.36, .414], [.55, .418], [.708, .425], C, [.708, .425], [.684, .378], C, [.684, .378], [.55, .37], [.36, .364], C, [.36, .364], [.36, .414]]],
  intake: ['frame', [[0, .335], [.5, .336], C, [.5, .336], [.46, .295], [.42, .278], C, [.42, .278], [0, .274]]],
  plate: ['plate', [[0, .505], [.1525, .505], C, [.1525, .353], [0, .353]]],
};
export const frontLines = {
  bonnetEdge: [[0, .672], [.32, .676], [.42, .688], [.55, .71], [.65, .738], [.7, .8], [.718, .87]],
  bonnetCrease: [[.35, .69], [.4, .735], [.48, .82], [.545, .885]],
  bumperTop: [[.27, .55], [.55, .556], [.795, .562], [.842, .575]], bumperFold: [[0, .52], [.6, .522], [.8, .53], [.846, .545]],
  bar: [[0, .345], [.4, .347], [.6, .352], [.72, .365]], lip: [[0, .262], [.42, .264], [.52, .285], [.58, .338]],
};
// The headlamp seen square-on, traced from a photo of a green 2000: millimetres from its inner end, and up from its lowest point.
export const lampFace = {
  lens: [[46, 98], [114, 107], [205, 119], [295, 128], [363, 133], [431, 134], [476, 133], [501, 129], [517, 119], [525, 103], [530, 70], [534, 25], C, [534, 24], [476, 19], [386, 11], [295, 6], [159, 1], [0, 0], C, [0, 1], [46, 98]],
  strip: [[46, 98], [94, 105], C, [94, 105], [71, 77], [56, 50], [48, 25], [50, 1], C, [0, 0], [46, 98]],
  chamber: [[94, 105], [191, 117], C, [191, 117], [162, 88], [145, 54], [147, 27], [157, 1], C, [50, 1], [48, 25], [56, 50], [71, 77], [94, 105]],
  bowl: [[191, 117], [311, 129], C, [311, 129], [338, 97], [349, 59], [343, 25], [329, 8], C, [157, 1], [147, 27], [145, 54], [162, 88], [191, 117]],
  column: [[311, 129], [356, 133], C, [356, 133], [376, 97], [381, 61], [373, 27], [361, 10], C, [329, 8], [343, 25], [349, 59], [338, 97], [311, 129]],
  dark: [[232, 70], [250, 93], [268, 109], [295, 100], [275, 70], [268, 48], [304, 48], [336, 57], [343, 27], [327, 10], [232, 7], [168, 11], [155, 29], [195, 35], [232, 50], [232, 70]],
  glint: [[166, 48], [177, 77], [195, 93], [232, 87], [229, 70], [195, 62], [225, 54], [214, 39], [173, 38], [166, 48]],
  amber: [[406, 121], [453, 120], [496, 118], [505, 113], [509, 100], [515, 45], [515, 38], [509, 33], [453, 28], [406, 24], [398, 25], [395, 32], [396, 70], [398, 113], [406, 121]],
  bulb: [302, 75, 27],
};
// The middle bar is as thick as the frame. It runs from side to side through the centre of the opening, with a plain round boss.
export const grilleBar = [[0, .6155], [.2895, .6155], C, [.2855, .6025], [0, .6025]];
export const bowl = { z: .54, y: .622, r: .114, column: .57, bulb: [.578, .634, .026] };
// Rear view, the right half: z from the middle. The left half is its mirror.
// The shape follows the straight rear view in the maker's workshop manual, page 20-76.
export const rear = {
  tyre: ['dark', [[.645, .3], [.64, .03], [.66, 0], C, [.66, 0], [.82, 0], [.84, .03], [.835, .42], C, [.835, .42], [.645, .42]]],
  mirror: ['paint', [[.7, .95], [.74, .925], [.87, .92], [.915, .935], [.93, .98], [.915, 1.03], [.88, 1.045], [.78, 1.055], [.72, 1.045]]],
  body: ['paint', [[0, 1.392], [.3, 1.39], [.47, 1.38], [.535, 1.365], C, [.535, 1.365], [.6, 1.25], [.665, 1.13], [.713, 1.045], C, [.713, 1.045], [.745, .985], [.785, .92], [.81, .83], [.829, .705], [.842, .635], C, [.842, .635], [.852, .58], [.848, .49], [.83, .4], [.805, .3], [.775, .245], [.745, .27], [.7, .287], C, [.7, .287], [0, .287]]],
  glass: ['glass', [[0, 1.355], [.3, 1.35], [.47, 1.34], [.53, 1.315], [.585, 1.23], [.635, 1.13], [.665, 1.06], [.655, 1.045], [.62, 1.042], C, [.62, 1.042], [0, 1.062]]],
  lampRed: ['red', [[.322, .872], [.37, .872], [.405, .876], [.44, .888], [.49, .912], [.54, .928], [.59, .931], [.66, .931], C, [.66, .931], [.705, .926], [.742, .906], [.766, .868], [.784, .81], [.789, .782], C, [.789, .782], [.309, .782], C, [.309, .782], [.322, .872]]],
  lampClear: ['clear', [[.309, .782], [.789, .782], C, [.789, .782], [.795, .742], [.792, .72], [.782, .71], C, [.782, .71], [.298, .71], C, [.298, .71], [.309, .782]]],
  recess: ['shade', [[0, .872], [.293, .872], C, [.293, .872], [.275, .72], [.262, .675], [.225, .662], C, [.225, .662], [0, .662]]],
  plate: ['plate', [[0, .845], [.1525, .845], C, [.1525, .693], [0, .693]]],
};
export const rearLines = {
  bootTop: [[0, 1.012], [.35, 1.01], [.64, 1.0]], bootSide: [[.652, 1.04], [.64, 1.0], [.632, .931], [.603, .71], [.592, .637]],
  bumperTop: [[0, .635], [.842, .635]], bumperEdge: [[0, .575], [.78, .575], [.843, .57]], bumperFold: [[0, .445], [.76, .445], [.8, .44], [.836, .42]], bumperLip: [[0, .382], [.77, .382], [.805, .375], [.825, .355]],
};
// The parts of the lens: the plain rim, the side reflector, and the lamp chamber behind the clear half.
export const lens = { rim: .012, reflector: [[.7, .885], [.735, .868], [.752, .82], [.75, .8], [.69, .8], [.69, .885]], chamber: [[.35, .72, .44, .772], [.655, .72, .74, .772]] };
const FILL = { paint: 'url(#paint)', glass: 'url(#glass)', frame: '#0b0d0e', dark: '#15181a', clear: 'url(#clear)', amber: 'url(#amber)', red: 'url(#red)', shade: '#062a21', plate: '#d9d9d2', bright: 'url(#bright)' };
const INK = '#04110d', r1 = n => +n.toFixed(1);
function path(points, at, closed) {
  const runs = [[]];
  for (const p of points) if (p) runs[runs.length - 1].push(p); else runs.push([]);
  let d = '';
  for (const run of runs.filter(q => q.length)) run.forEach((p, i) => {
    const [x, y] = at(p);
    if (!i) { d += `${d ? 'L' : 'M'}${x} ${y}`; return; }
    const a = at(run[Math.max(0, i - 2)]), b = at(run[i - 1]), e = at(run[Math.min(run.length - 1, i + 1)]);
    d += `C${r1(b[0] + (x - a[0]) / 6)} ${r1(b[1] + (y - a[1]) / 6)} ${r1(x - (e[0] - b[0]) / 6)} ${r1(y - (e[1] - b[1]) / 6)} ${x} ${y}`;
  });
  return d + (closed ? 'Z' : '');
}
const shape = (p, at, fill, more = '') => `<path d="${path(p, at, true)}" fill="${fill}" ${more}/>`;
const line = (p, at, w = 1.6, c = INK) => `<path d="${path(p, at)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const PALE = new Set(['crease', 'bonnet', 'bonnetCrease', 'rubLight']);
const lines = (list, at) => Object.entries(list).map(([k, p]) => k === 'bright' ? line(p, at, 2.4, '#d5dada') : line(p, at, PALE.has(k) ? 1.6 : 1.7, PALE.has(k) ? '#4f9c85' : INK)).join('');

// A lens: fine ribs and a plain rim, over a dark gap. Lenses of one lamp share the gap, so no dark line parts them.
const gap = (p, at, k) => shape(p, at, '#0a0c0c', `stroke="#0a0c0c" stroke-width="${r1(.014 * k)}" stroke-linejoin="round"`);
const lens3 = (p, at, k, fill, ribs, own = true) => (own ? gap(p, at, k) : '') + shape(p, at, fill) + (ribs ? shape(p, at, 'url(#ribs)', `opacity="${ribs}"`) : '') + shape(p, at, 'none', `stroke="#fff" stroke-opacity=".3" stroke-width="${r1(.006 * k)}"`);
const box = ([x0, y0, x1, y1], at, k) => { const [a, b] = [at([x0, y1]), at([x1, y0])]; return `<rect x="${Math.min(a[0], b[0])}" y="${a[1]}" width="${r1(Math.abs(a[0] - b[0]))}" height="${r1(b[1] - a[1])}" rx="${r1(.008 * k)}" fill="#8b9292" opacity=".4"/>`; };
const tailLamp = (at, k) => gap(rear.lampClear[1], at, k) + gap(rear.lampRed[1], at, k) + lens3(rear.lampClear[1], at, k, FILL.clear, .9, false) + lens3(rear.lampRed[1], at, k, FILL.red, .5, false) + shape(lens.reflector, at, '#d8321c', 'opacity=".55"') + shape(lens.reflector, at, 'url(#comb)', 'opacity=".3"') + lens.chamber.map(b => box(b, at, k)).join('') + line([[.6325, .936], [.603, .704]], at, r1(.007 * k), '#0a0c0c');
// The headlamp is one clear lens. Behind it: a bowl that the lens cuts off, so only its two sides show, a bulb cover, and an amber panel.
let clips = 0;
const headLamp = (at, k) => { const id = `lens${clips++}`, d = path(front.headLens[1], at, true), [cx, cy] = at([bowl.z, bowl.y]), [ox] = at([bowl.column, 0]), [bx, by] = at(bowl.bulb), R = r1(bowl.r * k), w = n => r1(n * k);
  return gap(front.headLens[1], at, k) + `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="url(#lens)"/><circle cx="${ox}" cy="${cy}" r="${R}" fill="#cfd7d8" stroke="#fff" stroke-width="${w(.004)}"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#bowlFace)" stroke="#fff" stroke-width="${w(.005)}"/>`
    + `<ellipse cx="${cx}" cy="${r1(cy + .045 * k)}" rx="${w(.085)}" ry="${w(.02)}" fill="#6f7b80" opacity=".55"/><ellipse cx="${r1(cx + (cx - bx) * 1.1)}" cy="${r1(cy + .004 * k)}" rx="${w(.034)}" ry="${w(.014)}" fill="#fff" opacity=".75"/><circle cx="${bx}" cy="${by}" r="${w(bowl.bulb[2])}" fill="url(#bulb)" stroke="#6b777b" stroke-width="${w(.003)}"/>` + shape(front.headStrip[1], at, '#f6f9f9') + '</g>'
    + shape(front.headAmber[1], at, 'url(#amberFace)', `stroke="#f3f6f6" stroke-width="${w(.005)}"`) + `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${w(.004)}"/>`; };
// The same lamp square-on, k units a millimetre.
const lampClose = (x, y, k) => { const at = ([u, v]) => [r1(x + u * k), r1(y - v * k)], F = lampFace, [bx, by] = at(F.bulb), w = n => r1(n * k);
  return shape(F.lens, at, '#0a0c0c', `stroke="#0a0c0c" stroke-width="${w(11)}" stroke-linejoin="round"`) + shape(F.lens, at, '#d3dadb') + shape(F.column, at, 'url(#column)', `stroke="#fff" stroke-width="${w(2.5)}"`) + shape(F.chamber, at, 'url(#chamber)') + shape(F.bowl, at, 'url(#bowlFace)')
    + shape(F.dark, at, '#66737a', 'opacity=".55" filter="url(#soft)"') + shape(F.glint, at, '#fff', 'opacity=".7" filter="url(#soft)"') + shape(F.bowl, at, 'none', `stroke="#fdfefe" stroke-width="${w(4.5)}"`)
    + `<circle cx="${bx}" cy="${by}" r="${w(F.bulb[2])}" fill="url(#bulb)" stroke="#6b777b" stroke-width="${w(2.5)}"/><circle cx="${bx}" cy="${by}" r="${w(F.bulb[2] * .62)}" fill="none" stroke="#5f6b70" stroke-opacity=".6" stroke-width="${w(3)}"/>`
    + shape(F.strip, at, '#f8fafa') + shape(F.amber, at, 'url(#amberFace)', `stroke="#eef2f2" stroke-width="${w(7)}" stroke-linejoin="round"`) + shape(F.amber, at, 'none', `stroke="#a85c0c" stroke-width="${w(1.5)}"`) + shape(F.lens, at, 'none', `stroke="#fff" stroke-opacity=".6" stroke-width="${w(3)}"`); };

const half = (view, cuts, cx, base, k, draw, sides = [1, -1]) => sides.map(s => { const at = ([z, y]) => [r1(cx + s * z * k), r1(base - y * k)]; return draw(at, s); }).join('');
const rearFig = (cx, base, k, sides) => half(0, 0, cx, base, k, at => ['tyre', 'mirror', 'body', 'glass', 'recess', 'plate'].map(n => shape(rear[n][1], at, FILL[rear[n][0]])).join('') + tailLamp(at, k) + lines(rearLines, at), sides);
const frontFig = (cx, base, k, sides) => half(0, 0, cx, base, k, at => ['tyre', 'mirror', 'body', 'glass', 'cowl'].map(n => shape(front[n][1], at, FILL[front[n][0]])).join('') + lines(frontLines, at) + headLamp(at, k)
  + shape(front.grilleFrame[1], at, FILL.bright) + shape(front.grille[1], at, FILL.frame) + shape(front.grille[1], at, 'url(#comb)', 'opacity=".12"') + shape(grilleBar, at, FILL.bright)
  + shape(front.slot[1], at, FILL.frame) + shape(front.intake[1], at, FILL.frame) + lens3(front.turn[1], at, k, 'url(#turn)', .6) + shape([[.535, .417], [.708, .425], C, [.708, .425], [.684, .378], C, [.684, .378], [.535, .37], C, [.535, .37], [.535, .417]], at, '#c4500a', 'opacity=".45"') + line([[.535, .417], [.535, .37]], at, r1(.003 * k), '#8a4708'), sides) + half(0, 0, cx, base, k, at => shape(front.plate[1], at, FILL.plate), sides)
  + `<ellipse cx="${cx}" cy="${r1(base - .609 * k)}" rx="${r1(.034 * k)}" ry="${r1(.034 * k)}" fill="url(#bright)" stroke="#4d5659" stroke-width="${r1(.003 * k)}"/>`
  // The wipers rest to one side, so they are not a mirror pair.
  + (sides ? '' : [[[-.62, .905], [-.35, .925], [-.02, .915]], [[.02, .905], [.3, .928], [.6, .918]]].map(p => line(p, ([z, y]) => [r1(cx - z * k), r1(base - y * k)], r1(.012 * k), '#0b0d0e')).join(''));

// The wheel: five wide spokes with a groove in each, four nuts and a cap.
const wheel = (cx, cy, k) => { const R = .298 * k, q = .2 * k, P = (rad, a) => `${r1(cx + rad * q * Math.cos(a))} ${r1(cy + rad * q * Math.sin(a))}`;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r1(R)}" fill="#121314"/><circle cx="${cx}" cy="${cy}" r="${r1(R * .86)}" fill="none" stroke="#24272a" stroke-width="${r1(.006 * k)}"/><circle cx="${cx}" cy="${cy}" r="${r1(q)}" fill="url(#alloy)"/>`;
  for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * 2 * Math.PI - Math.PI / 2, b = i / 5 * 2 * Math.PI - Math.PI / 2;
    s += `<path d="M${P(.42, a - .28)}Q${P(.33, a)} ${P(.42, a + .28)}L${P(.86, a + .4)}Q${P(.94, a)} ${P(.86, a - .4)}Z" fill="#17191b" stroke="#6d7376" stroke-width="${r1(.005 * k)}" stroke-linejoin="round"/><path d="M${P(.4, b)}L${P(.86, b)}" stroke="#6d7376" stroke-width="${r1(.007 * k)}" stroke-linecap="round"/>`; }
  for (let i = 0; i < 4; i++) { const [x, y] = P(.24, i / 2 * Math.PI + .2).split(' '); s += `<circle cx="${x}" cy="${y}" r="${r1(.013 * k)}" fill="#3a3f42"/>`; }
  return s + `<circle cx="${cx}" cy="${cy}" r="${r1(q)}" fill="none" stroke="#dfe4e6" stroke-width="${r1(.012 * k)}"/><circle cx="${cx}" cy="${cy}" r="${r1(.026 * k)}" fill="#aab1b4" stroke="#5d6467" stroke-width="1"/>`; };

// A side: s is 1 for the left side, whose nose points left, and -1 for the right side. The fuel flap is on the left only.
function sideFig(cx, base, k, s) {
  const at = ([x, y]) => [r1(cx - s * x * k), r1(base - y * k)], { flap, ...rest } = sideLines, get = n => side[n][1];
  const plain = (...names) => names.map(n => shape(get(n), at, FILL[side[n][0]], `stroke="${INK}" stroke-width="1.4"`)).join('');
  const [hx, hy] = at([1.955, .643]);
  return [1.31, -1.31].map(x => { const [a, b] = at([x, .298]); return `<path d="M${r1(a - .35 * k)} ${r1(base - .2 * k)}V${b}A${r1(.35 * k)} ${r1(.35 * k)} 0 0 1 ${r1(a + .35 * k)} ${b}V${r1(base - .2 * k)}Z" fill="#07090a"/>` + wheel(a, b, k); }).join('')
    + plain('body', 'glassFront', 'glassRear', 'frame', 'windowA', 'windowB', 'windowC') + cabin.map(p => shape(p, at, '#0d1316', 'opacity=".75"')).join('') + plain('sill') + lines(s > 0 ? sideLines : rest, at) + plain('rub') + lines({ rubLight: sideLines.rubLight }, at)
    + lines({ a: [[.784, .488], [.784, .53]], b: [[-.246, .488], [-.246, .53]] }, at)
    + ['handleA', 'handleB'].map((n, i) => { const x = i ? -1.07 : -.1, y = i ? .783 : .765; return shape(sideLines[n], at, '#083528', `stroke="${INK}" stroke-width="1.2"`) + line([[x + .06, y + .008], [x - .06, y + .008]], at, r1(.02 * k), '#17614e'); }).join('')
    + lens3(get('headLens'), at, k, 'url(#lens)') + `<ellipse cx="${hx}" cy="${hy}" rx="${r1(.045 * k)}" ry="${r1(.052 * k)}" fill="url(#bowl)" stroke="#8a969a" stroke-width="1"/>` + shape(get('headAmber'), at, FILL.amber, 'stroke="#7a3d06" stroke-width=".8"') + shape(get('headAmber'), at, 'url(#ribs)', 'opacity=".55"')
    + gap(get('tailClear'), at, k) + gap(get('tailRed'), at, k) + lens3(get('tailClear'), at, k, FILL.clear, .9, false) + lens3(get('tailRed'), at, k, FILL.red, .5, false) + shape([[-2.0, .87], [-2.07, .872], [-2.07, .8], [-1.985, .8]], at, 'url(#comb)', 'opacity=".35"') + plain('mirror');
}
const T = (x, y, t, s = 17, c = '#d8dedd') => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}">${t}</text>`;
const dim = (a, b, y, t) => `<path d="M${r1(a)} ${y}H${r1(b)}M${r1(a)} ${y - 6}v12M${r1(b)} ${y - 6}v12" stroke="#8fa" stroke-width="1.2" fill="none"/><text x="${r1((a + b) / 2)}" y="${y - 7}" font-size="15" text-anchor="middle" fill="#8fa">${t}</text>`;
const stops = list => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join(''), down = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const defs = `<defs>${down('paint', [[0, '#125a47'], [.42, '#0f5040'], [.55, '#0c4638'], [1, '#07322a']])}${down('glass', [[0, '#33424a'], [1, '#1a2329']])}${down('red', [[0, '#8e0c12'], [.55, '#b81218'], [1, '#cf1a1c']])}${down('clear', [[0, '#aeb5b5'], [.5, '#d5dada'], [1, '#bcc3c3']])}${down('lens', [[0, '#c3cbcc'], [.45, '#eef2f2'], [1, '#aab3b4']])}${down('amber', [[0, '#c9610d'], [.6, '#ee8a22'], [1, '#d06a12']])}${down('turn', [[0, '#cf5a10'], [.6, '#ea7a1c'], [1, '#c9560f']])}${down('bright', [[0, '#f2f5f5'], [.5, '#a9b1b3'], [1, '#dfe4e5']])}${down('alloy', [[0, '#dde2e4'], [1, '#9fa6a9']])}${down('chrome', [[0, '#8f9ba0'], [.35, '#c9d2d4'], [.55, '#eef3f3'], [.75, '#aab6ba'], [1, '#dbe2e3']])}${down('bowlFace', [[0, '#c4cdd0'], [.35, '#e6ebec'], [.6, '#aeb9bd'], [1, '#8b979c']])}${down('chamber', [[0, '#a9b3b7'], [.3, '#dfe5e6'], [.55, '#b9c3c6'], [.8, '#e9eeee'], [1, '#c0c9cb']])}<linearGradient id="column">${stops([[0, '#aab4b8'], [.4, '#f4f7f7'], [.7, '#c3ccce'], [1, '#e8eded']])}</linearGradient><radialGradient id="amberFace" cx=".5" cy=".42">${stops([[0, '#efa93a'], [.35, '#df8a1e'], [1, '#c96d12']])}</radialGradient><radialGradient id="bulb" cx=".45" cy=".35">${stops([[0, '#d9e0e1'], [.55, '#b3bdc0'], [1, '#87939a']])}</radialGradient><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter><radialGradient id="bowl">${stops([[0, '#dfe7e8'], [.45, '#b3bfc3'], [.8, '#d9e1e2'], [1, '#98a4a9']])}</radialGradient><pattern id="ribs" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M0 3.5H6" stroke="#000" stroke-opacity=".35" stroke-width="1"/><path d="M5.5 0V4" stroke="#000" stroke-opacity=".12" stroke-width="1"/></pattern><pattern id="comb" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H7M0 0V7" stroke="#ffb27a" stroke-width="1.2"/></pattern></defs>`;
// A close view: part of a figure, enlarged. at: its left and top edge in metres; w: its width in metres.
const close = (x, y, w, h, [z, top], wide, k, inner) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${r1(z * k)} ${r1(-top * k)} ${r1(wide * k)} ${r1(wide * k * h / w)}"><rect x="-3000" y="-3000" width="6000" height="6000" fill="#2b3033"/>${inner}</svg>`;
const W = 1380, H = 2140, K = 270, U = 340, z = 1000;
writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif">${defs}<rect width="${W}" height="${H}" fill="#2b3033"/>
${T(40, 42, 'Compact sedan, 2000: left side', 22)}<path d="M40 460H1340" stroke="#59605f"/>${sideFig(690, 460, K, 1)}${dim(690 - 1.31 * K, 690 + 1.31 * K, 492, '2.62 m')}${dim(690 - 2.182 * K, 690 + 2.305 * K, 524, '4.48 m')}
${T(40, 580, 'Right side', 22)}<path d="M40 985H1340" stroke="#59605f"/>${sideFig(690, 985, K, -1)}
${T(40, 1050, 'Front', 22)}${frontFig(360, 1545, U)}${dim(360 - .848 * U, 360 + .848 * U, 1580, '1.70 m')}
${T(720, 1050, 'Rear', 22)}${rearFig(1020, 1545, U)}${dim(1020 - 1.475 / 2 * U, 1020 + 1.475 / 2 * U, 1580, '1.475 m between the wheels')}
${T(40, 1640, 'Headlamp, seen square-on', 20)}<svg x="40" y="1655" width="560" height="190" viewBox="0 0 560 190"><rect width="560" height="190" fill="#0e4b3c"/><path d="M0 158Q280 158 560 138V190H0Z" fill="#0b4034"/><path d="M0 158Q280 158 560 138" fill="none" stroke="${INK}" stroke-width="1.6"/>${lampClose(20, 155, .97)}</svg>
${T(40, 1880, 'Grille', 20)}${close(40, 1892, 560, 108, [-.37, .682], .74, z, frontFig(0, 0, z))}
${T(640, 1640, 'Tail lamp', 20)}${close(640, 1655, 400, 330, [.27, 1.01], .56, z, rearFig(0, 0, z, [1]))}
${T(1080, 1640, 'Wheel', 20)}${wheel(1210, 1820, 430)}
${T(40, 2030, 'Read from the maker\'s workshop manual, its side, front and top drawings of 1997, and photos of real cars. The headlamp is traced from a green 2000. Error: about 2 cm.')}
${T(40, 2060, 'The grille, the amber lamps and the wheel are those of the 1999 and 2000 car. The fuel flap is on the left side only.')}
${T(40, 2090, 'The headlamp is one clear lens with the amber behind it. The rub strip has the paint, in three parts on each side. The bright line runs all round the side glass.')}
</svg>`);
