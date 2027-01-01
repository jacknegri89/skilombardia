"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { useMeteo } from "@/store/meteo";
import styles from "./Notices.module.css";

const moment = new Intl.DateTimeFormat("it-IT", { weekday: "long", hour: "2-digit", minute: "2-digit" });

function subscribe(notify: () => void): () => void {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}

export function OfflineNotice() {
  const pathname = usePathname();
  const online = useOnline();
  const updated = useMeteo((state) => state.data?.updated);
  const old = useMeteo((state) => state.old);
  const load = useMeteo((state) => state.load);

  useEffect(() => {
    if (online && useMeteo.getState().status !== "idle") {
      void load();
    }
  }, [online, load]);

  let text = "";
  if (updated && (!online || old)) {
    text = `Neve e meteo di ${moment.format(new Date(updated))}`;
  }
  if (!online) {
    text = ["Sei offline", text].filter(Boolean).join(" · ");
  }
  return (
    <output className={styles.offline} data-map={pathname === "/" || undefined}>
      {text}
    </output>
  );
}
