// Optics: the bare disk and the filters of solar science.
// Tom, 2026-12-13: the same Optics mode as Planetarium, for the Sun's own bands.
// Each filter shows its own layer of the star: gpu/render.ts draws them.

export interface Optic {
  id: string;
  // The filter's number in the shader; 0 is off.
  n: number;
  name: string;
  short: string;
  group: string;
  // The tray ink: the colour the filter shows.
  ink: string;
}

export const OPTICS: Optic[] = [
  { id: 'off', n: 0, name: 'Off', short: 'Optics', group: '', ink: '#ffffff' },
  { id: 'white', n: 1, name: 'White light', short: 'White light', group: 'Visible', ink: '#ffb347' },
  { id: 'halpha', n: 2, name: 'Hydrogen-alpha, 656.3 nm', short: 'H-alpha 656', group: 'Visible', ink: '#ff4a3a' },
  { id: 'cak', n: 3, name: 'Calcium II K, 393.4 nm', short: 'Ca II K 393', group: 'Visible', ink: '#9d7bff' },
  { id: 'a171', n: 4, name: 'Extreme UV 17.1 nm, iron IX (AIA)', short: 'EUV 171', group: 'Ultraviolet', ink: '#e8b54a' },
  { id: 'a304', n: 5, name: 'Extreme UV 30.4 nm, helium II (AIA)', short: 'EUV 304', group: 'Ultraviolet', ink: '#ff6a2a' },
  { id: 'corona', n: 7, name: 'Coronagraph, the white-light corona', short: 'Coronagraph', group: 'Corona', ink: '#ffa040' },
  { id: 'hmi', n: 6, name: 'Magnetogram (HMI)', short: 'Magnetogram', group: 'Magnetic', ink: '#d0d0d0' },
];

export const opticOf = (id: string) => OPTICS.find(o => o.id === id) ?? OPTICS[0];

// The bar icon: a filter in its mount.
const ICON = '<svg class="sl-turn" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M8.6 10.2a4 4 0 0 1 2.6-2.4"/></svg>';

// Off reads Optics; a filter reads its short name, the icon in its ink.
export function opticsLabel(id: string) {
  const o = opticOf(id);
  if (o.n === 0) return `${ICON}<span>Optics</span>`;
  return `${ICON.replace('<svg ', `<svg style="color: color-mix(in oklch, ${o.ink}, white 25%)" `)}<span>${o.short}</span>`;
}

// A filter in the tray icons' language: a mount, its glass, a glint.
function glyph(o: Optic) {
  const glass = o.n === 0 ? '' : '<circle cx="32" cy="32" r="16" fill="currentColor" opacity="0.35"/><circle cx="29" cy="29" r="9" fill="currentColor" opacity="0.3"/><path d="M20 26a14 14 0 0 1 10-8" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.9"/>';
  return `<svg class="sl-glyph" viewBox="0 0 64 64" fill="none" aria-hidden="true">${glass}<circle cx="32" cy="32" r="19" stroke="currentColor" stroke-width="3" opacity="0.85"/></svg>`;
}

export const OPTICS_TRAY = OPTICS.map(o => ({ value: o.id, label: o.n === 0 ? 'Off' : o.short, group: o.group, colour: o.ink, size: 0.55, preview: glyph(o), aria: o.name }));
