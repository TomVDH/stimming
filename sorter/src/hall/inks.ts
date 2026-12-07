// The twelve destination inks: six solid, then six combined.
export const INKS: ReadonlyArray<readonly [number, number]> = [
  // Red, orange, yellow, green, blue, purple.
  [0xd8302a, 0xd8302a], [0xf5780f, 0xf5780f], [0xf6c915, 0xf6c915],
  [0x1f9a4a, 0x1f9a4a], [0x1f6fd0, 0x1f6fd0], [0x7a3fc0, 0x7a3fc0],
  // Red and white, blue and white, green and yellow.
  [0xd8302a, 0xf4f4f0], [0x1f6fd0, 0xf4f4f0], [0x1f9a4a, 0xf6c915],
  // Orange and blue, pink and purple, black and yellow.
  [0xf5780f, 0x1f6fd0], [0xee5aa0, 0x7a3fc0], [0x1b1c20, 0xf6c915],
];
