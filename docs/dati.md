# Dati

## Cosa si aggiorna da solo

| Dato | Fonte | Frequenza |
| --- | --- | --- |
| Meteo e neve | [Open-Meteo](https://open-meteo.com/) | A ogni visita, con una breve copia in memoria |
| Pericolo valanghe | [EAWS e avalanche.report](https://avalanche.report/) | Come il meteo |
| Impianti e piste aperti | Pagine di 16 gestori | Ogni venti minuti circa |
| Webcam | Server dei gestori, senza copia né proxy | Dal vivo |

Ogni gestore ha un lettore in `src/server/openings/parse.ts` e un indirizzo in `sources.ts`. Se un sito cambia, quel comprensorio torna al solo collegamento. La pagina `/stato` elenca chi non si legge più e il motivo; `/api/aperture/stato` risponde 503 se c'è qualcosa da sistemare. Chi rifiuta la lettura automatica resta con il collegamento.

## Cosa va rivisto a ogni stagione

- **Quote, piste, impianti e date**: `src/data/resorts.ts`.
- **Prezzi, casse e webcam**: `src/data/skipass.json`, riletti dai listini. Poi si aggiorna `SKIPASS_CHECKED` in `src/data/skipass.ts`.

Dopo aver aggiunto un comprensorio o spostato una coordinata: `npm run data:terrain`, poi `npm run data:satellite`.

## Generatori

| Comando | Cosa rigenera |
| --- | --- |
| `npm run data:terrain` | Rilievi in `public/terrain` |
| `npm run data:satellite` | Foto Sentinel-2 in `public/sat` |
| `npm run data:map` | Foto di base della mappa e riquadri ravvicinati mancanti in `public/mappa` |
| `npm run data:slopes` | Piste e impianti in `public/mappa/piste.json` |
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
| Piste, impianti e tempi di guida | © collaboratori di [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL |
| Rilievi | [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen) |
| Confini | [openpolis geojson-italy](https://github.com/openpolis/geojson-italy) (ISTAT) |
| Meteo | [Open-Meteo](https://open-meteo.com/), CC BY 4.0 |
| Carattere Anybody | SIL Open Font License 1.1, in `public/fonts/anybody-LICENSE.txt` |
| Chilometri, quote e date | [skiresort.it](https://www.skiresort.it), [panoramamontagna.com](https://www.panoramamontagna.com/sci/regioni/lombardia) e siti dei gestori |

Nomi dei comprensori, immagini delle webcam e listini appartengono ai rispettivi gestori.
