import { create } from "zustand";
import type { MeteoData } from "@/lib/meteo";

type Status = "idle" | "loading" | "ready" | "error";

interface MeteoState {
  data: MeteoData | null;
  status: Status;
  /** Dato di molte ore fa: arriva dalla copia offline e va datato. */
  old: boolean;
  load: () => Promise<void>;
}

const STALE_MS = 30 * 60 * 1000;
const OLD_MS = 6 * 60 * 60 * 1000;

export const useMeteo = create<MeteoState>()((set, get) => ({
  data: null,
  status: "idle",
  old: false,
  load: async () => {
    const { status, data } = get();
    const fresh = data && Date.now() - Date.parse(data.updated) < STALE_MS;
    if (status === "loading" || fresh) {
      return;
    }
    set({ status: "loading" });
    try {
      const response = await fetch("/api/meteo");
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const received = (await response.json()) as MeteoData;
      set({ data: received, status: "ready", old: Date.now() - Date.parse(received.updated) > OLD_MS });
    } catch (error) {
      console.error("Meteo non disponibile", error);
      set({ status: "error" });
    }
  },
}));
