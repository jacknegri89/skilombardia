import { beforeEach, describe, expect, it } from "vitest";
import { CITIES } from "@/data/cities";
import { resorts } from "@/data/resorts";
import { declutter, type Tag } from "@/experience/map/declutter";
import { driveFrom, durationText } from "@/lib/drive";
import { useExperience, usePreferences } from "@/store/experience";

const tag = (x: number, y = 0): Tag => ({ x, y, full: 100, short: 40, above: 13, below: 13 });

describe("etichette sulla mappa", () => {
  it("chi arriva dopo rinuncia al nome, poi al valore", () => {
    expect(declutter([tag(0), tag(85), tag(20)])).toEqual(["nome", "valore", "punto"]);
  });

  it("lontane fra loro tengono tutte il nome", () => {
    expect(declutter([tag(0), tag(200), tag(0, 60)])).toEqual(["nome", "nome", "nome"]);
  });
});

describe("tempi di guida", () => {
  it("ogni comprensorio aperto d'inverno si raggiunge da ogni città", () => {
    for (const { slug } of resorts.filter(({ status }) => status === "attivo")) {
      for (const city of Object.keys(CITIES)) {
        const drive = driveFrom(city, slug);
        expect(drive, `${city} → ${slug}`).not.toBeNull();
        expect(drive!.minutes).toBeGreaterThan(5);
        expect(drive!.minutes).toBeLessThan(360);
      }
    }
  });

  it("per Livigno non passa dalla Forcola, chiusa d'inverno", () => {
    expect(driveFrom("Sondrio", "livigno")!.minutes).toBeGreaterThan(driveFrom("Sondrio", "bormio")!.minutes);
  });

  it("senza una città nota non inventa un tempo", () => {
    expect(driveFrom(null, "livigno")).toBeNull();
    expect(driveFrom("Torino", "livigno")).toBeNull();
  });

  it("scrive ore e minuti", () => {
    expect([45, 60, 135].map(durationText)).toEqual(["45 min", "1 h", "2 h 15 min"]);
  });
});

describe("preferiti e giro guidato", () => {
  beforeEach(() => {
    usePreferences.setState({ favourites: [] });
    useExperience.setState({ tour: null, selected: null, tourArrived: false });
  });

  it("la stella aggiunge e toglie", () => {
    const { toggleFavourite } = usePreferences.getState();
    toggleFavourite("livigno");
    toggleFavourite("aprica");
    toggleFavourite("livigno");
    expect(usePreferences.getState().favourites).toEqual(["aprica"]);
  });

  it("aprire una tappa chiude il giro", () => {
    useExperience.getState().setTour(3);
    useExperience.getState().select("livigno");
    expect(useExperience.getState().tour).toBeNull();
  });
});
