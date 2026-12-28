import type { Design, PartId } from '@/lib/craft';
export type ViewName = 'three' | 'side' | 'top' | 'back' | 'sole' | 'front' | 'laces' | 'toe' | 'heel';
export interface StageOptions {
  /** Maps a texture name such as 'calf_normal' to its URL. Default: /shoe3d/pbr/<name>.webp */
  texturePath?: (name: string) => string;
  config?: Partial<Design>;
  view?: ViewName;
  /** Dark lighting, for dark sections. */
  night?: boolean;
  /** World width to fit (1 = 10 cm). Smaller = closer. mSpan applies under 760px. */
  span?: number; mSpan?: number; spanY?: number;
  /** Move the shoe within the frame, as a fraction of width or height. */
  shiftX?: number; shiftY?: number; mShiftX?: number; mShiftY?: number;
  exposure?: number; dpr?: number; drag?: boolean; explode?: number; ty?: number;
  onPick?: (part: PartId) => void;
  onHover?: (part: PartId | null) => void;
  onFrame?: (stage: Stage) => void;
}
export interface Stage {
  shoe: unknown; canvas: HTMLCanvasElement;
  set(design: Partial<Design>): void;
  view(name: ViewName): void;
  turn(yaw: number): void; readonly yaw: number;
  /** 0 assembled, 1 fully apart. */
  explode(k: number): void;
  flash(part: PartId): void;
  /** Pixel position of a named part, for labels. */
  project(part: 'laces' | 'cap' | 'quarter' | 'insole' | 'welt' | 'sole' | 'heel'): [number, number];
  dispose(): void;
}
/** Returns null when WebGL is unavailable: show a still image instead. */
export function create(canvas: HTMLCanvasElement, options?: StageOptions): Stage | null;
export function reduced(): boolean;
