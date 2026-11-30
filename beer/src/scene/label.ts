// The bottle's labels, drawn on one canvas: the body band below, the neck band on top.
// The same as drawLabel() and LABEL_ART in beer/index.html at c1e9e727.

type Art = { front: string; back?: string; neck?: string | false; neckU?: number; bg?: string | string[]; foil?: string; pics?: HTMLImageElement[] };
// Real label art per beer (Duvel Moortgat's labels, from Tom).
// Westmalle: the gold label from Tom's scan; no back label, no neck band.
const LABEL_ART: Record<string, Art> = {
  duvel: { front: './tex/duvel-label-front.jpg', back: './tex/duvel-label-back.jpg' },
  'westmalle-tripel': { front: './tex/westmalle-label-front.webp', neck: false },
  // Chimay Blue: the arched blue label, unrolled from a Commons photo.
  'chimay-blue': { front: './tex/chimay-label-front.webp', neck: false },
  // Kwak: two Commons photos joined; the neck label is its own picture.
  kwak: { front: './tex/kwak-label-front.webp', neck: './tex/kwak-label-neck.webp', neckU: 0.415, bg: '#3a0c0c' },
  // Lindemans Kriek: red to black all round; red foil covers the neck.
  'lindemans-kriek': { front: './tex/kriek-label-front.webp', bg: ['#7a2018', '#1e1812'], foil: '#a8141c' },
};

export type LabelBeer = {
  id: string; name: string; style: string; abv: number;
  bottle: { r?: number; lab?: number[] | null };
  label: { shape: string; colours: string[]; band?: string | null };
};

export const labCanvas = document.createElement('canvas');
labCanvas.width = 1024;
labCanvas.height = 512;

// onChange runs when the canvas is new; current() says which beer is on show.
export function drawLabel(b: LabelBeer, onChange: () => void, current: () => string): void {
  const c = labCanvas.getContext('2d') as CanvasRenderingContext2D, W = 1024, H = 512, L = b.label;
  const [bg, ink, acc = ink, acc2 = acc] = L.colours.length ? L.colours : ['#f2ece0', '#1a1a1a'];
  c.clearRect(0, 0, W, H);
  // Canvas rows run top down; texture v runs bottom up.
  const top = H * 0.3, cy = (top + H) / 2, bh = H - top;
  const name = b.name.toUpperCase();
  const text = (str: string, x: number, y: number, maxW: number, size: number, weight = 800, col = ink) => {
    let fs = size;
    c.font = `${weight} ${fs}px Gabarito, sans-serif`;
    while (c.measureText(str).width > maxW && fs > 12) { fs -= 2; c.font = `${weight} ${fs}px Gabarito, sans-serif`; }
    c.fillStyle = col;
    c.fillText(str, x, y);
  };
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const art = LABEL_ART[b.id];
  if (art) {
    // The real labels: the front faces the camera (u 0.5), the back sits opposite.
    if (!art.pics) {
      art.pics = [art.front, art.back, typeof art.neck === 'string' ? art.neck : null].map(src => {
        const im = new Image();
        if (!src) return im;
        im.onload = () => { if (current() === b.id) drawLabel(b, onChange, current); };
        im.src = src;
        return im;
      });
    }
    const [fr, bk] = art.pics;
    // Canvas px per cm: across, the bottle's circumference; down, the label band.
    const lab = b.bottle.lab ?? [0, 0, 0, 0];
    const circ = 2 * Math.PI * (b.bottle.r || 3.4), labH = lab[1] - lab[0];
    const kx = W / circ, ky = bh / labH, gap = 16;
    // A wrap-around label paints its ground colour all round first.
    if (art.bg) {
      // Two colours make a top-to-bottom fade.
      if (Array.isArray(art.bg)) { const g = c.createLinearGradient(0, top, 0, H); g.addColorStop(0, art.bg[0]); g.addColorStop(1, art.bg[1]); c.fillStyle = g; } else c.fillStyle = art.bg;
      c.fillRect(0, top, W, bh);
    }
    if (fr.complete && fr.naturalWidth) {
      const hh = bh * 0.94, ww = hh / ky * (fr.naturalWidth / fr.naturalHeight) * kx;
      c.drawImage(fr, W / 2 - ww / 2, top + (bh - hh) / 2, ww, hh);
      if (bk.naturalWidth) {
        const bw = W - ww - 2 * gap, bhh = Math.min(bw / kx / (bk.naturalWidth / bk.naturalHeight) * ky, bh);
        // The back label wraps the seam at u 0: half at each end of the canvas.
        c.drawImage(bk, -bw / 2, top + (bh - bhh) / 2, bw, bhh);
        c.drawImage(bk, W - bw / 2, top + (bh - bhh) / 2, bw, bhh);
      }
    }
  } else {
    c.save();
    c.beginPath();
    const x0 = W * 0.22, x1 = W * 0.78;
    if (L.shape === 'diamond') {
      const r = Math.min(bh * 0.5, W * 0.17);
      c.moveTo(W / 2, cy - r); c.lineTo(W / 2 + r, cy); c.lineTo(W / 2, cy + r); c.lineTo(W / 2 - r, cy); c.closePath();
    } else if (L.shape === 'round') {
      c.arc(W / 2, cy, Math.min(bh * 0.5, W * 0.17), 0, Math.PI * 2);
    } else if (L.shape === 'oval') {
      c.roundRect(x0, top + 10, x1 - x0, bh - 20, bh * 0.35);
    } else if (L.shape === 'arch') {
      c.moveTo(x0 + 60, H); c.lineTo(x0 + 60, top + bh * 0.3);
      c.quadraticCurveTo(W / 2, top - bh * 0.15, x1 - 60, top + bh * 0.3); c.lineTo(x1 - 60, H); c.closePath();
    } else if (L.shape !== 'printed') {
      c.rect(x0, top, x1 - x0, bh);
    }
    if (L.shape !== 'printed') {
      c.fillStyle = bg;
      c.fill();
      c.clip();
      c.strokeStyle = acc;
      c.lineWidth = 10;
      c.stroke();
      c.lineWidth = 3;
      c.strokeStyle = acc2;
    }
    // A few plain marks stand in for the real art.
    if (L.shape === 'foil') {
      c.fillStyle = acc;
      for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(W * (0.32 + k * 0.06), top + bh * 0.82, 9, 0, Math.PI * 2); c.fill(); }
    }
    const tw = L.shape === 'diamond' || L.shape === 'round' ? W * 0.2 : W * 0.3;
    const ty = L.shape === 'printed' ? cy : cy - bh * 0.06;
    // Some labels carry the name on a coloured band.
    if (L.band) { c.fillStyle = L.band; c.fillRect(0, ty - 50, W, 100); }
    const small = L.band ? L.band : L.shape === 'printed' ? acc : ink;
    text(name, W / 2, ty, tw, 76, 800, L.shape === 'printed' ? acc : ink);
    text(b.style.toUpperCase(), W / 2, ty + bh * 0.24, tw * 0.9, 22, 600, small);
    text(`${b.abv}% VOL`, W / 2, ty + bh * 0.33, tw * 0.6, 20, 600, small);
    c.restore();
  }
  // The neck band.
  if (art?.neck === false) { onChange(); return; }
  // Foil wraps the whole neck band in one colour.
  if (art?.foil) { c.fillStyle = art.foil; c.fillRect(0, 0, W, H * 0.26); onChange(); return; }
  // A neck label picture fills the neck band across neckU of the turn.
  if (art && typeof art.neck === 'string') {
    const nk = (art.pics as HTMLImageElement[])[2], u = art.neckU ?? 0.4;
    if (nk.naturalWidth) c.drawImage(nk, W / 2 - u * W / 2, H * 0.01, u * W, H * 0.24);
    onChange();
    return;
  }
  c.fillStyle = L.shape === 'printed' ? acc : acc === ink ? bg : acc;
  c.fillRect(W * 0.28, 0, W * 0.44, H * 0.26);
  c.textBaseline = 'middle';
  text(name, W / 2, H * 0.13, W * 0.3, 30, 700, L.shape === 'printed' ? bg : ink === c.fillStyle ? bg : ink);
  onChange();
}
