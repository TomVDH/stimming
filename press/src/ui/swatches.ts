// Tray swatches: a small drawing of each thing, made in a canvas.
const S = 96;
function pad(draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  if (g) draw(g);
  return c;
}
// A drink can: a lit aluminium side, a lid ellipse.
export const canSwatch = () => pad(g => {
  const x = 30, w = 36, y = 18, h = 62;
  const side = g.createLinearGradient(x, 0, x + w, 0);
  side.addColorStop(0, '#6d7177'); side.addColorStop(0.35, '#f2f4f6'); side.addColorStop(0.6, '#b9bdc2'); side.addColorStop(1, '#55595e');
  g.fillStyle = side;
  g.fillRect(x, y, w, h);
  g.beginPath(); g.ellipse(x + w / 2, y + h, w / 2, 5, 0, 0, Math.PI); g.fill();
  g.fillStyle = '#c9cdd2';
  g.beginPath(); g.ellipse(x + w / 2, y, w / 2, 5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8d9197';
  g.beginPath(); g.ellipse(x + w / 2, y, w / 2 - 4, 3, 0, 0, Math.PI * 2); g.fill();
});
// A wood block on end: the sawn top with rings, two lit sides.
export const woodSwatch = () => pad(g => {
  g.fillStyle = '#c99a62';
  g.beginPath(); g.moveTo(20, 34); g.lineTo(48, 46); g.lineTo(48, 86); g.lineTo(20, 74); g.closePath(); g.fill();
  g.fillStyle = '#a8784a';
  g.beginPath(); g.moveTo(48, 46); g.lineTo(76, 34); g.lineTo(76, 74); g.lineTo(48, 86); g.closePath(); g.fill();
  g.fillStyle = '#b88c5c';
  g.beginPath(); g.moveTo(20, 34); g.lineTo(48, 22); g.lineTo(76, 34); g.lineTo(48, 46); g.closePath(); g.fill();
  g.save();
  g.beginPath(); g.moveTo(20, 34); g.lineTo(48, 22); g.lineTo(76, 34); g.lineTo(48, 46); g.closePath(); g.clip();
  g.strokeStyle = 'rgba(110,70,36,0.6)'; g.lineWidth = 1.2;
  for (let r = 6; r < 60; r += 5) { g.beginPath(); g.ellipse(10, 40, r * 1.4, r * 0.7, -0.4, 0, Math.PI * 2); g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(120,80,40,0.45)'; g.lineWidth = 1;
  for (let i = 0; i < 6; i++) { const x = 24 + i * 4.5; g.beginPath(); g.moveTo(x, 36 + i * 2); g.lineTo(x, 76 + i * 2); g.stroke(); }
});
// A red rubber ball: a lit sphere with its seam.
export const ballSwatch = () => pad(g => {
  const b = g.createRadialGradient(38, 36, 4, 48, 50, 34);
  b.addColorStop(0, '#f26a5a'); b.addColorStop(0.45, '#b8231b'); b.addColorStop(1, '#4d0c09');
  g.fillStyle = b;
  g.beginPath(); g.arc(48, 50, 32, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(60,10,8,0.6)'; g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(48, 50, 32, 8, 0, 0, Math.PI); g.stroke();
});
// A clear glass tumbler: pale edges, a heavy base, a rim ellipse.
export const glassSwatch = () => pad(g => {
  const side = g.createLinearGradient(26, 0, 70, 0);
  side.addColorStop(0, 'rgba(210,235,225,0.75)'); side.addColorStop(0.18, 'rgba(160,190,180,0.18)');
  side.addColorStop(0.7, 'rgba(160,190,180,0.12)'); side.addColorStop(0.86, 'rgba(240,250,246,0.7)'); side.addColorStop(1, 'rgba(190,215,205,0.5)');
  g.fillStyle = side;
  g.beginPath(); g.moveTo(26, 20); g.lineTo(70, 20); g.lineTo(66, 80); g.lineTo(30, 80); g.closePath(); g.fill();
  g.fillStyle = 'rgba(200,228,216,0.45)';
  g.fillRect(30, 70, 36, 10);
  g.strokeStyle = 'rgba(230,245,240,0.8)'; g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(48, 20, 22, 5, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(48, 80, 18, 4, 0, 0, Math.PI); g.stroke();
});
// A brick on edge: a red face, a darker top, a lit edge.
export const brickSwatch = () => pad(g => {
  g.fillStyle = '#7d3524';
  g.beginPath(); g.moveTo(10, 40); g.lineTo(26, 30); g.lineTo(88, 30); g.lineTo(72, 40); g.closePath(); g.fill();
  g.fillStyle = '#5c2618';
  g.beginPath(); g.moveTo(72, 40); g.lineTo(88, 30); g.lineTo(88, 66); g.lineTo(72, 76); g.closePath(); g.fill();
  const f = g.createLinearGradient(0, 40, 0, 76);
  f.addColorStop(0, '#b4553a'); f.addColorStop(1, '#8a3a26');
  g.fillStyle = f;
  g.fillRect(10, 40, 62, 36);
  g.fillStyle = 'rgba(40,12,6,0.35)';
  for (let i = 0; i < 40; i++) g.fillRect(12 + (i * 37) % 58, 42 + (i * 23) % 32, 2, 2);
});
// A copper slug: a lit turned side, a ringed top face.
export const slugSwatch = () => pad(g => {
  const side = g.createLinearGradient(26, 0, 70, 0);
  side.addColorStop(0, '#6e3520'); side.addColorStop(0.35, '#f0a57c'); side.addColorStop(0.6, '#c06a44'); side.addColorStop(1, '#5a2a18');
  g.fillStyle = side;
  g.fillRect(26, 34, 44, 40);
  g.beginPath(); g.ellipse(48, 74, 22, 7, 0, 0, Math.PI); g.fill();
  g.fillStyle = '#d98a62';
  g.beginPath(); g.ellipse(48, 34, 22, 7, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(120,56,30,0.45)'; g.lineWidth = 1;
  for (const r of [6, 11, 16]) { g.beginPath(); g.ellipse(48, 34, r, r * 0.32, 0, 0, Math.PI * 2); g.stroke(); }
});
// A clay block: soft edges, a lit top, a thumb smear.
export const claySwatch = () => pad(g => {
  const side = g.createLinearGradient(0, 40, 0, 78);
  side.addColorStop(0, '#8f8072'); side.addColorStop(1, '#5e5348');
  g.fillStyle = side;
  g.beginPath(); g.roundRect(18, 38, 60, 40, 9); g.fill();
  g.fillStyle = '#a69686';
  g.beginPath(); g.ellipse(48, 40, 30, 9, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath(); g.ellipse(40, 39, 12, 3, -0.2, 0, Math.PI * 2); g.fill();
});
// A sponge cake from the side: two golden sponges, cream and jam.
export const cakeSwatch = () => pad(g => {
  g.fillStyle = '#c8924f';
  g.beginPath(); g.roundRect(14, 56, 68, 22, 4); g.fill();
  g.fillStyle = '#f1e8d8'; g.fillRect(15, 50, 66, 7);
  g.fillStyle = '#a8202a'; g.fillRect(15, 52.5, 66, 2.5);
  g.fillStyle = '#cf9a55';
  g.beginPath(); g.moveTo(14, 50); g.lineTo(14, 34); g.quadraticCurveTo(48, 24, 82, 34); g.lineTo(82, 50); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,250,240,0.55)';
  for (let i = 0; i < 24; i++) g.fillRect(20 + (i * 29) % 56, 30 + (i * 7) % 6, 1.5, 1.5);
});
// A CRT set: a red lacquer case, a dark domed screen, cream knobs.
export const crtSwatch = () => pad(g => {
  const c = g.createLinearGradient(0, 22, 0, 78);
  c.addColorStop(0, '#a6443a'); c.addColorStop(1, '#5e1f19');
  g.fillStyle = c;
  g.beginPath(); g.roundRect(12, 22, 72, 56, 8); g.fill();
  g.fillStyle = '#2b1613';
  g.beginPath(); g.roundRect(17, 28, 48, 42, 6); g.fill();
  const s = g.createRadialGradient(34, 42, 2, 41, 49, 26);
  s.addColorStop(0, '#4c5a54'); s.addColorStop(1, '#141a18');
  g.fillStyle = s;
  g.beginPath(); g.roundRect(21, 32, 40, 34, 5); g.fill();
  g.fillStyle = '#d6cab0';
  for (const [y, r] of [[38, 4.5], [51, 3.5]]) { g.beginPath(); g.arc(74, y, r, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#161618';
  for (let i = 0; i < 3; i++) g.fillRect(69, 60 + i * 4, 10, 1.6);
});
// A transistor radio: a teal case, a chrome grille, a cream dial.
export const radioSwatch = () => pad(g => {
  const c = g.createLinearGradient(0, 28, 0, 76);
  c.addColorStop(0, '#3f9a92'); c.addColorStop(1, '#1d5753');
  g.fillStyle = c;
  g.beginPath(); g.roundRect(8, 28, 80, 48, 7); g.fill();
  const m = g.createRadialGradient(26, 46, 2, 30, 52, 16);
  m.addColorStop(0, '#f2f4f7'); m.addColorStop(1, '#8d939b');
  g.fillStyle = m;
  g.beginPath(); g.arc(30, 52, 15, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2a2d31';
  for (let y = 41; y < 64; y += 4) for (let x = 19; x < 42; x += 4) if ((x - 30) ** 2 + (y - 52) ** 2 < 150) g.fillRect(x, y, 1.6, 1.6);
  g.fillStyle = '#c8ccd4';
  g.beginPath(); g.roundRect(51, 34, 31, 21, 3); g.fill();
  g.fillStyle = '#efe6cf';
  g.beginPath(); g.roundRect(53, 36, 27, 17, 2); g.fill();
  g.fillStyle = '#3a3226';
  for (let i = 0; i < 7; i++) g.fillRect(55 + i * 4, 44, 1, 4);
  g.fillStyle = '#b3261e';
  g.fillRect(68, 38, 1.5, 13);
  g.fillStyle = '#b9bdc4';
  g.fillRect(54, 61, 26, 5);
});
// A phone on end: a dark frame, a glowing screen with a clock.
export const phoneSwatch = () => pad(g => {
  g.fillStyle = '#3a3d42';
  g.beginPath(); g.roundRect(30, 10, 36, 76, 7); g.fill();
  const s = g.createLinearGradient(32, 12, 50, 84);
  s.addColorStop(0, '#1b2a6b'); s.addColorStop(0.55, '#5a3a8c'); s.addColorStop(1, '#d07a5a');
  g.fillStyle = s;
  g.beginPath(); g.roundRect(32.5, 12.5, 31, 71, 5); g.fill();
  g.fillStyle = '#fff';
  g.font = '300 9px sans-serif'; g.textAlign = 'center';
  g.fillText('11:32', 48, 30);
  g.fillStyle = '#000';
  g.beginPath(); g.arc(48, 16, 1.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8a8f96';
  g.fillRect(22, 80, 52, 8);
});
// A twin-bell alarm clock: a mustard drum, a cream face, chrome bells.
export const alarmSwatch = () => pad(g => {
  const chrome = g.createLinearGradient(0, 10, 0, 34);
  chrome.addColorStop(0, '#f4f6f8'); chrome.addColorStop(1, '#7d838b');
  g.fillStyle = chrome;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(48 + s * 19, 26, 14, 12, s * 0.35, Math.PI, 0); g.fill(); }
  g.fillStyle = '#9aa0a8';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(48 + s * 14, 76); g.lineTo(48 + s * 24, 88); g.lineTo(48 + s * 20, 88); g.lineTo(48 + s * 11, 77); g.fill(); }
  const d = g.createRadialGradient(40, 46, 4, 48, 54, 32);
  d.addColorStop(0, '#e9c25a'); d.addColorStop(1, '#8a6410');
  g.fillStyle = d;
  g.beginPath(); g.arc(48, 54, 30, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d0d4da';
  g.beginPath(); g.arc(48, 54, 25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2ead4';
  g.beginPath(); g.arc(48, 54, 22, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1a1610'; g.lineWidth = 2.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(48, 54); g.lineTo(38, 47); g.moveTo(48, 54); g.lineTo(55, 37); g.stroke();
});
// A chrome toaster: a lit shell, two slots, a black lever and dial.
export const toasterSwatch = () => pad(g => {
  const c = g.createLinearGradient(0, 26, 0, 80);
  c.addColorStop(0, '#f2f4f7'); c.addColorStop(0.45, '#9aa0a8'); c.addColorStop(0.55, '#d8dce2'); c.addColorStop(1, '#5d636b');
  g.fillStyle = c;
  g.beginPath(); g.roundRect(10, 26, 76, 54, 10); g.fill();
  g.fillStyle = '#0a0a0b';
  g.fillRect(22, 28, 52, 3); g.fillRect(22, 33, 52, 3);
  g.fillRect(65, 40, 3, 22);
  g.fillStyle = '#141518';
  g.beginPath(); g.roundRect(60, 38, 14, 6, 2); g.fill();
  g.beginPath(); g.arc(66.5, 70, 4, 0, Math.PI * 2); g.fill();
  g.fillRect(20, 80, 6, 3); g.fillRect(70, 80, 6, 3);
});
// A beige keyboard: a slab with rows of cream keys and grey ends.
export const keyboardSwatch = () => pad(g => {
  g.fillStyle = '#b9ad93';
  g.beginPath(); g.roundRect(6, 30, 84, 40, 5); g.fill();
  g.fillStyle = '#d2c7ad';
  g.beginPath(); g.roundRect(6, 28, 84, 38, 5); g.fill();
  const rows = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25], [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75], [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]];
  const u = 5.2;
  rows.forEach((row, r) => {
    let x = 9;
    row.forEach((w, i) => {
      const end = i === 0 || i === row.length - 1 || (r === 4 && w !== 6.25);
      g.fillStyle = r === 0 && i === 0 ? '#b8573a' : end ? '#8d887e' : '#ece3cc';
      g.fillRect(x + 0.5, 31 + r * 6.8, w * u - 1, 5.6);
      x += w * u;
    });
  });
});
