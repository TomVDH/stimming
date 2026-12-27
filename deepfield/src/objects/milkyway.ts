// Distances in kpc. Angles increase from the near bar end.
const TAU = 2 * Math.PI;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => t * t * (3 - 2 * t);
const ramp = (x: number) => smooth(clamp(x));
const bell = (x: number) => Math.exp(-x * x);

// A fixed lattice keeps the same cloud boundaries across visits.
const lattice = new Float32Array(256 * 256);
for (let i = 0, s = 2471; i < lattice.length; i++) {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  lattice[i] = s / 2147483648 - 1;
}
function noise(x: number, y: number) {
  const u = Math.floor(x), v = Math.floor(y);
  const a = smooth(x - u), b = smooth(y - v);
  const l = u & 255, r = (u + 1) & 255, p = (v & 255) << 8, q = ((v + 1) & 255) << 8;
  const top = lattice[p + l] * (1 - a) + lattice[p + r] * a;
  const bottom = lattice[q + l] * (1 - a) + lattice[q + r] * a;
  return top * (1 - b) + bottom * b;
}

// Start angle, end angle, initial radius, winding, width, strength.
// The short Orion spur crosses the Sun's neighbourhood at 8.2 kpc.
const branches = [
  // Four long arms wrap the bar. Each has its own pitch.
  [-0.36, 5.32, 3.97, 0.244, 0.56, 1],
  [1.13, 7.26, 3.94, 0.222, 0.51, 0.9],
  [2.86, 8.92, 4.02, 0.217, 0.6, 0.96],
  [4.38, 10.16, 4.12, 0.238, 0.53, 0.93],
  // Short branches and the Orion spur.
  [4.12, 5.94, 6.64, 0.242, 0.28, 0.56],
  [2.45, 3.98, 7.95, 0.28, 0.29, 0.38],
  [0.58, 1.81, 8.45, 0.29, 0.34, 0.37],
];

export type ArmMap = { data: Uint8Array; width: number; height: number; radius: number };

export function milkyWay(width: number, height: number, radius: number): ArmMap {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width; i++) {
    const angle = (i + 0.5) * TAU / width, c = Math.cos(angle), s = Math.sin(angle);
    const tracks = [];
    for (const [start, end, r, pitch, w, strength] of branches) {
      const a = (angle - start + TAU) % TAU;
      if (a > end - start) continue;
      const bend = 0.19 * Math.sin(a * 3 + start) + 0.11 * Math.cos(a * 5 - start);
      const mid = r * Math.exp(pitch * a) + bend;
      const k = strength * ramp(a / 0.49) * ramp((end - start - a) / 0.86);
      tracks.push({ mid, k, spread: w * (0.65 + mid / 22) });
    }
    for (let j = 0; j < height; j++) {
      const r = (j + 0.5) * radius / height;
      if (r < 0.4 || r >= 16.8) continue;
      const x = c * r, z = s * r;
      // Stretch the smaller clouds along the local orbit.
      const warp = noise(x * 0.51, z * 0.51) * 0.36 + noise(8 + x * 1.6, z * 1.6) * 0.14;
      const u = x * 0.82 - z * 0.41, v = z * 0.82 + x * 0.41;
      const big = noise(u + 30, v), small = noise(2.8 * x, 2.8 * z + 10);
      const grit = noise(7.4 * u, 7.4 * v), fine = noise(16 * x + 4, 16 * z);
      const bend = warp + small * 0.06 + grit * 0.033 + fine * 0.015;
      const cloud = big * 0.52 + small * 0.31 + grit * 0.21 + fine * 0.14;
      let old = 0, young = 0, dust = 0;
      for (const { mid, k, spread } of tracks) {
        const d = (r - mid + bend) / spread;
        if (Math.abs(d) > 4) continue;
        const strand = noise(3 * d + 2, u * 1.7 + v * 0.61);
        const breadth = 1 + 0.29 * big + 0.19 * strand;
        old += k * bell(d * 0.56);
        young += k * (0.72 * bell(d / breadth) + 0.19 * bell((d - 1.16 - small * 0.43) * 1.5))
          * (0.34 + 0.82 * ramp(0.44 + 1.6 * cloud + 0.42 * strand));
        // The lane doubles back in thin filaments along the inner edge.
        const lane = d + 0.59 + 0.24 * cloud;
        dust += k * (0.88 * bell(lane * 3.1) + 0.39 * bell((lane + 0.72 + big * 0.37) * 4.7)
          + 0.48 * bell(d * 0.68) * ramp(0.29 + strand + cloud));
      }
      const end = ramp((16.8 - r + warp) / 3.6);
      const bar = z * Math.sign(x) + 0.62 - 0.04 * x * x + bend * 0.48;
      const lane = bell(bar / 0.24) * ramp((Math.abs(x) - 0.24) / 0.95) * ramp((5.1 - r) / 1.4);
      const offset = (j * width + i) * 4;
      data[offset] = 255 * clamp(old * end * (0.76 + cloud * 0.32));
      data[offset + 1] = 255 * clamp(young * end * (0.87 + cloud * 0.84));
      data[offset + 2] = 255 * clamp((dust * (0.74 + 0.46 * small) + lane * 0.76
        + (0.053 + 0.05 * cloud) * ramp((r - 0.8) / 2)) * end);
      data[offset + 3] = 255 * ramp(0.91 - 1.4 * cloud);
    }
  }
  return { data, width, height, radius };
}

// Weight cluster births by young light, area and disc falloff.
export function birthplace(map: ArmMap, random: () => number) {
  const { data, width, height, radius } = map;
  for (let attempt = 0; attempt < 1024; attempt++) {
    const u = random(), v = random(), r = radius * v;
    const i = Math.floor(v * height) * width + Math.floor(u * width);
    if (random() * 255 < data[i * 4 + 1] * (r / 6) * Math.exp(1 - r / 6)) {
      return { r, angle: TAU * u };
    }
  }
  throw new Error('No star-forming region in the arm map.');
}
