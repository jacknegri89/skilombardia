import type { Metadata } from "next";
import { Footer } from "@/components/shell/Footer";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import styles from "@/components/ui/Document.module.css";
import { CONTACT_EMAIL, LEGAL_UPDATED, PUBLISHER } from "@/lib/contact";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Quali dati tratta SkiLombardia, perché, per quanto tempo e come farli cancellare. Nessun cookie, nessuna pubblicità, nessuna statistica.",
  alternates: { canonical: "/privacy" },
};

/** Ogni trattamento: che cosa, perché, su quale base e fino a quando. Deve restare fedele al codice: vedi docs/avvisi-e-inviti.md. */
const USES = [
  {
    name: "Visitare le pagine",
    data: "Indirizzo IP, pagina richiesta, ora e tipo di browser. Arrivano a Vercel, che ospita il sito, come a qualunque server web.",
    why: "Consegnare le pagine e difendere il sito dagli abusi: legittimo interesse, articolo 6.1.f del GDPR.",
    until: "I registri tecnici che posso leggere durano circa un'ora. Il sito non li copia e non li usa per riconoscerti.",
  },
  {
    name: "Rispondere «Ci sono» a un invito",
    data: "Il nome che scrivi, il giorno dell'uscita e un codice casuale che ti permette di ritirarti. Per frenare gli abusi il server tiene per poco in memoria l'indirizzo IP, senza salvarlo.",
    why: "Mostrare chi viene a chi ha il link dell'invito (li posso leggere anch'io, che gestisco l'archivio): è il servizio che chiedi, articolo 6.1.b. Basta un soprannome.",
    until: "Il giorno dopo l'uscita si cancella da solo. Prima puoi toglierti quando vuoi, dal dispositivo con cui hai risposto.",
  },
  {
    name: "Ricevere gli avvisi",
    data: "L'indirizzo di notifica creato dal tuo browser, i comprensori che segui e le tue scelte. Niente nome né email.",
    why: "Mandarti gli avvisi di neve e riapertura: il tuo consenso, articolo 6.1.a. Lo dai accendendo gli avvisi e lo ritiri spegnendoli.",
    until: "Si cancella quando spegni gli avvisi o quando il browser revoca il permesso.",
  },
  {
    name: "Scrivermi",
    data: "Il tuo indirizzo email e ciò che scrivi. La casella è di Gmail, quindi passa da Google.",
    why: "Risponderti: legittimo interesse, articolo 6.1.f.",
    until: "Il tempo di chiudere la richiesta, o più a lungo se la legge lo chiede.",
  },
];

const RECIPIENTS = [
  { name: "Vercel Inc.", url: "https://vercel.com/legal/privacy-policy", text: "Ospita il sito e l'archivio di inviti e avvisi. Il codice gira a Francoforte, ma l'azienda è statunitense e può trattare dati negli Stati Uniti: aderisce al Data Privacy Framework fra Unione europea e Stati Uniti." },
  { name: "Servizio di notifica del tuo browser", url: "https://developer.mozilla.org/docs/Web/API/Push_API", text: "Solo se accendi gli avvisi: Google, Apple, Mozilla o Microsoft consegnano la notifica. Il testo viaggia cifrato e non lo possono leggere." },
  { name: "Gestori delle webcam", url: "/webcam", text: "Le immagini arrivano dai loro server quando scorri fino alla webcam, quindi vedono il tuo indirizzo IP. Il sito non dice loro da quale pagina arrivi. I video partono solo se premi «Guarda dal vivo»: da lì valgono le regole del gestore, che può usare i suoi cookie." },
];

const ON_DEVICE = [
  { name: "Preferiti, spille e scelte", text: "Nella memoria locale del browser, sotto il nome «skilombardia». Non partono dal tuo dispositivo, a meno che tu accenda gli avvisi." },
  { name: "Risposte agli inviti", text: "Il nome e il codice con cui puoi ritirarti, sempre nella memoria locale." },
  { name: "Copia per quando non c'è rete", text: "Le pagine già viste e gli ultimi dati, così il sito si apre anche in quota." },
  { name: "Posizione", text: "Solo se premi il pulsante in «Dove scio?» e dai il permesso. La distanza si calcola sul tuo dispositivo: la posizione non viene mandata né salvata." },
];

export default function PrivacyPage() {
  return (
    <>
      <div className={styles.page}>
        <h1 className={cx("display", styles.title)}>Privacy</h1>
        <p className={styles.notice}>
          SkiLombardia non usa cookie, non fa pubblicità, non raccoglie statistiche e non ti profila. Conserva qualcosa di tuo solo se rispondi a un invito o accendi gli avvisi.
        </p>

        <h2 className={cx("display", styles.heading)}>Chi risponde</h2>
        <p className={styles.note}>
          Il titolare del trattamento è {PUBLISHER}, che pubblica il sito a titolo personale. Per qualunque domanda o richiesta sui tuoi dati scrivi a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>

        <h2 className={cx("display", styles.heading)}>Quali dati, e perché</h2>
        {USES.map(({ name, data, why, until }) => (
          <section key={name} className={styles.block}>
            <h3>{name}</h3>
            <dl>
              <div><dt>Dati</dt><dd>{data}</dd></div>
              <div><dt>Perché</dt><dd>{why}</dd></div>
              <div><dt>Fino a quando</dt><dd>{until}</dd></div>
            </dl>
          </section>
        ))}
        <p className={styles.note}>Nessun dato è obbligatorio: senza, non funziona solo la parte che lo richiede. Nessuna decisione viene presa in automatico su di te.</p>

        <h2 className={cx("display", styles.heading)}>Chi altro li vede</h2>
        <dl className={styles.sources}>
          {RECIPIENTS.map(({ name, url, text }) => (
            <div key={name} className={styles.source}>
              <dt><a href={url}>{name}</a></dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>I dati non vengono venduti né ceduti. Meteo, valanghe e aperture li chiede il server del sito: quei servizi non vedono il tuo indirizzo.</p>

        <h2 id="sul-dispositivo" className={cx("display", styles.heading)}>Sul tuo dispositivo</h2>
        <p className={styles.note}>
          Il sito non imposta cookie. Salva nel browser solo ciò che serve alle funzioni che usi: per questo la legge chiede di spiegartelo, non di chiederti il consenso, e non trovi un avviso da chiudere.
        </p>
        <dl className={styles.sources}>
          {ON_DEVICE.map(({ name, text }) => (
            <div key={name} className={styles.source}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>Per cancellare tutto svuota i dati di questo sito dalle impostazioni del browser. Se hai acceso gli avvisi, spegnili prima in <TransitionLink href="/preferiti">Preferiti</TransitionLink>.</p>

        <h2 className={cx("display", styles.heading)}>I tuoi diritti</h2>
        <p className={styles.note}>
          Puoi chiedere di vedere i tuoi dati, correggerli, cancellarli, limitarne l&apos;uso, riceverli in formato leggibile o opporti al loro uso, e ritirare il consenso quando vuoi. Scrivi a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>: la risposta arriva entro un mese. Inviti e avvisi non contengono email: per trovare i tuoi dati potrei chiederti il link dell&apos;invito o l&apos;indirizzo di notifica.
        </p>
        <p className={styles.note}>
          Se pensi che i tuoi dati siano trattati male puoi rivolgerti al <a href="https://www.garanteprivacy.it/">Garante per la protezione dei dati personali</a>.
        </p>
        <p className={styles.note}>Aggiornata il {formatDate(LEGAL_UPDATED)}. Le versioni precedenti sono nella storia pubblica del progetto. Vedi anche le <TransitionLink href="/note-legali">note legali</TransitionLink>.</p>
      </div>
      <Footer />
    </>
  );
}
