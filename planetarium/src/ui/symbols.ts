// The card's planetary symbols: drawn lines on a 24 unit square, not font glyphs.
// Tom, 2026-12-06: the eight planets, the Moon and Pluto, on the card's name line.
// The kit's card strokes them in the name's colour.
const NS = 'http://www.w3.org/2000/svg';

// A circle as a path.
const o = (x: number, y: number, r: number) => `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}`;

// Each symbol: its stroked lines, then a filled shape.
const SYM: Record<string, [line: string, fill?: string]> = {
  // ☿: horns, a circle, a cross.
  mercury: [`M8 2A4 4 0 0 0 16 2${o(12, 10.5, 4.5)}M12 15V22M8.5 18.5H15.5`],
  // ♀: a circle over a cross.
  venus: [`${o(12, 8.5, 6)}M12 14.5V22M8 18.5H16`],
  // ⊕: a circle quartered, the card's own compare mark.
  earth: [`${o(12, 12, 9)}M12 3V21M3 12H21`],
  // ♂: a circle and a spear to the upper right.
  mars: [`${o(9.5, 14.5, 6.5)}M14.1 9.9L21 3M14.5 3H21V9.5`],
  // ♃: a hooked stroke into a bar, crossed near its end.
  jupiter: ['M4 7C4 3.5 10.5 2.5 10.5 7C10.5 10.5 7 13.5 4 16.5H20M16 5V22'],
  // ♄: a cross with a sickle below.
  saturn: ['M5.5 5.5H12.5M9 2V19M9 12C10 8.5 16 8.5 16 12.5C16 15.5 13 16.8 13.5 19.5C13.9 21.6 16.2 22 17.5 20.5'],
  // ⛢: a circle with a dot, an arrow up.
  uranus: [`${o(12, 15.5, 5.5)}M12 10V2.5M8.5 6L12 2.5L15.5 6`, o(12, 15.5, 1.6)],
  // ♆: a trident.
  neptune: ['M5 3.5C5 10 7.5 12.5 12 12.5C16.5 12.5 19 10 19 3.5M12 2.5V22M8.5 18H15.5'],
  // ☾: a filled crescent, its horns to the right.
  moon: ['', 'M15 3A9.49 9.49 0 1 0 15 21A9.85 9.85 0 0 1 15 3Z'],
  // ♇: Percival Lowell's PL monogram.
  pluto: ['M7 3V21H17M7 3H12.5C17 3 17 11 12.5 11H7'],
};

// The symbol for a body, or null when it has none.
export function symbolOf(id: string): SVGSVGElement | null {
  const s = SYM[id];
  if (!s) return null;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const [line, fill] = s;
  if (line) svg.append(path(line));
  if (fill) {
    const p = path(fill);
    p.setAttribute('fill', 'currentColor');
    p.setAttribute('stroke', 'none');
    svg.append(p);
  }
  return svg;
}

function path(d: string) {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  return p;
}
