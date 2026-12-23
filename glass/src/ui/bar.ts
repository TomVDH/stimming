/* ---------- the bar ---------- */
import { type ToolKind } from '../types.ts';
export const TOOL_KEYS: ToolKind[] = ['hammer', 'gun', 'brick', 'fork', 'ball', 'trace', 'cut', 'magnet', 'brush'];
export const toolPreview = (paths: string) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${paths}</svg>`;
export const ico = (d: string) => `<svg viewBox="0 0 16 16">${d}</svg>`;
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
