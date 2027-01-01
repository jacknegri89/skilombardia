import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resorts } from "@/data/resorts";
import type { DailyForecast, MeteoData, ResortMeteo } from "@/lib/meteo";
import { shareMetadata } from "@/lib/site";
import { ALERT_CM, alertKey, alertText, snowAlert, snowAlerts, todayInItaly } from "@/lib/snow";

const TODAY = "2026-12-31";
const day = (date: string, snow: number): DailyForecast => ({ date, code: 73, min: -8, max: -2, snow });

function meteo(snow: number[], fresh = 0): ResortMeteo {
  const series = { temperature: [], code: [], wind: [] };
  const dates = ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
  return { top: series, base: series, depthTop: 50, depthBase: 10, fresh, freezing: null, avalanche: null, daily: snow.map((cm, i) => day(dates[i]!, cm)) };
}

describe("avvisi neve", () => {
  it("somma oggi e i due giorni dopo e nomina l'ultimo con neve", () => {
    const alert = snowAlert("livigno", meteo([4, 7, 0, 40]), TODAY, ALERT_CM);
    expect(alert).toEqual({ slug: "livigno", cm: 11, kind: "attesa", until: "venerdì" });
    expect(alertText(alert!)).toBe("11 cm in arrivo entro venerdì");
  });

  it("tace sotto i 10 cm e segnala la neve già caduta", () => {
    expect(snowAlert("livigno", meteo([3, 3, 3]), TODAY, ALERT_CM)).toBeNull();
    expect(snowAlert("livigno", meteo([0, 0, 0], 18), TODAY, ALERT_CM)).toMatchObject({ cm: 18, kind: "caduta" });
  });

  it("non avvisa con una previsione scaduta", () => {
    expect(snowAlert("livigno", meteo([20, 20], 30), "2027-01-05", ALERT_CM)).toBeNull();
  });

  it("ordina per centimetri e ignora i comprensori senza dati", () => {
    const data = { resorts: { livigno: meteo([12]), madesimo: meteo([30]) } } as unknown as MeteoData;
    const alerts = snowAlerts(["livigno", "assente", "madesimo"], data, TODAY, ALERT_CM);
    expect(alerts.map(({ slug }) => slug)).toEqual(["madesimo", "livigno"]);
    expect(alertKey(alerts, TODAY)).toBe(alertKey(alerts.toReversed(), TODAY));
    expect(alertKey(alerts, TODAY)).not.toBe(alertKey(alerts, "2027-01-01"));
  });

  it("usa la data italiana anche a cavallo della mezzanotte", () => {
    expect(todayInItaly(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});

describe("anteprime dei link", () => {
  it.each(["home", "dove-scio", "comprensori", ...resorts.map(({ slug }) => slug)])("%s è un JPEG leggero per le chat", (name) => {
    const file = `public/share/${name}.jpg`;
    expect(existsSync(file)).toBe(true);
    const bytes = readFileSync(file);
    expect(bytes.subarray(0, 2).toString("hex")).toBe("ffd8");
    // WhatsApp ignora le immagini troppo pesanti.
    expect(bytes.length).toBeLessThan(300_000);
  });

  it("porta tutti i campi richiesti da chat e social", () => {
    const { openGraph, twitter } = shareMetadata({ title: "T", description: "D", path: "/x", image: "home", alt: "A" });
    expect(openGraph).toMatchObject({ siteName: "SkiLombardia", url: "/x", images: [{ url: "/share/home.jpg", width: 1200, height: 630 }] });
    expect(twitter).toMatchObject({ card: "summary_large_image" });
  });
});
