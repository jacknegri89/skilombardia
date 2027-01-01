"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { answerKey, cleanName, NAME_MAX, newCode, type Group } from "@/lib/outing";
import { usePreferences } from "@/store/experience";
import { useSavedReady } from "@/store/useSavedReady";
import styles from "./Guests.module.css";

const list = new Intl.ListFormat("it");
const PROBLEMS: Record<number, string> = {
  409: "Il gruppo è al completo: questo invito tiene quaranta nomi.",
  429: "Troppe richieste di fila: riprova fra qualche minuto.",
  503: "Per oggi il sito non può salvare altre risposte: scrivilo agli amici nella chat.",
};
const OFFLINE = "Non ci sono riuscito: controlla la connessione e riprova.";

class Refused extends Error {
  constructor(readonly status: number) {
    super(`Risposte: HTTP ${status}`);
  }
}

async function call(method: "POST" | "PUT" | "DELETE", body: unknown): Promise<string[]> {
  const response = await fetch("/api/uscita", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) {
    throw new Refused(response.status);
  }
  return ((await response.json()) as { names: string[] }).names;
}

function problemOf(error: unknown): string {
  console.error("Risposte all'uscita", error);
  return (error instanceof Refused && PROBLEMS[error.status]) || OFFLINE;
}

function summary(names: readonly string[]): string {
  if (names.length === 0) {
    return "Nessuno ha ancora risposto.";
  }
  if (names.length === 1) {
    return `Per ora viene ${names[0]}.`;
  }
  return `Siete in ${names.length}: ${list.format(names)}.`;
}

/** Chi viene all'uscita, e il modo per dire «Ci sono» o ritirarsi. */
export function Guests({ group: { date, group } }: { group: Group }) {
  const key = answerKey({ date, group });
  const ready = useSavedReady();
  const mine = usePreferences((state) => state.answers[key]);
  const lastName = usePreferences((state) => Object.values(state.answers).at(-1)?.name ?? "");
  const setAnswer = usePreferences((state) => state.setAnswer);
  const [names, setNames] = useState<string[] | null>(null);
  const [unread, setUnread] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Resta lo stesso se si riprova: una risposta arrivata senza conferma non si raddoppia.
  const [token] = useState(newCode);
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let current = true;
    call("POST", { date, group })
      .then((found) => current && setNames(found))
      .catch((error: unknown) => {
        console.error("Risposte all'uscita", error);
        if (current) {
          setUnread(true);
        }
      });
    return () => {
      current = false;
    };
  }, [date, group, attempt]);

  async function run(work: () => Promise<string[]>) {
    setBusy(true);
    setProblem("");
    try {
      setNames(await work());
      setUnread(false);
    } catch (error) {
      setProblem(problemOf(error));
    } finally {
      setBusy(false);
    }
  }

  function answer(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = cleanName(typed ?? lastName);
    if (!name) {
      setProblem("Scrivi il tuo nome.");
      return;
    }
    void run(async () => {
      const found = await call("PUT", { date, group, token, name });
      setAnswer(key, { name, token });
      return found;
    });
  }

  function withdraw(secret: string) {
    void run(async () => {
      const found = await call("DELETE", { date, group, token: secret });
      setAnswer(key, null);
      return found;
    });
  }

  let text = "Leggo chi viene…";
  if (unread) {
    text = "Non riesco a leggere chi viene.";
  }
  if (names) {
    text = summary(names);
  }
  return (
    <section className={styles.guests} aria-labelledby="titolo-risposte">
      <h2 id="titolo-risposte">Chi viene</h2>
      <output className={styles.names}>{text}</output>
      {unread && <button type="button" className={styles.quiet} onClick={() => { setUnread(false); setAttempt(attempt + 1); }}>Riprova</button>}
      {ready && !mine && (
        <form className={styles.form} onSubmit={answer} noValidate>
          <label>
            Il tuo nome
            {/* oxlint-disable-next-line jsx-a11y/autocomplete-valid -- è nello standard HTML, la regola non lo conosce */}
            <input type="text" maxLength={NAME_MAX} autoComplete="given-name" value={typed ?? lastName} onChange={(event) => setTyped(event.target.value)} aria-describedby="nota-risposte problema-risposte" />
          </label>
          <button type="submit" disabled={busy}>Ci sono</button>
        </form>
      )}
      {ready && mine && (
        <p className={styles.mine}>
          Hai risposto come {mine.name}.
          <button type="button" className={styles.quiet} disabled={busy} onClick={() => withdraw(mine.token)}>Non vengo più</button>
        </p>
      )}
      <p id="problema-risposte" role="alert" className={styles.problem}>{problem}</p>
      <p id="nota-risposte" className={styles.note}>I nomi li vede chi ha questo link e si cancellano il giorno dopo l&apos;uscita. <TransitionLink href="/privacy">Privacy</TransitionLink></p>
    </section>
  );
}
