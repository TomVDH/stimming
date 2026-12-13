import { MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, ShaderMaterial, Vector4, type Texture } from 'three';
import { PAL, SET_COLS, col3, linear } from '../../colour.ts';
import { addGrain, type Rim } from '../../shaders/grain.ts';
import { SCREEN_FS, SCREEN_VS } from '../../shaders/screen.ts';
import { TC } from '../../shaders/atlas.ts';

/* ---------- set materials ---------- */
// Parts every set shares: trim, chrome, dark plastic, cords and the keyboard ring.
export function setMaterials() {
  return {
    // Cream trim is a soft gloss plastic with a faint warm sheen.
    trim: addGrain(new MeshPhysicalMaterial({
      color: col3(linear(0.55, 0.03, 85)), roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.3,
      sheen: 0.35, sheenRoughness: 0.45, sheenColor: col3(linear(0.6, 0.04, 80)), envMapIntensity: 0.18,
    }), 0.06),
    // Chrome is bright, with a slight polish streak.
    metal: addGrain(new MeshStandardMaterial({ color: 0xb8bcc8, metalness: 1, roughness: 0.2, envMapIntensity: 0.7 }), 0.05),
    // Dark parts are matt bakelite and cloth, with a cool soft edge.
    dark: addGrain(new MeshPhysicalMaterial({
      color: col3(PAL.dark), roughness: 0.58, sheen: 0.4, sheenRoughness: 0.7, sheenColor: col3(linear(0.3, 0.04, 250)), envMapIntensity: 0.4,
    }), 0.1),
    // Cords and hooks are dull steel.
    cord: new MeshStandardMaterial({ color: col3(linear(0.44, 0.015, 280)), metalness: 0.6, roughness: 0.42, envMapIntensity: 0.5 }),
    ring: new MeshBasicMaterial({ color: col3(linear(0.84, 0.13, 205)), depthTest: false, transparent: true }),
  };
}
export type SetMats = ReturnType<typeof setMaterials>;
// Each set takes its own case colour from the set palette.
export function caseMaterials(i: number) {
  const [cL, cC, hueV] = SET_COLS[i % SET_COLS.length];
  // Body and bezel share one rim; a hover raises it.
  const rim: Rim = { uRim: { value: 0 }, uRimC: { value: col3(linear(0.8, 0.05, 215)) } };
  // The case is a lacquer: a crisp clear coat on a softer base.
  const body = addGrain(new MeshPhysicalMaterial({
    // Cases sit darker than the screens, so the pictures lead.
    color: col3(linear(cL * 0.32, cC * 0.7, hueV)), roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.14, envMapIntensity: 0.1,
  }), 0.08, rim);
  // The bezel is a deep shade of the body colour, in moulded gloss.
  const bezel = addGrain(new MeshPhysicalMaterial({
    color: col3(linear(cL * 0.5, 0.08, hueV)), roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 0.25,
  }), 0.06, rim);
  return { body, bezel, rim };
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
