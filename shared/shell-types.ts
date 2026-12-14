export interface ToyInfo {
  name: string; accent?: string | null; helpQuip?: string | null;
  tier?: string | null; sub?: string | null; emblem?: string | null;
  tag?: string | null; tagNl?: string | null; nl?: string | null; ipa?: string | null;
  number?: number | null; sound?: boolean; stage?: string | null;
  access?: Record<string, unknown> | null; tech?: Record<string, unknown>;
  a11y?: 'none' | 'partial' | 'full';
  [key: string]: unknown;
}
declare global {
  var __stimToys: Promise<Record<string, ToyInfo> | null> | undefined;
  var __stimUI: import('./stim.js').BarUI | undefined;
  interface Window {
    __stimAudio?: Set<AudioContext>;
    webkitAudioContext?: typeof AudioContext;
  }
  interface WindowEventMap {
    'stim:quality': CustomEvent<import('./stim.js').Quality>;
    'stim:calm': CustomEvent<boolean>;
  }
}
