/* Publikuojamos darbų ir žmonių nuotraukų kopijos (src/lib/apdorojimas.ts). Kopijuojama iš podėlio: visos iš karto netilptų į
   atmintį, todėl puslapiui perduodama tik failo vieta. */
import { readFile } from 'node:fs/promises';
import type { APIRoute } from 'astro';
import { paruostiFailai } from '../../lib/apdorojimas.ts';
import { darbai } from '../../lib/darbai.ts';
import { rodomaKomanda } from '../../lib/komanda.ts';

export const getStaticPaths = async () => {
  // Ruošiama čia pat: kuris puslapis bus kuriamas pirmas, nuspėti negalima
  await Promise.all([darbai(), rodomaKomanda()]);
  return (await paruostiFailai()).map(({ vardas, failas }) => ({ params: { failas: vardas }, props: { failas } }));
};
export const GET: APIRoute<{ failas: string }> = async ({ props }) =>
  new Response(new Uint8Array(await readFile(props.failas)), { headers: { 'Content-Type': props.failas.endsWith('.jpg') ? 'image/jpeg' : 'image/webp' } });
