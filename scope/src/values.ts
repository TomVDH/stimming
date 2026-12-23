export interface SampleKitEntry { volume: number; sustained?: boolean; fade?: number; notes: Record<number, [number, number, number, number?]>; }
export interface SampleKit { index: Record<number, SampleKitEntry>; buf: AudioBuffer; }
