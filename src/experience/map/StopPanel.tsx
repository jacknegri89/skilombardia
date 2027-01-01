"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FavouriteButton } from "@/components/favourites/FavouriteButton";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { useNarrow } from "@/components/ui/useMediaQuery";
import { measureEm } from "@/components/resort/shared/fit";
import { cssVars } from "@/components/resort/shared/theme";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { getNeighbours, getResort } from "@/data/resorts";
import { buyLink, dayPrice, formatEuro, getSkipass } from "@/data/skipass";
import type { Resort, ResortPhoto } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { skyLabel } from "@/lib/meteo";
import { openText, readTime } from "@/lib/openings";
import { useExperience } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import { useOpenings } from "@/store/openings";
import styles from "./Controls.module.css";
import { isNight } from "./daylight";

function kindLabel(resort: Resort): string {
  if (resort.status === "fermo") {
    return "Impianti fermi";
  }
  if (resort.status === "estivo") {
    return "Sci estivo";
  }
  if (resort.km) {
    return `${formatNumber(resort.km.total)} km di piste`;
  }
  return `${resort.lifts} impianti`;
}

function NowAt({ slug }: { slug: string }) {
  const data = useMeteo((state) => state.data);
  const hour = useExperience((state) => state.hour);
  const weather = data?.resorts[slug];
  if (!weather) {
    return null;
  }
  const code = weather.top.code[hour] ?? 0;
  return (
    <>
      <div className={styles.now}>
        <WeatherIcon code={code} night={isNight(data.hours[hour])} />
        <div>
          <strong>{weather.top.temperature[hour]}° in cima</strong>
          <span>{skyLabel(code)}, vento {weather.top.wind[hour]} km/h</span>
        </div>
        <div>
          <strong>{weather.base.temperature[hour]}°</strong>
          <span>alla base</span>
        </div>
      </div>
      <dl className={styles.depth}>
        <div><dt>Neve in cima</dt><dd>{weather.depthTop} cm</dd></div>
        <div><dt>Neve alla base</dt><dd>{weather.depthBase} cm</dd></div>
        <div><dt>Fresca in 72 ore</dt><dd>{weather.fresh} cm</dd></div>
      </dl>
    </>
  );
}

/** Sul telefono bastano tre dati: il resto sta nei dettagli. */
function Brief({ slug }: { slug: string }) {
  const data = useMeteo((state) => state.data);
  const hour = useExperience((state) => state.hour);
  const lifts = useOpenings((state) => state.data?.resorts[slug]?.lifts);
  const weather = data?.resorts[slug];
  return (
    <ul className={styles.brief}>
      {weather && (
        <li>
          <WeatherIcon code={weather.top.code[hour] ?? 0} night={isNight(data.hours[hour])} />
          <b>{weather.top.temperature[hour]}°</b><span className="sr-only"> in cima</span>
        </li>
      )}
      {weather && <li><b>{weather.depthTop} cm</b> di neve</li>}
      {lifts && <li><b>{lifts.open} su {lifts.total}</b> impianti</li>}
    </ul>
  );
}

function OpenAt({ resort: { slug, status } }: { resort: Resort }) {
  const data = useOpenings((state) => state.data);
  const opening = data?.resorts[slug];
  const { statusUrl } = getSkipass(slug);
  if (!opening && data && statusUrl && status === "attivo") {
    return (
      <p className={styles.openings}>
        <a href={statusUrl} target="_blank" rel="noopener noreferrer">Impianti e piste aperti: guarda sul sito del gestore<span className="sr-only"> (nuova scheda)</span></a>
      </p>
    );
  }
  if (!opening) {
    return null;
  }
  return (
    <p className={styles.openings}>
      <b>Aperti oggi</b>
      <span>{openText(opening)}</span>
      <a href={opening.source} target="_blank" rel="noopener noreferrer">gestore, ore {readTime(opening.read)}<span className="sr-only"> (nuova scheda)</span></a>
    </p>
  );
}

function Actions({ resort, brief, narrow }: { resort: Resort; brief: boolean; narrow: boolean }) {
  const price = dayPrice(resort.slug);
  const buy = buyLink(resort.slug);
  const { season } = getSkipass(resort.slug);
  const priced = brief && buy && price !== null;
  let label = buy?.label;
  if (priced) {
    label = `Skipass ${formatEuro(price)}`;
  }
  return (
    <div className={styles.actions}>
      {price !== null && !priced && <p className={styles.price}><span>Adulti, un giorno di festa, {season}</span><b>{formatEuro(price)}</b></p>}
      {buy && <a href={buy.href} target="_blank" rel="noopener noreferrer" className={styles.buy}>{label}<span className="sr-only"> di {resort.short} (nuova scheda)</span></a>}
      <TransitionLink href={`/comprensori/${resort.slug}`} className={styles.explore}>Esplora<span className={cx(narrow && "sr-only")}> {resort.short}</span></TransitionLink>
    </div>
  );
}

function Panel({ resort, cover }: { resort: Resort; cover: ResortPhoto | null }) {
  const root = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const select = useExperience((state) => state.select);
  const neighbours = getNeighbours(resort.slug)!;
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const brief = narrow && !open;

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        gsap.from(root.current, { xPercent: 12, y: 40, autoAlpha: 0, duration: 0.9, delay: 0.45, ease: "neve" });
        gsap.from("img", { scale: 1.25, duration: 1.8, delay: 0.45, ease: "neve" });
      });
    },
    { scope: root },
  );

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={root} className={styles.sheet}>
      <div className={styles.scroll}>
        <div className={cx(narrow && styles.plain, !narrow && styles.photo)}>
          {cover && !narrow && <Image src={cover.src} alt={cover.alt} fill sizes="(max-width: 56.19rem) 100vw, 27rem" priority />}
          <header>
            <h2 className="display" style={cssVars({ "--em": measureEm(resort.short, 125) })}>{resort.short}</h2>
            {narrow && <p>{resort.area}, {kindLabel(resort)}</p>}
            {!narrow && <p>{resort.area}, {formatNumber(resort.min)}–{formatNumber(resort.max)} m, {kindLabel(resort)}</p>}
          </header>
          <FavouriteButton slug={resort.slug} className={styles.star} />
          <button ref={closeButton} type="button" className={styles.close} onClick={() => select(null)} aria-label="Chiudi e torna alla mappa">×</button>
        </div>
        {brief && <Brief slug={resort.slug} />}
        {!brief && <div id="dettagli-tappa"><NowAt slug={resort.slug} /><OpenAt resort={resort} /></div>}
        <Actions resort={resort} brief={brief} narrow={narrow} />
      </div>
      <div className={styles.stops} data-brief={narrow}>
        <button type="button" onClick={() => select(neighbours.prev.slug)} aria-label={`Tappa precedente: ${neighbours.prev.short}`}>←{!narrow && ` ${neighbours.prev.short}`}</button>
        {narrow && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open && "Meno dettagli"}{!open && "Più dettagli"}</button>}
        <button type="button" onClick={() => select(neighbours.next.slug)} aria-label={`Tappa successiva: ${neighbours.next.short}`}>{!narrow && `${neighbours.next.short} `}→</button>
      </div>
    </div>
  );
}

export function StopPanel({ covers }: { covers: Record<string, ResortPhoto | null> }) {
  const selected = useExperience((state) => state.selected);
  const select = useExperience((state) => state.select);
  const menuOpen = useExperience((state) => state.menuOpen || state.collectionOpen);
  const resort = getResort(selected ?? "");

  useEffect(() => {
    const neighbours = getNeighbours(selected ?? "");
    if (!neighbours || menuOpen) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        select(null);
      }
      if (event.key === "ArrowLeft") {
        select(neighbours.prev.slug);
      }
      if (event.key === "ArrowRight") {
        select(neighbours.next.slug);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, select, menuOpen]);

  if (!resort) {
    return null;
  }
  return (
    <dialog open className={styles.stop} aria-label={resort.name}>
      <Panel key={resort.slug} resort={resort} cover={covers[resort.slug] ?? null} />
    </dialog>
  );
}
