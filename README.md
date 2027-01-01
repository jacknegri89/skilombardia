<div align="center">

<img src="public/icons/icon-192.png" alt="" width="88" height="88">

# SkiLombardia

**I 35 comprensori sciistici della Lombardia su una mappa 3D, con neve, meteo, webcam, impianti aperti e prezzi degli skipass.**

[**Apri il sito**](https://skilombardia.vercel.app) · [Funzioni](#funzioni) · [Avvio rapido](#avvio-rapido) · [Documentazione](#documentazione) · [Segnala un errore](https://github.com/jacknegri89/skilombardia/issues/new/choose)

[![Sito](https://img.shields.io/website?url=https%3A%2F%2Fskilombardia.vercel.app&label=sito&up_message=online&down_message=offline)](https://skilombardia.vercel.app)
[![Controlli](https://github.com/jacknegri89/skilombardia/actions/workflows/controlli.yml/badge.svg?branch=main)](https://github.com/jacknegri89/skilombardia/actions/workflows/controlli.yml)
[![Licenza MIT](https://img.shields.io/badge/licenza-MIT-e8402a)](LICENSE)
![Next.js 16](https://img.shields.io/badge/Next.js-16-12262d)
![React 19](https://img.shields.io/badge/React-19-12262d)
![TypeScript 7](https://img.shields.io/badge/TypeScript-7-12262d)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-12262d)

<img src="docs/mappa.webp" alt="Mappa 3D della Lombardia innevata, con il meteo in cima a ogni comprensorio e un gatto delle nevi sul percorso" width="100%">

</div>

> *SkiLombardia is an interactive 3D guide to the 35 ski areas of Lombardy, Italy: real terrain and satellite imagery, live snow and weather, lift status, webcams and ski pass prices. The site and its documentation are in Italian.*

Progetto indipendente, non collegato ai gestori degli impianti. Struttura e movimenti prendono spunto da [Route 66 di Expedia](https://www.expedia.com/route66/); codice, grafica, testi e modelli sono originali.

## Funzioni

| Funzione | Cosa fa |
| --- | --- |
| **Mappa 3D** | Rilievo reale e foto Sentinel-2, meteo animato con 48 ore di previsione, piste, impianti, boschi e paesi in 3D da vicino, giro guidato delle 12 tappe |
| **Schede** | Una montagna 3D per ogni comprensorio, con case e impianti che di notte si illuminano, neve, valanghe, webcam, prezzi e collegamento alla cassa del gestore |
| **Aperture di oggi** | Impianti e piste aperti, letti dalle pagine di 16 gestori |
| **[Quando vado?](https://skilombardia.vercel.app/quando)** | Il giorno migliore della settimana, con un voto da 0 a 100 |
| **[Dove scio?](https://skilombardia.vercel.app/dove-scio)** | Il comprensorio più adatto per livello, budget e distanza da casa |
| **[Webcam](https://skilombardia.vercel.app/webcam)** | Le webcam dei gestori in una pagina sola |
| **[Conviene lo stagionale?](https://skilombardia.vercel.app/stagionale)** | Da quale giornata l'abbonamento si ripaga |
| **[Organizza un'uscita](https://skilombardia.vercel.app/uscita)** | Un link con posto, giorno e ritrovo, a cui gli amici rispondono «Ci sono» senza registrarsi |
| **Avvisi** | Notifiche quando su un preferito nevica oltre la soglia scelta (5, 10 o 20 cm) o quando riapre |
| **Offline** | Si installa come un'app e conserva pagine aperte e preferiti |

<p align="center">
  <img src="docs/scheda.webp" alt="Volo sopra Livigno nella sua scheda: case, boschi, piloni e funi degli impianti in 3D" width="49%">
  <img src="docs/notte.webp" alt="Lo stesso volo di notte, con le luci del paese accese" width="49%">
</p>
<p align="center">
  <img src="docs/comprensorio.webp" alt="Livigno aperto sulla mappa 3D, con piste, impianti e case e il pannello con neve, aperture e prezzi" width="49%">
  <img src="docs/quando.webp" alt="Pagina Quando vado con il giorno migliore della settimana" width="49%">
</p>
<p align="center">
  <img src="docs/mappa-telefono.webp" alt="La mappa 3D sul telefono" width="24%">
  <img src="docs/scheda-telefono.webp" alt="La scheda di Livigno sul telefono, con il paese in 3D" width="24%">
  <img src="docs/invito-telefono.webp" alt="Un invito a sciare sul telefono" width="24%">
</p>

## Avvio rapido

Serve [Node.js](https://nodejs.org) 22.12 o successivo, in una versione pari.

```bash
git clone https://github.com/jacknegri89/skilombardia.git
cd skilombardia
npm install
npm run dev
```

Il sito risponde su <http://localhost:9000>. Non servono chiavi: solo le notifiche e le risposte agli inviti hanno bisogno delle [variabili del server](docs/avvisi-e-inviti.md#variabili).

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Sviluppo sulla porta 9000 |
| `npm run build` e `npm start` | Versione di produzione, sempre sulla 9000 |
| `npm run check` | Tipi, lint e test |
| `npm run check:layout` | Apre pagine e mappa in decine di formati e segnala testi tagliati, sovrapposti o fuori schermo |

I comandi `data:*`, che rigenerano rilievi, foto e percorsi, sono descritti in [Dati](docs/dati.md).

## Tecnologie

- **[Next.js 16](https://nextjs.org)** e **React 19**: pagine statiche, poche API per i dati dal vivo
- **[Three.js](https://threejs.org)** con React Three Fiber: mappa e montagne
- **[GSAP](https://gsap.com)** e Lenis: movimento, ridotto per chi lo chiede al sistema
- **TypeScript**, CSS Modules, Zustand
- **Vitest**, Oxlint e Playwright: test, regole del codice e controllo dei formati
- **[Vercel](https://vercel.com)**: pubblicazione, lavori a orario e archivio privato

## Documentazione

| Documento | Contenuto |
| --- | --- |
| [Architettura](docs/architettura.md) | Cartelle, decisioni tecniche, copia offline, pubblicazione |
| [Dati](docs/dati.md) | Da dove arriva ogni informazione e come si aggiorna da sola |
| [Avvisi e inviti](docs/avvisi-e-inviti.md) | Notifiche, risposte «Ci sono», variabili e dati conservati |
| [Contribuire](CONTRIBUTING.md) | Come proporre una modifica o correggere un dato |
| [Sicurezza](SECURITY.md) | Come segnalare una vulnerabilità |

## Limiti

- I centimetri di neve sono una stima del modello meteo, non una misura del gestore.
- Le discese 3D sono ricavate dal rilievo e non sono piste reali: non usarle per orientarti in montagna.
- Prezzi e date di apertura si rileggono ogni giorno, tranne quattro listini che vanno controllati a mano: fanno fede i siti dei gestori.
- Prima di uscire dalle piste leggi il [bollettino valanghe](https://avalanche.report/) completo.

## Licenza

Il codice è distribuito con licenza [MIT](LICENSE). Dati, fotografie e caratteri restano soggetti alle licenze dei rispettivi autori: l'elenco è in [Dati](docs/dati.md#licenze) e nella pagina [Fonti e crediti](https://skilombardia.vercel.app/crediti).
