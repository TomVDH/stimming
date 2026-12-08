// The bar takes the picked object's colour, as Star Chart's takes the star's.
// Each object's colour comes from its look; the hues stay 25 degrees apart.
export const COLOUR: Record<string, string> = {
  // The bulge's gold.
  milkyway: 'oklch(0.86 0.1 80)',
  // The red-brown dust and pink star-forming knots.
  m31: 'oklch(0.82 0.12 30)',
  // The blue arms.
  m101: 'oklch(0.8 0.12 265)',
  // The blue-white jet.
  m87: 'oklch(0.84 0.1 190)',
  // Old, metal-rich stars: golden yellow.
  ic1101: 'oklch(0.88 0.12 100)',
  // The ring of young blue stars.
  hoag: 'oklch(0.82 0.12 225)',
  // The pink star-forming knots in the ring.
  cartwheel: 'oklch(0.82 0.12 350)',
  // The warm bulge behind the dust lane.
  sombrero: 'oklch(0.84 0.11 55)',
  // The web's violet.
  web: 'oklch(0.8 0.12 300)',
};
export const colourOf = (id: string, fallback: string) => COLOUR[id] ?? fallback;

// K: starchart/main.js barTint().
// The colour lifts to 0.8 lightness at least, so dark text on it keeps 4.5:1.
export function barTint(stage: HTMLElement, colour: string) {
  const el = (stage.closest('.stim-frame') || stage.parentElement)?.querySelector<HTMLElement>('.sg-ui');
  const m = /oklch\(([\d.]+) ([\d.]+) ([\d.]+)/.exec(colour);
  if (!el || !m) return;
  el.style.setProperty('--df-acc', `oklch(${Math.max(+m[1], 0.8)} ${Math.min(+m[2], 0.14)} ${m[3]})`);
  el.style.setProperty('--acc-ink', 'var(--df-acc)');
  el.style.setProperty('--acc-img', 'linear-gradient(var(--df-acc), var(--df-acc))');
  el.style.setProperty('--acc-fill', 'linear-gradient(var(--df-acc), var(--df-acc))');
  el.style.setProperty('--acc-on', 'var(--bg)');
  // The first colour lands at once; later picks ease.
  requestAnimationFrame(() => el.classList.add('df-ease'));
}
