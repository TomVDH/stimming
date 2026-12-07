// Every material of the hall, with its painted maps.
import { MeshBasicMaterial, MeshLambertMaterial, type CanvasTexture } from 'three';
import { fleck, kraft, paint, rubber } from '../scene/tex.ts';
import { LOOP } from './flow.ts';

const lam = (color: number, map?: CanvasTexture) => new MeshLambertMaterial({ color, map: map ?? null });

// Poured slabs with worn yellow aisle lines.
const slab = paint(256, 256, g => {
  g.fillStyle = '#3a3d42'; g.fillRect(0, 0, 256, 256);
  fleck(g, 256, 256, 2200, 3, 0.14);
  g.fillStyle = '#26282c'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256);
});
slab.repeat.set(24, 58);

// Belt decks share one rubber map; its offset runs every belt.
export const beltMap = rubber();
beltMap.repeat.set(1, LOOP / 0.5);

export const mats = {
  floor: lam(0xffffff, slab),
  paintLine: lam(0xc9a227),
  belt: lam(0xb8bcc4, beltMap),
  spur: lam(0x4b515d),
  frame: lam(0x4a515c),
  steel: lam(0x8d96a4),
  dark: lam(0x2a2e36),
  deck: lam(0x333944),
  orange: lam(0xb8582a),
  tint: lam(0xffffff),
  card: lam(0xffffff, kraft('#ffffff')),
  scan: new MeshBasicMaterial({ color: 0xff3a2a }),
  tube: new MeshBasicMaterial({ color: 0xf4f8ff, fog: false }),
  arm: new MeshBasicMaterial({ color: 0xc9d2de }),
};
