// Bench theme: Light, Dark, or Auto by the in-game sun. Pure, so tests can hold it.
// Auto turns Dark below this sun elevation, in degrees: sunset twilight.
export const THEME_SUN = -2;
// The rule holds each side for half this band, so the edge never flickers.
export const THEME_BAND = 1;
// An hour change larger than this is a jump: the theme switches at once.
export const THEME_JUMP_HOURS = 0.5;
// The cross-fade length in milliseconds.
export const THEME_FADE_MS = 600;

// The Auto theme for this sun elevation, given the theme now shown.
export function autoDark(elevDeg: number, wasDark: boolean) {
  const half = THEME_BAND / 2;
  return wasDark ? elevDeg < THEME_SUN + half : elevDeg < THEME_SUN - half;
}

// Dark or not for a mode; wasDark is null when nothing shows yet.
export function themeDark(mode: string, elevDeg: number, wasDark: boolean | null) {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return autoDark(elevDeg, wasDark ?? elevDeg < THEME_SUN);
}

// The shortest gap between two clock hours, across midnight too.
export function hourGap(a: number, b: number) {
  const d = Math.abs(a - b) % 24;
  return Math.min(d, 24 - d);
}
