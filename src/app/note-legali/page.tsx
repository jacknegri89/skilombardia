import type { Metadata } from "next";
import { Footer } from "@/components/shell/Footer";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import styles from "@/components/ui/Document.module.css";
import { CONTACT_EMAIL, LEGAL_UPDATED, PUBLISHER, REPOSITORY } from "@/lib/contact";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Note legali",
  description: "Condizioni d'uso di SkiLombardia: chi lo pubblica, quanto valgono i dati, sicurezza in montagna, licenze e segnalazioni.",
  alternates: { canonical: "/note-legali" },
};

export default function LegalPage() {
  return (
    <>
      <div className={styles.page}>
        <h1 className={cx("display", styles.title)}>Note legali</h1>
        <p className={styles.notice}>
          SkiLombardia aiuta a scegliere dove sciare. Non decide se una pista è sicura: per quello valgono il gestore, il bollettino valanghe e i cartelli sul posto.
        </p>

        <h2 className={cx("display", styles.heading)}>Chi lo pubblica</h2>
        <p className={styles.note}>
          {PUBLISHER}, a titolo personale. Il sito è gratuito, non ha pubblicità, non vende skipass e non riceve commissioni. Contatto: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Usandolo accetti queste condizioni.
        </p>
        <p className={styles.note}>
          È un progetto indipendente: non è collegato, sponsorizzato o approvato dai gestori degli impianti, dai comuni o da Regione Lombardia. Nomi e marchi dei comprensori appartengono ai loro titolari e servono solo a indicare di quale luogo si parla.
        </p>

        <h2 className={cx("display", styles.heading)}>Quanto valgono i dati</h2>
        <p className={styles.note}>
          Prezzi, date, aperture, meteo e neve arrivano da altri e in gran parte li rilegge un programma. Possono essere in ritardo, incompleti o sbagliati, e non sono un&apos;offerta: il prezzo che paghi è quello della cassa o del negozio del gestore. La neve al suolo è la stima di un modello, non una misura. I tempi di guida non contano traffico, chiusure e catene.
        </p>
        <p className={styles.note}>Ogni scheda porta alla pagina originale: prima di partire controlla lì. Fonti e licenze sono in <TransitionLink href="/crediti">Fonti e crediti</TransitionLink>.</p>

        <h2 className={cx("display", styles.heading)}>In montagna</h2>
        <p className={styles.note}>
          Mappa e modelli 3D sono illustrazioni: non usarli per orientarti, per scegliere una discesa o per uscire dalle piste. Il grado di pericolo valanghe è un riassunto per zona: leggi il <a href="https://avalanche.report/">bollettino completo</a> e, fuori pista, vai con chi conosce il posto e con l&apos;attrezzatura di autosoccorso.
        </p>
        <p className={styles.note}>In pista rispetta le regole dello sciatore: casco e assicurazione di responsabilità civile sono obbligatori. In caso di emergenza chiama il <a href="tel:112">112</a>.</p>

        <h2 className={cx("display", styles.heading)}>Chi risponde di cosa</h2>
        <p className={styles.note}>
          Il sito è offerto così com&apos;è, senza garanzia che sia sempre raggiungibile o esatto. Nei limiti permessi dalla legge chi lo pubblica non risponde dei danni causati da dati errati o in ritardo, da interruzioni o dai siti collegati. Restano ferme le responsabilità che la legge non permette di escludere, come quelle per dolo o colpa grave, e i diritti dei consumatori.
        </p>

        <h2 className={cx("display", styles.heading)}>Come si usa</h2>
        <p className={styles.note}>
          Negli inviti scrivi solo il tuo nome o un soprannome: niente dati di altri, offese o pubblicità. I testi che violano queste regole possono essere tolti. Non interrogare il sito in automatico in modo da rallentarlo.
        </p>

        <h2 className={cx("display", styles.heading)}>Diritti e licenze</h2>
        <p className={styles.note}>
          Il <a href={REPOSITORY}>codice</a> è pubblico con licenza MIT. La licenza non copre il nome e il logo SkiLombardia, né dati e fotografie, che restano dei loro autori con le licenze indicate in <TransitionLink href="/crediti">Fonti e crediti</TransitionLink>. Le immagini delle webcam appartengono ai gestori: il sito le mostra dal loro server e non le copia.
        </p>

        <h2 id="segnalazioni" className={cx("display", styles.heading)}>Correzioni e rimozioni</h2>
        <p className={styles.note}>
          Se gestisci un comprensorio, hai scattato una foto o hai trovato un errore, scrivi a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> indicando la pagina. Un dato sbagliato si corregge, e chi non vuole che la propria webcam o il proprio listino compaiano qui può chiederne la rimozione. Gli errori si possono segnalare anche <a href={`${REPOSITORY}/issues`}>su GitHub</a>, dove però tutti li leggono.
        </p>

        <h2 className={cx("display", styles.heading)}>Legge e modifiche</h2>
        <p className={styles.note}>
          Vale la legge italiana. Se sei un consumatore il giudice competente resta quello del luogo in cui vivi. Queste note possono cambiare con il sito: la data qui sotto dice quando è successo l&apos;ultima volta.
        </p>
        <p className={styles.note}>Aggiornate il {formatDate(LEGAL_UPDATED)}. Per i dati personali leggi la pagina <TransitionLink href="/privacy">Privacy</TransitionLink>.</p>
      </div>
      <Footer />
    </>
  );
}
