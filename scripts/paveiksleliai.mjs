/* Svetainės piktograma ir bendrinimo paveikslėlis iš logotipo kreivių (src/lib/logotipas.ts). Leidžiama ranka, kai
   keičiasi logotipas ar šūkis: npm run paveiksleliai. Rezultatas – public/favicon.svg, apple-touch-icon.png ir
   bendrinimas.png – įrašomas į repozitoriją. Reikia „Playwright“ naršyklės (npx playwright install chromium). */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import YAML from 'yaml';
import { NAMAS, PRIERASAS, UZRASAS } from '../src/lib/logotipas.ts';

const [NAMO, RAIDZIU, RYSKI, RASALAS] = ['#1c6434', '#27963c', '#38c755', '#0f2318'];
/* Namas – 64 × 69 vienetų; aplink paliekama šiek tiek vietos, kad 16 px piktogramoje kontūras būtų kuo didesnis */
const zenklas = (laukas, kampas) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${45.73 - laukas / 2} ${44.47 - laukas / 2} ${laukas} ${laukas}"><rect x="${45.73 - laukas / 2}" y="${44.47 - laukas / 2}" width="${laukas}" height="${laukas}" rx="${kampas}" fill="#fff"/><path fill="${NAMO}" d="${NAMAS}"/></svg>\n`;
writeFileSync('public/favicon.svg', zenklas(80, 10));
await sharp(Buffer.from(zenklas(100, 0)), { density: 300 }).resize(180, 180).png({ compressionLevel: 9 }).toFile('public/apple-touch-icon.png');

const { sukis, sukis_antra } = YAML.parse(readFileSync('src/data/pradzia.yml', 'utf8'));
const sriftas = (d) => readFileSync(`node_modules/@fontsource-variable/roboto-condensed/files/roboto-condensed-${d}-wght-normal.woff2`).toString('base64');
const narsykle = await chromium.launch();
const p = await narsykle.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>
  @font-face { font-family: L; font-weight: 100 900; src: url(data:font/woff2;base64,${sriftas('latin-ext')}); unicode-range: U+100-24F; }
  @font-face { font-family: L; font-weight: 100 900; src: url(data:font/woff2;base64,${sriftas('latin')}); unicode-range: U+20-FF; }
  body { margin: 0; width: 1200px; height: 630px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 44px; box-sizing: border-box;
    padding-bottom: 28px; border-bottom: 28px solid ${RYSKI}; background: #fff; color: ${RASALAS}; font: 800 64px/1 L; text-transform: uppercase; }
</style><svg viewBox="11 7 128 75" height="330"><path fill="${NAMO}" d="${NAMAS}"/><path fill="${RAIDZIU}" d="${UZRASAS}${PRIERASAS}"/></svg><div>${[sukis, sukis_antra].filter(Boolean).join(' ')}</div>`);
await p.evaluate(() => document.fonts.ready);
await sharp(await p.screenshot()).png({ compressionLevel: 9, palette: true }).toFile('public/bendrinimas.png');
await narsykle.close();
