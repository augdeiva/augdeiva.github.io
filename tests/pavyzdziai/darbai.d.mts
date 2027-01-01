export interface Pavyzdys { data: string; pavadinimas: string; etapai: number[]; vieta?: string; rusys?: string[]; aprasas?: string }
export interface Kategorija { pavadinimas: string; id: string }
export const KATEGORIJOS: Kategorija[];
export const SESIOLIKA: Kategorija[];
export const ILGOS: Kategorija[];
export const DARBAI: Pavyzdys[];
export const ILGAS: Pavyzdys;
export const TRUMPAS: Pavyzdys;
export const id: (d: Pavyzdys) => string;
