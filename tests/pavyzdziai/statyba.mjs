/* Piešinys vietoje nuotraukos: pastatas tam tikrame statybos etape – toks pat kaip dizaino prototipe. Tikrų nuotraukų
   testuose nėra. Etapai: 0 pamatai, 1 betonuotos grindys, 2 perdanga, 3 mūras, 4 stogo konstrukcija, 5 baigtas namas. */
export function piesinys({ etapas = 5, nr = 0, plotis: w = 1600, aukstis: h = 1200 } = {}) {
  const x0 = 70 + (nr % 3) * 14, plotis = 250 - (nr % 2) * 30, zeme = 232, x1 = x0 + plotis;
  const [L, L2, BETONAS, STOGAS] = ['fill="none" stroke="#2b332e" stroke-width="2"', 'fill="none" stroke="#2b332e" opacity=".55"', 'fill="#8f9490"', 'fill="#3b4a41"'];
  // Dangus ir žemė išeina už piešinio kraštų, kad tiktų ir plačiam, ir stačiam kadrui
  const p = [
    '<rect x="-900" y="-900" width="2200" height="2100" fill="#dfe9ee"/>', `<rect x="-900" y="${zeme}" width="2200" height="900" fill="#b9b3a4"/>`,
    `<rect ${BETONAS} x="${x0 - 10}" y="${zeme - 12}" width="${plotis + 20}" height="18"/>`,
  ];
  if (etapas === 0) for (let x = x0; x <= x1; x += 22) p.push(`<path ${L} d="M${x} ${zeme - 12}v-26"/>`);
  if (etapas === 1) {
    p.push(`<rect ${BETONAS} x="${x0 - 22}" y="${zeme - 20}" width="${plotis + 44}" height="10"/>`);
    for (let x = x0 - 10; x < x1 + 10; x += 34) p.push(`<path ${L2} d="M${x} ${zeme - 20}h20"/>`);
  }
  if (etapas >= 2) {
    const siena = etapas === 5 ? 'fill="#f1eee6"' : 'fill="#d9d3c5"', virsus = zeme - 12 - (etapas === 2 ? 62 : 92), vid = x0 + plotis / 2;
    if (etapas === 3) p.push(`<path ${siena} d="M${x0} ${zeme - 12}V${virsus + 34}h${plotis * 0.3}v-18h${plotis * 0.3}v-16h${plotis * 0.4}V${zeme - 12}z"/>`);
    else p.push(`<rect ${siena} x="${x0}" y="${virsus}" width="${plotis}" height="${zeme - 12 - virsus}"/>`);
    if (etapas !== 5) for (let y = zeme - 26; y > virsus + (etapas === 3 ? 34 : 0); y -= 14) p.push(`<path ${L2} d="M${x0} ${y}h${plotis}"/>`);
    if (etapas === 2) p.push(`<rect ${BETONAS} x="${x0 - 12}" y="${virsus - 12}" width="${plotis + 24}" height="12"/>`, `<path ${L} d="M${vid} ${virsus - 12}V20"/>`);
    if (etapas >= 4) {
      const stogas = `d="M${x0 - 14} ${virsus}L${vid} ${virsus - 62}L${x1 + 14} ${virsus}z"`;
      if (etapas === 4) {
        p.push(`<path ${L} ${stogas}/>`);
        for (let k = 1; k < 6; k++) p.push(`<path ${L2} d="M${x0 + (plotis * k) / 6} ${virsus}L${vid} ${virsus - 62}"/>`);
      } else {
        p.push(`<path ${STOGAS} ${stogas}/>`, `<rect ${STOGAS} x="${vid - 15}" y="${zeme - 68}" width="30" height="56"/>`);
        for (const x of [x0 + 26, x1 - 70]) p.push(`<rect fill="#8fb3c4" x="${x}" y="${virsus + 22}" width="44" height="36"/>`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${p.join('')}</svg>`;
}
