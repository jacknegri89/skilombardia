"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { Choice } from "@/components/ui/Choice";
import { cx } from "@/components/ui/cx";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { CITIES } from "@/data/cities";
import { buyLink, formatEuro } from "@/data/skipass";
import type { LatLon } from "@/data/types";
import { durationText } from "@/lib/drive";
import { findResorts, LEVELS, WISHES, type Level, type Match, type Wish } from "@/lib/finder";
import { Flip, gsap, MOTION_OK } from "@/lib/gsap";
import { skyLabel } from "@/lib/meteo";
import { openText } from "@/lib/openings";
import { useMeteo } from "@/store/meteo";
import { useOpenings } from "@/store/openings";
import styles from "./Finder.module.css";

const HERE = "la mia posizione";
const BUDGETS = [30, 40, 50, 60, 70];
const RANKED = 10;
/** Quanto si aspettano le aperture prima di mostrare la classifica senza. */
const PATIENCE_MS = 2500;

type Covers = Record<string, { src: string; alt: string }>;

const weekday = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", timeZone: "UTC" });

function longestWord(text: string): number {
  return Math.max(...text.split(" ").map((word) => word.length));
}

function dayName(date: string, index: number): string {
  if (index === 0) {
    return "oggi";
  }
  if (index === 1) {
    return "domani";
  }
  return weekday.format(new Date(date));
}

/** Posizione chiesta solo su richiesta e usata nel browser: non viene inviata a nessuno. */
function usePosition() {
  const [position, setPosition] = useState<LatLon | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  function locate(onFound: () => void) {
    setProblem(null);
    if (!("geolocation" in navigator)) {
      setProblem("Questo browser non sa dirmi dove sei: scegli una città.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition([coords.latitude, coords.longitude]);
        onFound();
      },
      () => setProblem("Posizione non disponibile: scegli una città."),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }
  return { position, problem, locate };
}

/** Aperture e meteo insieme, o la classifica si rimescolerebbe sotto gli occhi di chi legge. */
function useOpeningsToday() {
  const data = useOpenings((state) => state.data);
  const status = useOpenings((state) => state.status);
  const load = useOpenings((state) => state.load);
  const [late, setLate] = useState(false);
  useEffect(() => {
    void load();
    const timer = window.setTimeout(() => setLate(true), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, [load]);
  return { openings: data, settled: late || data !== null || status === "error" };
}

function hiddenText({ closed, overBudget, unpriced }: { closed: number; overBudget: number; unpriced: number }): string {
  const parts = [];
  if (closed > 0) {
    parts.push(`${closed} chiusi, non ancora aperti o solo estivi`);
  }
  if (overBudget > 0) {
    parts.push(`${overBudget} sopra il tuo limite`);
  }
  if (unpriced > 0) {
    parts.push(`${unpriced} senza listino pubblicato`);
  }
  if (parts.length === 0) {
    return "";
  }
  return `Fuori classifica: ${parts.join(", ")}.`;
}

export function Finder({ covers }: { covers: Covers }) {
  const data = useMeteo((state) => state.data);
  const status = useMeteo((state) => state.status);
  const load = useMeteo((state) => state.load);
  const [city, setCity] = useState("Milano");
  const [day, setDay] = useState(0);
  const [level, setLevel] = useState<Level>("medium");
  const [budget, setBudget] = useState<number | null>(null);
  const [wishes, setWishes] = useState<readonly Wish[]>(["snow", "open"]);
  const { openings, settled } = useOpeningsToday();
  const { position, problem, locate } = usePosition();
  const results = useRef<HTMLDivElement>(null);
  const before = useRef<Flip.FlipState | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const from = (city === HERE && position) || CITIES[city] || CITIES.Milano!;
  let departure: string | null = city;
  if (city === HERE) {
    departure = null;
  }
  const finding = useMemo(() => {
    if (!data || !settled) {
      return null;
    }
    return findResorts(data, { from, city: departure, level, budget, wishes, day }, openings);
  }, [data, openings, settled, from, departure, level, budget, wishes, day]);

  /** Fotografa la classifica prima del cambio: le righe scivolano poi al nuovo posto. */
  function change(apply: () => void) {
    if (results.current && window.matchMedia(MOTION_OK).matches) {
      before.current = Flip.getState(results.current.querySelectorAll("[data-flip-id]"));
    }
    apply();
  }

  useLayoutEffect(() => {
    if (!before.current) {
      return;
    }
    Flip.from(before.current, {
      targets: results.current?.querySelectorAll("[data-flip-id]"),
      duration: 0.75,
      ease: "neve",
      stagger: 0.02,
      onEnter: (elements) => gsap.fromTo(elements, { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: 0.5 }),
    });
    before.current = null;
  }, [finding]);

  function pickCity(next: string) {
    if (next === HERE) {
      locate(() => change(() => setCity(HERE)));
      return;
    }
    change(() => setCity(next));
  }

  function toggle(wish: Wish) {
    change(() =>
      setWishes((current) => {
        if (current.includes(wish)) {
          return current.filter((item) => item !== wish);
        }
        return [...current, wish];
      }),
    );
  }

  const [first, ...others] = finding?.matches.slice(0, RANKED) ?? [];

  return (
    <div className={styles.page}>
      <section className={styles.ask} aria-labelledby="titolo-dove">
        <h1 id="titolo-dove" className={cx("display", styles.title)}>Dove scio?</h1>
        <div className={styles.sentence}>
          Parto da{" "}
          <Choice label="Da dove parti" value={city} onChange={pickCity}>
            {Object.keys(CITIES).map((name) => <option key={name}>{name}</option>)}
            <option>{HERE}</option>
          </Choice>{" "}
          e scio{" "}
          <Choice label="Giorno" value={String(day)} onChange={(value) => change(() => setDay(Number(value)))}>
            {(data?.resorts.livigno?.daily ?? [{ date: "" }]).map(({ date }, i) => <option key={date} value={i}>{dayName(date, i)}</option>)}
          </Choice>
          . Sono{" "}
          <Choice label="Livello" value={level} onChange={(value) => change(() => setLevel(value as Level))}>
            {Object.entries(LEVELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Choice>{" "}
          e per lo skipass spendo{" "}
          <Choice label="Spesa massima per il giornaliero" value={String(budget ?? "")} onChange={(value) => change(() => setBudget(Number(value) || null))}>
            <option value="">quanto serve</option>
            {BUDGETS.map((euro) => <option key={euro} value={euro}>al massimo {euro} €</option>)}
          </Choice>
          .
        </div>
        <fieldset className={styles.wishes}>
          <legend>Mi importa soprattutto</legend>
          {(Object.keys(WISHES) as Wish[]).filter((wish) => wish !== "open" || day === 0).map((wish) => (
            <button key={wish} type="button" aria-pressed={wishes.includes(wish)} onClick={() => toggle(wish)}>{WISHES[wish]}</button>
          ))}
        </fieldset>
        {problem && <p role="alert" className={styles.problem}>{problem}</p>}
      </section>

      <section ref={results} className={styles.results} aria-label="Classifica" aria-live="polite" aria-busy={status === "loading"}>
        {!finding && status !== "error" && <p className={styles.state}>Confronto neve e meteo dei 35 comprensori…</p>}
        {!finding && status === "error" && (
          <p className={styles.state}>Il servizio meteo non risponde. <button type="button" onClick={() => void load()}>Riprova</button></p>
        )}
        {finding && !first && <p className={styles.state}>Nessun comprensorio aperto rientra in questa spesa. Alza il limite o cambia giorno.</p>}
        {first && <Winner match={first} cover={covers[first.resort.slug]} />}
        {others.length > 0 && (
          <ol start={2} className={styles.ranking}>
            {others.map((match, i) => <Row key={match.resort.slug} match={match} place={i + 2} />)}
          </ol>
        )}
        {finding && (
          <p className={styles.method}>
            {hiddenText(finding)} Il punteggio somma neve in quota, cielo previsto, strada, prezzo del giornaliero e chilometri adatti al tuo livello; quello che ti importa
            vale il triplo. {openingsText(day, openings !== null)} I tempi di guida sono senza traffico e senza i valichi chiusi d&apos;inverno; dalla tua posizione conta la linea d&apos;aria. Prima di partire controlla sul sito del gestore.
          </p>
        )}
      </section>
    </div>
  );
}

function openingsText(day: number, known: boolean): string {
  if (day > 0) {
    return "Piste e impianti aperti si conoscono solo per oggi: per gli altri giorni non contano.";
  }
  if (!known) {
    return "Adesso le aperture dei gestori non si leggono: la classifica non ne tiene conto.";
  }
  return "Oggi contano anche le piste aperte, lette dai siti dei gestori; chi non le pubblica prende un valore medio.";
}

function PriceTag({ price }: { price: number | null }) {
  if (price === null) {
    return <span className={styles.price}>n.d.</span>;
  }
  return <span className={styles.price}>{formatEuro(price)}</span>;
}

function Winner({ match, cover }: { match: Match; cover: Covers[string] | undefined }) {
  const { resort, score, reasons, sky, temperature, price } = match;
  const buy = buyLink(resort.slug);
  return (
    <article className={styles.winner} data-flip-id={resort.slug}>
      {cover && <Image src={cover.src} alt={cover.alt} fill sizes="100vw" preload className={styles.cover} />}
      <div className={styles.winnerText}>
        <p className={styles.score}><b className="display">{score}</b>punti su 100</p>
        <h2 className="display" style={{ "--lunga": longestWord(resort.short) } as CSSProperties}>{resort.short}</h2>
        <ul>{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        <p className={styles.sky}><WeatherIcon code={sky} className={styles.icon} />{skyLabel(sky)}, massima {temperature}° in cima</p>
        <div className={styles.actions}>
          {buy && <a href={buy.href} target="_blank" rel="noopener noreferrer" className={styles.buy}>{buy.label}{price !== null && `, ${formatEuro(price)}`}<span className="sr-only"> (nuova scheda)</span></a>}
          <TransitionLink href={`/comprensori/${resort.slug}`}>Esplora {resort.short}</TransitionLink>
        </div>
      </div>
    </article>
  );
}

function Row({ match, place }: { match: Match; place: number }) {
  const { resort, score, km, drive, price, snow, sky, temperature, opening } = match;
  let road = `${Math.round(km)} km`;
  if (drive) {
    road = durationText(drive.minutes);
  }
  return (
    <li className={styles.row} data-flip-id={resort.slug}>
      <span className={styles.place} aria-hidden="true">{place}</span>
      <TransitionLink href={`/comprensori/${resort.slug}`} className={styles.name}>{resort.short}</TransitionLink>
      <span className={styles.rowSky}><WeatherIcon code={sky} className={styles.rowIcon} />{temperature}°<span className="sr-only"> {skyLabel(sky)}</span></span>
      <span>{snow} cm<span className={styles.wide}> in cima</span></span>
      <span className={styles.road}>{road}</span>
      <PriceTag price={price} />
      <span className={styles.points}><i style={{ width: `${score}%` }} /><b>{score}</b></span>
      {opening && <span className={styles.open}>Aperti {openText(opening)}</span>}
    </li>
  );
}
