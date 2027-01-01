export type Rusis = 'pilnas' | 'tuscias' | 'be-darbu' | 'vienas' | 'trys' | 'vienos-rusies' | 'ilgas' | 'dvylika' | 'be-kontaktu' | 'vienas-faktas' | 'ilgi-faktai' | 'be-faktu' | 'po-viena' | 'viena-foto' | 'du' | 'simtas' | 'sesiolika' | 'netvarkingos-kategorijos' | 'be-kategoriju' | 'sugadintos-kategorijos' | 'tikras';
export const TELEFONO: { IFD0: Record<string, string>; IFD3: Record<string, string> };
export const DOMENAS_IKI: string;
export function paruostiTurini(rusis: Rusis, vardas?: string, netvarkingi?: boolean): Promise<Record<string, string>>;
