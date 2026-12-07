import { MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, ShaderMaterial, Vector4, type Texture } from 'three';
import { PAL, SET_COLS, col3, linear } from '../../colour.ts';
import { SCREEN_FS, SCREEN_VS } from '../../shaders/screen.ts';
import { TC } from '../../shaders/atlas.ts';

/* ---------- set materials ---------- */
// Parts every set shares: trim, chrome, dark plastic, cords and the keyboard ring.
export function setMaterials() {
  return {
    trim: new MeshStandardMaterial({ color: col3(linear(0.55, 0.03, 85)), roughness: 0.45, envMapIntensity: 0.15 }),
    metal: new MeshStandardMaterial({ color: 0xb8bcc8, metalness: 1, roughness: 0.3, envMapIntensity: 0.55 }),
    dark: new MeshStandardMaterial({ color: col3(PAL.dark), roughness: 0.5, envMapIntensity: 0.5 }),
    // Cords and hooks are dull steel.
    cord: new MeshStandardMaterial({ color: col3(linear(0.44, 0.015, 280)), metalness: 0.6, roughness: 0.42, envMapIntensity: 0.5 }),
    ring: new MeshBasicMaterial({ color: col3(linear(0.84, 0.13, 205)), depthTest: false, transparent: true }),
  };
}
export type SetMats = ReturnType<typeof setMaterials>;
// Each set takes its own case colour from the set palette.
export function caseMaterials(i: number) {
  const [cL, cC, hueV] = SET_COLS[i % SET_COLS.length];
  const body = new MeshPhysicalMaterial({
    // Cases sit darker than the screens, so the pictures lead.
    color: col3(linear(cL * 0.32, cC * 0.7, hueV)), roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.08,
  });
  // The bezel is a deep shade of the body colour.
  const bezel = new MeshStandardMaterial({ color: col3(linear(cL * 0.5, 0.08, hueV)), roughness: 0.32, envMapIntensity: 0.25 });
  return { body, bezel };
}
export type ScreenUniforms = {
  tAtlas: { value: Texture }; uTile: { value: Vector4 };
  uOff: { value: number }; uFlash: { value: number }; uTime: { value: number }; uSeed: { value: number };
  uBright: { value: number }; uJolt: { value: number }; uLines: { value: number };
};
// A screen reads its own tile of the channel atlas.
export function screenMaterial(atlas: Texture, col: number, row: number, seed: number) {
  const u: ScreenUniforms = {
    tAtlas: { value: atlas }, uTile: { value: new Vector4(col / TC, row / TC, 1 / TC, 1 / TC) },
    uOff: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 }, uSeed: { value: seed }, uBright: { value: 1.9 }, uJolt: { value: 0 }, uLines: { value: 48 },
  };
  const sm = new ShaderMaterial({ vertexShader: SCREEN_VS, fragmentShader: SCREEN_FS, uniforms: u });
  return { sm, u };
}
