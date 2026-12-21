// The shop's printed matter, painted once at opening.
import { CanvasTexture, Group, MeshBasicMaterial, MeshStandardMaterial, NoColorSpace, PlaneGeometry, SRGBColorSpace } from 'three/webgpu';
import { put } from './kit.ts';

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

/** Old acrylic light boxes with two strips behind the lettering. */
export function fascia(text: string, small = false) {
  const width = small ? 720 : 1536;
  return paint(width, 240, g => {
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
      // A storm lantern inside the red lozenge.
      g.save(); g.translate(128, 120);
      g.beginPath(); g.moveTo(0, -110); g.lineTo(105, 0); g.lineTo(0, 110); g.lineTo(-105, 0); g.fill();
      g.strokeStyle = cream; g.lineWidth = 8;
      g.beginPath(); g.arc(0, -40, 24, Math.PI, 2 * Math.PI); g.stroke();
      g.fillStyle = cream;
      g.fillRect(-37, -40, 74, 12); g.fillRect(-36, 41, 72, 12);
      g.beginPath(); g.roundRect(-25, -22, 50, 57, 13); g.fill();
      g.fillStyle = '#e04910'; g.beginPath(); g.moveTo(5, -14);
      g.bezierCurveTo(1, 5, 27, 21, 0, 31); g.bezierCurveTo(-24, 21, -7, 7, 5, -14); g.fill();
      g.restore();
      g.save(); g.transform(1, 0, -0.095, 1, 12, 0);
      word(g, text, 870, 136, 176, 1210, '#ab100c', '"Arial Black", Arial, sans-serif');
      g.restore();
    }
    const light = g.createLinearGradient(0, 0, 0, 240);
    for (const [stop, value] of [[0, .56], [.23, .01], [.52, .16], [.78, .02], [1, .48]]) {
      light.addColorStop(stop, `rgba(41,21,4,${value})`);
    }
    g.fillStyle = light; g.fillRect(0, 0, width, 240);
    const end = g.createLinearGradient(0, 0, width, 0);
    for (const [stop, value] of [[0, .54], [.07, .04], [.38, .1], [.57, 0], [.82, .19], [.93, .08], [1, .52]]) {
      end.addColorStop(stop, `rgba(36,21,12,${value})`);
    }
    g.fillStyle = end; g.fillRect(0, 0, width, 240);
    for (let i = 0; i < width * 2; i++) {
      const x = rand() * width;
      g.fillStyle = `rgba(85,50,20,${rand() * .16})`;
      g.fillRect(x, 0, 1 + rand() * 4, 4 + Math.pow(rand(), 6) * 97);
      g.fillRect(x, rand() * 240, 2, 2);
    }
  });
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

/** The rosette always sits beside the clamp at the corner. */
export function streetBlade(side: boolean) {
  const map = paint(960, 200, g => {
    g.fillStyle = '#ecefe9'; g.fillRect(0, 0, 960, 200);
    g.strokeStyle = '#111421'; g.lineWidth = 5; g.strokeRect(9, 9, 942, 182);
    g.fillStyle = '#060910'; g.font = 'bold 45px Helvetica, Arial, sans-serif';
    const left = side ? 235 : 50;
    g.fillText(side ? 'Chaussée' : 'Rue', left + 6, 58);
    if (!side) { g.textAlign = 'right'; g.fillText('ouest', 718, 58); }
    g.textAlign = 'left'; g.font = 'bold 140px Helvetica, Arial, sans-serif';
    g.fillText(side ? 'C. Maridat' : 'Villeneuve', left, 168, 674);
    // Four adjoining hearts. Each loop returns to its own petal.
    g.save(); g.translate(side ? 123 : 837, 100);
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

// Order matches the six colours of paper in the window masks.
const specials = [
  ['#c92718', 'BIÈRE', '12,99 $', '6 × 341 ml', cream],
  ['#ffce35', 'SPÉCIAL', '2 / 5 $', 'CROUSTILLES', black],
  ['#114081', 'LOTO', '8 M$', 'TIRAGE CE SOIR', '#fff4cd'],
  ['#fff2ca', 'BAGELS', '6 / 4 $', 'AU SÉSAME', red],
  ['#157049', 'LAIT', '4 L', 'EN SACS', '#fff9e1'],
  ['#ed7426', 'GLACE', '3,49 $', 'LE SAC', black],
];
/** The paper bows inwards between the taped corners. */
export function advert(g: Group, i: number, x: number, y: number, width: number, height: number) {
  const [base, title, amount, note, ink] = specials[i];
  const h = i === 0 || i === 2 || i === 5 ? 570 : 290;
  const rand = scatter(529 + i);
  const tape = (g: Ink, colour: string) => {
    g.fillStyle = colour;
    for (const x of [48, 350]) {
      g.save(); g.translate(x, 7); g.rotate(x < 200 ? -.27 : .16);
      g.fillRect(-42, -14, 84, 39); g.restore();
    }
  };
  const map = paint(400, h, g => {
    g.fillStyle = base; g.fillRect(0, 0, 400, h);
    g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(12, 12, 376, h - 24);
    word(g, title, 200, h * .21, h * .235, 345, ink);
    if (i === 0) {
      for (const x of [83, 151, 220]) {
        g.save(); g.translate(x, 183); g.rotate((x - 151) / 530);
        g.fillStyle = '#401c13'; g.beginPath(); g.roundRect(-27, 38, 54, 131, 16); g.fill();
        g.fillRect(-13, 0, 26, 50); g.fillStyle = '#deb25c'; g.fillRect(-16, 0, 32, 9);
        g.fillStyle = cream; g.fillRect(-27, 69, 54, 66); g.fillStyle = red;
        g.fillRect(-27, 89, 54, 23); g.fillStyle = '#fff8c759'; g.fillRect(-20, 51, 7, 106);
        g.restore();
      }
      word(g, '6', 314, 264, 150, 95, cream);
    }
    if (i === 5) for (let k = 0; k < 5; k++) {
      g.save(); g.translate(66 + 65 * k, 237 + rand() * 42); g.rotate(rand());
      g.fillStyle = '#a1d4db'; g.strokeStyle = '#f9fffb';
      g.beginPath(); g.roundRect(-45, -45, 90, 90, 13); g.fill(); g.stroke();
      g.fillStyle = '#f9fffb'; g.fillRect(-32, -32, 42, 9); g.restore();
    }
    if (i === 2) for (let k = 0; k < 14; k++) {
      const x = 26 + 87 * (k % 5), y = 186 + 120 * Math.floor(k / 5) + rand() * 40;
      g.fillStyle = k % 2 ? '#e83612' : cream;
      g.beginPath(); g.arc(x, y, 31, 0, Math.PI * 2); g.fill();
      word(g, `${3 * k + 2}`, x, y, 32, 49, k % 2 ? cream : black);
    }
    g.save(); g.translate(200, h * .54); g.rotate(-.065);
    if (i === 2) {
      g.fillStyle = '#f7c21b'; g.beginPath();
      for (let n = 0; n < 32; n++) {
        const r = n % 2 ? .77 : 1, a = Math.PI * n / 16;
        g.lineTo(194 * r * Math.cos(a), 125 * r * Math.sin(a));
      }
      g.fill();
    }
    const low = i === 0 || i === 5;
    word(g, amount, 0, low ? 99 : 0, h * (low ? .2 : .36), i === 2 ? 260 : 344, i === 2 ? '#901408' : ink, i === 2 ? 'Arial' : '"Marker Felt", "Comic Sans MS", cursive');
    g.restore();
    word(g, note, 200, h * (low ? .9 : .855), h * (low ? .092 : .14), 340, ink);
    for (let n = 0; n < 7600; n++) {
      g.fillStyle = n % 3 ? '#ede4bb25' : '#2c232326';
      g.fillRect(rand() * 400, rand() * h, 1 + rand() * 3, 1 + rand());
    }
    g.fillStyle = '#1b090930'; g.fillRect(0, h / 2, 400, 3);
    tape(g, '#eadab480');
  });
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
  const geo = new PlaneGeometry(width, height, 12, 16), pos = geo.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const u = pos.getX(j) / width, v = .5 - pos.getY(j) / height;
    pos.setZ(j, -.006 * Math.abs(Math.sin(v * Math.PI * 2)) - v * v * (.02 + .015 * Math.sin(i + 13 * u)));
  }
  geo.computeVertexNormals();
  put(g, geo, m, x + width / 2, y + height / 2, -.005).rotation.z = Math.sin(i * 5) * .035;
  return m;
}

/** Frost clings to the putty. Old thumbprints cluster round the pull. */
export function mottledGlass(door: boolean) {
  const w = door ? 280 : 512, h = 512;
  const map = paint(w, h, g => {
    const rand = scatter(109);
    const edge = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .69);
    edge.addColorStop(0, '#55788008'); edge.addColorStop(.67, '#68959c10'); edge.addColorStop(1, '#c2d8d99a');
    g.save(); g.scale(1, h / w); g.fillStyle = edge; g.fillRect(0, 0, w, w); g.restore();
    for (let i = 0; i < 5800; i++) {
      const x = rand() * w, y = rand() * h;
      const rim = Math.min(x, w - x, y, (h - y) * .46);
      if (rim > 60 * rand() && rand() > .03) continue;
      g.fillStyle = `rgba(222,235,238,${rand() * .37})`;
      g.fillRect(x, y, 1 + rand() * 3, 1 + rand() ** 5 * 19);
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
  return new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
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
    tobacco: paper('18 +', 'TABAC', 'PIÈCE D’IDENTITÉ EXIGÉE', red),
    hours: paper('7 h à 23 h', '7 JOURS', 'POUSSEZ', cream, '#153147'),
    returns: paper('ON REPREND', 'LES VIDES', 'À LA CAISSE', '#144279'),
    daily: paper('LE SOIR', 'Le pont fermé', 'MONTRÉAL       1,50 $', black, '#e7dfce'),
  };
}
