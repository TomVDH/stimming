export type Point = [number, number];
export type GradientStop = [number, string, number?];
export interface ToyData {
  name: string; number: number | null; tier: 'S' | 'A' | 'B' | 'C' | null;
  stage: string | null; tag: string; accent: string | null;
  emblem: string | null; series: string; sound: boolean;
  access: Record<string, boolean>; archive?: boolean; slate?: boolean; bench?: boolean;
}
export interface MenuToy extends ToyData {
  id: string; href: string; ink?: string; emblemUrl?: string; isLab?: boolean;
}
export interface SeriesData { name: string; icon: string; color: string; }
export interface IconLoop { kill(): void; }
export interface IconInstance {
  play?(): IconLoop | null | undefined;
  rest?(): void;
  enter?(point: Point | null): void;
  move?(point: Point | null): void;
  leave?(): void;
}
export interface IconDefinition { markup?: string; draw?(svg: SVGSVGElement): IconInstance | void; }
declare global {
  interface Window {
    gsap: typeof import('gsap').gsap;
    MorphSVGPlugin: gsap.Plugin;
  }
  interface Navigator { connection?: { saveData?: boolean; effectiveType?: string }; }
}
