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
  rub: ['dark', [[.935, .508], [.92, .526], [.9, .528], C, [-.9, .528], [-.925, .524], [-.935, .508], [-.92, .492], C, [-.9, .49], [.9, .49], C, [.9, .49], [.925, .494], [.935, .508]]],
  headClear: ['clear', [[2.06, .7], [1.95, .703], [1.84, .7], C, [1.84, .7], [1.845, .585], C, [1.845, .585], [2.07, .585], C, [2.07, .585], [2.075, .63], [2.06, .7]]],
  headAmber: ['amber', [[1.84, .7], [1.74, .7], [1.712, .69], [1.7, .665], [1.705, .62], [1.712, .59], C, [1.712, .585], [1.845, .585], C, [1.845, .585], [1.84, .7]]],
  tailRed: ['red', [[-2.02, .925], [-1.985, .87], [-1.957, .782], C, [-1.957, .782], [-2.2, .775], C, [-2.2, .775], [-2.196, .86], [-2.185, .932], C, [-2.185, .932], [-2.1, .938], [-2.02, .925]]],
  tailClear: ['clear', [[-1.957, .782], [-1.945, .735], [-1.952, .715], [-1.98, .708], C, [-1.98, .708], [-2.2, .708], C, [-2.2, .708], [-2.2, .775], C, [-2.2, .775], [-1.957, .782]]],
  mirror: ['paint', [[.545, .925], [.4, .925], [.383, .96], [.39, 1.03], [.42, 1.06], [.52, 1.058], [.553, 1.02], [.555, .96], [.545, .925]]],
};
export const sideLines = {
  crease: [[-1.98, .842], [-1.2, .84], [-.8, .832], [-.3, .82], [.1, .803], [.5, .79], [1.0, .775], [1.4, .757], [1.6, .742]],
  bright: [[.715, .888], [-.3, .918], [-1.222, .932]],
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
  bumperTop: [[0, .635], [.842, .635]], bumperEdge: [[0, .575], [.78, .575], [.85, .57]], bumperFold: [[0, .445], [.76, .445], [.8, .44], [.836, .42]], bumperLip: [[0, .382], [.77, .382], [.805, .375], [.825, .355]],
};
// The parts of the lens: the plain rim, the side reflector, and the lamp chamber behind the clear half.
export const lens = { rim: .012, reflector: [[.7, .885], [.735, .868], [.752, .82], [.75, .8], [.69, .8], [.69, .885]], chamber: [[.35, .72, .44, .772], [.655, .72, .74, .772]] };
const FILL = { paint: '#0c4a3a', glass: '#1b252b', frame: '#0b0d0e', dark: '#15181a', clear: 'url(#clear)', amber: '#e07a1a', red: 'url(#red)', shade: '#083528', plate: '#d9d9d2' };
function path(points, at, closed) {
  const runs = [[]];
  for (const p of points) if (p) runs[runs.length - 1].push(p); else runs.push([]);
  let d = '';
  for (const run of runs) run.forEach((p, i) => {
    const [x, y] = at(p);
    if (!i) { d += `${d ? 'L' : 'M'}${x} ${y}`; return; }
    const a = at(run[Math.max(0, i - 2)]), b = at(run[i - 1]), e = at(run[Math.min(run.length - 1, i + 1)]);
    d += `C${(b[0] + (x - a[0]) / 6).toFixed(1)} ${(b[1] + (y - a[1]) / 6).toFixed(1)} ${(x - (e[0] - b[0]) / 6).toFixed(1)} ${(y - (e[1] - b[1]) / 6).toFixed(1)} ${x} ${y}`;
  });
  return d + (closed ? 'Z' : '');
}
const fig = (shapes, lines, at) => Object.entries(shapes).map(([k, [c, p]]) => `<path d="${path(p, at, true)}" fill="${FILL[c]}" stroke="#04110d" stroke-width="1.6"/>`).join('') + Object.entries(lines).map(([k, p]) => `<path d="${path(p, at)}" fill="none" stroke="${k === 'bright' ? '#e8ecec' : k === 'crease' || k === 'bonnet' ? '#4f9c85' : '#04110d'}" stroke-width="${k === 'bright' ? 2.4 : 1.8}"/>`).join('');
const K = 270, r1 = n => +n.toFixed(1), sideAt = ([x, y]) => [r1(690 - x * K), r1(470 - y * K)];
const wheel = x => { const [cx, cy] = sideAt([x, .298]), R = .298 * K, q = .195 * K; let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#121314"/><circle cx="${cx}" cy="${cy}" r="${q}" fill="#2a2d2f"/><path fill="#c3c7ca" d="`;
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI - Math.PI / 2, P = (r, w) => `${r1(cx + r * q * Math.cos(a + w))} ${r1(cy + r * q * Math.sin(a + w))}`; s += `M${P(.3, -.62)}L${P(.62, -.2)}L${P(1, -.26)}L${P(1, .26)}L${P(.62, .2)}L${P(.3, .62)}Z`; }
  return s + `"/><circle cx="${cx}" cy="${cy}" r="${q}" fill="none" stroke="#c3c7ca" stroke-width="5"/><circle cx="${cx}" cy="${cy}" r="${q * .3}" fill="#c3c7ca"/>`; };
// One lamp: the dark gap round it, the two lenses, fine ribs, the rim, the reflector and the seam of the boot lid.
const lamp = (at, k) => {
  const [red, clear] = [rear.lampRed[1], rear.lampClear[1]], gap = w => `<path d="${path(red, at, true)}${path(clear, at, true)}" fill="#0a0c0c" stroke="#0a0c0c" stroke-width="${w}" stroke-linejoin="round"/>`;
  const box = ([x0, y0, x1, y1]) => { const [a, b] = [at([x0, y1]), at([x1, y0])]; return `<rect x="${Math.min(a[0], b[0])}" y="${a[1]}" width="${r1(Math.abs(a[0] - b[0]))}" height="${r1(b[1] - a[1])}" rx="${r1(.008 * k)}" fill="#8b9292" opacity=".4"/>`; };
  const over = (p, f, o = 1) => `<path d="${path(p, at, true)}" fill="${f}" opacity="${o}"/>`, rim = p => `<path d="${path(p, at, true)}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="${r1(lens.rim * k * .5)}"/>`;
  return gap(r1(.014 * k)) + over(red, 'url(#red)') + over(red, 'url(#ribs)', .5) + over([...lens.reflector], '#d8321c', .55) + over([...lens.reflector], 'url(#comb)', .3) + rim(red)
    + over(clear, 'url(#clear)') + lens.chamber.map(box).join('') + over(clear, 'url(#ribs)', .9) + rim(clear) + `<path d="${path([[.6325, .936], [.603, .704]], at)}" stroke="#0a0c0c" stroke-width="${r1(.007 * k)}" fill="none"/>`;
};
const rearFig = (cx, base, k, sides = [1, -1]) => { const { lampRed, lampClear, ...rest } = rear;
  return sides.map(s => { const at = ([z, y]) => [r1(cx + s * z * k), r1(base - y * k)]; return fig(rest, {}, at).replace(/stroke="#04110d" stroke-width="1.6"/g, 'stroke="none"') + lamp(at, k) + fig({}, rearLines, at); }).join(''); };
const T = (x, y, t, s = 17, c = '#d8dedd') => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}">${t}</text>`;
const W = 1380, H = 1290, dim = (a, b, y, t) => `<path d="M${a} ${y}H${b}M${a} ${y - 6}v12M${b} ${y - 6}v12" stroke="#8fa" stroke-width="1.2" fill="none"/>` + `<text x="${(a + b) / 2}" y="${y - 7}" font-size="15" text-anchor="middle" fill="#8fa">${t}</text>`;
const lampK = 900;
writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif"><defs><linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e0c12"/><stop offset=".55" stop-color="#b81218"/><stop offset="1" stop-color="#cf1a1c"/></linearGradient><linearGradient id="clear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aeb5b5"/><stop offset=".5" stop-color="#d5dada"/><stop offset="1" stop-color="#bcc3c3"/></linearGradient><pattern id="ribs" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M0 3.5H6" stroke="#000" stroke-opacity=".35" stroke-width="1"/><path d="M5.5 0V4" stroke="#000" stroke-opacity=".12" stroke-width="1"/></pattern><pattern id="comb" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H7M0 0V7" stroke="#ffb27a" stroke-width="1.2"/></pattern></defs><rect width="${W}" height="${H}" fill="#2b3033"/>
${T(40, 42, 'Compact sedan, 2000: side', 22)}<path d="M40 470H1340" stroke="#59605f"/>
${wheel(1.31)}${wheel(-1.31)}${fig(side, sideLines, sideAt)}
${dim(...[1.31, -1.31].map(x => sideAt([x, 0])[0]), 505, '2.62 m')}${dim(...[2.182, -2.305].map(x => sideAt([x, 0])[0]), 540, '4.48 m')}
${T(40, 610, 'Rear', 22)}${rearFig(340, 1070, 330)}${dim(340 - .852 * 330, 340 + .852 * 330, 1100, '1.70 m')}
${T(700, 610, 'Tail lamp, right side', 22)}<svg x="700" y="630" width="640" height="420" viewBox="${.255 * lampK} ${-1.02 * lampK} ${.62 * lampK} ${.407 * lampK}"><rect x="0" y="-2000" width="2000" height="2000" fill="#2b3033"/>${rearFig(0, 0, lampK, [1])}</svg>
${T(40, 1150, 'The lamp is two parts: one on the wing, one on the boot lid. The boot lid part steps down 55 mm to the plate.')}${T(40, 1180, 'The outer top corner is round. The line between red and clear is level. Red is two thirds of the height, clear is one third.')}${T(40, 1210, 'Fine ribs in both lenses, a plain rim round each, a honeycomb reflector at the outer corner of the red.')}${T(40, 1240, 'Read from the maker\'s workshop manual, its side, front and top drawings, and photos. Error: about 2 cm.')}
</svg>`);
