import { create } from "zustand";
import type { OpeningsData } from "@/lib/openings";

interface OpeningsState {
  data: OpeningsData | null;
  status: "idle" | "loading" | "ready" | "error";
  load: () => Promise<void>;
}

const STALE_MS = 15 * 60 * 1000;
/** Le aperture cambiano ogni mattina: una copia offline del giorno prima sarebbe sbagliata. */
const OLD_MS = 10 * 60 * 60 * 1000;

export const useOpenings = create<OpeningsState>()((set, get) => ({
  data: null,
  status: "idle",
  load: async () => {
    const { status, data } = get();
    const fresh = data && Date.now() - Date.parse(data.updated) < STALE_MS;
    if (status === "loading" || fresh) {
      return;
    }
    set({ status: "loading" });
    try {
      const response = await fetch("/api/aperture");
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const received = (await response.json()) as OpeningsData;
      if (Date.now() - Date.parse(received.updated) > OLD_MS) {
        throw new Error("copia troppo vecchia");
      }
      set({ data: received, status: "ready" });
    } catch (error) {
      console.error("Aperture non disponibili", error);
      set({ status: "error" });
    }
  },
}));
