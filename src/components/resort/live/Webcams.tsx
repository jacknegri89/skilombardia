"use client";

import Image from "next/image";
import { useState } from "react";
import { cx } from "@/components/ui/cx";
import type { Webcam } from "@/data/skipass";
import type { SatellitePhoto } from "@/data/types";
import { formatDate } from "@/lib/format";
import styles from "./Live.module.css";

interface WebcamsProps {
  name: string;
  webcams: readonly Webcam[];
  satellite: SatellitePhoto;
  className?: string;
}

function hostOf(cam: Webcam): string {
  const source = cam.pageUrl ?? cam.imageUrl ?? cam.embedUrl;
  if (!source) {
    return "";
  }
  return new URL(source).hostname.replace(/^www\./, "");
}

/** Immagine letta dal server del gestore: se non risponde resta il collegamento alla sua pagina. */
export function Camera({ cam }: { cam: Webcam }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const showImage = cam.imageUrl !== null && !failed;

  return (
    <figure className={styles.cam}>
      <div className={styles.view}>
        {playing && cam.embedUrl && <iframe src={cam.embedUrl} title={`Webcam ${cam.name}`} allow="autoplay; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />}
        {!playing && showImage && (
          // oxlint-disable-next-line nextjs/no-img-element -- fotogramma dal vivo: ottimizzarlo vorrebbe dire copiarlo e servirlo vecchio
          <img src={cam.imageUrl!} alt={`Webcam ${cam.name}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
        )}
        {!playing && cam.embedUrl && <button type="button" onClick={() => setPlaying(true)}>Guarda dal vivo<span className="sr-only">: {cam.name}</span></button>}
        {!playing && !cam.embedUrl && !showImage && cam.pageUrl && <a href={cam.pageUrl} target="_blank" rel="noopener noreferrer">Apri la webcam<span className="sr-only"> {cam.name} (nuova scheda)</span></a>}
      </div>
      <figcaption>
        <b>{cam.name}</b>
        {cam.pageUrl && <a href={cam.pageUrl} target="_blank" rel="noopener noreferrer">{hostOf(cam)}</a>}
        {!cam.pageUrl && <span>{hostOf(cam)}</span>}
      </figcaption>
    </figure>
  );
}

export function Webcams({ name, webcams, satellite, className }: WebcamsProps) {
  return (
    <div className={cx(styles.webcams, className)}>
      {webcams.map((cam) => <Camera key={cam.name} cam={cam} />)}
      <figure className={styles.cam}>
        <div className={styles.view}>
          <Image src={satellite.src} alt={`${name} visto dal satellite: il bianco è neve, il verde scuro è bosco`} fill sizes="(max-width: 48rem) 100vw, 40vw" />
        </div>
        <figcaption>
          <b>Dal satellite, {formatDate(satellite.date)}</b>
          <a href="https://dataspace.copernicus.eu/" target="_blank" rel="noopener noreferrer">Copernicus Sentinel-2</a>
        </figcaption>
      </figure>
    </div>
  );
}
