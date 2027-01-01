"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Compare } from "@/components/compare/Compare";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { PROVINCE_NAMES, resorts } from "@/data/resorts";
import { buyLink, dayPrice, formatEuro } from "@/data/skipass";
import type { Province, Resort } from "@/data/types";
import { formatDate, formatNumber } from "@/lib/format";
import { skyLabel, type MeteoData } from "@/lib/meteo";
import { openShare, openText, type Opening, type OpeningsData } from "@/lib/openings";
import { useMeteo } from "@/store/meteo";
import { useOpenings } from "@/store/openings";
import { cx } from "./cx";
import styles from "./ResortTable.module.css";
import { WeatherIcon } from "./WeatherIcon";

type SortKey = "route" | "snow" | "open" | "price" | "km" | "max" | "opening";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "route", label: "Tappe della mappa" },
  { key: "snow", label: "Più neve" },
  { key: "open", label: "Più aperti oggi" },
  { key: "price", label: "Meno cari" },
  { key: "km", label: "Più km" },
  { key: "max", label: "Più in quota" },
  { key: "opening", label: "Prima apertura" },
];

const MAX_COMPARED = 3;
const SCALE_MIN = 900;
const SCALE_MAX = 3500;
const TICKS = [1000, 2000, 3000];
/** Sopra questa base le cifre si allineano alla cima, o uscirebbero a destra. */
const HIGH_BASE = 2000;

const provinces = (Object.keys(PROVINCE_NAMES) as Province[]).filter((code) => resorts.some(({ province }) => province === code));

function position(elevation: number): string {
  return `${(((elevation - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100).toFixed(2)}%`;
}

const trackStyle = Object.fromEntries(TICKS.map((tick, index) => [`--t${index + 1}`, position(tick)])) as CSSProperties;

function sortResorts(items: Resort[], key: SortKey, meteo: MeteoData | null, openings: OpeningsData | null): Resort[] {
  if (key === "snow") {
    const depth = ({ slug }: Resort) => meteo?.resorts[slug]?.depthTop ?? -1;
    return items.toSorted((a, b) => depth(b) - depth(a));
  }
  if (key === "open") {
    const share = ({ slug }: Resort) => openShare(openings?.resorts[slug]);
    return items.toSorted((a, b) => share(b) - share(a));
  }
  if (key === "price") {
    const price = ({ slug }: Resort) => dayPrice(slug) ?? Number.POSITIVE_INFINITY;
    // Due prezzi assenti darebbero Infinity - Infinity, cioè NaN.
    return items.toSorted((a, b) => Number(price(a) > price(b)) - Number(price(a) < price(b)));
  }
  if (key === "km") {
    return items.toSorted((a, b) => (b.km?.total ?? -1) - (a.km?.total ?? -1));
  }
  if (key === "max") {
    return items.toSorted((a, b) => b.max - a.max);
  }
  if (key === "opening") {
    // Le date assenti vanno in fondo; le ISO si ordinano come testo.
    return items.toSorted((a, b) => (a.opening ?? "9999").localeCompare(b.opening ?? "9999"));
  }
  return items;
}

function openingText({ opening, status }: Resort): string {
  if (status === "fermo") {
    return "Impianti fermi";
  }
  if (status === "estivo") {
    return "Sci estivo";
  }
  if (opening) {
    return `Stagione dal ${formatDate(opening)}`;
  }
  return "Dato non pubblicato";
}

/** Senza accenti e maiuscole: "alben" trova Conca dell'Alben, "valmalenco" anche con lo spazio. */
function plain(text: string): string {
  return text.normalize("NFD").replaceAll(/[^\p{L}\p{N}]/gu, "").toLowerCase();
}

function matches({ name, area, province }: Resort, query: string): boolean {
  return plain(`${name} ${area} ${PROVINCE_NAMES[province]}`).includes(plain(query));
}

function resultText(count: number, province: Province | null): string {
  let noun = "comprensori";
  if (count === 1) {
    noun = "comprensorio";
  }
  if (!province) {
    return `${count} ${noun}`;
  }
  return `${count} ${noun} in provincia di ${PROVINCE_NAMES[province]}`;
}

export function ResortTable() {
  const [province, setProvince] = useState<Province | null>(null);
  const [sort, setSort] = useState<SortKey>("route");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [comparing, setComparing] = useState(false);
  const meteo = useMeteo((state) => state.data);
  const loadMeteo = useMeteo((state) => state.load);
  const openings = useOpenings((state) => state.data);
  const loadOpenings = useOpenings((state) => state.load);

  useEffect(() => {
    void loadMeteo();
    void loadOpenings();
  }, [loadMeteo, loadOpenings]);

  function pick(slug: string) {
    setPicked((current) => {
      if (current.includes(slug)) {
        return current.filter((item) => item !== slug);
      }
      return [...current, slug].slice(0, MAX_COMPARED);
    });
  }

  const rows = useMemo(() => sortResorts(resorts.filter((resort) => (!province || resort.province === province) && matches(resort, query)), sort, meteo, openings), [province, query, sort, meteo, openings]);

  return (
    <div>
      <div className={styles.tools}>
        <label className={styles.search}>
          <span className={styles.legend}>Cerca</span>
          <input type="search" value={query} placeholder="Nome, valle o provincia" autoComplete="off" onChange={(event) => setQuery(event.target.value)} />
        </label>
        <div className={styles.selects}>
          <label>
            <span className={styles.legend}>Provincia</span>
            <select value={province ?? ""} onChange={(event) => setProvince((event.target.value as Province) || null)}>
              <option value="">Tutte</option>
              {provinces.map((code) => <option key={code} value={code}>{PROVINCE_NAMES[code]}</option>)}
            </select>
          </label>
          <label>
            <span className={styles.legend}>Ordina per</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
              {SORTS.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
        </div>
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Provincia</legend>
          <div className={styles.options}>
            <button type="button" className={styles.option} aria-pressed={!province} onClick={() => setProvince(null)}>
              Tutte
            </button>
            {provinces.map((code) => (
              <button key={code} type="button" className={styles.option} aria-pressed={province === code} onClick={() => setProvince(code)}>
                {PROVINCE_NAMES[code]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Ordina per</legend>
          <div className={styles.options}>
            {SORTS.map(({ key, label }) => (
              <button key={key} type="button" className={styles.option} aria-pressed={sort === key} onClick={() => setSort(key)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <p className={styles.result} aria-live="polite">
        {resultText(rows.length, province)}
      </p>
      {rows.length === 0 && (
        <p className={styles.empty}>
          Nessun comprensorio corrisponde.{" "}
          <button type="button" onClick={() => { setQuery(""); setProvince(null); }}>Mostra tutti</button>
        </p>
      )}
      <table className={styles.table} data-sort={sort} hidden={rows.length === 0}>
        <caption className="sr-only">Comprensori sciistici della Lombardia: piste, impianti, quote e aperture di oggi</caption>
        <thead>
          <tr>
            <th scope="col">Comprensorio</th>
            <th scope="col" className={styles.area}>Zona</th>
            <th scope="col">Adesso in cima</th>
            <th scope="col">Skipass</th>
            <th scope="col">Piste, km</th>
            <th scope="col">Impianti</th>
            <th scope="col" className={styles.range}>
              <span className="sr-only">Quote in metri</span>
              <span className={styles.scale} aria-hidden="true">
                {TICKS.map((tick) => (
                  <span key={tick} className={styles.tick} style={{ "--at": position(tick) } as CSSProperties}>
                    {formatNumber(tick)} m
                  </span>
                ))}
              </span>
            </th>
            <th scope="col">Aperti oggi</th>
            <th scope="col">Confronta</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((resort) => (
            <ResortRow
              key={resort.slug}
              resort={resort}
              meteo={meteo}
              opening={openings?.resorts[resort.slug] ?? null}
              byDate={sort === "opening"}
              picked={picked.includes(resort.slug)}
              full={picked.length >= MAX_COMPARED}
              onPick={pick}
            />
          ))}
        </tbody>
      </table>
      {picked.length > 0 && (
        <section className={styles.tray} aria-label="Confronto">
          <span aria-live="polite">{picked.length} su {MAX_COMPARED}<span className={styles.trayText}> da confrontare</span></span>
          <button type="button" className={styles.trayMain} disabled={picked.length < 2} onClick={() => setComparing(true)}>Confronta</button>
          <button type="button" onClick={() => setPicked([])}>Svuota</button>
        </section>
      )}
      <Compare slugs={picked} open={comparing} onClose={() => setComparing(false)} />
    </div>
  );
}

function Conditions({ slug, meteo }: { slug: string; meteo: MeteoData | null }) {
  const local = meteo?.resorts[slug];
  if (!local) {
    return <span className={styles.missing}>…</span>;
  }
  const code = local.top.code[0] ?? 0;
  return (
    <span className={styles.now}>
      <WeatherIcon code={code} className={styles.weather} />
      <span className="sr-only">{skyLabel(code)}, </span>
      {local.top.temperature[0]}°
      <b>{local.depthTop} cm</b>
    </span>
  );
}

function DayPrice({ slug, name }: { slug: string; name: string }) {
  const price = dayPrice(slug);
  const buy = buyLink(slug);
  if (price === null) {
    return <span className={styles.missing}><abbr title="listino non pubblicato">n.d.</abbr></span>;
  }
  if (!buy) {
    return <b>{formatEuro(price)}</b>;
  }
  return <a href={buy.href} target="_blank" rel="noopener noreferrer" className={styles.buy}>{formatEuro(price)}<span className="sr-only">, {buy.label}: {name} (nuova scheda)</span></a>;
}

function Slopes({ km }: { km: Resort["km"] }) {
  if (!km) {
    return (
      <span className={styles.missing}>
        <abbr title="dato non disponibile">n.d.</abbr>
      </span>
    );
  }
  return formatNumber(km.total);
}

function liftNoun(lifts: number): string {
  if (lifts === 1) {
    return "impianto";
  }
  return "impianti";
}

function OpenNow({ resort, opening, byDate }: { resort: Resort; opening: Opening | null; byDate: boolean }) {
  if (!opening || byDate) {
    return <>{openingText(resort)}</>;
  }
  return <b>{openText(opening)}</b>;
}

interface ResortRowProps {
  resort: Resort;
  meteo: MeteoData | null;
  opening: Opening | null;
  /** Ordinando per data di apertura si legge la data, non lo stato di oggi. */
  byDate: boolean;
  picked: boolean;
  full: boolean;
  onPick: (slug: string) => void;
}

function ResortRow({ resort, meteo, opening, byDate, picked, full, onPick }: ResortRowProps) {
  const { slug, name, area, province, km, lifts, min, max, status } = resort;
  const bar = { "--from": position(min), "--to": position(max) } as CSSProperties;
  return (
    <tr className={cx(styles.row, status === "fermo" && styles.stopped, status === "estivo" && styles.summer)}>
      <th scope="row" className={styles.nameCell}>
        <TransitionLink href={`/comprensori/${slug}`} className={styles.link}>
          {name}
        </TransitionLink>
      </th>
      <td className={styles.area}>{area}, {PROVINCE_NAMES[province]}</td>
      <td className={styles.conditions}><Conditions slug={slug} meteo={meteo} /></td>
      <td className={styles.priceCell}><DayPrice slug={slug} name={name} /></td>
      <td className={cx(styles.number, styles.km)}>
        <Slopes km={km} />
        <span className={styles.mobileLabel}> km</span>
      </td>
      <td className={styles.number}>
        {lifts}
        <span className={styles.mobileLabel}> {liftNoun(lifts)}</span>
      </td>
      <td className={styles.range}>
        <span className="sr-only">
          Da {formatNumber(min)} a {formatNumber(max)} metri
        </span>
        <span className={styles.track} style={{ ...trackStyle, ...bar }} aria-hidden="true">
          <span className={cx(styles.quota, min > HIGH_BASE && styles.quotaEnd)}>
            {formatNumber(min)}–{formatNumber(max)}
          </span>
          <span className={styles.bar} />
        </span>
      </td>
      <td className={styles.opening}><OpenNow resort={resort} opening={opening} byDate={byDate} /></td>
      <td className={styles.pick} aria-label={`Confronto: ${name}`}>
        <label>
          <input type="checkbox" aria-label={`Confronta ${name}`} checked={picked} disabled={full && !picked} onChange={() => onPick(slug)} />
          <span className={styles.pickText} aria-hidden="true">Confronta</span>
        </label>
      </td>
    </tr>
  );
}
