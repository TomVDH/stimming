// Six notes of 1957 as pen strokes, each in its writer's own hand.
// No font supplies a shape.
//
// Example: const end = write(c, 'russia', 'note', x, y, 48, '#0f0', 83);

export type Writer = 'india' | 'dutch' | 'japan' | 'russia' | 'iran' | 'china';
export type Part = 'plate' | 'date' | 'note' | 'a' | 'b' | 'c';
/** The part of a 2D canvas context that the pen uses. */
export type Paper = Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'fill' | 'fillStyle' | 'globalAlpha'>;

// A pen's body. Widths are in hundredths of a capital's height.
interface Tool {
  /** The line's width at full pressure, and its narrowest part of that. */
  wide: number; thin: number;
  /** A broad edge's angle in radians, and how much it counts. */
  edge: number; broad: number;
  /** How much a downstroke spreads the point, and how much speed thins the line. */
  press: number; fast: number;
  /** Ink that lies where the pen stops, and ink that runs out on fast strokes. */
  pool: number; dry: number;
  /** The tooth of a dry point: 0 is wet ink. */
  tooth: number;
  /** How often the lifted pen still leaves a hair of ink. */
  hair: number;
  shake: number; alpha: number;
}
const TOOLS = {
  steel: { wide: 9, thin: 0.3, edge: 0.7, broad: 0.25, press: 0.55, fast: 0.35, pool: 0.5, dry: 0.35, tooth: 0, hair: 0.4, shake: 1, alpha: 0.76 },
  pencil: { wide: 8.5, thin: 0.6, edge: 0, broad: 0, press: 0.25, fast: 0.25, pool: 0, dry: 0.2, tooth: 0.5, hair: 0.25, shake: 0.8, alpha: 0.75 },
  brush: { wide: 11.5, thin: 0.16, edge: 0.8, broad: 0.3, press: 0.35, fast: 0.6, pool: 0.6, dry: 0.42, tooth: 0, hair: 0.9, shake: 0.6, alpha: 0.84 },
  fountain: { wide: 8.6, thin: 0.38, edge: 0.6, broad: 0.15, press: 0.45, fast: 0.35, pool: 0.45, dry: 0.3, tooth: 0, hair: 0.4, shake: 0.9, alpha: 0.74 },
  reed: { wide: 9.8, thin: 0.3, edge: -0.95, broad: 0.55, press: 0.2, fast: 0.2, pool: 0.4, dry: 0.36, tooth: 0, hair: 0.3, shake: 0.8, alpha: 0.76 },
  ball: { wide: 6.5, thin: 0.62, edge: 0, broad: 0, press: 0.2, fast: 0.3, pool: 0.35, dry: 0.34, tooth: 0, hair: 0.6, shake: 0.7, alpha: 0.8 },
  wax: { wide: 9.2, thin: 0.55, edge: 0, broad: 0, press: 0.25, fast: 0.35, pool: 0, dry: 0.3, tooth: 0.5, hair: 0, shake: 0.8, alpha: 0.9 },
  crayon: { wide: 11, thin: 0.6, edge: 0, broad: 0, press: 0.2, fast: 0.25, pool: 0, dry: 0.3, tooth: 0.75, hair: 0.2, shake: 1, alpha: 0.95 },
} satisfies Record<string, Tool>;

// A stroke is a run of points `x,y`. y goes up from the line.
// 100 is a capital's height.
// `!` turns a corner, `'` is a light touch, `^` is a heavy one.
// `~` at the end lifts the moving pen. `|` starts a new stroke. `@` moves a figure off the line.
interface Hand { tool: Tool; red?: Tool; lean: number; parts: Partial<Record<Part, string>> }
const HANDS: Record<Writer, Hand> = {
  india: {
    tool: TOOLS.steel, lean: 0.1,
    parts: {
      plate: '8,90 6,66 12,50 25,45 39,52~ | 60,10 47,15 40,36 48,58 61,62 70,46 71,28! 74,50 84,61 96,58~ | 98,92 97,50 96,3 | 97,93 90,108 70,121~ | 139,93 138,70! 121,60 115,35 129,10 151,6 161,20~ | -6,89 24,93 62,94 106,91~ | 114,94 140,97 173,93~ | @2,-4,96,0 232,71 221,79 214,66 222,55 234,61 237,76! 236,44 224,8~ | @5,6,108,-3 270,66 261,76 251,65 257,51 270,56 276,74! 274,40 262,0 | @4,-9,94,5 298,76 309,91 321,78 314,55 299,45! 312,31 330,3~ | @-4,3,108,8 346,95 360,60 377,30 370,7 354,12 354,36 370,62 390,90~',
      date: '@0,4,108,0 24,97 10,76 3,48 8,20 26,8 52,14~ | @0,0,100,0 66,42 78,45 92,43~ | @-2,-7,104,4 128,66 118,78 108,66 115,53 128,60 132,75! 130,38 118,4~ | @-4,-4,100,0 148,38 162,43 178,45 | @-8,5,108,-3 200,90 198,66 208,50 226,56 234,90! 233,48 226,16 208,4 | @-1,-10,98,3 252,88 246,50 257,14 279,4 297,24 297,52 284,64 270,54 277,42 288,47~',
      a: '32,38 18,46 5,28 9,5 24,6 34,40! 33,10 40,0 50,6~',
      b: '8,96 7,50 8,4! 12,34 28,40 34,18 22,0 8,6',
      c: '32,40 16,46 4,24 14,2 34,8~',
    },
  },
  dutch: {
    tool: TOOLS.pencil, lean: 0.22,
    parts: {
      plate: '22,92 20,50 14,-2 | 4,79 14,97 38,101 54,85 46,60 23,48 | 58,10 74,50 83,93 76,103 70,80 68,20 76,0 91,12~ | 99,3 | @0,-3,104,-4 140,68 154,97! 151,50 146,0 | @-5,6,92,8 170,76 180,91! 179,40 173,-5~ | @-6,-8,94,0 222,84 208,98 196,82 208,56 222,30 212,3 196,7 197,28 214,54 229,82 219,94~ | @-4,2,110,4 262,90 247,96 236,76 249,55 264,33 257,7 240,1 231,18 246,46 264,69 268,88~',
      date: '@0,5,106,-3 0,66 16,94! 12,40 7,0 | @-2,-6,92,4 40,90 32,58 27,38! 48,40 67,44 | 58,71 54,30 49,-11 | @-8,0,104,0 96,30 104,43! 102,20 100,0! 106,28 116,41 120,30 117,1! 124,26 134,43 139,28 138,6 145,0 155,8 164,30 168,48 172,37 185,38! 183,12 189,0 197,10 206,48 212,79! 207,30 210,4 218,0 229,11~ | 194,48 212,53 233,60~ | 237,1 | 263,104 264,94 257,83~ | @-10,-9,95,0 287,90 282,60! 296,62 308,42 300,10 274,0 | 287,92 300,91 317,97~ | @-14,3,112,5 326,80 332,92 350,90 368,95! 354,50 343,-3 | 334,46 350,48 367,55~',
      a: '33,43 19,46 6,30 8,5 21,0 33,19 38,44! 36,14 43,0 55,10~',
      b: '2,12 18,52 25,92 16,97 10,66 9,14 20,0 33,14 31,36 38,40 48,37~',
      c: '33,36 22,47 8,30 8,8 21,0 40,12~',
    },
  },
  japan: {
    tool: TOOLS.brush, red: TOOLS.wax, lean: 0.05,
    parts: {
      plate: "6,90 26,95 48,100 | 28,111 27,95 25,81 | 9,77 11,58 13,43 | 10,76 28,80 43,82! 42,62 39,43 | 13,61 28,63 38,65! 16,47' 28,47 40,49 | 0,26 26,31 53,37 | 28,45 27,20 24,-11~ | 67,109 61,92 50,77~ | 61,91 78,95 98,100 | 58,67 74,71 89,76! 72,50 56,24 57,7 74,-1^ 96,1^ 105,7 107,27'~ | @0,-7,94,0 127,73 146,78 167,85 | 149,107 147,50 146,-9 | 147,73 139,50 124,30~ | 150,61 159,51 166,44 | 181,90 200,94 224,101 | 183,90 180,56 175,26 160,-1~ | 184,64 200,68 215,72! 204,42 188,18 169,1~ | 185,50 200,29 217,9^ 240,-2^ | @-4,2,86,3 271,96 270,50 268,2 | @-3,-5,92,-5 290,77 302,94 317,82 307,46 286,7! 305,12 326,9~ | @-14,4,98,7 357,98 345,62 333,34! 356,35 380,41 | 367,66 364,30 359,-9~ | @-18,-11,88,-3 394,86 410,95 418,80 400,57! 420,48 419,15 401,-1 386,10",
      date: "2,86 3,50 4,17 | 2,86 18,90 33,93! 32,60 30,20 | 5,57 18,59 29,61'! 6,26' 18,25 30,27 | 46,89 66,94 91,100! 88,76 80,57 70,60'~ | 67,94 60,72 41,50~ | 47,41 50,20 54,-1 | 48,41 70,44 92,48! 88,24 82,2 | 55,7 68,7 84,10 | @-2,6,84,2 122,81 136,92 146,77 130,57! 148,47 146,17 128,3 115,13 | @-10,-5,94,-4 166,75 179,92 194,80 183,46 162,7! 180,12 203,8~ | 218,3 | @-14,4,90,6 240,90 235,58! 252,62 262,40 251,10 229,4 | 241,92 256,93 274,99~ | 283,2 | @-22,-6,86,0 305,95 302,46 301,0 | @-24,-2,100,5 349,88 334,97 323,82 337,56 351,29 338,3 320,13 330,42 349,68 356,95~",
      note: "49,113 32,106 10,101~ | -2,88 28,92 60,99 | 9,76 11,60 13,43 | 9,76 30,79 50,83! 48,64 45,46 | 13,60 28,61 44,64! 16,44' 30,46 45,48 | 32,107 31,55 29,9 | 6,27 30,30 52,34! 2,5' 28,11 60,20 | 64,75 84,79 107,86! 104,52 95,13 87,-1 74,13'~ | 88,113 86,70 76,31 53,-4~ | 141,78 138,50 142,21 149,12 157,28'~ | 185,77 197,58 199,35 | 226,74 244,79 266,86 | 249,106 240,60 218,4~ | 262,55 275,57 290,53~ | 258,31 260,13 275,6 301,12",
      a: '34,42 18,48 6,28 12,4 28,10 36,44! 33,14 38,0 50,6~',
      b: '8,98 8,50 6,3! 12,38 28,43 36,22 24,1 7,5',
      c: '34,38 20,47 6,28 10,4 26,0 40,10~',
    },
  },
  iran: {
    tool: TOOLS.reed, red: TOOLS.ball, lean: -0.06,
    parts: {
      plate: '404,52 402,30 383,20 350,17 326,19 313,44! 311,17 299,11 287,37! 287,13 279,9 274,30! 273,10 266,6 257,27! 256,5 244,1 232,6 226,40! 206,26 202,8 215,0 231,8 | 372,64 361,80 349,60~ | 318,-14 298,-21~ | 285,60 273,76 263,55~ | @6,-9,92,0 2,90 6,50 3,0 | @2,-3,98,3 64,95 57,82 48,92! 40,79 29,91! 33,46 35,-4~ | @-3,-10,86,-3 80,90 92,46 99,6! 108,44 126,92~ | @-12,2,108,2 169,96 161,81 146,90! 151,46 156,-2',
      date: '@-4,-6,92,0 296,92 300,50 296,-1 | @0,0,100,0 236,12 249,30 239,43 226,29 228,13 226,9 217,10 211,36! 205,8 190,-24 212,-24 212,2 194,9 172,7 164,20! 160,-8 126,-30~ | @0,-8,92,0 40,94 33,81 25,91! 17,79 5,90! 9,46 12,-2~ | @-4,2,104,0 92,90 73,93 65,72 77,59 97,64! 83,34 60,3~',
      note: "300,96 298,50 297,2 | 318,117 306,109 294,117 278,110~ | 270,38 273,10 256,-14 230,-12 217,10 221,34'~ | 246,33 243,30 | 150,6 166,30 188,34 192,14 174,2 150,5 134,7! 128,-13 106,-30~ | 170,107 167,60 163,12 | 92,16 80,42 64,30 75,13 92,18! 87,1 64,-7 32,-8 7,1 1,26'~ | 81,66 78,62",
      a: '30,40 16,45 5,26 12,3 27,10 34,42! 32,12 44,2~',
      b: '6,94 8,50 8,4! 16,36 31,34 32,10 18,0 7,7',
      c: '31,41 14,42 5,20 17,1 36,8~',
    },
  },
  china: {
    tool: TOOLS.ball, lean: 0.12,
    parts: {
      plate: "53,111 61,100 | 14,87 54,92 101,99! 60,88' 22,86' 20,50 12,18 -8,-9~ | 81,78 62,71 42,66! 43,38 42,11! 62,25'~ | 45,42 66,46 95,52! 72,62' 62,73! 69,42 82,13 98,-1 105,19'~ | 56,9 70,-4 | @0,-8,92,0 156,101 155,60 148,26 128,-9~ | 189,108 189,84 188,66 | 157,63 188,67 224,73! 190,52' 160,39'! 182,41 201,45! 200,16 196,-15~ | @-8,3,88,-3 268,95 266,46 262,-2 | @-16,-6,86,4 301,95 292,62 281,35! 302,37 328,42 | 318,66 313,30 307,-8~ | @-24,5,92,-4 345,85 358,95 367,81 350,57! 369,49 367,16 350,1 335,9 | @-26,-9,100,4 386,90 404,93 425,98! 412,50 402,-6~",
      date: '@0,2,94,3 11,90 5,57! 20,62 31,41 21,9 -1,4 | 12,93 25,93 43,99~ | @-6,-7,104,0 55,89 73,92 92,98! 79,48 70,-6~ | 102,3 | @-5,4,90,-4 127,95 125,46 121,1 | @-9,-3,104,4 146,90 145,44 139,-5~ | 158,5 | @-14,6,88,0 183,79 196,95 209,82 199,46 178,8! 196,13 215,9~ | @-22,-8,106,5 252,101 236,67 229,30 239,5 253,16 251,40 233,34',
      a: '32,41 17,46 5,27 11,3 26,9 35,43! 31,13 37,1 48,7~',
      b: '10,97 8,50 7,2! 13,33 29,38 34,17 22,1 7,4~',
      c: '33,39 18,46 5,26 11,3 25,1 37,9~',
    },
  },
  russia: {
    tool: TOOLS.fountain, red: TOOLS.crayon, lean: 0.36,
    parts: {
      plate: '28,91 23,50 19,17 11,1 1,8 | 61,95 57,50 55,12 62,0 71,3~ | 78,4 84,-3 91,12 104,51! 104,20 109,3 122,12~ | 8,87 20,101 42,94 66,92 88,104~ | 131,5 | @-3,-3,96,4 158,3 165,50 172,95! 183,50 196,1! 204,50 216,101 228,107~ | 244,65 233,57 232,41 242,34 252,45 249,60 241,65 | 229,21 242,24 258,22 | @-10,5,112,0 295,50 310,82 323,103! 317,52 311,0 | @-10,-8,92,-6 340,87 352,99 367,88 361,64 345,54! 365,47 368,17 351,-3 330,8 | @-16,2,100,7 384,58 399,79 407,92! 402,46 396,-9~ | @-14,8,86,-4 444,88 426,74 420,34 433,3 452,15 459,52 449,84 434,92',
      date: '@0,3,106,0 0,72 8,92 24,95 30,74 18,36 1,3 12,9 23,0 38,8 | @-3,-6,96,5 49,57 65,86 73,99! 69,50 66,1 | 83,4 | @0,2,94,0 98,93 105,50 113,5! 127,52 143,98 | 164,94 160,52 157,6 | 187,96 184,50 183,1 | 84,100 130,95 204,107~ | 98,1 150,0 200,8~ | 217,6 | @10,-9,92,-3 228,94! 221,60! 237,64 246,42 234,9 211,7 | 228,96 241,95 260,103~ | @5,6,110,2 268,87 274,98 289,93 311,102! 298,62 288,-6 | 279,50 296,53 316,60~',
      note: '0,8 7,-1 17,9 37,31! 20,35 12,50 25,64 45,61! 42,30 43,6 52,-1 65,14 82,64! 77,0 69,-48! 77,2 84,34 99,63 111,54 109,20 115,1 126,9 143,64! 140,46 148,36 162,42 175,66! 169,25 171,3 180,-1 193,9 207,31 215,51 208,64 198,52 195,22 206,1 224,3 247,25~ | -6,-27^ 100,-24^ 250,-12^~ | 238,-30^ 130,-42 24,-47^~',
      a: '34,40 20,48 6,30 8,6 22,4 36,42! 34,12 40,1 52,9~',
      b: '2,9 17,52 28,94 21,104 12,76 8,20 19,-1 36,12 38,34 31,45! 36,39 52,43~',
      c: '34,38 22,48 8,34 6,12 18,0 38,10~',
    },
  },
};

const cell = (a: number, b: number, seed: number) => {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
// Slow noise from -1 to 1. It has no beat.
const drift = (t: number, seed: number) => {
  const i = Math.floor(t), f = t - i, k = f * f * (3 - 2 * f);
  return 2 * (cell(i, 7, seed) * (1 - k) + cell(i + 1, 7, seed) * k) - 1;
};
const tooth = (x: number, y: number, seed: number) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  return (cell(i, j, seed) * (1 - f) + cell(i + 1, j, seed) * f) * (1 - g) + (cell(i, j + 1, seed) * (1 - f) + cell(i + 1, j + 1, seed) * f) * g;
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface Mark { x: number; y: number; w: number; ink: number; v: number; s: number }

function strokes(text: string, lean: number, seed: number) {
  // `@dx,dy,size,lean` moves the strokes after it, about the first point's foot.
  let set = [0, 0, 100, 0], foot = 0;
  return text.split('|').map(whole => {
    const [run, lead] = whole.includes('@') ? [whole.replace(/@\S+/, ''), whole.match(/@(\S+)/)![1]] : [whole, ''];
    if (lead) { set = lead.split(',').map(Number); foot = Number(run.trim().split(',')[0]); }
    const fly = run.trim().endsWith('~');
    const points = run.replace('~', '').trim().split(/\s+/).map(one => {
      const [p, q] = one.replace(/[!'^]/g, '').split(',').map(Number), y = q * set[2] / 100 + set[1];
      const x = foot + (p - foot) * set[2] / 100 + set[0] + q * set[3] / 100;
      // Size, slope and line wander along the word.
      const v = y * (1 + 0.05 * drift(x / 70, seed + 4)) + 3 * drift(x / 100, seed + 2);
      return { x: x + v * (lean + 0.06 * drift(x / 55, seed + 1)), y: v, turn: one.includes('!'), force: one.includes("'") ? 0.3 : one.includes('^') ? 1.4 : 1 };
    });
    return { points, fly };
  });
}

// Moves the hand along one stroke. It slows in bends and stops at corners.
function travel(run: ReturnType<typeof strokes>[number], tool: Tool, seed: number): Mark[] {
  const p = run.points;
  if (p.length === 1) p.push({ x: p[0].x + 1.5, y: p[0].y - 2, turn: false, force: 1 });
  // Centripetal Catmull-Rom. A corner ends its curve.
  const line: { x: number; y: number; stop: boolean; force: number }[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i], d = p[i + 1], a = i && !b.turn ? p[i - 1] : { x: 2 * b.x - d.x, y: 2 * b.y - d.y }, e = i + 2 < p.length && !d.turn ? p[i + 2] : { x: 2 * d.x - b.x, y: 2 * d.y - b.y };
    const k1 = Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)) || 1, k2 = Math.sqrt(Math.hypot(d.x - b.x, d.y - b.y)) || 1, k3 = Math.sqrt(Math.hypot(e.x - d.x, e.y - d.y)) || 1;
    const m = (q: 'x' | 'y') => {
      const one = (b[q] - a[q]) / k1 - (d[q] - a[q]) / (k1 + k2) + (d[q] - b[q]) / k2, two = (d[q] - b[q]) / k2 - (e[q] - b[q]) / (k2 + k3) + (e[q] - d[q]) / k3;
      return [one * k2, two * k2];
    };
    const [mx, nx] = m('x'), [my, ny] = m('y'), n = Math.max(2, Math.ceil(Math.hypot(d.x - b.x, d.y - b.y) / 1.6));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = 3 * t * t - 2 * t ** 3, h4 = t ** 3 - t * t;
      line.push({ x: h1 * b.x + h2 * mx + h3 * d.x + h4 * nx, y: h1 * b.y + h2 * my + h3 * d.y + h4 * ny, stop: (j === n && d.turn) || (j === 0 && b.turn), force: b.force + (d.force - b.force) * h3 });
    }
  }
  const n = line.length, far = line.map((q, i) => i ? Math.hypot(q.x - line[i - 1].x, q.y - line[i - 1].y) : 0), v = line.map((q, i) => {
    if (i === 0 || (i === n - 1 && !run.fly)) return 0.7;
    if (q.stop) return 0.6;
    const a = line[Math.max(0, i - 2)], b = line[Math.min(n - 1, i + 2)], ax = q.x - a.x, ay = q.y - a.y, bx = b.x - q.x, by = b.y - q.y;
    const bend = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) / ((Math.hypot(ax, ay) + Math.hypot(bx, by)) / 2 + 0.01);
    return clamp(1 / Math.cbrt(bend + 0.004), 1, 6);
  });
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 0.62 * far[i]));
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 0.62 * far[i + 1]));
  // Equal steps in time.
  const at: number[][] = [];
  let time = 0, next = 0;
  for (let i = 0; i < n; i++) {
    const last = time;
    time += far[i] / ((v[i] + v[Math.max(0, i - 1)]) / 2);
    while (next <= time || (i === n - 1 && !at.length)) {
      const f = time > last ? (next - last) / (time - last) : 0, o = line[Math.max(0, i - 1)];
      at.push([o.x + (line[i].x - o.x) * f, o.y + (line[i].y - o.y) * f, o.force + (line[i].force - o.force) * f]);
      next += 0.55;
    }
  }
  at.push([line[n - 1].x, line[n - 1].y, line[n - 1].force]);
  // The arm lags: quick small bends come out rounder than the hand meant.
  for (let turn = 0; turn < 3; turn++) for (const q of [0, 1]) for (let i = 1, old = at[0][q]; i < at.length - 1; i++) {
    const now = at[i][q];
    at[i][q] = (old + 2 * now + at[i + 1][q]) / 4;
    old = now;
  }
  const marks: Mark[] = [], N = at.length, total = at.reduce((sum, q, i) => i ? sum + Math.hypot(q[0] - at[i - 1][0], q[1] - at[i - 1][1]) : 0, 0);
  // The pen's slowing at an end does not press the line wider.
  const pace = at.map((q, i) => i ? Math.hypot(q[0] - at[i - 1][0], q[1] - at[i - 1][1]) / 0.55 : 0), reach = Math.min(16, total / 2);
  let head = 0, tail = N - 1;
  for (let sum = 0; head < N - 1 && sum < reach; head++) sum += pace[head + 1] * 0.55;
  for (let sum = 0; tail > 0 && sum < reach; tail--) sum += pace[tail] * 0.55;
  // Each stroke lands and stops in its own way: light, blunt, or, now and then, at rest.
  const land = cell(1, 5, seed), stop = cell(2, 5, seed), short = total < 9;
  let force = 0, ink = 1, s = 0;
  for (let i = 0; i < N; i++) {
    const a = at[Math.max(0, i - 1)], b = at[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, speed = len / (i && i < N - 1 ? 1.1 : 0.55);
    const down = -dy / len, quick = clamp((speed - 1.2) / 4, 0, 1), haste = clamp((Math.max(speed, i < head ? pace[head] : 0, i > tail ? pace[tail] : 0) - 1.2) / 4, 0, 1);
    const aim = 0.62 + tool.press * 0.6 * down - tool.fast * haste + 0.14 * drift(i * 0.045, seed + 3);
    force += (aim - force) * (i ? 0.22 : 1);
    ink += (1 - quick * 1.15 - ink) * 0.12;
    const side = Math.abs(Math.sin(Math.atan2(dy, dx) - tool.edge)), edge = 1 - tool.broad + tool.broad * side * 1.25;
    s += i ? Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]) : 0;
    // Ink gathers where the pen rests.
    const rest = tool.pool * ((land > 0.92 ? 0.5 * Math.exp(-s / 7) : 0) + (stop > 0.88 && !run.fly ? 0.6 * Math.exp(-(total - s) / 7) : 0));
    const start = short || land > 0.55 ? 1 : 0.5 + 0.5 * Math.min(1, s / (7 + 22 * land)), left = total - s;
    const lift = run.fly ? Math.min(1, (N - 1 - i) / Math.min(16, N * 0.45) + 0.04) : short || stop > 0.6 ? 1 : 0.45 + 0.55 * Math.min(1, left / (6 + 24 * stop));
    const w = tool.wide * clamp(force + 0.2, tool.thin, 1.15) * at[i][2] * edge * start * lift * (1 + rest);
    marks.push({
      x: at[i][0] + tool.shake * (0.9 * drift(i * 0.06, seed + 11) + 0.4 * drift(i * 0.17, seed + 12)),
      y: at[i][1] + tool.shake * (0.9 * drift(i * 0.055, seed + 21) + 0.4 * drift(i * 0.19, seed + 22)),
      w: Math.max(w, tool.wide * 0.1), ink: ink + 0.8 * (at[i][2] - 1), v: speed, s,
    });
  }
  return marks;
}

/**
 * Writes one part of a writer's note and returns its right end.
 * x and y are the left end of its line.
 * `size` is a capital's height in pixels.
 * The same inputs give the same marks.
 */
export function write(c: Paper, who: Writer, part: Part, x: number, y: number, size: number, colour: string, seed = 1): number {
  const hand = HANDS[who], text = hand.parts[part];
  if (!text) return x;
  const tool: Tool = part === 'note' && hand.red ? hand.red : hand.tool, U = size / 100;
  let right = 0, n = 0;
  const quad = (a: number, b: number, d: number, e: number, f: number, g: number, h: number, k: number) => {
    // Every piece turns the same way, so a crossing stays filled.
    const flip = (d - a) * (g - b) - (e - b) * (f - a) + ((f - a) * (k - b) - (g - b) * (h - a)) < 0;
    c.moveTo(x + a * U, y - b * U);
    if (flip) { c.lineTo(x + h * U, y - k * U); c.lineTo(x + f * U, y - g * U); c.lineTo(x + d * U, y - e * U); }
    else { c.lineTo(x + d * U, y - e * U); c.lineTo(x + f * U, y - g * U); c.lineTo(x + h * U, y - k * U); }
    c.closePath();
  };
  const blob = (u: number, v: number, r: number, s: number) => {
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * Math.PI * 2, far = r * (1 + 0.07 * (cell(k, s, seed) * 2 - 1)), px = x + (u + Math.cos(a) * far) * U, py = y - (v + Math.sin(a) * far) * U;
      if (k) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath();
  };
  // A ribbon along the marks. `half` gives two half widths, or nothing without ink.
  const ribbon = (m: Mark[], half: (q: Mark, i: number) => [number, number] | null) => {
    let old: number[] | null = null;
    for (let i = 0; i < m.length; i++) {
      const a = m[Math.max(0, i - 1)], b = m[Math.min(m.length - 1, i + 1)], len = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len, h = half(m[i], i);
      if (!h) { old = null; continue; }
      const now = [m[i].x + nx * h[0], m[i].y + ny * h[0], m[i].x - nx * h[1], m[i].y - ny * h[1]];
      if (old) quad(old[0], old[1], now[0], now[1], now[2], now[3], old[2], old[3]);
      old = now;
    }
  };
  const laid = new Set<number>(), all = strokes(text, hand.lean, seed).map(run => travel(run, tool, seed * 131 + 17 * n++));
  c.save();
  c.fillStyle = colour;
  c.globalAlpha = tool.alpha;
  if (tool.tooth) c.beginPath();
  all.forEach((m, s) => {
    // Each wet stroke is laid on its own, so a crossing is darker.
    if (!tool.tooth) c.beginPath();
    const key = seed * 57 + s * 13;
    for (const q of m) right = Math.max(right, q.x + q.w / 2);
    if (tool.tooth) {
      // The dry point marks only the high fibres of the surface.
      const grid = Math.max(1, 0.9 / U);
      for (const q of m) {
        const end = Math.min(q.s, m[m.length - 1].s - q.s) / (q.w / 2) + 0.25, r = Math.max(grid * 0.9, q.w / 2 * (end < 1 ? Math.sqrt(1 - (1 - end) ** 2) : 1));
        for (let j = Math.ceil((q.y - r) / grid); j * grid <= q.y + r; j++) for (let i = Math.ceil((q.x - r) / grid); i * grid <= q.x + r; i++) {
          const k = Math.hypot(i * grid - q.x, j * grid - q.y) / r, id = i * 8192 + j;
          if (k > 1 || laid.has(id)) continue;
          const u = i * grid, v = j * grid, rough = 0.5 * tooth(u / 1.6, v / 1.6, seed) + 0.5 * tooth(u / 4.2, v / 4.2, seed + 5);
          if (rough > 0.88 - tool.tooth * (0.12 + 0.26 * k ** 3 + 0.36 * (1 - q.ink))) continue;
          laid.add(id);
          const g = grid * (0.54 + 0.2 * cell(i, j, 3)), h = grid * (0.54 + 0.2 * cell(j, i, 4)), o = grid * 0.3 * cell(i, j, 6);
          quad(u - g - o, v - h, u - g, v + h + o, u + g + o, v + h, u + g, v - h - o);
        }
      }
      return;
    }
    // The body. Its two sides are uneven on their own. A fast dry line splits into threads.
    const rasp = (q: Mark, side: number) => 1 + 0.09 * drift(q.s * 0.09, key + side) + 0.04 * drift(q.s * 0.31, key + side + 2);
    const spent = (q: Mark) => tool.dry * (1 - q.ink) + 0.15 * drift(q.s * 0.035, key + 5);
    // The two sides of the line dry on their own, and leave a slit or a thread.
    ribbon(m, q => {
      const out = clamp((spent(q) - 0.4) * 5, 0, 1), up = q.w / 2 * rasp(q, 0), low = q.w / 2 * rasp(q, 1);
      return out < 0.05 ? [up, low] : null;
    });
    for (const side of [-1, 1]) ribbon(m, q => {
      const out = clamp((spent(q) - 0.39) * 4 + 0.35 * drift(q.s * 0.06, key + 40 + side), 0, 1);
      if (spent(q) < 0.34 || out > 0.94) return null;
      const far = q.w / 2 * rasp(q, side > 0 ? 0 : 1), near = -far * (0.16 - 0.85 * out);
      return side > 0 ? [far, near] : [near, far];
    });
    const first = m[0], last = m[m.length - 1];
    if (last.s < 9) blob(last.x, last.y, tool.wide * (0.42 + 0.12 * cell(s, 6, seed)), s);
    // A blunt end is cut at the slope of the point.
    else for (const [q, o, way] of [[first, m[Math.min(3, m.length - 1)], 1], [last, m[Math.max(0, m.length - 4)], 2]] as [Mark, Mark, number][]) {
      const len = Math.hypot(q.x - o.x, q.y - o.y) || 1, dx = (q.x - o.x) / len, dy = (q.y - o.y) / len, h = q.w * 0.47, a = q.w * 0.55 * cell(way, 1, key), e = q.w * 0.55 * cell(way, 2, key), i = 0.7 * h;
      quad(q.x - dy * h - dx * h, q.y + dx * h - dy * h, q.x - dy * i + dx * a, q.y + dx * i + dy * a, q.x + dy * i + dx * e, q.y - dx * i + dy * e, q.x + dy * h - dx * h, q.y - dx * h - dy * h);
    }
    c.fill();
  });
  if (tool.tooth) c.fill();
  // Wet ink is darker where the pen is slow, and it lies in a pool where the pen stops.
  c.beginPath();
  if (!tool.tooth) all.forEach((m, s) => {
    const key = seed * 91 + s * 7;
    ribbon(m, q => { const wet = 1.5 - q.v * 0.75 + 0.5 * drift(q.s * 0.05, key); return wet > 0.1 ? [q.w * 0.42 * Math.min(1, wet), q.w * 0.42 * Math.min(1, wet)] : null; });
  });
  c.globalAlpha = 0.4;
  c.fill();
  // The lifted pen still touches: a hair of ink runs to the next stroke.
  c.beginPath();
  for (let s = 0; s < all.length - 1; s++) {
    const m = all[s], a = m[m.length - 1], o = m[Math.max(0, m.length - 4)], b = all[s + 1][0], gap = Math.hypot(b.x - a.x, b.y - a.y);
    if ((a.x - o.x) * (b.x - a.x) + (a.y - o.y) * (b.y - a.y) < 0.25 * gap * Math.hypot(a.x - o.x, a.y - o.y) || gap < 6 || gap > 44 || cell(s, 9, seed) > tool.hair) continue;
    const far = 0.35 + 0.65 * cell(s, 10, seed), hair: Mark[] = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12 * far, g = (1 - t) ** 2 * 0.9, vx = clamp((a.x - o.x) * 1.4, -9, 9), vy = clamp((a.y - o.y) * 1.4, -9, 9);
      hair.push({ x: a.x + (b.x - a.x) * t + vx * t * g * 3, y: a.y + (b.y - a.y) * t + vy * t * g * 3, w: tool.wide * 0.16 * (1 - 0.6 * t / far), ink: 1, v: 3, s: 0 });
    }
    ribbon(hair, q => [q.w / 2, q.w / 2]);
  }
  c.globalAlpha = 0.4;
  c.fill();
  c.restore();
  return x + right * U;
}
