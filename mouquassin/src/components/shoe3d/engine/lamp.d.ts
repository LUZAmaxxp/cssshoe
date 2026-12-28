export interface Running { dispose(): void }
export interface LampOptions { lamp: string[]; dark: string; home: number; turn?: string[]; pos?: [number, number] }
export function canPin(): boolean;
export function travel(el: HTMLElement): number;
export function lampHero(root: HTMLElement, options: LampOptions): Running;
