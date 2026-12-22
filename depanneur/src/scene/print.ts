// The shop's printed matter, painted once at opening.
import { CanvasTexture, Group, MeshStandardMaterial, NoColorSpace, PlaneGeometry, SRGBColorSpace } from 'three/webgpu';
import { fitPrint, type Print, type Slot } from '../posters.ts';
import { live, put } from './kit.ts';

type Ink = CanvasRenderingContext2D;
const cream = '#fff1cb', red = '#bd1716', black = '#20191a';

export function paint(w: number, h: number, draw: (g: Ink) => void) {
  const paper = document.createElement('canvas');
  paper.width = w; paper.height = h;
  draw(paper.getContext('2d')!);
  const map = new CanvasTexture(paper);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function word(g: Ink, text: string, x: number, y: number, size: number, width: number, ink: string, font = 'Arial, sans-serif') {
  g.font = `bold ${size}px ${font}`;
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y, width);
}

export function sticker(g: Group, map: CanvasTexture, x: number, y: number, z: number, w: number, h: number, tilt = 0) {
  const m = new MeshStandardMaterial({ map, roughness: 0.74, alphaTest: 0.4, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0 });
  const sheet = put(g, new PlaneGeometry(w, h), m, x, y, z);
  sheet.rotation.z = tilt;
  return m;
}

// Keep the salt marks and the wear in place across reloads.
function scatter(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/** Salt pits the orange film along the lower edge. */
export function roadSign(detour: boolean) {
  const w = 720, h = detour ? 260 : 440;
  const map = paint(w, h, g => {
    const rand = scatter(h);
    g.fillStyle = detour ? '#ff7814' : '#ff6511';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = black; g.lineWidth = 10;
    g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, 23); g.stroke();
    if (detour) {
      word(g, 'DÉTOUR', 270, 147, 145, 432, black);
      g.fillStyle = black;
      g.beginPath(); g.moveTo(512, 111); g.lineTo(586, 111); g.lineTo(586, 65);
      g.lineTo(675, 130); g.lineTo(586, 195); g.lineTo(586, 149); g.lineTo(512, 149); g.fill();
    } else {
      word(g, 'RUE', 360, 133, 172, 480, black);
      word(g, 'BARRÉE', 360, 328, 180, 596, black);
    }
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = rand() < .55 ? '#43261563' : '#ffdfad8c';
      g.fillRect(w * rand(), h * (1 - rand() ** 4), 2 + 24 * rand() ** 10, 1 + rand() * 3);
    }
  });
  return new MeshStandardMaterial({ map, roughness: .41 });
}

/** The acrylic reflects street light even after the tubes go dark. */
export function fascia(text: string, small = false) {
  const width = small ? 720 : 1536;
  const map = paint(width, 240, g => {
    const rand = scatter(text.charCodeAt(0));
    g.fillStyle = small ? '#c3170f' : '#fff3d8';
    g.fillRect(0, 0, width, 240);
    if (small) {
      g.strokeStyle = cream; g.lineWidth = 5;
      g.strokeRect(14, 13, width - 28, 214);
      word(g, text, width / 2, 129, 140, width - 65, cream);
    } else {
      g.fillStyle = red;
      for (const y of [10, 209]) {
        g.fillRect(0, y, width, 15); g.fillRect(0, y + 18, width, 4);
      }
      word(g, text, width / 2, 133, 166, width - 88, '#ab100c', '"Arial Black", Arial, sans-serif');
    }
    for (let i = 0; i < width * 2; i++) {
      const x = rand() * width;
      g.fillStyle = `rgba(85,50,20,${rand() * .16})`;
      g.fillRect(x, 0, 1 + rand() * 4, 4 + Math.pow(rand(), 6) * 97);
      g.fillRect(x, rand() * 240, 2, 2);
    }
  });
  const tubes = paint(width, 240, g => {
    g.drawImage(map.image, 0, 0);
    // The ink passes less light than the bare acrylic.
    g.globalCompositeOperation = 'multiply';
    const light = g.createLinearGradient(0, 0, 0, 240);
    for (const [stop, colour] of [[0, '#66554b'], [.17, '#c6bbaa'], [.29, '#fffdf5'], [.5, '#a99a90'],
      [.71, '#fffbee'], [.85, '#c6bbaf'], [1, '#63564a']] as const) light.addColorStop(stop, colour);
    g.fillStyle = light; g.fillRect(0, 0, width, 240);
    // Short dark gaps separate the sockets along each run.
    const span = width / (small ? 2 : 4);
    for (let row = 0; row < 2; row++) for (let x = 0; x < width; x += span) {
      const y = row ? 170 : 70;
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = '#34170955'; g.lineWidth = 12; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x, y + 14); g.stroke();
      g.globalCompositeOperation = 'screen';
      g.shadowColor = '#ffcf91'; g.shadowBlur = 23;
      g.strokeStyle = '#ffe7c340'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(x + 21, y); g.lineTo(x + span - 21, y); g.stroke();
      g.shadowBlur = 0;
    }
    g.globalCompositeOperation = 'multiply';
    const end = g.createLinearGradient(0, 0, width, 0);
    for (const [stop, value] of [[0, .55], [.065, .04], [.38, .1], [.57, 0], [.82, .17], [.94, .06], [1, .55]]) {
      end.addColorStop(stop, `rgba(36,21,12,${value})`);
    }
    g.fillStyle = end; g.fillRect(0, 0, width, 240);
  });
  const wear = paint(width / 2, 120, g => {
    const rand = scatter(width);
    g.fillStyle = '#545454'; g.fillRect(0, 0, width / 2, 120);
    for (let i = 0; i < width; i++) {
      g.fillStyle = `rgba(235,235,235,${rand() * .27})`;
      g.fillRect(rand() * width / 2, 0, 1 + 3 * rand(), 5 + rand() ** 4 * 115);
    }
  });
  wear.colorSpace = NoColorSpace;
  return new MeshStandardMaterial({ map, roughnessMap: wear, emissive: 0xffffff, emissiveMap: tubes });
}

export function transom() {
  return paint(800, 160, g => {
    g.fillStyle = '#13201c'; g.fillRect(0, 0, 800, 160);
    g.fillStyle = '#d9ad64';
    for (const x of [15, 560]) {
      g.fillRect(x, 72, 225, 5); g.fillRect(x, 85, 225, 2);
    }
    word(g, '251', 400, 86, 146, 292, '#ffe8b4', 'Georgia, serif');
  });
}

/** Both street names read left to right with the rosette at the right. */
export function streetBlade(side: boolean) {
  const map = paint(960, 200, g => {
    g.fillStyle = '#ecefe9'; g.fillRect(0, 0, 960, 200);
    g.strokeStyle = '#111421'; g.lineWidth = 5; g.strokeRect(9, 9, 942, 182);
    g.fillStyle = '#060910'; g.font = 'bold 45px Helvetica, Arial, sans-serif';
    g.fillText(side ? 'Chaussée' : 'Rue', 56, 58);
    if (!side) { g.textAlign = 'right'; g.fillText('ouest', 718, 58); }
    g.textAlign = 'left'; g.font = 'bold 140px Helvetica, Arial, sans-serif';
    g.fillText(side ? 'C. Maridat' : 'Villeneuve', 50, 168, 674);
    // Four adjoining hearts. Each loop returns to its own petal.
    g.save(); g.translate(837, 100);
    g.strokeStyle = g.fillStyle = '#af122d'; g.lineWidth = 7;
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(47, 0);
      g.bezierCurveTo(84, 0, 82, 48, 46, 46);
      g.bezierCurveTo(48, 82, 0, 84, 0, 47); g.stroke();
      g.beginPath(); g.moveTo(46, 46); g.lineTo(30, 36);
      g.bezierCurveTo(14, 24, 24, 14, 36, 30); g.fill();
      g.rotate(Math.PI / 2);
    }
    g.restore();
    const rand = scatter(side ? 80 : 251);
    if (side) { g.translate(960, 0); g.scale(-1, 1); }
    // Melt runs off the top lip. The clamp and the snow leave narrow shadows.
    for (let i = 0; i < 480; i++) {
      g.fillStyle = `rgba(73,55,35,${rand() * .08})`;
      g.fillRect(rand() * 960, 0, rand() * 4, 6 + 125 * rand() ** 5);
    }
    const shade = g.createLinearGradient(0, 0, 0, 200);
    shade.addColorStop(0, '#0b1525a0'); shade.addColorStop(.15, '#18304d32');
    shade.addColorStop(.65, '#35352708'); shade.addColorStop(1, '#83593230');
    g.fillStyle = shade; g.fillRect(0, 0, 960, 200);
    const clamp = g.createLinearGradient(875, 0, 960, 0);
    clamp.addColorStop(0, '#35251100'); clamp.addColorStop(.85, '#47372d38'); clamp.addColorStop(1, '#160e0bb0');
    g.fillStyle = clamp; g.fillRect(875, 0, 85, 200);
    for (let i = 0; i < 2800; i++) {
      g.fillStyle = i % 2 ? '#59473436' : '#f5ffff40';
      g.fillRect(rand() * 960, rand() * 200, 1 + rand() * 2, 1 + rand());
    }
  });
  // Only the bounced light from the fascia goes out at closing.
  const bounce = paint(960, 200, g => {
    g.drawImage(map.image, 0, 0);
    g.globalCompositeOperation = 'multiply';
    const x = side ? 615 : 345;
    const wash = g.createRadialGradient(x, 310, 0, x, 310, 670);
    wash.addColorStop(0, '#ffebc6'); wash.addColorStop(.48, '#b9a897'); wash.addColorStop(1, '#39241f');
    g.fillStyle = wash; g.fillRect(0, 0, 960, 200);
  });
  return new MeshStandardMaterial({ map, metalness: .08, roughness: .46, emissiveMap: bounce, emissive: 0xffffff });
}

/** Bent red tubes on a dark backing, hung inside the window. */
export function ouvert() {
  return paint(576, 236, g => {
    g.fillStyle = '#160609'; g.fillRect(0, 0, 576, 236);
    g.beginPath(); g.ellipse(288, 118, 267, 98, 0, 0, Math.PI * 2);
    g.shadowColor = '#ff0800';
    g.font = 'bold 102px Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [blur, width, color] of [[38, 16, '#fd0000'], [14, 10, '#ff1804'], [4, 4, '#ffb186']] as const) {
      g.lineWidth = width; g.shadowBlur = blur; g.strokeStyle = color;
      g.stroke(); g.strokeText('OUVERT', 288, 123, 424);
    }
  });
}

function tape(g: Ink, colour: string) {
  g.fillStyle = colour;
  for (const x of [48, 350]) {
    g.save(); g.translate(x, 7); g.rotate(x < 200 ? -.27 : .16);
    g.fillRect(-42, -14, 84, 39); g.restore();
  }
}

/** The paper bows inwards between the taped corners. */
export function advert(g: Group, slot: Slot) {
  const [x, y, , , i] = slot, h = 400, rand = scatter(529 + i);
  const map = paint(400, h, () => {});
  // Data maps are linear. Tape catches the lamp; the uncoated stock scatters it.
  const roughnessMap = paint(400, h, g => {
    g.fillStyle = '#d7d7d7'; g.fillRect(0, 0, 400, h);
    tape(g, '#333333');
  });
  const bumpMap = paint(400, h, g => {
    g.fillStyle = '#888'; g.fillRect(0, 0, 400, h);
    for (let n = 0; n < 16000; n++) {
      g.fillStyle = n % 2 ? '#999' : '#777';
      g.fillRect(rand() * 400, rand() * h, 3, 2);
    }
    g.fillStyle = '#333'; g.fillRect(0, h / 2, 400, 3);
    tape(g, '#fff');
  });
  roughnessMap.colorSpace = bumpMap.colorSpace = NoColorSpace;
  const m = new MeshStandardMaterial({ map, bumpMap, bumpScale: .001, roughnessMap, emissiveMap: map, emissive: 0xffffff });
  const geo = new PlaneGeometry(1, 1, 12, 16), pos = geo.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const u = pos.getX(j), v = .5 - pos.getY(j);
    pos.setZ(j, -.006 * Math.abs(Math.sin(v * Math.PI * 2)) - v * v * (.02 + .015 * Math.sin(i + 13 * u)));
  }
  geo.computeVertexNormals();
  const mesh = live(put(g, geo, m, x, y, -.005));
  mesh.rotation.z = Math.sin(i * 5) * .035;
  mesh.visible = false;
  let current: Print | undefined;
  return {
    material: m, index: i,
    set(sheet: HTMLImageElement, id: Print) {
      if (id === current) return;
      current = id;
      const art = fitPrint(slot, id);
      mesh.visible = !!art;
      if (!art) return;
      mesh.scale.set(art.w, art.h, 1);
      const ink: Ink = map.image.getContext('2d');
      ink.drawImage(sheet, art.sx, art.sy, art.sw, art.sh, 0, 0, 400, h);
      ink.fillStyle = '#1b090925'; ink.fillRect(0, h / 2, 400, 3);
      tape(ink, '#eadab459');
      map.needsUpdate = true;
    },
  };
}

/** Frost clings to the putty. Old thumbprints cluster round the pull. */
export function mottledGlass(door: boolean) {
  const w = door ? 280 : 512, h = 512;
  const map = paint(w, h, g => {
    const rand = scatter(door ? 109 : 117);
    // Each seal chills a narrow strip. Water collects at the sill.
    for (const [x, y, dx, dy] of [[0, 0, 43, 0], [w, 0, -43, 0], [0, 0, 0, 37], [0, h, 0, -92]]) {
      const edge = g.createLinearGradient(x, y, x + dx, y + dy);
      edge.addColorStop(0, '#b9cccf99'); edge.addColorStop(.42, '#91aaae34'); edge.addColorStop(1, '#779da000');
      g.fillStyle = edge; g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 5800; i++) {
      const x = rand() * w, y = rand() * h;
      const rim = Math.min(x, w - x, y, (h - y) * .46);
      if (rim > 60 * rand() && rand() > .03) continue;
      const r = .4 + rand() ** 3 * 1.6, run = rand() ** 9 * 26;
      if (run > 2) { g.fillStyle = '#92afbc31'; g.fillRect(x - r * .6, y - run, r * 1.2, run); }
      g.fillStyle = `rgba(222,235,238,${rand() * .4})`;
      g.beginPath(); g.ellipse(x, y, r, r * 1.4, 0, 0, Math.PI * 2); g.fill();
    }
    if (door) for (let i = 0; i < 12; i++) {
      g.save(); g.translate(200 + rand() * 55, 222 + rand() * 98); g.rotate(rand() - .5);
      g.strokeStyle = '#eee6cf27';
      for (let r = 2; r <= 8; r += 2) {
        g.beginPath(); g.ellipse(0, 0, r * .63, r, 0, .2, 5); g.stroke();
      }
      g.restore();
    }
  });
  return new MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .36,
    emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0 });
}

export function notices() {
  const paper = (title: string, sub: string, foot: string, color: string, bg: string = cream) =>
    paint(384, 256, g => {
      g.fillStyle = bg; g.fillRect(0, 0, 384, 256);
      word(g, title, 192, 68, 115, 360, color);
      word(g, sub, 192, 158, 68, 360, color);
      word(g, foot, 192, 221, 37, 355, color);
    });
  const cat = paint(320, 456, g => {
    g.fillStyle = '#fcf3d9'; g.fillRect(0, 0, 320, 398);
    word(g, 'CHAT PERDU', 160, 49, 66, 298, black);
    g.fillStyle = '#332e2a'; g.beginPath(); g.moveTo(63, 89);
    g.lineTo(120, 130); g.lineTo(200, 130); g.lineTo(257, 89);
    g.quadraticCurveTo(264, 268, 160, 266); g.quadraticCurveTo(56, 268, 63, 89); g.fill();
    for (const x of [121, 199]) { g.fillStyle = cream; g.fillRect(x - 13, 177, 26, 10); }
    word(g, 'GASTON', 160, 301, 48, 280, black);
    word(g, 'vu à l’arrêt du 80 • Parc', 160, 354, 28, 300, black);
    for (const i of [0, 1, 3, 4, 5, 9]) {
      g.fillStyle = cream; g.fillRect(i * 32, 395, 30, 61);
      g.fillStyle = black; g.fillRect(i * 32 + 11, 401, 3, 50);
    }
  });
  return {
    cat,
    lease: paper('3 ½', 'À LOUER', '1er JUILLET • PAS DE COUPLE', black, '#f6c14c'),
    hours: paper('7 h à 23 h', '7 JOURS', 'POUSSEZ', cream, '#153147'),
    returns: paper('ON REPREND', 'LES VIDES', 'À LA CAISSE', '#144279'),
    daily: paper('LE SOIR', 'Le pont fermé', 'MONTRÉAL       1,50 $', black, '#e7dfce'),
  };
}
