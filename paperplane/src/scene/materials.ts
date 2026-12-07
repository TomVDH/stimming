// The materials that more than one part of the atrium uses.
import { MeshStandardMaterial } from 'three';
import { plaster } from './textures.ts';

const wash = plaster();
wash.repeat.set(14, 4);
const grain = plaster();

const matte = (color: number, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });

export const wall = new MeshStandardMaterial({ color: 0x918f96, map: wash, roughness: 0.92 });
export const stone = new MeshStandardMaterial({ color: 0xd2d2d4, map: grain, roughness: 0.62 });
export const oak = matte(0x8a5c36, 0.42);
export const iron = matte(0x2a2b30, 0.45, 0.7);
export const brass = matte(0xb08a4e, 0.3, 0.9);
// Balustrade glass is a faint cool sheet.
export const clear = new MeshStandardMaterial({ color: 0x9fb8c8, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.14, depthWrite: false });
