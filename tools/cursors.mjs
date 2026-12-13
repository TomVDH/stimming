// Writes shared/cursors.css. Run from the repo root: node tools/cursors.mjs.
// A second path also writes a specimen sheet body.
import { writeFileSync } from 'node:fs';
const INK = 'rgb(7,6,12)', W = 'white', MUTED = 'rgb(150,146,166)';
const solid = (fill = W) => `fill='${fill}' stroke='${INK}' stroke-width='2.5' stroke-linejoin='miter' paint-order='stroke'`;
const line = d => `<path d='${d}' fill='none' stroke='${INK}' stroke-width='4.5' stroke-linecap='square'/><path d='${d}' fill='none' stroke='${W}' stroke-width='2' stroke-linecap='square'/>`;
const wedge = (fill = W) => `<polygon points='3,2 3,22 8.5,16.5 16.5,16.5' ${solid(fill)}/>`;
const box = (x, y, s, fill = W) => `<rect x='${x}' y='${y}' width='${s}' height='${s}' ${solid(fill)}/>`;
const tips = r => `<g transform='rotate(${r} 16 16)'><polygon points='3,16 9,10.5 9,21.5' ${solid()}/><polygon points='29,16 23,10.5 23,21.5' ${solid()}/></g>`;
const head = (r = 0) => `<g transform='rotate(${r} 16 16)'>${line('M7 16 H25')}</g>` + tips(r);
// A hollow box: a white ring round dark ink, seen on any ground.
const ring = (x, y, s) => box(x, y, s) + `<rect x='${x + 1.5}' y='${y + 1.5}' width='${s - 3}' height='${s - 3}' fill='${INK}'/>`;
const corners = (a, b) => `M${a} ${a + 4} V${a} H${a + 4} M${b - 4} ${a} H${b} V${a + 4} M${b} ${b - 4} V${b} H${b - 4} M${a + 4} ${b} H${a} V${b - 4}`;
const set = [
  ['default', 3, 2, 'default', wedge()],
  ['pointer', 3, 2, 'pointer', wedge() + box(16.5, 18, 8)],
  ['progress', 3, 2, 'progress', wedge() + box(13, 23, 4.5) + box(19, 23, 4.5) + ring(25, 23, 4.5)],
  ['wait', 16, 16, 'wait', box(5, 13.5, 5) + box(13.5, 13.5, 5) + ring(22, 13.5, 5)],
  ['not-allowed', 3, 2, 'not-allowed', wedge(MUTED) + ring(16.5, 18, 9) + line('M18.5 25 L23.5 20')],
  ['help', 3, 2, 'help', wedge() + line('M18 18 H25 V22.5 H21.5 V25') + box(20.5, 28, 2)],
  ['text', 16, 16, 'text', line('M11 6 H21 M16 6 V26 M11 26 H21')],
  ['crosshair', 16, 16, 'crosshair', line('M16 4 V11 M16 21 V28 M4 16 H11 M21 16 H28') + box(15, 15, 2)],
  ['grab', 16, 16, 'grab', line(corners(7, 25)) + box(14.5, 14.5, 3)],
  ['grabbing', 16, 16, 'grabbing', box(8, 8, 16) + `<rect x='13.5' y='13.5' width='5' height='5' fill='${INK}'/>`],
  ['move', 16, 16, 'move', line('M7 16 H25 M16 7 V25') + tips(0) + tips(90)],
  ['ew-resize', 16, 16, 'ew-resize', head(0)],
  ['ns-resize', 16, 16, 'ns-resize', head(90)],
  ['nwse-resize', 16, 16, 'nwse-resize', head(45)],
  ['nesw-resize', 16, 16, 'nesw-resize', head(-45)],
  ['zoom-in', 16, 16, 'zoom-in', line(corners(6, 26)) + line('M16 12 V20 M12 16 H20')],
  ['zoom-out', 16, 16, 'zoom-out', line(corners(6, 26)) + line('M12 16 H20')],
];
const svg = body => `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>${body}</svg>`;
const out = [
  '/* Signal Stim cursors (Tom, 2026-12-13; bean stimming-garp).',
  '   White fill, dark ink edge: the flash box marks a press or a hover.',
  '   Each token holds a full cursor value with a keyword fallback.',
  '   Use: cursor: var(--cur-grab). Generator: tools/cursors.mjs. */',
  ':root {',
  ...set.map(([n, x, y, k, b]) => `  --cur-${n}: url("data:image/svg+xml,${svg(b)}") ${x} ${y}, ${k};`),
  '}',
  '',
];
writeFileSync(process.argv[2] || 'shared/cursors.css', out.join('\r\n'));
const sheet = set.map(([n, x, y, k, b]) => `<figure><div class=t style="cursor:var(--cur-${n})">${svg(b).replace("width='32' height='32'", "width='96' height='96'")}<i style="left:${x * 3}px;top:${y * 3}px"></i></div><figcaption>${n}</figcaption></figure>`).join('');
if (process.argv[3]) writeFileSync(process.argv[3], sheet);
