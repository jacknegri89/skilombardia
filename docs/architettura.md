# Architettura

Le pagine sono statiche. Dal server passano solo i dati che cambiano durante il giorno (`/api/meteo`, `/api/aperture`), le notifiche (`/api/avvisi`) e le risposte agli inviti (`/api/uscita`).

## Cartelle

```
src/app/                 pagine e API
src/data/                comprensori, testi, prezzi, foto, tempi di guida
src/experience/map/      mappa 3D della regione
src/experience/model/    montagna 3D delle schede
src/experience/shared/   veicoli e lettura dei rilievi
src/components/          cornice del sito, impaginati delle schede, strumenti
src/lib/                 calcoli puri, condivisi da pagine e server
src/server/              meteo, aperture (openings/), notifiche (avvisi/), inviti (uscite/)
src/store/               stato del browser (Zustand)
public/                  rilievi, foto, piste, icone, copia offline (sw.js)
scripts/                 generatori dei dati e controllo dei formati
tests/                   coerenza dei dati, calcoli, server
```

## Decisioni

- **Terreno.** Il rilievo è diviso in 16 x 16 riquadri; da vicino si caricano solo gli 82 di montagna. La luce è già stampata nelle foto.
- **Three.js a versione fissa.** `postprocessing` accetta solo certe versioni di `three`: le due librerie si aggiornano insieme, guardando la mappa prima di unire.
- **Punti di svolta in `rem`.** Con il testo ingrandito un tablet passa all'impaginato da telefono. Il passaggio fra telefono e computer è a 47.5rem.
- **Spazio fra le lettere.** Dipende dalla larghezza del carattere (`--lettere-*` in `globals.css`).
- **Dato mancante = «n.d.».** Mai una stima al posto di un prezzo o di un'apertura.
- **Scritture nell'archivio.** Ogni file si riscrive solo se nessun altro l'ha cambiato nel frattempo, altrimenti si rilegge e si riprova (`src/server/store.ts`).

## Copia offline

In produzione `public/sw.js` salva le pagine aperte, le schede dei preferiti e l'ultimo meteo letto. Ogni build ha la sua copia. Con `npm run dev` il service worker non si registra.

## Controllo dei formati

Si lancia dopo `npm run build`. Usa il sito già acceso sulla 9000, oppure lo avvia e poi lo spegne. La prima volta servono i browser di prova:

```bash
npx playwright-core install chromium firefox webkit
```

```bash
npm run check:layout                                  # Chrome, motore di Safari, Firefox, testo al 130% e al 200%
npm run check:layout -- --testo 200 --solo mappa      # una parte sola
npm run check:layout -- --motore webkit --pagina /dove-scio
npm run check:layout -- --parte 1/3                   # un terzo, per lavorare in parallelo
```

Finisce con errore se trova difetti. Il motore di Safari su computer non sostituisce la prova su un iPhone.

## Aggiornamenti

Ogni lunedì Dependabot propone le nuove versioni delle librerie, ogni mese quelle delle azioni di GitHub (`.github/dependabot.yml`). Le correzioni di sicurezza arrivano appena disponibili. Su ogni pull request GitHub esegue tipi, lint, test e build; nessuna si unisce da sola.

I controlli automatici non guardano la grafica: per i gruppi `mappa-3d`, `react` e `caratteri` apri l'anteprima di Vercel ed esegui `npm run check:layout`.

## Pubblicazione

Vercel pubblica da solo: ogni push su `main` va in produzione, ogni pull request riceve un'anteprima. Su `main` scrive anche il lavoro che aggiorna i [dati](dati.md#cosa-aggiorna-github). Regione (Francoforte) e lavori a orario sono in `vercel.json`. `.vercelignore` lascia fuori script, test e documenti.

L'indirizzo pubblico arriva da Vercel; per un dominio proprio si imposta `NEXT_PUBLIC_SITE_URL`.
