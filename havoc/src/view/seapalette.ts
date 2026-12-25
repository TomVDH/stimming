// Sea palettes: colour and clarity sets for the water views.
// Each one switches live through shared uniforms.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { Triple } from './slab.ts';

interface SeaPalette {
  label: string;
  shallow: string;
  deep: string;
  bed: string;
  glow: string;
  absorb: Triple;
  glowAmt: number;
}

// absorb: light loss per metre, red, green, blue.
// Silty coastal water loses blue too, so it turns green-grey.
export const SEAS: Record<string, SeaPalette> = {
  channel: { label: 'Channel', shallow: '#7A9884', deep: '#2E4850', bed: '#A39778', glow: '#88A893', absorb: [0.5, 0.2, 0.3], glowAmt: 0.45 },
  northsea: { label: 'North Sea', shallow: '#869799', deep: '#33434B', bed: '#99927E', glow: '#90A3A5', absorb: [0.55, 0.26, 0.32], glowAmt: 0.35 },
  atlantic: { label: 'Atlantic', shallow: '#4F8B93', deep: '#1B3B57', bed: '#B5A683', glow: '#5FAFAE', absorb: [0.45, 0.12, 0.1], glowAmt: 0.7 },
  mediterranean: { label: 'Mediterranean', shallow: '#3DA3C0', deep: '#133E78', bed: '#D6C69E', glow: '#4FC3D6', absorb: [0.42, 0.08, 0.05], glowAmt: 0.9 },
  // Arctic: cold, very clear water over pale stone; little colour, a long view down.
  arctic: { label: 'Arctic', shallow: '#6FA9B4', deep: '#0F3550', bed: '#BDB9AB', glow: '#8FD6E2', absorb: [0.48, 0.09, 0.06], glowAmt: 0.6 },
  tropical: { label: 'Tropical', shallow: '#5CC6C9', deep: '#1F5F8B', bed: '#E6D3A3', glow: '#38DCC4', absorb: [0.42, 0.085, 0.05], glowAmt: 1 },
};

export const sea = {
  shallow: uniform(new THREE.Color()),
  deep: uniform(new THREE.Color()),
  bed: uniform(new THREE.Color()),
  glow: uniform(new THREE.Color()),
  absorb: uniform(new THREE.Vector3()),
  glowAmt: uniform(1),
  // 1 draws glass water; 0 draws the classic alpha water.
  glass: uniform(1),
};

export function setSea(name: string) {
  const s = SEAS[name] ?? SEAS.channel;
  sea.shallow.value.set(s.shallow);
  sea.deep.value.set(s.deep);
  sea.bed.value.set(s.bed);
  sea.glow.value.set(s.glow);
  sea.absorb.value.set(...s.absorb);
  sea.glowAmt.value = s.glowAmt;
}

setSea('channel');
