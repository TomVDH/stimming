/** The rear number plates of the close-up compact sedan, drawn on a canvas. */
export type PlateKind = 'short' | 'long';

const TYPE = '"DIN Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';

/** One plate as a picture. The short plate is 305 by 152 mm. The long plate is 520 by 110 mm. */
export function plateSheet(kind: PlateKind): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const long = kind === 'long', w = long ? 1040 : 1220, h = long ? 220 : 608, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;
  /** Text that fits a width, with its middle at x. */
  const word = (text: string, x: number, y: number, size: number, fit: number, font = `700 ${size}px ${TYPE}`) => {
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const k = Math.min(1, fit / g.measureText(text).width);
    g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(text, 0, 0); g.restore();
  };
  g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, w, h);
  if (long) {
    const red = '#c21a22';
    g.strokeStyle = red; g.lineWidth = 6; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 16); g.stroke();
    g.fillStyle = '#063a9c'; g.beginPath(); g.roundRect(14, 14, 82, h - 28, [11, 0, 0, 11]); g.fill();
    g.fillStyle = '#f5d21e';
    for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(55 + 25 * Math.sin(i * Math.PI / 6), 78 - 25 * Math.cos(i * Math.PI / 6), 3.4, 0, 7); g.fill(); }
    g.fillStyle = '#fbfbf6'; word('B', 55, 186, 52, 60);
    // Each character has its own cell, as on a pressed plate.
    g.fillStyle = red;
    [...'1-FMN-678'].forEach((q, i) => word(q, 160 + 100 * i, 168, 158, q === '-' ? 44 : 78, `600 158px "DIN Alternate", "Helvetica Neue", Arial, sans-serif`));
    return c;
  }
  // The short plate follows a photo of a real one: a pressed rim, a pale blue motto, dark blue pressed characters.
  const navy = '#1c3d7c', sky = '#3b8fdc', lit = 'rgba(255,255,255,0.9)', shade = 'rgba(40,44,52,0.35)';
  // The sheet reflects, so it is not pure white.
  g.fillStyle = '#f3f2ea'; g.fillRect(0, 0, w, h);
  // The rim stands up from the sheet. Light falls from the upper left.
  for (const [dx, colour] of [[3, shade], [-3, lit], [0, '#e2e1d8']] as const) { g.strokeStyle = colour; g.lineWidth = 7; g.beginPath(); g.roundRect(17 + dx, 17 + dx, w - 34, h - 34, 20); g.stroke(); }
  g.fillStyle = sky;
  word('Beautiful British Columbia', w / 2, 150, 82, 1000, `400 82px Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif`);
  // The characters are invented: the car's name and year.
  // Each character has its own cell, as on a pressed plate. Its edge shows a light side and a dark side.
  const cells = [[122, 'E'], [296, 'L'], [460, '2'], [786, '0'], [946, '0'], [1104, '0']] as const, type = `400 372px "Arial Narrow", ${TYPE}`;
  for (const [dx, colour] of [[4, shade], [-3, lit], [0, navy]] as const) { g.fillStyle = colour; for (const [x, q] of cells) word(q, x + dx, 432 + dx, 372, 146, type); }
  // The flag between the groups waves in the wind: crossed bands above, a sun, and waves below.
  g.save(); g.translate(620, 318); g.transform(1, -0.12, 0, 1, 0, 0);
  const wave = (y: number, lift: number) => { g.moveTo(-76, y); g.bezierCurveTo(-38, y - lift, -28, y + lift, 0, y); g.bezierCurveTo(28, y - lift, 38, y + lift, 76, y); };
  g.save(); g.beginPath(); wave(-58, 10); g.lineTo(76, 0); g.lineTo(-76, 0); g.closePath(); g.clip();
  g.fillStyle = '#2f6fd8'; g.fillRect(-76, -70, 152, 72);
  for (const [colour, wide] of [['#f3f2ea', 15], ['#e2452e', 6]] as const) { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); g.moveTo(-76, -64); g.lineTo(76, 4); g.moveTo(76, -64); g.lineTo(-76, 4); g.stroke(); }
  for (const [colour, wide] of [['#f3f2ea', 22], ['#e2452e', 12]] as const) { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); g.moveTo(0, -70); g.lineTo(0, 4); g.moveTo(-76, -30); g.lineTo(76, -30); g.stroke(); }
  g.restore();
  g.fillStyle = '#f3f2ea'; g.fillRect(-76, 0, 152, 6);
  g.fillStyle = '#dca51c'; g.beginPath(); g.arc(0, 20, 30, Math.PI, 0); g.fill();
  for (const [y, colour, wide] of [[22, '#f3f2ea', 7], [31, '#2f6fd8', 9], [41, '#f3f2ea', 7], [50, '#2f6fd8', 9], [59, '#f3f2ea', 5], [66, '#2f6fd8', 8]] as const) { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); wave(y, 9); g.stroke(); }
  g.restore();
  // Two bolts hold the plate at the top. Two slots stay open at the bottom.
  g.fillStyle = '#15171a';
  for (const x of [262, 988]) { g.beginPath(); g.arc(x, 62, 21, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 24, 536, 48, 24, 12); g.fill(); }
  g.fillStyle = '#3a3e45';
  for (const x of [262, 988]) { g.beginPath(); g.arc(x - 4, 58, 7, 0, 7); g.fill(); }
  return c;
}
