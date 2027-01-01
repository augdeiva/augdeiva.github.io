/* Sukuria svetainę su bandomuoju turiniu ir ją paleidžia. Kiti turinio variantai (bandomasis-turinys.mjs) – adresais
   /<variantas>/, /<variantas>/darbai/, /<variantas>/privatumas/ ir /<variantas>/darbas/ (naujausias to varianto darbas):
   nuorodos juose veda į pagrindinę svetainę, o nuotraukų vardai – turinio atspaudai, todėl jas galima sudėti į vieną katalogą.
   Variantai, kuriuose vaikštoma iš darbo į darbą (SAVARANKISKI), nukopijuojami visi, o nuorodos juose pakeičiamos į jų
   pačių adresus.
   /tikras/ – dabartinis svetainės turinys (src/): pradžia, privatumas ir visi darbai. */
import { spawn } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { kurti } from './kurti.mjs';

const VARIANTAI = ['be-darbu', 'vienas', 'trys', 'vienos-rusies', 'ilgas', 'dvylika', 'be-kontaktu', 'vienas-faktas', 'ilgi-faktai', 'be-faktu', 'po-viena', 'viena-foto', 'du', 'sesiolika', 'netvarkingos-kategorijos', 'be-kategoriju',
  'komanda', 'komanda-vienas-be', 'komanda-vienas', 'komanda-du', 'komanda-dalis', 'komanda-be-nuotrauku', 'komanda-septyni', 'komanda-ilgi', 'komanda-ilgi-trys', 'komanda-proporcijos'];
const SAVARANKISKI = ['ilgas', 'po-viena', 'viena-foto', 'du'];
const [{ aplinka }] = await Promise.all([kurti('pilnas', 'ekranai', process.argv[3] !== 'tvarkingas'), kurti('tikras', 'ekranai-tikras'), ...VARIANTAI.map((v) => kurti(v, `ekranai-${v}`))]);
for (const v of VARIANTAI) {
  const is = `.bandymai/ekranai-${v}`;
  const i = `.bandymai/ekranai/${v}`;
  for (const k of ['index.html', 'darbai/index.html', 'privatumas/index.html']) cpSync(`${is}/${k}`, `${i}/${k}`);
  // Darbų katalogų vardai prasideda data
  const darbas = readdirSync(`${is}/darbai`, { withFileTypes: true }).filter((k) => k.isDirectory()).map((k) => k.name).sort().at(-1);
  if (darbas) cpSync(`${is}/darbai/${darbas}/index.html`, `${i}/darbas/index.html`);
  if (SAVARANKISKI.includes(v)) {
    cpSync(`${is}/darbai`, `${i}/darbai`, { recursive: true });
    for (const f of ['index.html', ...readdirSync(i, { recursive: true }).filter((x) => /^darb.*\.(?:html|json)$/.test(x))]) {
      writeFileSync(`${i}/${f}`, readFileSync(`${i}/${f}`, 'utf8').replaceAll('"/darbai/', `"/${v}/darbai/`));
    }
  }
  if (existsSync(`${is}/nuotraukos`)) cpSync(`${is}/nuotraukos`, '.bandymai/ekranai/nuotraukos', { recursive: true });
}
for (const k of ['index.html', 'privatumas', 'darbai']) cpSync(`.bandymai/ekranai-tikras/${k}`, `.bandymai/ekranai/tikras/${k}`, { recursive: true });
if (existsSync('.bandymai/ekranai-tikras/nuotraukos')) cpSync('.bandymai/ekranai-tikras/nuotraukos', '.bandymai/ekranai/nuotraukos', { recursive: true });
spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--port', process.argv[2] ?? '4398'], { env: aplinka, stdio: 'inherit' });
