import { useSyncExternalStore } from "react";
import { usePreferences } from "./experience";

const subscribe = (notify: () => void) => usePreferences.persist.onFinishHydration(notify);
const isReady = () => usePreferences.persist.hasHydrated();

/** Falso finché non si leggono i preferiti salvati nel browser: prima di allora un elenco vuoto non vuol dire nulla. */
export function useSavedReady(): boolean {
  return useSyncExternalStore(subscribe, isReady, () => false);
}
