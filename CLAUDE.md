# Svetainės repozitorijos taisyklės

Statinė „Astro“ svetainė statybos įmonei MB „Augdeiva“. Kodo komentarai, įrašymo žinutės ir visi lankytojui ar užsakovui matomi tekstai – lietuviški. Repozitorija vieša: jokių slaptažodžių, raktų, vidinių užduočių ar ataskaitų.

Turinį per `/admin` tvarko įmonės vadovas, telefonu ir kompiuteriu, – ne techninis žmogus. Darbų, kainų, atsiliepimų, patirties metų ir kitų faktų pačiam nerašyti; bandomojo turinio į `src/darbai` ir `src/data` nedėti.

## Komandos

| Komanda | Ką daro |
|---|---|
| `npm run dev` | kūrimo režimas; `/admin` atsidaro adresu `/admin/index.html` |
| `npm run build` | kūrimas į `dist/`; turi praeiti be klaidų |
| `npm run check` | tipų patikra |
| `npm test` | vienetų testai ir bandomieji kūrimai (be tinklo) |
| `npm run test:ekranai` | 13 ekranų pločių, sąveika ir `/admin`, „Chromium“ ir „WebKit“; pirmą kartą – `npx playwright install chromium webkit` |
| `npm run nuorodos` | vidinių nuorodų patikra kataloge `dist/` |
| `npm run paveiksleliai` | iš naujo sukuria ženkliuką, telefono piktogramą ir bendrinimo paveikslėlį (`public/`) – pakeitus logotipą, spalvas ar šūkį |

Prieš siunčiant: `npm run build`. Pakeitus kodą ar išvaizdą – dar `npm run check`, `npm test`, `npm run nuorodos`, `npm run test:ekranai`. `npm run check` nepaleisti kartu su kūrimu ar testais: „Astro“ juose naudoja bendrą `.astro/`.

## Struktūra

```
src/darbai/       darbai: <diena-pavadinimas>/index.yml ir nuotraukos šalia (kuria /admin; kol darbų nėra, nėra ir katalogo)
src/data/         vieno failo skiltys: kategorijos (darbų rūšių sąrašas), pradzia, paslaugos, apie, komanda, kontaktai, nustatymai;
                  komandos-nuotraukos/ – įkeltos žmonių nuotraukos (kuria /admin; kol jų nėra, nėra ir katalogo)
src/lib/          logika. adresas – svetainės adresas ir indeksavimo jungiklis; atranka – rūšys ir kurie darbai kur
                  rodomi; eile – nuotraukų peržiūros eilė; darbai – jų skaitymas; duomenys – kitų skilčių skaitymas;
                  komanda – rodomi žmonės su nuotraukomis; patirtis – „16 metų patirtis“;
                  nuotraukos – dydžiai ir žmonių nuotraukų kirpimas; apdorojimas – kopijų kūrimas; bukle, talpa, github – vieta ir publikavimo
                  būsena; telefonas, tekstas, datos – pavidalai; aplinka – ką kurti (tikrą ar bandomąjį turinį) ir
                  kokiai dienai; meniu – antraštės punktai; logotipas – ženklo kreivės
src/components/   puslapių dalys. Telefonas – visi numeriai ir skambinimo mygtukai; RasytiLaiska – laiško mygtukas; Portretas – žmogaus nuotrauka arba inicialai
src/scripts/      naršyklės skriptai: atranka, perziura, gretimi, braukimas, skiltis, metai – lankytojui; bukle – būklės puslapiui; rodiklis ir
                  ikelimai – administravimo langui (/admin/rodiklis.js, /admin/ikelimai.js)
src/pages/        puslapiai; darbai/nuotraukos.json.ts – visų darbų nuotraukos peržiūrai; robots.txt.ts – generuojamas robots.txt; nuotraukos/ – publikuoja apdorotas nuotraukas;
                  admin/ – būklės puslapis, busena.json, lango skriptai
src/styles/       augdeiva.css – dizaino etalono kopija; priedai.css – tai, ko etalone nėra; sriftai.css
public/admin/     „Sveltia CMS“ langas, jo nustatymai ir pati CMS (sveltia-cms-<versija>/)
scripts/          talpos saugiklis, nuorodų patikra, paveikslėlių kūrimas
tests/            *.test.ts – vienetų testai, *.ekranai.ts – „Playwright“; bandomasis-turinys.mjs – turinio variantai,
                  pavyzdziai/ – piešiniai, išgalvoti darbai ir žmonės; kontrastas.ts – kontrasto matavimas puslapyje
.github/workflows/deploy.yml   testai, kūrimas, ar telpa, publikavimas
```

## Turinio modelis

- Laukas keičiamas trijose vietose kartu: `src/lib/darbai.ts` arba `src/lib/duomenys.ts`, `public/admin/config.yml` ir jį rodantis puslapis (ar laukai sutampa, tikrina `tests/cms.test.ts`).
- Skaitymas tyčia atlaidus: užsakovo klaida neturi sustabdyti kūrimo. Netinkama reikšmė laikoma neįvesta; darbas be pavadinimo ar be nė vienos tinkamos nuotraukos praleidžiamas, sugadinta ar dingusi nuotrauka – taip pat, o apie tai įspėjama (`ispeti()`; „Actions“ lange – geltonas pranešimas). Lankytojas niekada nemato sulūžusio paveikslėlio.
- Turinys – ne „Astro“ turinio kolekcijos, o tiesiai skaitomi YAML failai: kolekcijoms sugadinta nuotrauka sustabdytų kūrimą. Todėl katalogo `src/content` nėra.
- Darbo adresas – jo katalogo vardas `YYYY-MM-DD-pavadinimas`; diena – sukūrimo. Jis nustatomas sukūrus ir vėliau nekeičiamas, net pakeitus pavadinimą ar datą. Pirmųjų aštuonių darbų katalogai dienos neturi (`objektas-1`…).
- Darbas be pabaigos datos – įprasta būsena, apie ją neįspėjama; įspėjama tik dėl sugadintos. Rikiuojama pagal lauką `data`; jo nesant – pagal dieną iš katalogo vardo (todėl naujas darbas rodomas pirmas), o jei ir jos nėra – sąrašo gale. Lankytojui rodomi tik metai ir tik iš `data`: kada darbas įkeltas, nepasako, kada jis baigtas.
- Darbų rūšys (vadovui ir `/admin` lange – „kategorijos“) – turinys, ne kodas: `src/data/kategorijos.yml`, skiltis „Darbų kategorijos“. Sąrašą – pavadinimus, tvarką, kas pridėta ir ištrinta – keičia vadovas; kode, testuose ir užuominose konkrečiomis kategorijomis nesiremti (išimtis – „Namas iki raktų“ darbo lauko užuominoje).
- Kategorijos `id` įrašomas į darbo failą (`rusys`) ir niekada nekeičiamas: pagal jį pervadinta kategorija lieka pažymėta. Pirmųjų `id` – žodžiai (`stogai`), pridėtų per `/admin` – `k-` ir aštuoni ženklai: jį sukuria CMS (`hidden` laukas su `{{uuid_shorter}}`), vadovas jo nemato. Raidė priekyje – kad YAML nepalaikytų skaičiumi. Darbų failuose likęs ištrintos kategorijos `id` nerodomas ir apie jį įspėjama; `/admin` jo neliečia.
- Kategorijų sąrašą skaito `rusys()` (`duomenys.ts`), taisyklės – `sudarytiRusis()` (`atranka.ts`): eilutė be pavadinimo ar be `id` praleidžiama; du vienodi pavadinimai – rodoma pirmoji, o antrąja pažymėti darbai priskiriami jai; tuščias ar sugadintas failas – nėra nei žymų, nei mygtukų, bet darbai visi. Apie kiekvieną – įspėjimas.
- Adresas su kategorija – iš pavadinimo (`/darbai/#stogai-ir-langai`), todėl pervadinus keičiasi. Veikia ir `id` (`#stogai`): tokios nuorodos buvo iki 2027-01-01. Nežinomas adresas rodo visus darbus.
- Pridedant kategorijai lauką: `config.yml` (`kategorijos` → `sarasas` → `fields`), `rusys()` schema, `Rusis` tipas ir `cms.test.ts`, kuris tikrina tikslų laukų sąrašą. Esamos eilutės naujo lauko neturės – tuščias turi reikšti „kaip iki šiol“. `id` lauko neliesti: be jo ar pakeitus vardą visi darbai liktų be kategorijų.
- Paslaugos (skyrius „Ką darome“) su darbų rūšimis nesusietos: tai du atskiri sąrašai.
- Patirtis – `patirtis_nuo` (metai). „N metų patirtis“ suskaičiuojama kuriant, o naršyklėje pataisoma `metai.ts`, todėl sausio 1 d. nieko publikuoti nereikia. Taip pat keičiasi poraštės metai.
- Antraštės meniu – tik iš `meniu()`; telefone ir planšetėje jo nėra (kaip etalone).
- Kol darbų nėra, į `/darbai/` niekas neveda, puslapis pažymėtas `noindex`, o svetainės žemėlapyje jo nėra; įkėlus pirmą darbą viskas atsiranda savaime. Žemėlapis (`astro.config.mjs`) praleidžia kiekvieną puslapį su `noindex`.
- Tuščia skiltis ar laukas nerodomi: nei skyrius, nei meniu punktas, nei eilutė. Rūšies mygtukas rodomas tik esant tos rūšies darbų; kai atsirinkti nėra ko – mygtukų nėra.
- Komanda (`src/data/komanda.yml`, skiltis „Komanda“): jungiklis `rodyti` ir sąrašas `sarasas` – `vardas`, `pareigos`, `nuotrauka`. Skyrius „Mūsų komanda“ pradžios puslapyje (`#komanda`, tarp „Apie mus“ ir kontaktų) rodomas tik tada, kai `rodyti` yra būtent `true` ir sąraše yra bent vienas žmogus su vardu. Išjungus svetainėje nelieka nei vardų, nei nuotraukų, o faile viskas lieka. Meniu punkto skyrius neturi.
- `nuotrauka` – kelias `./komandos-nuotraukos/<failas>`; skaitomas tik failo vardas, kataloge `src/data/komandos-nuotraukos/`. Dingusi ar sugadinta – įspėjimas, o žmogus rodomas taip, lyg nuotraukos neturėtų; neįkelta – įprasta būsena. Kataloge esantis, bet niekieno nerodomas failas nepublikuojamas.
- Kai nuotrauką turi bent vienas rodomas žmogus, kitiems – inicialai (`inicialai()`, `tekstas.ts`: pirmojo ir paskutinio vardo žodžio raidės); kai neturi niekas – nei rėmelių, nei inicialų. Sakinys „Darbuotojų nuotraukos skelbiamos tik jiems sutikus.“ privatumo puslapyje – tik kai rodoma bent viena nuotrauka.
- Telefonas rodomas taip, kaip surenkamas – „+370 600 00001“, kad ir kaip įvestas (`telefonas.ts`), ir dedamas tik per `Telefonas.astro`.
- Kabutės lietuviškos: „…“. Neskaidomus tarpus deda `tarpai()`, o vietovėms ir adresams – `adresas()` iš `tekstas.ts`.

## Nuotraukos

- `/admin` nuotrauką dar naršyklėje sumažina iki 1600 px, pasuka pagal telefono žymą, paverčia WebP (kokybė 80) ir pašalina metaduomenis, tarp jų ir fotografavimo vietą. Taigi repozitorijoje GPS nėra. Failai, įkelti kitu keliu (per „GitHub“), repozitorijoje lieka tokie, kokie yra, bet nepublikuojami: publikuojamos tik kopijos.
- Kopijas daro `apdorojimas.ts` (`sharp`), ne „Astro“ `getImage()`. Vardas – `<turinio atspaudas>-<plotis>.webp`; pločiai ir jų pagrindimas – `nuotraukos.ts`. Jau sumažinta `/admin` nuotrauka publikuojama neperkoduota. Pirmoji nuotrauka gauna ir JPEG kopiją nuorodos paveikslėliui.
- Kopijos tarp kūrimų laikomos podėlyje (`node_modules/.astro/nuotraukos-q80`; „Actions“ jį išsaugo `withastro/action`). Pakeitus kokybę ar apdorojimą, pakeisti podėlio katalogo vardą (`NUOTRAUKU_PODELIS`).
- Pakeitus dydžius ar kokybę, perskaičiuoti `NUOTRAUKOS_KOEFICIENTAS` ir `NUOTRAUKOS_PEDSAKAS` (`bukle.ts`): pagal juos sprendžiama, ar naujos nuotraukos tilps.
- Žmonių nuotraukos: publikuojamos tik stačios 4:5 iškarpos `<atspaudas>-portretas-<plotis>.webp`, 320 ir 640 px (`apdorotiPortreta`), įkeltas failas – niekada. Kerpama `iskarpa()` (`nuotraukos.ts`): gulsčia – per vidurį, stačia – viršuje nukerpama 30 % to, kas netelpa (`PORTRETO_VIRSUJE`). Jei veidai nukerpami, keisti tik šį skaičių: kirpimas įeina į atspaudą, todėl podėlio vardo keisti nereikia. Jos neatsidaro peržiūros lange ir jų nėra `/darbai/nuotraukos.json`.
- `/admin` žmogaus nuotrauką sumažina iki 1000 px, ne 1600: repozitorija vieša, o svetainei užtenka 640 × 800.
- Iškarpos įeina į svetainės dydį, bet ne į `kiekiai.nuotraukos` ir ne į `nuotraukos_pedsakas` (`talpa.ts` atpažįsta jas iš vardo): pagal juos sprendžiama, kiek dar tilps darbų nuotraukų.
- HEIC („iPhone“): „Safari“ jį atveria pati, o „Chrome“ lange CMS atsisiunčia iššifravimo biblioteką iš `unpkg.com`. Neatveriamo failo CMS nepriima.

## Išvaizda

- `src/styles/augdeiva.css` – dizaino etalono kopija, jos nekeisti. Papildymai – `priedai.css`, tais pačiais kintamaisiais.
- Trys pakopos: telefonas (iki 48rem), planšetė stačiai (iki 62rem), kompiuteris. Tikrinama nuo 320 px: niekas neišlenda, antraščių žodžiai nelaužomi, telefono numeris vienoje eilutėje, liečiami valdikliai, tarp jų ir nuorodos sakinyje, – ne mažesni kaip 44 px.
- Viršus: darbas, pasirinktas per `/admin`, kitaip naujausias (`virsausDarbas`). Darbų nėra – vietoj nuotraukos faktai sudėti į namo ženklą; nėra nei darbų, nei faktų – ženklo nėra, tekstas per visą plotį (`virsus--be-zenklo`).
- Pradžios skyriuje – iki 6 naujausių darbų be rodomo viršuje (`pradziosDarbai`, `KIEK`), „Visi darbai“ – tik kai netelpa. Vienintelis darbas rodomas viršuje, todėl skyriaus „Mūsų darbai“ tada nėra, o vietoj „Žiūrėti darbus“ – „Rašyti el. laišką“.
- Skyrių fonai kaitaliojasi: nesant darbų skyriaus, atspalvį gauna „Apie mus“; „Mūsų komanda“ jį gauna, kai skyrius prieš ją baltas.
- „Mūsų komanda“: telefone – eilutės su 96 × 120 px portretu kairėje, planšetėje – trys stulpeliai. Kompiuteryje iki trijų žmonių antraštė kairėje (`ribos--komanda`), nuo keturių – viršuje, o žmonės – penkiais stulpeliais (`ribos--komanda-eile`). Į siauriausią stulpelį (173 px) telpa apie 18 raidžių žodis; ilgesnis laužomas.
- Peržiūros langas verčia visų darbų nuotraukas `/darbai/` sąrašo tvarka, ratu (`eile.ts`, `perziura.ts`). Kitų darbų nuotraukos – viename faile `/darbai/nuotraukos.json`, parsiunčiamame tik atidarius langą, todėl darbo puslapis neauga kartu su darbų skaičiumi (tikrina `kurimas.test.ts`). Šio darbo nuotraukos imamos iš puslapio, todėl paspausta rodoma iškart; sąrašo nesulaukus ar nepavykus – verčiama tik jo ribose. Iš anksto siunčiama tik tolesnė nuotrauka.
- Peržiūros langas – vienas naršyklės istorijos įrašas, kad ir kiek versta; jo būsenoje – kuri nuotrauka rodoma ir nuo kurios atidaryta. „Atgal“ jį uždaro, uždarius kitaip įrašas atsukamas. Uždarius puslapis lieka ties paskutine žiūrėta šio darbo nuotrauka, o jei žiūrėta kito darbo – ten, kur buvo.
- Darbo puslapyje po nuotraukomis – „Ankstesnis darbas“ ir „Kitas darbas“ (`gretimi()`, sąrašo tvarka, ratu; kai darbų du – tik „Kitas“, kai vienas – nė vieno). Telefone tą patį daro braukimas per pirmąją nuotrauką (`gretimi.ts`): jis tik paspaudžia nuorodą.
- Braukimas – tik per `braukti()` (`braukimas.ts`). Gulsčią judesį ji nuo naršyklės paslepia (`preventDefault`): vien su `touch-action` „Chromium“ po braukimo apie pusę sekundės nepriima paspaudimų. Priartinus nebraukiama.
- Vieno darbo puslapio faktų skydas kompiuteryje limpa; netelpantis į langą – apačia (`skiltis.ts` stiliams praneša jo aukštį).
- Be „JavaScript“: rūšių mygtukų nėra, nuotraukos atsidaro kaip paprastos nuorodos. Kas be jo neveikia, žymima klase `js-only`.
- Viešuose puslapiuose – jokių išorinių užklausų, slapukų ir naršyklės saugyklos, todėl slapukų pranešimo nėra (tikrina `isvaizda.ekranai.ts`). Pridėjus ką nors iš kitur, pirmiausia spręsti dėl `/privatumas/`.
- Bendrinimo paveikslėlis (`public/bendrinimas.png`) – statinis: šūkį pakeitus per `/admin`, jame lieka senasis. Perdaryti – pataisyti tekstą `scripts/paveiksleliai.mjs` ir `npm run paveiksleliai`.
- „Astro“ praleidžia tarpus tarp eilutėmis atskirtų elementų; kur tarpas svarbus – `{' '}` arba viena eilutė.

## Testai

- `npm test` vykdomas ir „Actions“ prieš kiekvieną publikavimą: nepraėjus – nepublikuojama. Todėl testai negali priklausyti nuo to, ką galima pakeisti per `/admin` (`src/darbai`, `src/data`), nuo šios dienos ir nuo tinklo. Turinį imti iš `tests/bandomasis-turinys.mjs`.
- Jei po kodo pakeitimo testai nepraėjo, stovi ir užsakovo publikavimas – taisyti iškart.
- „Actions“ aplinka skiriasi nuo kompiuterio (`GITHUB_ACTIONS`, `CI`, „Linux“). Prieš siunčiant pakeistus testus paleisti ir `GITHUB_ACTIONS=true CI=true npm test`.
- Ekranų testai „Actions“ nevykdomi – juos paleisti vietoje. Turinio variantai aprašyti `bandomasis-turinys.mjs`; juos rodo `node tests/serveris.mjs`: `/` – septyni darbai (tarp jų ir netvarkingų), `/be-darbu/`, `/vienas/`, `/trys/`, `/vienos-rusies/`, `/ilgas/`, `/dvylika/` (paslaugų), `/be-kontaktu/`, `/vienas-faktas/`, `/ilgi-faktai/`, `/be-faktu/`, `/sesiolika/` (tiek kategorijų, kiekviena su darbu), `/netvarkingos-kategorijos/` (pasikartojimai, eilutės be pavadinimo ar `id`, ištrinta kategorija), `/be-kategoriju/` (ištrintos visos), `/po-viena/` (aštuoni darbai po vieną nuotrauką), `/du/` (su viena ir su trimis), `/viena-foto/` (vienintelis darbas su vienintele); skyrius „Mūsų komanda“ – `/komanda/` (penki su nuotraukomis), `/komanda-vienas/`, `/komanda-du/`, `/komanda-septyni/` (be darbų), `/komanda-dalis/` (dalis – su inicialais), `/komanda-be-nuotrauku/`, `/komanda-vienas-be/` (vienas be nuotraukos, nėra nei darbų, nei „Apie mus“), `/komanda-ilgi/` ir `/komanda-ilgi-trys/` (ilgi vardai), `/komanda-proporcijos/` (gulsčia, stačia, kvadratinė, maža, pasukta; be „Apie mus“), o visuose kituose jo nėra; kiekvieno – pradžia, `darbai/`, `privatumas/` ir naujausias darbas `darbas/`. Kur vaikštoma iš darbo į darbą (`SAVARANKISKI`, `serveris.mjs`), yra visi varianto darbai, o nuorodos lieka jame; kitų variantų nuorodos veda į `/`. Labai ilgas kategorijos pavadinimas – variante `/ilgas/`. Variantai `simtas` (100 darbų), `sugadintos-kategorijos`, `komanda-isjungta`, `komanda-tuscia` ir `komanda-netvarkinga` – tik kūrimo testui. Visi variantai sukuriami paeiliui, todėl serveris pradeda veikti po dviejų trijų minučių. `/tikras/` – dabartinis turinys iš `src/`: tikrinama tik išvaizda, todėl jį pakeitus per `/admin` testai lieka tie patys. Paleidus jį prievadu 4398 ir nurodžius `AD_SERVERIS=1`, kelis „Playwright“ paleidimus galima vykdyti kartu.
- Kontrastas (tekstas 4,5:1, valdiklių ribos ir fokusas 3:1), antraščių lygiai ir išlindimas už ekrano matuojami visuose puslapiuose ir peržiūros lange (`isvaizda.ekranai.ts`). Braukimas (`saveika.ekranai.ts`) „Chromium“ bandomas tikru lietimu, „WebKit“ – siunčiamais lietimo įvykiais: tikro ten imituoti negalima.
- Bandomasis kūrimas valdomas kintamaisiais `AD_TURINYS` (turinio katalogas), `AD_BANDYMAS` (vardas; rezultatas – `.bandymai/<vardas>`, savas nuotraukų podėlis), `AD_DATA` (kūrimo diena) ir `AD_ADRESAS` (svetainės adresas; numatytasis – tikrasis).
- Testuose – tik piešiniai ir išgalvoti duomenys, ne tikros nuotraukos ar žmonės.

## Talpa ir būklė

- `dist/` gali užimti ne daugiau kaip `TALPOS_RIBA` (980 MB; „GitHub Pages“ leidžia 1 GB). Visos ribos, būsenos ir jų tekstai – `src/lib/bukle.ts`.
- Kūrimo gale `astro.config.mjs` integracija `svetainesTalpa` suskaičiuoja `dist/` ir įrašo `admin/busena.json`. Failas viešas – asmens duomenų į jį nedėti. Ši integracija turi likti paskutinė.
- `scripts/talpa.mjs` („Ar svetainė telpa“) viršijus ribą darbą baigia klaida ir nepublikuojama; lankytojams lieka ankstesnė versija. Išbandyti: `AD_TALPOS_RIBA=1000000 node scripts/talpa.mjs` po `npm run build`. Ištrynus darbą per `/admin`, ištrinamos ir jo nuotraukos, o svetainė publikuojama pati.
- `/admin/bukle/` ir rodiklis publikavimo būseną sužino iš viešos „GitHub“ API be rakto (60 užklausų per valandą iš vieno adreso), todėl užklausų nedauginti: kai viskas gerai, jų dvi.
- Darbų ir žingsnių vardai („Kūrimas“, „Ar svetainė telpa“) ir antraštė `VIRSYTA_ANTRASTE` skaitomi per API (`github.ts`) – keičiant pataisyti ir ten. `LAIKO_RIBA` turi sutapti su `deploy.yml` darbo „Kūrimas“ `timeout-minutes` (tikrina testas).

## Administravimas

- „Sveltia CMS“ laikoma `public/admin/sveltia-cms-<versija>/`, kad langas veiktų ir sutrikus `unpkg.com`. Konsolėje ji primena apie naujesnę versiją – tai ne klaida. Atnaujinti:
  1. perskaityti versijų pakeitimus, atsisiųsti paketą: `npm pack @sveltia/cms@<versija>` (laikiname kataloge) ir sutikrinti jo sumą su `npm view @sveltia/cms@<versija> dist.integrity`;
  2. sukurti naują katalogą: `dist/sveltia-cms.js`, visas `dist/chunks/` (be `.map`) ir `LICENSE.txt`; senąjį ištrinti;
  3. `index.html` pakeisti versiją adrese ir `integrity` (`openssl dgst -sha384 -binary sveltia-cms.js | openssl base64 -A`);
  4. jei CMS prašo kitos „Immutable“ ar „Transliterate“ versijos (pasako `npm test`), pakeisti ir ją: katalogą šalia CMS ir `importmap`;
  5. `npm test`, `npm run test:ekranai`, tada išbandyti `/admin` prisijungus.
- `.gitattributes` CMS failams draudžia keisti eilučių pabaigas – kitaip nesutaptų kontrolinė suma ir langas neatsidarytų.
- Iš svetimų serverių CMS vis dar siunčiasi šriftus, ženklų šriftą ir HEIC biblioteką, o `unpkg.com` klausia, ar yra naujesnė versija. Viso to nepasiekiant langas veikia, tik vietoj ženklų matomi jų vardai, o „Chrome“ nepriima HEIC.
- `src/scripts/rodiklis.ts` – talpos juostelė po CMS; `ikelimai.ts` – neleidžia išsaugoti darbo, kurio nuotraukos netilptų. Neatpažinus lango ar negavus duomenų – nerodoma ir netrukdoma.
- `skip_ci` nenurodyta tyčia: kiekvienas išsaugojimas publikuojamas, o mygtukas yra vienas – „Save“. Nurodžius bet kurią reikšmę, atsirastų „Publish Changes“ ir „Save without Publishing“.
- Numatytųjų reikšmių (`default`) laukams nedėti: CMS jas pritaiko ir atidarytam senam įrašui, kuriame lauko nėra, ir išsaugojus ką kita jos patenka į failą. Dėl to `data` jos neturi, o sukūrimo dieną į katalogo vardą įrašo `slug` šablonas (tikrina `cms.test.ts` ir `administravimas.ekranai.ts`). Išimtis – kategorijos `id`: naujas jis atsiranda būtent taip.
- `/admin` darbų sąrašas rikiuojamas pagal sukūrimo dieną (`sortable_fields` šablonas iš katalogo vardo): pagal `data` darbai be jos būtų gale. Etiketę šablonui 5.26.1 versijoje galima duoti tik sąrašo pavidalu (`- { field, label, default_sort }`).
- Darbo kategorijos – ryšio laukas (`relation`) su vieno failo skiltimi: `collection: _singletons`, `file`, o sąrašo laukai – su žvaigždute (`sarasas.*.id`). Rodoma sąrašo tvarka; ką tik išsaugota kategorija pasirenkama iškart. `dropdown_threshold` didelis, kad būtų varnelės, o ne išskleidžiamas sąrašas.
- Komandos nuotraukos laukas turi savo `media_folder`, `public_folder` ir `media_libraries`: failai patenka į `src/data/komandos-nuotraukos/`, pasirinkimo lange (`folders: [field]`) matomi tik jie, o darbo formoje jų nėra. Lauko `transformations` pakeičia bendrąsias visas; `max_file_size` ir `slugify_filename` lieka bendri. Pašalinus nuotrauką ar žmogų, failas lieka repozitorijoje (ir jos istorijoje), bet nepublikuojamas; ištrinamas per „Assets“ → „All Assets“.
- Jungiklis (`boolean`) numatytosios reikšmės neturi: `false` įrašytas pačiame faile. CMS išsaugo ir `false`, o ištrynus visus žmones `sarasas` iš failo dingsta.
- Išsaugojus vieno failo skiltį telefone, CMS grįžta į skilčių sąrašą, kompiuteryje – lieka formoje.
- Sąrašo eilutes telefone CMS leidžia perkelti rodyklėmis „Move Up“ ir „Move Down“, tempti – tik pele. „Duplicate“ kopijai sukuria naują `id`.
- Išjungta tai, ko užsakovui nereikia: peržiūra, antra skiltis, „AI Assistant“, svetimų nuotraukų bibliotekos, adreso (`slug`) keitimas. „Save as Template…“ konfigūracija nepaslepiama.
- `description` CMS rodo tik kolekcijai („Darbai“). Vieno failo skiltims (`singletons`) jo nėra – paaiškinimai rašomi laukų užuominose (`hint`). Apie nesuprastus nustatymus CMS praneša naršyklės konsolėje; tai tikrina `administravimas.ekranai.ts`.
- Pakeitus lauko pavidalą, jau atidarytas langas dirba su sena konfigūracija, kol neperkraunamas. Todėl skaitymas turi suprasti abu pavidalus.
- Darbų įrašų žinutės – savos; vieno failo skiltims – bendros (`backend.commit_messages`), nes ten `{{collection}}` virsta žodžiu „Failai“.
- Išbandyti be prisijungimo: `npm run dev` → `/admin/index.html` → „Work with Local Repository“ (Chrome arba Edge); po bandymo pakeitimus atšaukti. Testuose tą patį daro `atidarytiVietineSaugykla()` (`tests/cms.ts`): katalogas – naršyklės failų sistemoje, atšaukti nieko nereikia.

## Publikavimas

- `deploy.yml` – `push` į `main` ir rankinis paleidimas: testai → kūrimas → ar telpa → publikavimas. Planinių darbų nėra: kas priklauso nuo dienos (patirtis, poraštės metai), pasitaiso naršyklėje.
- `queue: max` reikalingas: be jo laukiantis darbas atšaukiamas atsiradus naujesniam, ir būklės puslapis rodytų nepavykusį išsaugojimą.
- Siunčiama tik į `main`, niekada `--force`, prieš tai – `git pull --rebase`, nes turinį gali būti pakeitęs užsakovas.

## Svetainės adresas ir domenas

- Adresas – `https://augdeiva.lt` (be `www`, be brūkšnio gale). Jį nustato `SVETAINE` faile `src/lib/adresas.ts`; iš ten – kanoniniai ir bendrinimo adresai, struktūriniai duomenys, svetainės žemėlapis, `robots.txt`, būklės puslapio domeno eilutė ir „Actions“ pranešimų nuorodos. Ranka jis pakartotas tik ten, kur kodo nėra: `public/admin/config.yml` (`site_url`, `display_url` ir `domenas_iki` užuomina; ar sutampa, tikrina `tests/cms.test.ts`) ir `README.md`. Testuose tikrasis adresas įrašytas tyčia.
- `www.augdeiva.lt` ir `augdeiva.github.io` į jį nukreipia „GitHub“. Savas domenas įrašytas „GitHub“ → Settings → Pages; failo `CNAME` nereikia, nes publikuojama per „Actions“. Domenas registruotas „Getspace“, ten pat ir DNS.
- Repozitorijos vardas `augdeiva/augdeiva.github.io` – ne svetainės adresas, jis nesikeičia (`src/lib/github.ts`, `config.yml` `repo`).
- **Pratęsus domeną** – tik nauja data: `/admin` → „Svetainės nustatymai“ → „Domenas apmokėtas iki“ (`domenas_iki` faile `src/data/nustatymai.yml`). Sąskaita už pratęsimą ateina kiekvieną rugpjūtį ir apmokama ranka; įrašoma ne registro galiojimo pabaiga, o kitas mokėjimo terminas. Būklės puslapis ima raginti likus mažiau nei 30 dienų, likus mažiau nei 7 – rodo klaidą (`bukle.ts`): anksčiau sąskaitos dar nėra ir apmokėti nėra ko.
- **Paieškai svetainė atidaryta.** `noindex` visada turi tik 404 ir `/admin/` puslapiai, o `/darbai/` – kol darbų nėra; jų nėra ir žemėlapyje.
- **Laikino adreso režimas** paliktas bandymams: adresui baigiantis `github.io`, `INDEKSUOJAMA` išsijungia – visi puslapiai su `noindex`, be kanoninio adreso, žemėlapio nėra, `robots.txt` draudžia viską, domeno eilutės nėra. Taip svetainė neatsirastų paieškoje dviem adresais, jei ją tektų rodyti be domeno. Pasižiūrėti – `AD_ADRESAS=https://augdeiva.github.io npm run build`; abu režimus tikrina `tests/kurimas.test.ts`.
- Pakeitus domeną: `SVETAINE`, `config.yml`, `README.md`, tikrasis adresas testuose, „Pages“ nustatymai ir DNS. `/admin` raktas naršyklėje saugomas kiekvienam adresui atskirai – naujuoju reikia prisijungti iš naujo.
