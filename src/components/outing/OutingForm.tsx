"use client";

import { useState, type SubmitEvent } from "react";
import { useTransitionRouter } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { getResort, resorts } from "@/data/resorts";
import { addDays, isDate } from "@/lib/days";
import { MEETING_MAX, newCode, readOuting, writeOuting } from "@/lib/outing";
import { todayInItaly } from "@/lib/snow";
import { useHash } from "@/lib/useHash";
import { usePreferences } from "@/store/experience";
import styles from "./OutingForm.module.css";

const skiable = resorts.filter(({ status }) => status === "attivo").toSorted((a, b) => a.short.localeCompare(b.short, "it"));

function Options({ favourites }: { favourites: readonly string[] }) {
  const saved = skiable.filter(({ slug }) => favourites.includes(slug));
  const all = skiable.map(({ slug, short }) => <option key={slug} value={slug}>{short}</option>);
  if (saved.length === 0) {
    return all;
  }
  return (
    <>
      <optgroup label="Preferiti">{saved.map(({ slug, short }) => <option key={slug} value={slug}>{short}</option>)}</optgroup>
      <optgroup label="Tutti">{all}</optgroup>
    </>
  );
}

function Fields({ hash }: { hash: string }) {
  const navigate = useTransitionRouter();
  const favourites = usePreferences((state) => state.favourites);
  const today = todayInItaly();
  const wanted = new URLSearchParams(hash.replace(/^#/, "")).get("dove") ?? "";
  const start = readOuting(hash);
  const [place, setPlace] = useState(getResort(wanted)?.slug ?? "");
  const [date, setDate] = useState(start?.date ?? addDays(today, 1));
  const [time, setTime] = useState(start?.time ?? "");
  const [meeting, setMeeting] = useState(start?.meeting ?? "");
  const [problem, setProblem] = useState("");

  function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!place) {
      setProblem("Scegli dove andate.");
      return;
    }
    if (!isDate(date) || date < today) {
      setProblem("Scegli un giorno da oggi in avanti.");
      return;
    }
    // Chi ha detto «Ci sono» l'ha detto per quel posto e quel giorno: se cambiano, si riparte da zero.
    let group = start?.group ?? "";
    if (!group || place !== wanted || date !== start?.date) {
      group = newCode();
    }
    navigate(`/uscita/${place}${writeOuting({ date, time, meeting, group })}`);
  }

  return (
    <form className={styles.form} onSubmit={send} noValidate>
      <label className={styles.wide}>
        Dove andate
        <select value={place} onChange={(event) => setPlace(event.target.value)} aria-invalid={problem !== "" && !place} aria-describedby="problema-uscita">
          <option value="" disabled>Scegli…</option>
          <Options favourites={favourites} />
        </select>
      </label>
      <label>Giorno<input type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} aria-describedby="problema-uscita" /></label>
      <label>Ora del ritrovo<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label>
      <label className={styles.wide}>
        Dove vi trovate
        <input type="text" maxLength={MEETING_MAX} value={meeting} placeholder="Parcheggio del casello di Dalmine" autoComplete="off" onChange={(event) => setMeeting(event.target.value)} />
      </label>
      <p className={styles.optional}>Ora e luogo del ritrovo sono facoltativi.</p>
      <p id="problema-uscita" role="alert" className={styles.problem}>{problem}</p>
      <button type="submit">Prepara l&apos;invito</button>
    </form>
  );
}

export function OutingForm() {
  const hash = useHash();
  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <h1 className={cx("display", styles.title)}>Si va a sciare</h1>
        <p>Prepara l&apos;invito e mandalo al gruppo: chi apre il link trova posto, giorno, ritrovo, meteo e prezzo dello skipass, e può rispondere «Ci sono». Nessuno si deve registrare.</p>
        <p className={styles.privacy}>Ora e ritrovo restano dentro il link. Il sito conserva solo il giorno e i nomi di chi risponde, e li cancella il giorno dopo l&apos;uscita.</p>
      </div>
      <div className={styles.sheet}>{hash !== null && <Fields key={hash} hash={hash} />}</div>
    </div>
  );
}
