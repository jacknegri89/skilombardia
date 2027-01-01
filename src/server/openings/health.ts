import type { OpeningProblem } from "@/lib/openings";
import { isPlausible, type Parsed } from "./parse";

/** Null quando si legge tutto quello che il gestore di solito pubblica. */
export function problemOf(parsed: Parsed, only?: "lifts" | "slopes"): OpeningProblem | null {
  if (!isPlausible(parsed)) {
    return "pagina";
  }
  if (!only && (!parsed.lifts || !parsed.slopes)) {
    return "voce";
  }
  return null;
}
