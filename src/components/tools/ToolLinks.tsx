"use client";

import { usePathname } from "next/navigation";
import { TransitionLink } from "@/components/shell/TransitionLink";
import styles from "./ToolLinks.module.css";

export const TOOLS = [
  { href: "/quando", name: "Quando vado?", text: "Il giorno migliore della settimana, comprensorio per comprensorio" },
  { href: "/webcam", name: "Tutte le webcam", text: "Le piste dal vivo, una sotto l'altra" },
  { href: "/uscita", name: "Organizza un'uscita", text: "Un link con posto, giorno e ritrovo da mandare agli amici" },
  { href: "/stagionale", name: "Conviene lo stagionale?", text: "Da quale giornata in poi si ripaga" },
] as const;

/** Gli strumenti del sito, sopra il fondo di ogni pagina; quello aperto non si ripete. */
export function ToolLinks() {
  const current = usePathname();
  return (
    <nav className={styles.tools} aria-label="Altri strumenti">
      <ul>
        {TOOLS.filter(({ href }) => href !== current).map(({ href, name, text }) => (
          <li key={href}>
            <TransitionLink href={href}><b>{name}</b><span>{text}</span></TransitionLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
