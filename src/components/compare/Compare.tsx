"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { Overlay } from "@/components/ui/Overlay";
import { getResort } from "@/data/resorts";
import { buyLink, dayPrice, formatEuro } from "@/data/skipass";
import { getModel } from "@/data/satellite";
import type { Resort } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { AVALANCHE_LABELS, skyLabel, type MeteoData, type ResortMeteo } from "@/lib/meteo";
import type { Opening } from "@/lib/openings";
import { useMeteo } from "@/store/meteo";
import { useOpenings } from "@/store/openings";
import styles from "./Compare.module.css";

interface Measure {
  label: string;
  value: (resort: Resort, meteo: ResortMeteo | undefined, opening: Opening | null | undefined) => number | null;
  show: (value: number, opening: Opening | null | undefined) => string;
  /** Senza verso non c'è un valore migliore. */
  best?: "alto" | "basso";
}

const MEASURES: Measure[] = [
  { label: "Giornaliero adulto", value: ({ slug }) => dayPrice(slug), show: formatEuro, best: "basso" },
  { label: "Neve in cima", value: (_, meteo) => meteo?.depthTop ?? null, show: (value) => `${value} cm`, best: "alto" },
  { label: "Neve alla base", value: (_, meteo) => meteo?.depthBase ?? null, show: (value) => `${value} cm`, best: "alto" },
  { label: "Fresca in 72 ore", value: (_, meteo) => meteo?.fresh ?? null, show: (value) => `${value} cm`, best: "alto" },
  { label: "Temperatura in cima", value: (_, meteo) => meteo?.top.temperature[0] ?? null, show: (value) => `${value}°` },
  { label: "Vento in cima", value: (_, meteo) => meteo?.top.wind[0] ?? null, show: (value) => `${value} km/h`, best: "basso" },
  { label: "Pericolo valanghe", value: (_, meteo) => meteo?.avalanche ?? null, show: (value) => `${value}, ${AVALANCHE_LABELS[value]}`, best: "basso" },
  { label: "Impianti aperti oggi", value: (_, __, opening) => opening?.lifts?.open ?? null, show: (value, opening) => `${value} su ${opening?.lifts?.total}`, best: "alto" },
  { label: "Piste aperte oggi", value: (_, __, opening) => opening?.slopes?.open ?? null, show: (value, opening) => `${value} su ${opening?.slopes?.total}`, best: "alto" },
  { label: "Piste", value: ({ km }) => km?.total ?? null, show: (value) => `${formatNumber(value)} km`, best: "alto" },
  { label: "Impianti", value: ({ lifts }) => lifts, show: String, best: "alto" },
  { label: "Quota massima", value: ({ max }) => max, show: (value) => `${formatNumber(value)} m`, best: "alto" },
  { label: "Dislivello", value: ({ max, min }) => max - min, show: (value) => `${formatNumber(value)} m`, best: "alto" },
];

function winnerOf(values: (number | null)[], best: Measure["best"]): number | null {
  const known = values.filter((value) => value !== null);
  if (!best || known.length < 2 || new Set(known).size === 1) {
    return null;
  }
  if (best === "alto") {
    return Math.max(...known);
  }
  return Math.min(...known);
}

function Cell({ value, text, wins }: { value: number | null; text: string; wins: boolean }) {
  if (value === null) {
    return <td><abbr title="dato non disponibile">n.d.</abbr></td>;
  }
  return <td data-best={wins || undefined}>{text}{wins && <span className="sr-only"> (migliore)</span>}</td>;
}

function Head({ resort, meteo }: { resort: Resort; meteo: MeteoData | null }) {
  const code = meteo?.resorts[resort.slug]?.top.code[0];
  let sky: ReactNode = "";
  if (code !== undefined) {
    sky = skyLabel(code);
  }
  return (
    <th scope="col">
      <span className={styles.photo}><Image src={getModel(resort.slug).now.src} alt="" fill sizes="33vw" /></span>
      <TransitionLink href={`/comprensori/${resort.slug}`} className={styles.name}>{resort.short}</TransitionLink>
      <span className={styles.sky}>{resort.area}{sky && <>, {sky}</>}</span>
    </th>
  );
}

function Buy({ resort }: { resort: Resort }) {
  const buy = buyLink(resort.slug);
  if (!buy) {
    return <td>Si compra in cassa</td>;
  }
  return <td><a href={buy.href} target="_blank" rel="noopener noreferrer" className={styles.buy}>{buy.label}<span className="sr-only"> di {resort.short} (nuova scheda)</span></a></td>;
}

/** Fino a tre comprensori affiancati; il valore migliore di ogni riga è evidenziato. */
export function Compare({ slugs, open, onClose }: { slugs: readonly string[]; open: boolean; onClose: () => void }) {
  const meteo = useMeteo((state) => state.data);
  const openings = useOpenings((state) => state.data);
  const chosen = slugs.map(getResort).filter((resort) => resort !== undefined);
  return (
    <Overlay open={open} onClose={onClose} label="Confronto fra comprensori" className={styles.panel}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <caption className={`display ${styles.title}`}>A confronto</caption>
          <thead>
            <tr><th scope="col"><span className="sr-only">Voce</span></th>{chosen.map((resort) => <Head key={resort.slug} resort={resort} meteo={meteo} />)}</tr>
          </thead>
          <tbody>
            {MEASURES.map(({ label, value, show, best }) => {
              const values = chosen.map((resort) => value(resort, meteo?.resorts[resort.slug], openings?.resorts[resort.slug]));
              const winner = winnerOf(values, best);
              return (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {values.map((item, i) => <Cell key={chosen[i]!.slug} value={item} text={show(item ?? 0, openings?.resorts[chosen[i]!.slug])} wins={winner !== null && item === winner} />)}
                </tr>
              );
            })}
            <tr><th scope="row">Biglietti</th>{chosen.map((resort) => <Buy key={resort.slug} resort={resort} />)}</tr>
          </tbody>
        </table>
      </div>
    </Overlay>
  );
}
