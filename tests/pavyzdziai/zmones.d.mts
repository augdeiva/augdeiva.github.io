export interface Zmogus { vardas: string; pareigos?: string; foto?: { plotis: number; aukstis: number; pasukta?: boolean } }
export const portretas: (x?: { nr?: number; plotis?: number; aukstis?: number }) => string;
export const ZMONES: Zmogus[];
export const ILGI_ZMONES: Zmogus[];
export const beFoto: (z: Zmogus) => Zmogus;
