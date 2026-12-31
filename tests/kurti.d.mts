import type { Rusis } from './bandomasis-turinys.mjs';
export function kurti(rusis: Rusis, vardas?: string, netvarkingi?: boolean, kita?: Record<string, string>): Promise<{ isvestis: string; aplinka: Record<string, string | undefined> }>;
