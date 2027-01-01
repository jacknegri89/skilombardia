"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FavouriteButton } from "@/components/favourites/FavouriteButton";
import { cx } from "@/components/ui/cx";
import { getResort, resorts } from "@/data/resorts";
import { useExperience, usePreferences } from "@/store/experience";
import styles from "./Header.module.css";
import { ShareButton } from "./ShareButton";
import { TransitionLink } from "./TransitionLink";
import { Wordmark } from "./Wordmark";

/** Quota della prima schermata oltre la quale le schede mostrano la propria barra. */
const HIDE_AFTER = 0.6;

function useScrolledPast(enabled: boolean): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const update = () => setPast(window.scrollY > window.innerHeight * HIDE_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      setPast(false);
    };
  }, [enabled]);
  return enabled && past;
}

function RollingLabel({ children }: { children: string }) {
  return (
    <span className={cx(styles.roll, styles.text)}>
      <span className={styles.rollInner}>
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
    </span>
  );
}

function Counter({ value }: { value: string }) {
  return (
    <span className={styles.roll} aria-hidden="true">
      <span className={styles.rollInner}>
        <span>{value}</span>
        <span>{value}</span>
      </span>
    </span>
  );
}

export function Header() {
  const pathname = usePathname();
  const phase = useExperience((state) => state.phase);
  const menuOpen = useExperience((state) => state.menuOpen);
  const collectionOpen = useExperience((state) => state.collectionOpen);
  const setMenuOpen = useExperience((state) => state.setMenuOpen);
  const setCollectionOpen = useExperience((state) => state.setCollectionOpen);
  const collected = usePreferences((state) => state.collected);
  const favourites = usePreferences((state) => state.favourites);

  const onMap = pathname === "/";
  const finding = pathname === "/dove-scio";
  const saving = pathname === "/preferiti";
  const resort = getResort(pathname.replace("/comprensori/", ""));
  const past = useScrolledPast(resort !== undefined);
  const hidden = past || (onMap && phase !== "map");

  return (
    <header className={cx(styles.header, hidden && styles.hidden)} inert={hidden}>
      <TransitionLink href="/" className={styles.home} aria-label="SkiLombardia, vai alla mappa">
        <Wordmark />
      </TransitionLink>
      <div className={styles.line} aria-hidden="true">
        {resorts.map(({ slug, kind }) => (
          <span key={slug} className={cx(styles.stop, kind === "main" && styles.stopMain, collected.includes(slug) && styles.stopDone)} />
        ))}
      </div>
      {resort && (
        <div className={styles.actions}>
          <FavouriteButton slug={resort.slug} />
          <ShareButton title={resort.name} />
        </div>
      )}
      <nav className={styles.cells} aria-label="Navigazione principale">
        <button type="button" className={styles.cell} onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen}>
          <RollingLabel>Comprensori</RollingLabel>
        </button>
        <TransitionLink href="/dove-scio" className={cx(styles.cell, finding && styles.active)} aria-current={(finding && "page") || undefined}>
          <RollingLabel>Dove scio?</RollingLabel>
        </TransitionLink>
        <TransitionLink href="/" className={cx(styles.cell, onMap && styles.active)} aria-current={(onMap && "page") || undefined}>
          <RollingLabel>Mappa 3D</RollingLabel>
        </TransitionLink>
        <TransitionLink href="/preferiti" className={cx(styles.cell, styles.saved, saving && styles.active)} aria-current={(saving && "page") || undefined} aria-label={`Preferiti: ${favourites.length} salvati`}>
          <svg className={styles.icon} viewBox="0 0 24 24" data-full={favourites.length > 0 || undefined} aria-hidden="true">
            <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z" />
          </svg>
          {favourites.length > 0 && favourites.length}
        </TransitionLink>
        <button
          type="button"
          className={cx(styles.cell, styles.counter, resort && styles.spare)}
          onClick={() => setCollectionOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={collectionOpen}
          aria-label={`${collected.length}/${resorts.length} spille, apri la collezione`}
        >
          <Counter value={`${collected.length}/${resorts.length}`} />
          <small aria-hidden="true">spille</small>
        </button>
      </nav>
    </header>
  );
}
