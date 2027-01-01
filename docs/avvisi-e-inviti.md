# Avvisi e inviti

Sono le uniche funzioni che conservano qualcosa fuori dal browser, in un archivio privato di Vercel Blob.

## Avvisi

Si accendono in `/preferiti`, dove si sceglie anche la soglia di neve (5, 10 o 20 cm) e se sapere quando un comprensorio riapre. Il browser si iscrive con `/api/avvisi`: un indirizzo nuovo entra solo se riceve davvero la notifica di prova.

| Lavoro | Orario italiano | Cosa fa |
| --- | --- | --- |
| `/api/avvisi/controllo` | 7:00 e 18:00 | Avvisa chi segue un comprensorio con neve in arrivo, o appena caduta, oltre la sua soglia. La stessa nevicata si annuncia una volta |
| `/api/ogni-giorno` | 10:30 | Avvisa chi segue un comprensorio che riapre e cancella le uscite passate |

Vercel può far partire un lavoro con qualche minuto di ritardo.

Una riapertura si annuncia dopo almeno otto giorni di chiusura, così chi lavora solo nel fine settimana non manda un avviso ogni sabato. Vale solo per i gestori di cui si leggono le aperture (`src/server/openings/sources.ts`). Una lettura mancata non conta come chiusura.

## Inviti

Il posto è nell'indirizzo della pagina. Giorno, ora e ritrovo stanno dopo il `#`, che il browser non manda al server. Nel link c'è anche un codice casuale che riunisce le risposte «Ci sono».

Cambiando posto o giorno l'invito riparte da zero; cambiando solo ora o ritrovo le risposte restano. Ogni gruppo tiene fino a 40 nomi.

## Dati conservati

| Dato | Dove | Fino a quando |
| --- | --- | --- |
| Indirizzo di notifica del browser, preferiti, scelte degli avvisi | `avvisi/iscrizioni.json` | Si spengono gli avvisi o si revoca il permesso |
| Giorno dell'uscita e nomi di chi risponde | `uscite/<giorno>/<impronta del codice>.json` | Il giorno dopo l'uscita |

Chi ha il link di un invito vede i nomi. Ognuno può togliere solo il proprio, dal dispositivo da cui ha risposto. Preferiti e spille restano nel browser.

La pagina `/privacy` descrive questi dati ai visitatori: se cambia qualcosa qui, va cambiata anche quella.

## Variabili

Servono solo in produzione. Senza, il resto del sito funziona.

| Variabile | A cosa serve |
| --- | --- |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Firmano le notifiche. Cambiarle annulla tutte le iscrizioni |
| `CRON_SECRET` | Riconosce le chiamate a orario di Vercel |
| `BLOB_READ_WRITE_TOKEN` | Creata dall'archivio Blob collegato al progetto |

Le chiavi VAPID si generano con `npx web-push generate-vapid-keys`.

## Limiti del piano gratuito

Vercel Blob concede 10.000 letture e 2.000 scritture al mese: superarle ferma l'archivio per 30 giorni. Per questo `/api/uscita` si ferma a 250 letture e 50 scritture al giorno. Il conteggio vive nella memoria del server e riparte a ogni pubblicazione: è un freno, non una garanzia.

## Prova a mano

```bash
npx vercel schedules invoke avvisi-neve
npx vercel schedules invoke ogni-giorno
```
