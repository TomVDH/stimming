// Four engraved studies for S. The axes share a registration point.
const sheets = [
  ['1934', 'PL. VII', 'Hildoceras bifrons', 'Lias supérieur    /    Somerset'],
  ['1952', 'FIG. 12', 'Champ isobarique', 'Atlantique Nord    /    0600 GMT'],
  ['1953', 'TAV. IV', 'Dactyloscopia', 'Indice destro    /    verticillo'],
  ['1961', 'PL. 21', 'Streamlines in a spiral nebula', 'NGC 5194    /    reconstruction']
];
export function engrave(canvas, n) {
  const g = canvas.getContext('2d'), [year, plate, title, sub] = sheets[n];
  let seed = 341 + n;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ink = ['#312c22', '#1f353b', '#211f24', '#dcd7cc'][n];
  const { sin, cos, PI } = Math;
  g.save();
  g.fillStyle = ['#bfb299', '#afb8b0', '#c0b7a8', '#191919'][n];
  g.fillRect(0, 0, 960, 960);
  g.fillStyle = g.strokeStyle = ink;
  g.translate(480, 466);
  g.rotate([0.008, -0.012, 0.006, -0.015][n]);
  g.font = '19px Georgia,serif';
  g.fillText(`${plate}     /     ${year}`, -398, -392);
  g.fillRect(-398, -375, 796, 1);
  g.textAlign = 'center';
  g.font = 'italic 32px Georgia,serif';
  g.fillText(title, 0, 384);
  g.font = '19px Georgia,serif';
  g.fillText(sub, 0, 423);
  g.save();
  g.beginPath(); g.rect(-399, -346, 798, 683); g.clip();
  if (n === 1) {
    g.lineWidth = 0.6;
    for (let i = -7; i <= 7; i++) {
      g.beginPath(); g.moveTo(i * 52, -360); g.lineTo(i * 79, 375); g.stroke();
      g.beginPath(); g.arc(0, -1710, 1700 + i * 60, 0, PI); g.stroke();
    }
  }
  for (let j = 0; j < [680, 38, 91, 220][n]; j++) {
    g.globalAlpha = 0.4 + rand() * 0.6;
    g.lineWidth = [0.5 + rand(), j % 5 ? 1.1 : 2.4, 3.5 + rand(), 0.65][n];
    g.beginPath();
    const phase = j / 680 * 21.9, edge = 0.09 * sin(phase * 23);
    for (let i = 0; i <= 240; i++) {
      const t = i / 240, a = t * 2 * PI;
      let x, y;
      if (n === 0) {
        const u = phase + t * 0.18 + 0.06 * sin(t * PI * 2);
        const r = 5.9 * Math.exp(0.185 * phase) * (0.57 + t * (0.44 + edge));
        x = r * cos(u) + 25; y = r * sin(u) - 20;
        if (j % 10 && rand() < sin(phase * 23) * 0.52 + 0.42 * sin(t * PI)) g.moveTo(x, y);
      } else if (n === 1) {
        const r = 8 + j * 6.3 + 0.38 * j * j;
        x = r * cos(a) + j * 3 * sin(a * 3 + r / 88);
        y = 0.77 * r * sin(a) + j * 3.7 * cos(a * 2 + r / 79);
      } else if (n === 2) {
        const r = 2 + j * 5.5 + t * 5.5;
        x = 0.75 * r * cos(a); y = r * sin(a) + 0.13 * x;
        x += 28 * sin(y / 69) + 32 * sin((x + y) / 137);
        y += 12 * cos(x / 42);
        if (r > 305 + sin(a * 3) * 16 + 27 * cos(a) || rand() < 0.022) {
          g.moveTo(x, y);
          continue;
        }
      } else {
        const u = a + j % 2 * PI + rand() * 0.04 + j * 0.002;
        const r = 9 * Math.exp(a * 0.59) * (0.63 + (j % 79) / 145);
        x = r * cos(u); y = 0.8 * r * sin(u);
        if (rand() < 0.85) g.moveTo(x, y);
      }
      g.lineTo(x + rand(), y + rand());
    }
    g.stroke();
  }
  if (n === 1) {
    g.font = 'italic 18px Georgia,serif';
    for (let i = 0; i < 5; i++) g.fillText(String(960 + 16 * i), 20 + i * 72, 27 + i * 22);
  }
  g.restore();
  for (let i = 0; i < 65000; i++) {
    g.globalAlpha = rand() * 0.16;
    g.fillRect(rand() * 980 - 490, rand() * 980 - 476, 1 + rand() * 2, 1.6);
  }
  g.restore();
}
