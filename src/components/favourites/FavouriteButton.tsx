"use client";

import { cx } from "@/components/ui/cx";
import { getResort } from "@/data/resorts";
import { usePreferences } from "@/store/experience";
import styles from "./FavouriteButton.module.css";

interface FavouriteButtonProps {
  slug: string;
  /** Accanto alla stella c'è posto per il testo. */
  labelled?: boolean;
  className?: string | undefined;
}

export function FavouriteButton({ slug, labelled = false, className }: FavouriteButtonProps) {
  const saved = usePreferences((state) => state.favourites.includes(slug));
  const toggle = usePreferences((state) => state.toggleFavourite);
  const name = getResort(slug)?.short;
  let text = "Salva";
  if (saved) {
    text = "Salvato";
  }
  return (
    <button
      type="button"
      className={cx(styles.star, labelled && styles.labelled, className)}
      aria-pressed={saved}
      aria-label={`${name} nei preferiti`}
      onClick={() => toggle(slug)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z" /></svg>
      {labelled && <span aria-hidden="true">{text}</span>}
    </button>
  );
}
