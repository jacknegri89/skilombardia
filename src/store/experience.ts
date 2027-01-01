import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ALERT_CM, todayInItaly, type Threshold } from "@/lib/snow";

export type Phase = "loading" | "intro" | "map";
export const VEHICLES = ["gatto", "cabinovia", "sciatore"] as const;
export type Vehicle = (typeof VEHICLES)[number];

/** Che cosa raccontano i segnaposto sulla mappa. */
export const LAYERS = ["tappe", "meteo", "neve", "skipass", "valanghe"] as const;
export type Layer = (typeof LAYERS)[number];

interface ExperienceState {
  phase: Phase;
  /** Avanzamento reale del caricamento, 0-100. */
  progress: number;
  /** Tappa aperta sulla mappa (cartolina). */
  selected: string | null;
  layer: Layer;
  /** Ore da adesso mostrate sulla mappa, 0-47. */
  hour: number;
  /** Tappa del giro guidato, da 0 a 11; null quando la mappa è libera. */
  tour: number | null;
  /** Vero quando il veicolo è fermo alla tappa del giro. */
  tourArrived: boolean;
  /** Vero quando la mappa è abbastanza vicina da disegnare piste e impianti. */
  slopesShown: boolean;
  menuOpen: boolean;
  collectionOpen: boolean;
  setPhase: (phase: Phase) => void;
  setProgress: (progress: number) => void;
  select: (slug: string | null) => void;
  setLayer: (layer: Layer) => void;
  setHour: (hour: number) => void;
  setTour: (tour: number | null) => void;
  setTourArrived: (arrived: boolean) => void;
  setSlopesShown: (shown: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setCollectionOpen: (open: boolean) => void;
}

export const useExperience = create<ExperienceState>()((set) => ({
  phase: "loading",
  progress: 0,
  selected: null,
  layer: "meteo",
  hour: 0,
  tour: null,
  tourArrived: false,
  slopesShown: false,
  menuOpen: false,
  collectionOpen: false,
  setPhase: (phase) => set({ phase }),
  setProgress: (progress) => set({ progress }),
  select: (selected) => set({ selected, tour: null }),
  setLayer: (layer) => set({ layer }),
  setHour: (hour) => set({ hour }),
  setTour: (tour) => set({ tour, tourArrived: false }),
  setTourArrived: (tourArrived) => set({ tourArrived }),
  setSlopesShown: (slopesShown) => set({ slopesShown }),
  setMenuOpen: (menuOpen) => set({ menuOpen, collectionOpen: false }),
  setCollectionOpen: (collectionOpen) => set({ collectionOpen, menuOpen: false }),
}));

interface PreferencesState {
  vehicle: Vehicle;
  /** Slug dei comprensori visitati: ognuno vale una spilla. */
  collected: string[];
  /** Slug dei comprensori seguiti, salvati solo in questo browser. */
  favourites: string[];
  /** Ultimo avviso neve chiuso (vedi alertKey). */
  snowSeen: string;
  /** Chi cura il sito chiede qui di sapere quando un gestore non si legge più. */
  watchOperators: boolean;
  /** Ultimo avviso sui gestori chiuso (vedi problemsKey). */
  problemsSeen: string;
  /** Da quanti centimetri avvisare. */
  snowCm: Threshold;
  /** Vero per avere una notifica anche quando un preferito riapre. */
  openingPush: boolean;
  /** Iscrizione alle notifiche com'è nell'archivio online (`wanted`: vedi pushClient); null se sono spente. */
  push: { endpoint: string; wanted: string } | null;
  /** Inviti a cui si è risposto «Ci sono», per chiave di answerKey: `token` serve a ritirarsi. */
  answers: Record<string, { name: string; token: string }>;
  setVehicle: (vehicle: Vehicle) => void;
  collect: (slug: string) => void;
  toggleFavourite: (slug: string) => void;
  dismissSnow: (key: string) => void;
  setWatchOperators: (watch: boolean) => void;
  dismissProblems: (key: string) => void;
  setSnowCm: (cm: Threshold) => void;
  setOpeningPush: (on: boolean) => void;
  setPush: (push: PreferencesState["push"]) => void;
  setAnswer: (key: string, answer: { name: string; token: string } | null) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      vehicle: "gatto",
      collected: [],
      favourites: [],
      snowSeen: "",
      watchOperators: false,
      problemsSeen: "",
      snowCm: ALERT_CM,
      openingPush: true,
      push: null,
      answers: {},
      setVehicle: (vehicle) => set({ vehicle }),
      collect: (slug) =>
        set((state) => {
          if (state.collected.includes(slug)) {
            return state;
          }
          return { collected: [...state.collected, slug] };
        }),
      toggleFavourite: (slug) =>
        set(({ favourites }) => {
          if (favourites.includes(slug)) {
            return { favourites: favourites.filter((item) => item !== slug) };
          }
          return { favourites: [...favourites, slug] };
        }),
      dismissSnow: (snowSeen) => set({ snowSeen }),
      setWatchOperators: (watchOperators) => set({ watchOperators, problemsSeen: "" }),
      dismissProblems: (problemsSeen) => set({ problemsSeen }),
      setSnowCm: (snowCm) => set({ snowCm }),
      setOpeningPush: (openingPush) => set({ openingPush }),
      setPush: (push) => set({ push }),
      setAnswer: (key, answer) =>
        set((state) => {
          // Le chiavi cominciano con il giorno: le uscite passate si dimenticano anche qui.
          const kept = Object.entries(state.answers).filter(([other]) => other !== key && other >= todayInItaly());
          if (answer) {
            kept.push([key, answer]);
          }
          return { answers: Object.fromEntries(kept) };
        }),
    }),
    // L'idratazione parte dopo il mount (vedi Providers) per non divergere dall'HTML statico.
    { name: "skilombardia", skipHydration: true },
  ),
);
