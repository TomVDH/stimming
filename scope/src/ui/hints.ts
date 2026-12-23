/* ---------- where the hints sit ---------- */
// Every hint sits on the left of the viewport, off the face.
export const PAD = 18;
// Breaks a hint into lines of at most max pixels.
export function wrap(txt: string, max: number, width: (s: string) => number) {
  const out: string[] = [];
  let line = '';
  for (const word of txt.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && width(next) > max) { out.push(line); line = word; } else line = next;
  }
  return [...out, line];
}
export interface Box { x: number; top: number; bottom: number; width: number }
export interface Spot { txt: string; x: number; y: number }
// Sets the codewords in columns that end at the box's bottom.
// A tight box drops the quotes.
export function codewords(words: string[], box: Box, lh: number, charW: number): Spot[] {
  const rows = Math.max(1, Math.min(words.length, Math.floor((box.bottom - box.top) / lh) + 1));
  const set = (dress: (w: string) => string) => {
    const spots: Spot[] = [];
    let x = 0, end = 0;
    for (let c = 0; c < words.length; c += rows) {
      const col = words.slice(c, c + rows).map(dress);
      col.forEach((txt, r) => spots.push({ txt, x: box.x + x, y: box.bottom - (rows - 1 - r) * lh }));
      end = x + Math.max(...col.map(s => s.length)) * charW;
      x = end + 2 * charW;
    }
    return { spots, end };
  };
  const full = set(w => `>/ "${w}"`);
  return full.end <= box.width ? full.spots : set(w => `/${w}`).spots;
}
