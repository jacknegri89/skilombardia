import { describe, expect, it } from "vitest";
import { getResort } from "@/data/resorts";
import { dayReasons, firstUsefulDay, freshOn, planWeek } from "@/lib/best-day";
import { addDays, daysBetween, isDate, longDate, shortDate } from "@/lib/days";
import type { DailyForecast, MeteoData, ResortMeteo } from "@/lib/meteo";
import { MEETING_MAX, newCode, readOuting, writeOuting } from "@/lib/outing";
import { getSkipass } from "@/data/skipass";
import { judgeSeason, seasonOffers } from "@/lib/season";

const TODAY = "2027-01-01";
const day = (i: number, part: Partial<DailyForecast> = {}): DailyForecast => ({ date: addDays(TODAY, i), code: 3, min: -8, max: -2, snow: 0, wind: 20, ...part });

function meteo(daily: DailyForecast[], fresh = 0): ResortMeteo {
  const series = { temperature: [], code: [], wind: [] };
  return { top: series, base: series, depthTop: 60, depthBase: 10, fresh, freezing: null, avalanche: null, daily };
}
const data = (resorts: Record<string, ResortMeteo>) => ({ resorts }) as unknown as MeteoData;

describe("giorno migliore", () => {
  it("premia sole, neve fresca e poco vento", () => {
    const [week] = planWeek(data({ livigno: meteo([day(0), day(1, { code: 0 }), day(2, { wind: 90 })]) }), "equilibrio", TODAY);
    expect(week!.best.date).toBe("2027-01-02");
    expect(week!.days[2]!.score).toBeLessThan(week!.days[0]!.score!);
  });

  it("con lo stesso meteo cambia giorno secondo il gusto", () => {
    const weather = data({ livigno: meteo([day(0, { code: 0 }), day(1, { code: 73, snow: 25 })]) });
    expect(planWeek(weather, "sole", TODAY)[0]!.best.date).toBe("2027-01-01");
    expect(planWeek(weather, "neve", TODAY)[0]!.best.date).toBe("2027-01-02");
  });

  it("scarta i giorni passati, quelli prima dell'apertura e chi è chiuso", () => {
    const closed = ["pian-del-poggio"].filter((slug) => getResort(slug)?.status !== "attivo");
    const readings = Object.fromEntries(["livigno", ...closed].map((slug) => [slug, meteo([day(-1, { code: 0 }), day(0)])]));
    const weeks = planWeek(data(readings), "sole", TODAY);
    expect(weeks.map(({ resort }) => resort.slug)).toEqual(["livigno"]);
    expect(weeks[0]!.days).toHaveLength(1);
    expect(planWeek(data({ livigno: meteo([day(0, { date: "2026-08-01" })]) }), "sole", "2026-08-01")).toEqual([]);
  });

  it("dal primo pomeriggio parte da domani", () => {
    expect(firstUsefulDay(new Date("2027-01-01T11:59:00Z"))).toBe("2027-01-01");
    expect(firstUsefulDay(new Date("2027-01-01T12:00:00Z"))).toBe("2027-01-02");
    expect(firstUsefulDay(new Date("2027-01-01T23:30:00Z"))).toBe("2027-01-02");
  });

  it("conta la neve degli ultimi tre giorni", () => {
    const weather = meteo([day(0, { snow: 5 }), day(1, { snow: 10 }), day(2), day(3), day(4)], 30);
    expect([0, 1, 2, 3, 4].map((i) => freshOn(weather, i))).toEqual([30, 30, 20, 10, 0]);
  });

  it("regge una copia offline senza vento", () => {
    const { wind: _, ...old } = day(0);
    const [week] = planWeek(data({ livigno: meteo([old]) }), "equilibrio", TODAY);
    expect(week!.best.wind).toBeNull();
    expect(dayReasons(week!.best).join()).not.toContain("vento");
  });
});

describe("date", () => {
  it("scrive e conta i giorni", () => {
    expect(longDate("2027-01-02")).toBe("sabato 2 gennaio");
    expect(shortDate("2027-01-02")).toBe("sab 2");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(daysBetween("2026-12-31", "2027-01-02")).toBe(2);
  });

  it("riconosce le date inventate", () => {
    expect(isDate("2028-02-29")).toBe(true);
    for (const wrong of ["2027-02-30", "2027-13-01", "2027-1-1", "", "oggi"]) {
      expect(isDate(wrong)).toBe(false);
    }
  });
});

describe("stagionale", () => {
  it("usa il prezzo pieno: niente residenti né promozioni", () => {
    const priceOf = (slug: string) => seasonOffers.find(({ resort }) => resort.slug === slug)?.season;
    for (const slug of ["conca-dell-alben", "pescegallo"]) {
      const passes = getSkipass(slug).prices.filter(({ kind }) => kind === "stagionale").map(({ euro }) => euro);
      expect(priceOf(slug)).toBe(Math.max(...passes));
    }
  });

  it("dalla giornata indicata in poi conviene, da quella prima no", () => {
    for (const crowd of ["festivi", "misti", "feriali"] as const) {
      for (const { resort, breakEven } of judgeSeason(1, crowd)) {
        const savingAt = (days: number) => judgeSeason(days, crowd).find((item) => item.resort === resort)!.saving;
        expect(savingAt(breakEven)).toBeGreaterThanOrEqual(0);
        expect(savingAt(breakEven - 1)).toBeLessThanOrEqual(0);
      }
    }
  });

  it("ordina per risparmio e salta chi non ha il giornaliero", () => {
    const savings = judgeSeason(15, "festivi").map(({ saving }) => saving);
    expect(savings).toEqual(savings.toSorted((a, b) => b - a));
    expect(judgeSeason(15, "festivi").some(({ resort }) => resort.slug === "montecampione")).toBe(false);
  });
});

describe("invito", () => {
  it("va e torna dall'indirizzo", () => {
    const outing = { date: "2027-01-16", time: "07:30", meeting: "Bar Città & amici #1, 50% di sconto", group: newCode() };
    expect(readOuting(writeOuting(outing))).toEqual(outing);
    expect(readOuting(writeOuting({ ...outing, time: "", meeting: "", group: "" }))).toEqual({ date: "2027-01-16", time: "", meeting: "", group: "" });
  });

  it("ripulisce quello che scrive chi manomette il link", () => {
    expect(readOuting("#giorno=2027-02-30")).toBeNull();
    expect(readOuting("")).toBeNull();
    const read = readOuting(`#giorno=2027-01-16&ora=99:99&ritrovo=${encodeURIComponent(`a\n\u202eb${"x".repeat(300)}`)}`)!;
    expect(read.time).toBe("");
    expect(read.meeting).toHaveLength(MEETING_MAX);
    expect(read.meeting.startsWith("a b")).toBe(true);
  });
});
