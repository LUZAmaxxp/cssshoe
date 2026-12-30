export interface HomeScrollProgress { playhead: number; id: string; type: 'section' | 'transition'; t: number; buyBar: number }
export interface HomeScroll {
  /** Show a section at once. ids: hero, arrivals, parts, made, categories, craft, next */
  goTo(id: string): void;
  goToScreen(screens: number): void;
  set(screens: number): void;
  playhead(): number;
  opening(): string | null;
  picturesReady(): boolean;
  destroy(): void;
}
export function createHomeScroll(options: { track: HTMLElement; stage: HTMLElement; data: unknown; base?: string; lang?: string; onProgress?: (p: HomeScrollProgress) => void }): HomeScroll;
