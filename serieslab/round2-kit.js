// The drawing kit for the round-2 series shots (stimming-hbp7): shared by
// round2.js (the kept shots) and archive/round2-cut.js (the cut ones).
export const P = pts => 'M' + pts.map(p => p.map(n => +n.toFixed(2)).join(' ')).join('L') + 'Z';
export const FIELD = 'x="-70" y="-70" width="240" height="240"';
export const SIL = 'oklch(0.2 0.045 282)';
// A sky in one hue: dark at the top, light at the foot.
export const sky = (k, h, top = 0.26, mid = 0.52, foot = 0.86, hf = h) => `<rect ${FIELD} fill="${k.lin([[0, `oklch(${top} 0.1 ${h})`], [0.6, `oklch(${mid} 0.13 ${h})`], [1, `oklch(${foot} 0.1 ${hf})`]])}"/>`;
export const glow = (k, x, y, r, c, a = 0.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${a}" filter="${k.blur}"/>`;
export const dots = (list, a = 0.85) => `<g fill="oklch(1 0 0 / ${a})">${list.map(([x, y, r = 0.7]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
export const STARS = dots([[14, 18, 0.8], [30, 9, 0.6], [62, 8, 0.7], [88, 28, 0.6], [20, 44, 0.5], [84, 50, 0.6], [44, 16, 0.5], [8, 30, 0.6], [74, 14, 0.5]]);
export const hl = (d, w = 1.6, a = 0.75) => `<path d="${d}" stroke="oklch(1 0 0 / ${a})" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
// A gear of n teeth, outer radius r, root radius q.
export const gear = (cx, cy, r, q, n, rot = 0) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + i * 2 * Math.PI / n, s = Math.PI / n;
    for (const [rr, t] of [[q, -0.5], [r, -0.28], [r, 0.28], [q, 0.5]]) pts.push([cx + rr * Math.cos(a + t * s * 1.6), cy + rr * Math.sin(a + t * s * 1.6)]);
  }
  return P(pts);
};

export const SUN = (k, x, y, r, c = 'oklch(0.99 0.06 92)') => `${glow(k, x, y, r * 2.2, c, 0.45)}<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const MOON = (k, x, y, r) => `${glow(k, x, y, r * 2.4, 'oklch(0.95 0.06 95)', 0.3)}<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.96 0.05 95)"/>`;
