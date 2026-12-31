/* Vieno darbo puslapio faktų skydas kompiuteryje „limpa“ po antrašte (priedai.css, .faktai). Kai jis aukštesnis už langą,
   lipti turi ne viršus, o apačia – kitaip mygtukai liktų už ekrano. Tam stiliams reikia skydo aukščio. */
const skydas = document.querySelector<HTMLElement>('.faktai');
if (skydas) new ResizeObserver(() => skydas.style.setProperty('--aukstis', `${skydas.offsetHeight}px`)).observe(skydas);
