/** Svetainės adresas ir vardas – „Astro“ nustatymams (astro.config.mjs), puslapiams ir būklės pranešimams.
    AD_ADRESAS – tik bandomiesiems kūrimams (tests/kurti.mjs): kaip viskas atrodys prijungus domeną. */
const aplinka = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
export const SVETAINE = aplinka?.['AD_ADRESAS'] ?? 'https://augdeiva.github.io';
export const PAVADINIMAS = 'Augdeiva';
/** Pradžios puslapio antraštė paieškos sistemoms. */
export const ANTRASTE = 'Augdeiva – statybos darbai nuo pamatų iki raktų, Kauno r.';

/** Savas domenas. „github.io“ – ne mūsų, jo pratęsti nereikia, todėl kol svetainė veikia laikinu adresu – null, ir
    būklės puslapyje domeno eilutės nėra. Ką dar pakeisti jį prijungus – CLAUDE.md, „Kai bus prijungtas domenas“. */
export const domenoVardas = (adresas: string): string | null => {
  const { hostname } = new URL(adresas);
  return hostname.endsWith('.github.io') ? null : hostname.replace(/^www\./, '');
};

/** Vienintelis indeksavimo jungiklis. Kol adresas laikinas, visi puslapiai turi „noindex“, svetainės žemėlapio nėra, o
    robots.txt draudžia indeksuoti; pakeitus SVETAINE į savą domeną, viskas įsijungia savaime. */
export const INDEKSUOJAMA = domenoVardas(SVETAINE) !== null;
