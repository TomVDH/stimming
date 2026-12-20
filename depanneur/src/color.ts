// Colours come in OKLCH, as in the rest of the site.
import { Color, SRGBColorSpace } from 'three/webgpu';
import { oklchRgb } from '../../shared/stim.js';

export const ok = (L: number, C: number, h: number) =>
  new Color().setRGB(...(oklchRgb(L, C, h) as [number, number, number]), SRGBColorSpace);
