// The window prints also supply the marks on cans and cases.
import { MeshStandardMaterial, type BufferGeometry } from 'three/webgpu';
import { ART } from '../posters.ts';
import { paint } from './print.ts';

export const DRINKS = ['coke', 'pepsi', 'seven', 'ginger', 'crush'] as const;
const CHIPS = {
  ketchup: ['#bc2519', 'Ketchup', '#48812d'],
  salt: ['#1e53a5', 'Sel de mer', '#4595bd'],
  bbq: ['#60242a', 'Barbecue', '#dc5520'],
  dill: ['#398638', 'Aneth', '#265440'],
  cream: ['#ec8d24', 'Crème sure', '#3c803c'],
} as const;
export const SNACKS = ['ketchup', 'salt', 'bbq', 'dill', 'cream'] as const;
const BRANDS = [...DRINKS, 'labatt', 'molson', 'pom', 'loto'] as const;
const PRICES = ['99¢', '1,49', '2,29', '3,79', '9,95'] as const;
const TILES = [...BRANDS, ...SNACKS, ...PRICES, 'milk', 'coffee', 'butter', 'gum', 'mint', 'choc'] as const;
export type Good = typeof TILES[number];
type Ink = CanvasRenderingContext2D;
const S = 224, N = 5;

function text(g: Ink, word: string, y: number, font: string, ink: string, width = 200) {
  g.textAlign = 'center';
  g.font = font; g.fillStyle = ink;
  g.fillText(word, 112, y, width);
}

function chips(g: Ink, name: keyof typeof CHIPS) {
  const [colour, flavour, band] = CHIPS[name];
  g.fillStyle = colour; g.fillRect(0, 0, S, S);
  g.save(); g.translate(0, 19); g.rotate(-.115);
  g.fillStyle = '#ffce37'; g.beginPath(); g.ellipse(112, 56, 92, 40, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#aa211d'; g.fillRect(11, 37, 202, 42);
  text(g, 'Crousti', 76, 'italic 900 54px Georgia', '#fff9dc');
  g.fillStyle = band; g.fillRect(25, 83, 174, 28);
  text(g, flavour, 106, 'bold 26px Arial', 'white', 166);
  g.restore();
  for (let i = 0; i < 5; i++) {
    g.beginPath(); g.ellipse(57 + i * 27, 166 + 9 * Math.cos(i * 4), 38, 19, i * .8, 0, 2 * Math.PI);
    g.fillStyle = i % 2 ? '#ed9f2c' : '#ffcc53'; g.fill();
    g.strokeStyle = '#ffea98'; g.lineWidth = 3; g.stroke();
  }
  for (const y of [0, 211]) for (let x = 0; x < S; x += 4) {
    g.fillStyle = '#21051365'; g.fillRect(x, y, 2, 13);
  }
  text(g, '85 g', 204, 'bold 13px Arial', '#fff');
  const fold = g.createLinearGradient(0, 0, S, 0);
  for (const [i, c] of ['#13020680', '#ffffff39', '#ffffff00', '#18020626', '#ffffff42', '#16060480'].entries()) fold.addColorStop(i / 5, c);
  g.fillStyle = fold; g.fillRect(0, 0, S, S);
}

function label(g: Ink, name: Good, sheet: HTMLImageElement) {
  if (name in ART) {
    const [, x, y, w, h] = ART[name as typeof BRANDS[number]];
    g.drawImage(sheet, x + 2, y + 2, w - 4, h - 4, 0, 0, S, S);
  } else if (name in CHIPS) {
    chips(g, name as keyof typeof CHIPS);
  } else if (name === 'milk' || name === 'coffee' || name === 'butter') {
    const [ink, paper, title, sub] = {
      milk: ['#175792', '#fdfbed', 'LAIT', '2 %   •   1 L'],
      coffee: ['#632019', '#fcc137', 'Café', 'TORRÉFIÉ À MONTRÉAL'],
      butter: ['#ae261d', '#fbdd98', 'Biscuits', 'PUR BEURRE'],
    }[name];
    g.fillStyle = paper; g.fillRect(0, 0, S, S);
    g.fillStyle = ink; g.fillRect(0, 0, S, 39); g.fillRect(0, 161, S, 63);
    text(g, title, 124, 'italic bold 88px Georgia', ink);
    text(g, sub, 200, 'bold 23px Arial', paper);
  } else if (name === 'gum' || name === 'mint' || name === 'choc') {
    g.fillStyle = { gum: '#b01648', mint: '#098272', choc: '#412026' }[name]; g.fillRect(0, 0, S, S);
    text(g, name === 'gum' ? 'BULLE' : name === 'mint' ? 'MENTHE' : 'CHOCO', 141, 'italic bold 98px Arial', '#ffefb6');
    g.fillStyle = '#e0c78a'; for (const y of [13, 201]) g.fillRect(0, y, S, 8);
  } else {
    g.fillStyle = '#ffdb48'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#b82114'; g.fillRect(0, 0, S, 52);
    text(g, 'SPÉCIAL', 43, 'bold 46px Arial', 'white');
    text(g, name, 192, '900 148px Arial', '#2b1613', 183);
  }
}

/** Use one material for every printed face, including the price rail. */
export function merchandise(sheet: HTMLImageElement) {
  const map = paint(S * N, S * N, () => {});
  const draw = () => {
    const g = map.image.getContext('2d')!;
    TILES.forEach((name, i) => {
      g.save(); g.translate(i % N * S, Math.floor(i / N) * S);
      g.beginPath(); g.rect(0, 0, S, S); g.clip();
      label(g, name, sheet); g.restore();
    });
    map.needsUpdate = true;
  };
  if (sheet.naturalWidth) draw();
  else sheet.addEventListener('load', draw, { once: true });
  return new MeshStandardMaterial({ map, roughness: .47, emissiveMap: map, emissive: 0xffffff });
}

export function wrap(geo: BufferGeometry, name: Good) {
  const tile = TILES.indexOf(name), uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (tile % N + .02 + .96 * u) / N, 1 - (Math.floor(tile / N) + .98 - .96 * v) / N);
  }
  return geo;
}

export const price = (i: number) => PRICES[i % PRICES.length];
