// The bead's width on the pane; the seam uniform is shared.
import type * as THREE_NS from 'three';
export const BEAD = 0.014, seamU = { value: 0 };
export const FOV = 28, MT = 0.055, WALLZ = -1.5, CAPS = 512, CLEAR = 0x121318;
// The muzzle flash: world place and strength; angular size and turn.
export const flashU = { value: null as unknown as THREE_NS.Vector4 }, flashS = { value: null as unknown as THREE_NS.Vector2 };
