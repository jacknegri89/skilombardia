"use client";

import { useState, type CSSProperties } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { Choice } from "@/components/ui/Choice";
import { cx } from "@/components/ui/cx";
import { formatEuro, SKIPASS_CHECKED } from "@/data/skipass";
import { formatDate } from "@/lib/format";
import { CROWDS, judgeSeason, seasonOffers, type Crowd, type SeasonVerdict } from "@/lib/season";
import styles from "./SeasonPass.module.css";

const MAX_DAYS = 40;
const unpriced = seasonOffers.filter(({ day }) => day === null);

function savingText(saving: number): string {
  if (saving > 0) {
    return `risparmi ${formatEuro(saving)}`;
  }
  if (saving === 0) {
    return "spendi uguale";
  }
  return `spendi ${formatEuro(-saving)} in più`;
}

function headline(verdicts: readonly SeasonVerdict[], days: number): string {
  const worth = verdicts.filter(({ saving }) => saving > 0).length;
  if (worth === 0) {
    return `Con ${days} giorni conviene sempre il giornaliero`;
  }
  if (worth === verdicts.length) {
    return `Con ${days} giorni conviene ovunque`;
  }
  if (worth === 1) {
    return `Con ${days} giorni conviene in un comprensorio`;
  }
  return `Con ${days} giorni conviene in ${worth} comprensori su ${verdicts.length}`;
}

function DayRange({ day: { low, high } }: { day: SeasonVerdict["day"] }) {
  if (low === high) {
    return <>{formatEuro(low)} al giorno</>;
  }
  return <>{low}–{formatEuro(high)} al giorno</>;
}

function Row({ verdict, days }: { verdict: SeasonVerdict; days: number }) {
  const { resort, season, label, day, breakEven, saving } = verdict;
  const place = { "--pari": Math.min(breakEven / MAX_DAYS, 1), "--giorni": days / MAX_DAYS } as CSSProperties;
  return (
    <li className={styles.row} data-worth={saving > 0} style={place}>
      <h2><TransitionLink href={`/comprensori/${resort.slug}`}>{resort.short}</TransitionLink></h2>
      <p className={styles.price}><b>{formatEuro(season)}</b> {label}<br /><DayRange day={day} /></p>
      <div className={styles.answer}>
        <p><b>Si ripaga dalla {breakEven}ª giornata</b>, {savingText(saving)}</p>
        <span className={styles.track} aria-hidden="true"><i /></span>
      </div>
    </li>
  );
}

export function SeasonPass() {
  const [days, setDays] = useState(12);
  const [crowd, setCrowd] = useState<Crowd>("festivi");
  const verdicts = judgeSeason(days, crowd);

  return (
    <div className={styles.page}>
      <section className={styles.ask} aria-labelledby="titolo-stagionale">
        <h1 id="titolo-stagionale" className={cx("display", styles.title)}>Conviene lo stagionale?</h1>
        <div className={styles.sentence}>
          Quest&apos;inverno scio <output htmlFor="giorni" className={styles.count}>{days}</output> giorni, soprattutto{" "}
          <Choice label="Quando scii" value={crowd} onChange={(value) => setCrowd(value as Crowd)}>
            {Object.entries(CROWDS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Choice>
          .
        </div>
        <input id="giorni" type="range" min={1} max={MAX_DAYS} value={days} aria-label="Giorni sugli sci" aria-valuetext={`${days} giorni`} className={styles.range} onChange={(event) => setDays(Number(event.target.value))} />
        <p className={styles.headline} aria-live="polite">{headline(verdicts, days)}</p>
      </section>

      <section className={styles.list} aria-label="Comprensorio per comprensorio">
        <ol>{verdicts.map((verdict) => <Row key={verdict.resort.slug} verdict={verdict} days={days} />)}</ol>
        <div className={styles.notes}>
          {unpriced.map(({ resort, season }) => (
            <p key={resort.slug}><TransitionLink href={`/comprensori/${resort.slug}`}>{resort.short}</TransitionLink> vende lo stagionale a {formatEuro(season)} ma non pubblica il giornaliero: non si può confrontare.</p>
          ))}
          <p>Prezzi di listino per adulti, controllati il {formatDate(SKIPASS_CHECKED)}: online il giornaliero può costare meno e lo stagionale cambiare con la data d&apos;acquisto. Restano fuori residenti e promozioni. Il Bormio Skipass è uno solo: vale a Bormio, Santa Caterina e Cima Piazzi. Gli altri comprensori non pubblicano uno stagionale.</p>
        </div>
      </section>
    </div>
  );
}
