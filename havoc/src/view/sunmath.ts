// Sun position at the equinox. Axes: +x east, +y up, +z south.
const DEG = Math.PI / 180;

// Zero declination puts sunrise at 6:00 and sunset at 18:00.
export function sunDirection(hour: number, lat = 50.5) {
  const ha = 15 * DEG * (hour - 12);
  const phi = lat * DEG;
  const x = -Math.sin(ha);
  const y = Math.cos(phi) * Math.cos(ha);
  const z = Math.sin(phi) * Math.cos(ha);
  return { x, y, z, elevDeg: Math.asin(y) / DEG };
}
