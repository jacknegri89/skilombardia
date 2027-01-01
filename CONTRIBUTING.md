# Contribuire

Correzioni e idee sono benvenute, soprattutto sui dati: prezzi, aperture e webcam cambiano ogni stagione.

## Correggere un dato

Apri una segnalazione con il modello **Dato sbagliato** e indica la pagina del gestore che lo conferma. Senza una fonte il dato non si può cambiare.

## Modificare il codice

1. Per un cambiamento grande apri prima una segnalazione, così se ne parla.
2. Crea un ramo da `main`.
3. Prima della pull request esegui `npm run check` e `npm run build`. Se tocchi l'aspetto, anche `npm run check:layout`. GitHub ripete i primi due su ogni pull request.
4. Descrivi cosa cambia e perché; per l'aspetto allega una schermata da telefono e una da computer.

## Convenzioni

- Testi del sito, commenti e test in italiano; nomi nel codice in inglese.
- Niente operatori ternari: c'è una regola di lint.
- I commenti spiegano una decisione, non ripetono il codice.
- Ogni correzione di un errore porta con sé un test, quando si può.
- Un dato che manca resta «n.d.»: niente stime.
- Tastiera, lettori di schermo e movimento ridotto devono continuare a funzionare.
