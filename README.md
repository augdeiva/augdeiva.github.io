# MB „Augdeiva“ – svetainė

Statybos įmonės svetainė: ką įmonė stato, atlikti objektai, kontaktai. Sukurta su [Astro](https://astro.build) ir publikuojama per „GitHub Pages“: <https://augdeiva.github.io/>.

Turinys – darbai su nuotraukomis, paslaugos, įmonės aprašymas, kontaktai – keičiamas administravimo lange `/admin/`. Išsaugoti pakeitimai svetainėje atsiranda per kelias minutes. Neužpildyti skyriai svetainėje nerodomi.

Kiek svetainėje liko vietos ir ar paskutinis išsaugojimas publikuotas, rodo puslapis <https://augdeiva.github.io/admin/bukle/>.

## Darbas su kodu

Reikia „Node.js“ 24 arba naujesnės versijos.

| Komanda | Ką daro |
|---|---|
| `npm install` | įdiegia priklausomybes |
| `npm run dev` | paleidžia svetainę vietoje (<http://localhost:4321>) |
| `npm run build` | sukuria svetainę kataloge `dist/` |
| `npm test` | vienetų testai ir bandomieji kūrimai; vykdomi ir prieš publikuojant |
| `npm run test:ekranai` | išvaizdos, sąveikos ir administravimo lango testai naršyklėse |

Techninės taisyklės ir susitarimai – [CLAUDE.md](CLAUDE.md).
