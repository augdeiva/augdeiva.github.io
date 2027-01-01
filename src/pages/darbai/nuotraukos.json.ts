/* Visų darbų nuotraukos peržiūros langui (src/scripts/perziura.ts). Parsiunčiama tik jį atidarius. */
import type { APIRoute } from 'astro';
import { darbai } from '../../lib/darbai.ts';
import type { EilesDarbas } from '../../lib/eile.ts';
import { didele } from '../../lib/nuotraukos.ts';

export const GET: APIRoute = async () => {
  const sarasas: EilesDarbas[] = (await darbai()).map((d) => ({ adresas: `/darbai/${d.id}/`, pavadinimas: d.pavadinimas, nuotraukos: d.nuotraukos.map(didele) }));
  return new Response(JSON.stringify(sarasas), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
