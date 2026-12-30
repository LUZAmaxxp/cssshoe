import type { Running } from './lamp';
export interface ApartOptions { size: [number, number]; shift: Record<string, [number, number]>; tip: Record<string, [number, number]>; order: string[]; name: Record<string, string>; say: Record<string, string>; all: [string, string] }
export function apart(root: HTMLElement, options: ApartOptions): Running;
