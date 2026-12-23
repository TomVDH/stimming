export type Triple = [number, number, number];
export type PendingNode = AudioNode & { stop?: () => void };
export interface Pending { end: number; kind: string; nodes: PendingNode[] }
