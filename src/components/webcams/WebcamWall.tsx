"use client";

import { FavouriteButton } from "@/components/favourites/FavouriteButton";
import { LiveLoader } from "@/components/resort/live/LiveLoader";
import { NowLine } from "@/components/resort/live/Now";
import { Camera } from "@/components/resort/live/Webcams";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { resorts } from "@/data/resorts";
import { getSkipass, type Webcam } from "@/data/skipass";
import { usePreferences } from "@/store/experience";
import { useSavedReady } from "@/store/useSavedReady";
import styles from "./WebcamWall.module.css";

/** Prima chi mostra già il fotogramma: gli altri si aprono solo con un tocco. */
const stillFirst = (webcams: readonly Webcam[]) => webcams.toSorted((a, b) => Number(b.imageUrl !== null) - Number(a.imageUrl !== null));

const filmed = resorts
  .map((resort) => ({ resort, webcams: stillFirst(getSkipass(resort.slug).webcams) }))
  .filter(({ webcams }) => webcams.length > 0)
  .toSorted((a, b) => Number(b.webcams[0]?.imageUrl !== null) - Number(a.webcams[0]?.imageUrl !== null));
const unfilmed = resorts.filter(({ slug }) => getSkipass(slug).webcams.length === 0);
const total = filmed.reduce((sum, { webcams }) => sum + webcams.length, 0);

/** Tutte le webcam dei gestori, con i comprensori seguiti in cima. */
export function WebcamWall() {
  const favourites = usePreferences((state) => state.favourites);
  const ready = useSavedReady();
  const sorted = filmed.toSorted((a, b) => Number(favourites.includes(b.resort.slug)) - Number(favourites.includes(a.resort.slug)));

  return (
    <div className={styles.page}>
      <LiveLoader />
      <h1 className={cx("display", styles.title)}>Webcam</h1>
      <p className={styles.lead}>{total} webcam di {filmed.length} comprensori, lette adesso dai siti dei gestori. Tocca la stella per portare un comprensorio in cima.</p>
      <ul className={styles.wall} data-ready={ready}>
        {sorted.map(({ resort, webcams }) => (
          <li key={resort.slug} className={styles.resort}>
            <div className={styles.name}>
              <h2><TransitionLink href={`/comprensori/${resort.slug}`}>{resort.short}</TransitionLink></h2>
              <FavouriteButton slug={resort.slug} />
              <NowLine slug={resort.slug} className={styles.now} />
            </div>
            <div className={styles.cams}>{webcams.map((cam) => <Camera key={cam.name} cam={cam} />)}</div>
          </li>
        ))}
      </ul>
      <p className={styles.without}>
        Senza webcam pubblicate dal gestore: {unfilmed.map(({ slug, short }, i) => (
          <span key={slug}>{i > 0 && ", "}<TransitionLink href={`/comprensori/${slug}`}>{short}</TransitionLink></span>
        ))}.
      </p>
    </div>
  );
}
