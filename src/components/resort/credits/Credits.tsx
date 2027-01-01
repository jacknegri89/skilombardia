import type { ResortPhoto } from "@/data/types";
import styles from "./Credits.module.css";

interface CreditsProps {
  photos: readonly ResortPhoto[];
  sources: readonly string[];
}

/** Le licenze Creative Commons chiedono autore, licenza e collegamento all'originale. */
export function Credits({ photos, sources }: CreditsProps) {
  if (photos.length === 0 && sources.length === 0) {
    return null;
  }
  return (
    <details className={styles.credits}>
      <summary>Crediti fotografici e fonti</summary>
      <div className={styles.columns}>
        {photos.length > 0 && (
          <ul aria-label="Crediti fotografici">
            {photos.map((photo) => (
              <li key={photo.src}>
                <a href={photo.sourceUrl}>{photo.alt}</a>, {photo.author}, <License photo={photo} />
              </li>
            ))}
          </ul>
        )}
        {sources.length > 0 && (
          <ul aria-label="Fonti dei testi">
            {sources.map((source) => (
              <li key={source}>
                <Source value={source} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}

function License({ photo }: { photo: ResortPhoto }) {
  if (photo.licenseUrl) {
    return <a href={photo.licenseUrl}>{photo.license}</a>;
  }
  return photo.license;
}

function Source({ value }: { value: string }) {
  if (URL.canParse(value)) {
    return <a href={value}>{value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>;
  }
  return value;
}
