/** Svetainės adresas ir vardas – „Astro“ nustatymams (astro.config.mjs), puslapiams ir būklės pranešimams. Kur dar
    jis įrašytas (/admin, README) ir ką keisti pratęsus domeną – CLAUDE.md, „Svetainės adresas ir domenas“.
    AD_ADRESAS – tik bandomiesiems kūrimams (tests/kurti.mjs): kaip viskas atrodo laikinu adresu. */
const aplinka = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
export const SVETAINE = aplinka?.['AD_ADRESAS'] ?? 'https://augdeiva.lt';
export const PAVADINIMAS = 'Augdeiva';
/** Pradžios puslapio antraštė paieškos sistemoms. */
export const ANTRASTE = 'Augdeiva – statybos darbai nuo pamatų iki raktų, Kauno r.';

/** Savas domenas. „github.io“ – ne mūsų, jo pratęsti nereikia, todėl svetainei veikiant laikinu adresu – null, ir
    būklės puslapyje domeno eilutės nėra. */
export const domenoVardas = (adresas: string): string | null => {
  const { hostname } = new URL(adresas);
  return hostname.endsWith('.github.io') ? null : hostname.replace(/^www\./, '');
};

/** Vienintelis indeksavimo jungiklis. Savame domene svetainė atidaryta paieškai; laikinu adresu visi puslapiai turi
    „noindex“, svetainės žemėlapio nėra, o robots.txt draudžia indeksuoti. */
export const INDEKSUOJAMA = domenoVardas(SVETAINE) !== null;
