// Every material of the hall, physically based, with painted maps.
import { MeshBasicMaterial, MeshStandardMaterial, NoColorSpace, type CanvasTexture } from 'three';
import { fleck, kraft, paint, rnd, rubber } from '../scene/tex.ts';
import { normals, ribs } from './maps.ts';
import { LOOP } from './flow.ts';

const pbr = (color: number, roughness: number, metalness = 0, map: CanvasTexture | null = null) =>
  new MeshStandardMaterial({ color, roughness, metalness, map });

// Power-floated slabs: stains, joints and tyre arcs.
const slab = paint(512, 512, g => {
  g.fillStyle = '#6d6e70'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 20 + rnd() * 90;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, rnd() < 0.5 ? 'rgba(40,36,30,0.16)' : 'rgba(210,214,220,0.10)');
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  fleck(g, 512, 512, 9000, 2, 0.13);
  g.strokeStyle = 'rgba(20,20,22,0.16)'; g.lineWidth = 7;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 60 + rnd() * 160, rnd() * 6, rnd() * 6 + 1.2); g.stroke(); }
  g.fillStyle = '#35363a'; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512);
});
// The polish wears unevenly: dark here reflects more sharply.
const polish = paint(256, 256, g => {
  g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 14 + rnd() * 60;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, rnd() < 0.6 ? 'rgba(50,50,50,0.7)' : 'rgba(215,215,215,0.6)');
    s.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
});
polish.colorSpace = NoColorSpace;
// The floor's own UVs count in eight metre tiles.
polish.repeat.set(0.44, 0.44);

// Belt decks share one rubber map; its offset runs every belt.
export const beltMap = rubber();
beltMap.repeat.set(1, LOOP / 0.5);

// Kraft card with a strip of glossy tape round the middle.
export const taped = (base: string) => {
  const t = kraft(base);
  const g = (t.image as HTMLCanvasElement).getContext('2d')!;
  g.fillStyle = 'rgba(120,84,40,0.55)'; g.fillRect(112, 0, 32, 256);
  g.fillStyle = 'rgba(255,240,210,0.22)'; g.fillRect(117, 0, 5, 256);
  return t;
};

// A soft dark patch: the shade under a belt or a cage.
const soft = (across: boolean) => {
  const t = paint(64, 64, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64);
    const s = across ? g.createLinearGradient(0, 0, 64, 0) : g.createRadialGradient(32, 32, 4, 32, 32, 32);
    if (across) { s.addColorStop(0, '#000'); s.addColorStop(0.35, '#fff'); s.addColorStop(0.65, '#fff'); s.addColorStop(1, '#000'); }
    else { s.addColorStop(0, '#fff'); s.addColorStop(1, '#000'); }
    g.fillStyle = s; g.fillRect(0, 0, 64, 64);
  });
  t.colorSpace = NoColorSpace;
  return new MeshBasicMaterial({ color: 0x000000, alphaMap: t, transparent: true, opacity: 0.62, depthWrite: false });
};

const floor = pbr(0xaeb2b8, 0.72, 0.05, slab);
floor.roughnessMap = polish;
// A fine grain and shallow saw cuts in the slab.
floor.normalMap = normals(256, 256, 1.4, g => {
  fleck(g, 256, 256, 3000, 2, 0.5);
  g.fillStyle = '#303030'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256);
});

// Precast concrete: tie holes, a joint round the edge and rain streaks.
const precast = paint(256, 256, g => {
  g.fillStyle = '#9a9b98'; g.fillRect(0, 0, 256, 256);
  fleck(g, 256, 256, 4000, 3, 0.12);
  for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(60,52,40,${0.03 + rnd() * 0.07})`; g.fillRect(rnd() * 256, 0, 2 + rnd() * 9, 60 + rnd() * 180); }
  g.fillStyle = '#4a4b4a';
  for (const x of [40, 216]) for (const y of [40, 128, 216]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  g.strokeStyle = '#55565a'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 252);
});
const concrete = pbr(0xffffff, 0.86, 0, precast);
concrete.normalMap = normals(256, 256, 2.2, g => {
  fleck(g, 256, 256, 2600, 3, 0.45);
  g.strokeStyle = '#101010'; g.lineWidth = 5; g.strokeRect(2, 2, 252, 252);
});
const sheet = pbr(0x7d8794, 0.4, 0.7);
sheet.normalMap = ribs(24);
const roofing = pbr(0x4c525c, 0.55, 0.5);
roofing.normalMap = ribs(10);
roofing.normalMap.repeat.set(26, 1);
const duct = pbr(0xc3cad4, 0.3, 0.9);
duct.normalMap = ribs(6);
duct.normalMap.rotation = Math.PI / 2;
duct.normalMap.repeat.set(1, 60);

// Black and yellow warning bands.
const warn = paint(128, 128, g => {
  g.fillStyle = '#e0b51c'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#17181a'; g.lineWidth = 22;
  for (let x = -128; x < 256; x += 46) { g.beginPath(); g.moveTo(x, 140); g.lineTo(x + 140, 0); g.stroke(); }
});

export const mats = {
  floor,
  concrete,
  sheet,
  roofing,
  duct,
  column: pbr(0x8a93a3, 0.42, 0.72),
  sprinkler: pbr(0xb3261c, 0.38, 0.35),
  hazard: pbr(0xffffff, 0.55, 0.1, warn),
  paintLine: pbr(0xd8ae22, 0.5),
  belt: pbr(0xc4c8d0, 0.78, 0, beltMap),
  spur: pbr(0x7c8494, 0.34, 0.85),
  frame: pbr(0x566070, 0.45, 0.6),
  steel: pbr(0xaab2bf, 0.34, 0.85),
  dark: pbr(0x2c3038, 0.6, 0.3),
  deck: pbr(0x4a515e, 0.55, 0.55),
  orange: pbr(0xd0641f, 0.4, 0.25),
  tint: pbr(0xffffff, 0.42, 0.25),
  card: pbr(0xffffff, 0.86, 0, kraft('#ffffff')),
  arm: pbr(0xe6ebf2, 0.28, 0.4),
  shadeLine: soft(true),
  shadeSpot: soft(false),
  scan: new MeshBasicMaterial({ color: 0xff3a2a }),
  // A sign face keeps its true ink at every hour.
  sign: new MeshBasicMaterial({ color: 0xffffff }),
};
