export interface Sequence { /** 0 first frame, 1 last. */ to(k: number): void; readonly value: number; dispose(): void }
export function sequence(canvas: HTMLCanvasElement, options: { frames: string[]; pos?: [number, number]; start?: number; drag?: boolean; fit?: 'cover' | 'contain'; onChange?: (k: number) => void; ease?: number }): Sequence;
