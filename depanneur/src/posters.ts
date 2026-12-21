// Tom's two sheets, cut into one atlas. The last field is the mean ink colour.
export const ART = {
  bingo: ['Bingo', 0, 0, 203, 347, 0xc59f93],
  coffee: ['Café 10¢', 0, 347, 177, 128, 0xc69a1c],
  beer: ['Bière froide', 177, 347, 164, 128, 0xec9136],
  magazines: ['Revues', 341, 347, 154, 128, 0xd68a64],
  sweets: ['Glaces', 495, 347, 165, 79, 0xeba88b],
  bus: ['Autobus', 660, 347, 115, 122, 0xb3ad9b],
  pipe: ['Tabac à pipe', 775, 347, 115, 122, 0xceb182],
  players: ['Player’s', 204, 0, 269, 277, 0x4b6391],
  macdonald: ['Macdonald', 474, 0, 300, 271, 0xb74130],
  export: ['Export', 774, 0, 222, 242, 0xd9634f],
  molson: ['Molson', 996, 0, 258, 218, 0xda694e],
  labatt: ['Labatt', 1008, 498, 166, 156, 0xccb6b2],
  pom: ['POM', 890, 347, 269, 151, 0xd58f4e],
  coke: ['Coca-Cola', 0, 498, 199, 152, 0xdb3a38],
  pepsi: ['Pepsi', 199, 498, 142, 152, 0x6a6c90],
  seven: ['7UP', 342, 498, 140, 150, 0x627da0],
  ginger: ['Canada Dry', 482, 498, 161, 152, 0x70874e],
  crush: ['Crush', 836, 498, 172, 155, 0xf88446],
  loto: ['Loto-Québec', 643, 498, 193, 130, 0x817258],
} as const;

export type Print = keyof typeof ART | 'empty';
export const SLOTS = ['Front left', 'Front centre', 'Under neon', 'Side left', 'Side centre', 'Side right', 'By the door'];
export const QUARTIER: Print[] = ['bingo', 'coffee', 'beer', 'magazines', 'bus', 'sweets', 'pipe'];
export const TABAGERIE: Print[] = ['players', 'coke', 'molson', 'macdonald', 'ginger', 'pom', 'export'];

/** Centre and maximum size on the glass in metres, then the slot number. */
export type Slot = [number, number, number, number, number];
export function fitPrint([cx, cy, width, height]: Slot, id: Print) {
  if (id === 'empty') return null;
  const [, sx, sy, sw, sh, ink] = ART[id];
  const scale = Math.min(width / sw, height / sh);
  const w = sw * scale, h = sh * scale;
  return { x: cx - w / 2, y: cy - h / 2, w, h, sx, sy, sw, sh, ink };
}
