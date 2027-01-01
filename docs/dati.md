# Dati

## Cosa si aggiorna da solo

| Dato | Fonte | Frequenza |
| --- | --- | --- |
| Meteo e neve | [Open-Meteo](https://open-meteo.com/) | A ogni visita, con una breve copia in memoria |
| Pericolo valanghe | [EAWS e avalanche.report](https://avalanche.report/) | Come il meteo |
| Impianti e piste aperti | Pagine di 16 gestori | Ogni venti minuti circa |
| Webcam | Server dei gestori, senza copia né proxy | Dal vivo |

Ogni gestore ha un lettore in `src/server/openings/parse.ts` e un indirizzo in `sources.ts`. Se un sito cambia, quel comprensorio torna al solo collegamento. La pagina `/stato` elenca chi non si legge più e il motivo; `/api/aperture/stato` risponde 503 se c'è qualcosa da sistemare. Chi rifiuta la lettura automatica resta con il collegamento.

## Cosa aggiorna GitHub

Il lavoro [`dati.yml`](../.github/workflows/dati.yml) rilegge le fonti, prova il sito e salva su `main` solo se qualcosa è cambiato. Da lì Vercel pubblica. Si può avviare a mano da Actions, anche completo.

| Dato | Fonte | Quando |
| --- | --- | --- |
| Prezzi di 22 comprensori | Listini dei gestori, pagine e PDF | Ogni giorno |
| Date di apertura | [panoramamontagna.com](https://panoramamontagna.com/sci/regioni/lombardia) | Ogni giorno |
| Collegamenti non più validi | Siti dei gestori | Ogni lunedì |
| Piste e impianti sulla mappa, case e piloni in 3D, tempi di guida | OpenStreetMap, OSRM | Il 2 del mese |
| Foto recenti dal satellite | Copernicus Sentinel-2 | Il 2 del mese, da dicembre ad aprile |

Per ogni prezzo `scripts/lib/price-recipes.mjs` dice dove si trova nella pagina. Un listino entra tutto o niente: se manca un prezzo, se un importo salta troppo o non torna con gli altri, resta quello di prima. In quel caso il lavoro apre una segnalazione con etichetta `dati`, la aggiorna e la chiude quando tutto si legge di nuovo.

Con la stagione nuova cambiano da soli anche il titolo «Inverno…» e le etichette, che perdono le date vecchie.

`npm run data:update -- --dry` mostra che cosa cambierebbe senza scrivere nulla. I listini in PDF si leggono con `pdfjs-dist`, uguale su ogni sistema.

## Cosa resta a mano

- **Prezzi di Piazzatorre, Montecampione e Schilpario**: immagini o testi che un programma non legge in modo sicuro. Se cambiano arriva la segnalazione: si correggono `src/data/skipass.json` (anche `checked`) e il segnale in `scripts/lib/watched.json`.
- **Prezzi della Valmalenco**: il sito rifiuta la lettura automatica.
- **Nove comprensori** non pubblicano un listino.
- **Quote, chilometri, numero di impianti e impianti fermi**: `src/data/resorts.ts`. Cambiano di rado.

Dopo aver aggiunto un comprensorio o spostato una coordinata: `npm run data:terrain`, poi `npm run data:satellite`.

## Generatori

| Comando | Cosa rigenera |
| --- | --- |
| `npm run data:update` | Prezzi e date di apertura in `src/data` |
| `npm run data:terrain` | Rilievi in `public/terrain` |
| `npm run data:satellite` | Foto Sentinel-2 in `public/sat` |
| `npm run data:forests` | Maschere dei boschi in `public/sat/*-bosco.webp`, da rifare se cambia il riquadro di un comprensorio |
| `npm run data:satellite:recent` | Solo le foto recenti ormai superate |
| `npm run data:map` | Foto di base della mappa e riquadri ravvicinati mancanti in `public/mappa` |
| `npm run data:slopes` | Piste e impianti in `public/mappa/piste.json` |
| `npm run data:villages` | Case, piloni e funi in `public/sat/*-paese.json`; con `-- --mancanti` solo i file assenti. Una richiesta alla volta, con pause: Overpass è un servizio condiviso |
| `npm run data:photos` | Foto da Wikimedia Commons |
| `npm run data:drive` | Tempi di guida in `src/data/drive-times.json` |
| `npm run data:brand` | Icone e favicon da `src/data/brand.json` |
| `npm run data:share` | Anteprime dei link in `public/share` (serve Chrome o Edge) |

## Licenze

La licenza MIT copre il codice, non questi materiali.

| Materiale | Autore e licenza |
| --- | --- |
| Foto in `public/photos` e anteprime in `public/share` | Autori di Wikimedia Commons, ognuna con la sua licenza (in gran parte CC BY e CC BY-SA): autore, licenza e pagina originale sono in `src/data/photos.json` |
| Foto dal satellite in `public/sat`, `public/mappa` e `public/intro` | Contengono dati Copernicus Sentinel modificati (2026) |
| Piste, impianti, edifici (`public/sat/*-paese.json`) e tempi di guida | © collaboratori di [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL |
| Boschi in `public/sat/*-bosco.webp` | [ESA WorldCover 2021](https://registry.opendata.aws/esa-worldcover-vito/), CC BY 4.0. © ESA WorldCover project, contiene dati Copernicus Sentinel modificati (2021) elaborati dal consorzio ESA WorldCover |
| Rilievi | [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen); EU-DEM, prodotto con dati Copernicus finanziati dall'Unione europea; SRTM e GMTED2010, U.S. Geological Survey |
| Confini | [openpolis geojson-italy](https://github.com/openpolis/geojson-italy) (ISTAT) |
| Meteo | [Open-Meteo](https://open-meteo.com/), CC BY 4.0 |
| Caratteri Anybody, Hanken Grotesk e Molle | SIL Open Font License 1.1, testi in `public/fonts` |
| Chilometri, quote e date | [skiresort.it](https://www.skiresort.it), [panoramamontagna.com](https://panoramamontagna.com/sci/regioni/lombardia) e siti dei gestori |

Nomi dei comprensori, immagini delle webcam e listini appartengono ai rispettivi gestori.
