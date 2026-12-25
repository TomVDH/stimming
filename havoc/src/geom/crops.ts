// Crop blade rules shared by tests and the blade shader.
// Classes match the land-use texture: 1 wheat, 2 pasture, 3 rapeseed, 4 corn, 5 plough.
export const CROP_HEIGHT = [0, 0.9, 0.3, 1.1, 1.6, 0];

export function cropAt(cls: number, terrainHeight: number, waterDepth: number) {
  if (cls <= 0 || terrainHeight <= 0.2 || waterDepth > 0.02) return { crop: cls, height: 0, density: 0 };
  return { crop: cls, height: CROP_HEIGHT[cls] ?? 0, density: CROP_HEIGHT[cls] > 0 ? 1 : 0 };
}

// Blade i lives in a W x W window of 1 m cells around the focus.
// The window snaps to whole cells, so a blade's world cell never swims.
export function bladeCell(i: number, fx: number, fz: number, W: number) {
  const ox = Math.floor(fx) - W / 2, oz = Math.floor(fz) - W / 2;
  const cx = ox + (i % W), cz = oz + Math.floor(i / W);
  return {
    cx, cz, inWindow: i >= 0 && i < W * W,
    // The index of this same world cell under another focus.
    index: (gx: number, gz: number) => {
      const ux = cx - (Math.floor(gx) - W / 2), uz = cz - (Math.floor(gz) - W / 2);
      return ux >= 0 && uz >= 0 && ux < W && uz < W ? uz * W + ux : -1;
    },
  };
}
