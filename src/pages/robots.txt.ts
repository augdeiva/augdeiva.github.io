/* Ar paieškos sistemoms leidžiama indeksuoti – pagal vienintelį jungiklį (src/lib/adresas.ts). */
import type { APIRoute } from 'astro';
import { INDEKSUOJAMA, SVETAINE } from '../lib/adresas.ts';

export const GET: APIRoute = () => new Response(INDEKSUOJAMA
  ? `User-agent: *\nAllow: /\n\nSitemap: ${SVETAINE}/sitemap-index.xml\n`
  : '# Laikinas adresas – svetainė neindeksuojama\nUser-agent: *\nDisallow: /\n');
