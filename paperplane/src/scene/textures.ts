// Every picture in the atrium, drawn in code on a canvas.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

type Pen = CanvasRenderingContext2D;

// A seeded source, so the room looks the same each visit.
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function canvas(w: number, h: number, draw: (g: Pen) => void, colour = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  if (colour) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Soft blotches, wrapped at the edges so the tile repeats.
function mottle(g: Pen, w: number, h: number, n: number, size: number, tones: string[], rand: () => number) {
  for (let i = 0; i < n; i++) {
    const x = rand() * w, y = rand() * h, r = size * (0.3 + rand());
    g.fillStyle = tones[Math.floor(rand() * tones.length)];
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r) continue;
      g.beginPath();
      g.arc(x + dx, y + dy, r, 0, 7);
      g.fill();
    }
  }
}

// Limestone floor: four by four slabs, and a dark band on one edge.
export function floorStone() {
  const S = 1024, n = S / 4;
  const colour = canvas(S, S, g => {
    const rand = seeded(11);
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * n, y = Math.floor(i / 4) * n;
      const l = 47 + rand() * 7;
      g.fillStyle = `hsl(32 11% ${l}%)`;
      g.fillRect(x, y, n, n);
    }
    mottle(g, S, S, 900, 26, ['rgba(255,240,215,0.04)', 'rgba(60,45,30,0.05)'], rand);
    mottle(g, S, S, 5000, 2.2, ['rgba(255,245,225,0.18)', 'rgba(50,38,26,0.2)'], rand);
    // Fine veins cross some slabs.
    g.strokeStyle = 'rgba(245,232,210,0.16)';
    for (let v = 0; v < 14; v++) {
      let x = rand() * S, y = rand() * S;
      g.lineWidth = 0.6 + rand() * 1.4;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 9; s++) { x += 12 + rand() * 20; y += (rand() - 0.4) * 22; g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = 'rgba(30,24,20,0.3)';
    g.fillRect(0, 0, 40, S);
    g.fillStyle = '#9a7a45';
    g.fillRect(40, 0, 5, S);
    g.fillStyle = 'rgba(40,32,24,0.8)';
    for (let i = 0; i < 4; i++) { g.fillRect(i * n, 0, 2, S); g.fillRect(0, i * n, S, 2); }
  });
  // Polished faces shine; the joints stay dull.
  const rough = canvas(S, S, g => {
    const rand = seeded(5);
    g.fillStyle = '#505050';
    g.fillRect(0, 0, S, S);
    mottle(g, S, S, 600, 40, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.08)'], rand);
    g.fillStyle = '#d0d0d0';
    for (let i = 0; i < 4; i++) { g.fillRect(i * n, 0, 3, S); g.fillRect(0, i * n, S, 3); }
  }, false);
  return { colour, rough };
}

// Lime plaster with a soft cloudy tone.
export function plaster() {
  return canvas(512, 512, g => {
    const rand = seeded(23);
    g.fillStyle = '#8b8886';
    g.fillRect(0, 0, 512, 512);
    mottle(g, 512, 512, 500, 24, ['rgba(255,236,210,0.035)', 'rgba(40,30,30,0.045)'], rand);
    mottle(g, 512, 512, 3000, 1.4, ['rgba(255,245,230,0.12)', 'rgba(30,20,20,0.12)'], rand);
  });
}

// One office seen through its glass, 2 by 3.
export function office(seed: number, lit: boolean) {
  return canvas(256, 384, g => {
    const rand = seeded(seed * 97 + 13);
    const W = 256, H = 384, floor = H * 0.74;
    const back = g.createLinearGradient(0, 0, 0, H);
    if (lit) {
      back.addColorStop(0, '#d9b57c'); back.addColorStop(0.55, '#9c7347'); back.addColorStop(1, '#3c2a1c');
    } else {
      back.addColorStop(0, '#141b2c'); back.addColorStop(0.6, '#10141f'); back.addColorStop(1, '#0a0c12');
    }
    g.fillStyle = back;
    g.fillRect(0, 0, W, H);
    // Ceiling panels narrow toward the back of the room.
    g.fillStyle = lit ? '#fff0cc' : 'rgba(120,140,180,0.10)';
    for (let i = 0; i < 3; i++) {
      const y = 22 + i * 28, half = 62 - i * 14;
      g.fillRect(W / 2 - half, y, half * 2, 8 - i * 2);
    }
    // A shelf or a door on the back wall.
    g.fillStyle = lit ? 'rgba(60,38,22,0.55)' : 'rgba(0,0,0,0.35)';
    const sx = 20 + rand() * 150;
    g.fillRect(sx, floor - 150, 60, 120);
    if (rand() > 0.5) {
      g.fillStyle = lit ? 'rgba(235,200,150,0.5)' : 'rgba(80,95,130,0.25)';
      for (let r = 0; r < 3; r++) for (let b = 0; b < 5; b++) g.fillRect(sx + 5 + b * 11, floor - 140 + r * 38 + rand() * 6, 7, 24);
    }
    // Desks, each with a screen and a chair.
    g.fillStyle = lit ? '#2a1c12' : '#07090f';
    for (const x of [30 + rand() * 40, 150 + rand() * 40]) {
      g.fillRect(x - 34, floor - 18, 78, 7);
      g.fillRect(x - 30, floor - 12, 5, 44);
      g.fillRect(x + 34, floor - 12, 5, 44);
      g.fillRect(x - 8, floor - 50, 36, 25);
      g.fillRect(x + 8, floor - 26, 4, 9);
      g.beginPath();
      g.roundRect(x - 36, floor - 32, 24, 40, 10);
      g.fill();
    }
    // A blind hangs part way down.
    const drop = rand() > 0.55 ? 40 + rand() * 150 : 0;
    g.fillStyle = lit ? 'rgba(150,118,82,0.9)' : 'rgba(24,30,46,0.95)';
    for (let y = 0; y < drop; y += 9) g.fillRect(0, y, W, 7);
    // The glass mirrors the dusk as a slant of cool light.
    const shine = g.createLinearGradient(0, 0, W, H);
    const a = lit ? 0.05 : 0.13;
    shine.addColorStop(0.2 + rand() * 0.2, 'rgba(150,180,235,0)');
    shine.addColorStop(0.5, `rgba(150,180,235,${a})`);
    shine.addColorStop(0.72, 'rgba(150,180,235,0)');
    g.fillStyle = shine;
    g.fillRect(0, 0, W, H);
  });
}

// The evening sky over the roofs, for the end window and the skylight.
export function dusk() {
  return canvas(512, 1024, g => {
    const rand = seeded(41);
    const sky = g.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, '#17234a');
    sky.addColorStop(0.5, '#3d5488');
    sky.addColorStop(0.74, '#b98b83');
    sky.addColorStop(0.86, '#f2a864');
    sky.addColorStop(1, '#8a4f3a');
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 1024);
    // Thin clouds catch the last sun.
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${i % 2 ? '255,180,130' : '60,60,100'},0.14)`;
      g.beginPath();
      g.ellipse(rand() * 512, 560 + rand() * 260, 40 + rand() * 110, 3 + rand() * 8, 0, 0, 7);
      g.fill();
    }
    // Two rows of roofs, the near row darker.
    for (const [tone, base, tall] of [['#4a3a55', 900, 150], ['#1d1826', 960, 120]] as const) {
      for (let x = -10; x < 512;) {
        const w = 26 + rand() * 46, h = 30 + rand() * tall;
        g.fillStyle = tone;
        g.fillRect(x, base - h, w, 1024);
        g.fillStyle = 'rgba(255,206,130,0.8)';
        for (let i = 0; i < 6; i++) if (rand() > 0.45) g.fillRect(x + 4 + rand() * (w - 10), base - h + 8 + rand() * h, 3, 4);
        x += w + 2;
      }
    }
  });
}

// A round soft glow, for the haze round a lamp.
export function glow() {
  return canvas(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,0.35)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
}

// Writing paper: fine fibres and faint ruled lines.
export function paper() {
  return canvas(512, 512, g => {
    const rand = seeded(67);
    g.fillStyle = '#f4f1e9';
    g.fillRect(0, 0, 512, 512);
    mottle(g, 512, 512, 4000, 1.2, ['rgba(255,255,255,0.5)', 'rgba(120,110,90,0.1)'], rand);
    g.fillStyle = 'rgba(90,130,180,0.22)';
    for (let y = 20; y < 512; y += 36) g.fillRect(0, y, 512, 2);
    g.fillStyle = 'rgba(190,90,90,0.25)';
    g.fillRect(0, 96, 512, 2);
  });
}
