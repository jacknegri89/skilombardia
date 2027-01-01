import { useSyncExternalStore } from "react";

function subscribe(notify: () => void): () => void {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

/** Quello che segue il cancelletto nell'indirizzo; null finché la pagina arriva dal server, che non lo riceve. */
export function useHash(): string | null {
  return useSyncExternalStore<string | null>(subscribe, () => window.location.hash, () => null);
}
