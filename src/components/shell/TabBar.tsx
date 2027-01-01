"use client";

import { usePathname } from "next/navigation";
import { useExperience, usePreferences } from "@/store/experience";
import styles from "./TabBar.module.css";
import { TransitionLink } from "./TransitionLink";

const TABS = [
  { href: "/", label: "Mappa", icon: "M2 20l7.5-14 4.5 8 2.5-4L22 20z" },
  { href: "/comprensori", label: "Elenco", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/dove-scio", label: "Dove scio?", icon: "M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5" },
  { href: "/preferiti", label: "Preferiti", icon: "M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z" },
] as const;

function isCurrent(href: string, pathname: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname.startsWith(href);
}

/** Navigazione del telefono: quattro voci con il nome, sempre nello stesso posto. */
export function TabBar() {
  const pathname = usePathname();
  const hidden = useExperience((state) => state.phase !== "map") && pathname === "/";
  const saved = usePreferences((state) => state.favourites.length);
  return (
    <nav className={styles.bar} data-hidden={hidden} inert={hidden} aria-label="Navigazione rapida">
      {TABS.map(({ href, label, icon }) => (
        <TransitionLink key={href} href={href} className={styles.tab} aria-current={(isCurrent(href, pathname) && "page") || undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
          <span>{label}</span>
          {href === "/preferiti" && saved > 0 && <b className={styles.badge}>{saved}<span className="sr-only"> salvati</span></b>}
        </TransitionLink>
      ))}
    </nav>
  );
}
