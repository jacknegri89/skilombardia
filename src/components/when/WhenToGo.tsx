"use client";

import { useEffect, useMemo, useState } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { dayReasons, firstUsefulDay, planWeek, TASTES, type ResortWeek, type SkiDay, type Taste } from "@/lib/best-day";
import { longDate, shortDate } from "@/lib/days";
import { skyLabel } from "@/lib/meteo";
import { usePreferences } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import styles from "./WhenToGo.module.css";

const SHOWN = 10;
/** Sotto questa distanza fra il giorno migliore e il peggiore non vale la pena spostare un impegno. */
const SAME_POINTS = 8;

function outingLink(slug: string, date: string): string {
  return `/uscita#${new URLSearchParams({ dove: slug, giorno: date })}`;
}

function spread(days: readonly SkiDay[]): number {
  const scores = days.flatMap(({ score }) => score ?? []);
  return Math.max(...scores) - Math.min(...scores);
}

function verdict({ days, best }: ResortWeek): string {
  if (spread(days) < SAME_POINTS) {
    return "I giorni si somigliano: scegli quello più comodo.";
  }
  return `Meglio ${longDate(best.date)}: ${dayReasons(best).join(", ")}.`;
}

/** Quattro gradini di colore; il numero resta sempre scritto. */
function level(score: number): string {
  if (score >= 70) {
    return "ottimo";
  }
  if (score >= 55) {
    return "buono";
  }
  if (score >= 40) {
    return "medio";
  }
  return "basso";
}

function DayCell({ day, best }: { day: SkiDay; best: boolean }) {
  if (day.score === null) {
    return (
      <li className={styles.day} data-level="chiuso">
        <span aria-hidden="true">{shortDate(day.date)}</span>
        <small><span className="sr-only">{longDate(day.date)}: </span>chiuso</small>
      </li>
    );
  }
  return (
    <li className={styles.day} data-level={level(day.score)} data-best={best || undefined}>
      <span aria-hidden="true">{shortDate(day.date)}</span>
      <WeatherIcon code={day.code} className={styles.icon} />
      <b aria-hidden="true">{day.score}</b>
      <span className="sr-only">{longDate(day.date)}: {day.score} punti, {skyLabel(day.code).toLowerCase()}{best && ", il giorno migliore"}</span>
    </li>
  );
}

function Week({ week }: { week: ResortWeek }) {
  const { resort, days, best } = week;
  return (
    <li className={styles.week}>
      <h3><TransitionLink href={`/comprensori/${resort.slug}`}>{resort.short}</TransitionLink></h3>
      <ol className={styles.days} aria-label={`Giorni a ${resort.short}`}>
        {days.map((day) => <DayCell key={day.date} day={day} best={day.date === best.date} />)}
      </ol>
      <p>{verdict(week)} <TransitionLink href={outingLink(resort.slug, best.date)}>Organizza<span className="sr-only"> un&apos;uscita a {resort.short}</span></TransitionLink></p>
    </li>
  );
}

function Top({ week }: { week: ResortWeek }) {
  const { resort, best } = week;
  return (
    <div className={styles.top}>
      <p className={cx("display", styles.answer)}>{longDate(best.date)}</p>
      <p className={styles.where}>a <TransitionLink href={`/comprensori/${resort.slug}`}>{resort.name}</TransitionLink>, {best.score} punti su 100</p>
      <p className={styles.reasons}><WeatherIcon code={best.code} className={styles.topIcon} />{dayReasons(best).join(", ")}</p>
      <TransitionLink href={outingLink(resort.slug, best.date)} className={styles.main}>Organizza l&apos;uscita</TransitionLink>
    </div>
  );
}

export function WhenToGo() {
  const data = useMeteo((state) => state.data);
  const status = useMeteo((state) => state.status);
  const load = useMeteo((state) => state.load);
  const favourites = usePreferences((state) => state.favourites);
  const [taste, setTaste] = useState<Taste>("equilibrio");
  const [onlySaved, setOnlySaved] = useState(false);
  const [all, setAll] = useState(false);

  useEffect(() => {
    void load();
  }, [load]);

  const weeks = useMemo(() => {
    if (!data) {
      return null;
    }
    return planWeek(data, taste, firstUsefulDay());
  }, [data, taste]);

  const filtering = onlySaved && favourites.length > 0;
  const chosen = weeks?.filter(({ resort }) => !filtering || favourites.includes(resort.slug));
  const [first] = chosen ?? [];
  let visible = chosen ?? [];
  if (!all) {
    visible = visible.slice(0, SHOWN);
  }

  return (
    <div className={styles.page}>
      <section className={styles.head} aria-labelledby="titolo-quando">
        <h1 id="titolo-quando" className={cx("display", styles.title)}>Quando vado?</h1>
        <fieldset className={styles.tastes}>
          <legend>Per una bella giornata mi serve</legend>
          {(Object.keys(TASTES) as Taste[]).map((key) => (
            <button key={key} type="button" aria-pressed={taste === key} onClick={() => setTaste(key)}>{TASTES[key]}</button>
          ))}
          {favourites.length > 0 && <button type="button" aria-pressed={filtering} onClick={() => setOnlySaved(!onlySaved)}>solo i miei preferiti</button>}
        </fieldset>
        <div className={styles.result} aria-live="polite" aria-busy={status === "loading"}>
          {first && <Top week={first} />}
          {!weeks && status !== "error" && <p>Leggo le previsioni dei prossimi giorni…</p>}
          {!weeks && status === "error" && <p>Il servizio meteo non risponde. <button type="button" className={styles.retry} onClick={() => void load()}>Riprova</button></p>}
          {weeks && !first && <p>Nessuno di questi comprensori è aperto nei prossimi giorni.</p>}
        </div>
      </section>

      {first && (
        <section className={styles.list} aria-labelledby="titolo-settimana">
          <h2 id="titolo-settimana">Giorno per giorno</h2>
          <ol>{visible.map((week) => <Week key={week.resort.slug} week={week} />)}</ol>
          {chosen && chosen.length > SHOWN && !all && <button type="button" className={styles.more} onClick={() => setAll(true)}>Mostra tutti i {chosen.length}</button>}
          <p className={styles.method}>
            Il punteggio unisce neve al suolo, neve fresca degli ultimi tre giorni, cielo e vento in cima. Le previsioni oltre il terzo giorno cambiano spesso: ricontrolla la sera prima. Chi è chiuso o apre solo d&apos;estate non compare.
          </p>
        </section>
      )}
    </div>
  );
}
