import "@fontsource-variable/hanken-grotesk/wght.css";
import "@fontsource/molle/latin-400-italic.css";
import "@/styles/globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { AppShell } from "@/components/shell/AppShell";
import { SEASON } from "@/data/resorts";
import { SITE_URL, shareMetadata } from "@/lib/site";

const TITLE = "SkiLombardia | Tutti i comprensori sciistici della Lombardia in 3D";
const DESCRIPTION = `Esplora i 35 comprensori sciistici della Lombardia su una mappa 3D costruita sul rilievo reale: piste, impianti, quote e aperture ${SEASON}.`;
const share = shareMetadata({
  title: "35 comprensori, una mappa",
  description: "Neve, meteo, skipass e webcam di tutta la Lombardia, su una mappa 3D.",
  path: "/",
  image: "home",
  alt: "Mappa 3D della Lombardia innevata con le tappe dei comprensori",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s | SkiLombardia" },
  description: DESCRIPTION,
  applicationName: "SkiLombardia",
  appleWebApp: { title: "SkiLombardia", statusBarStyle: "default" },
  openGraph: share.openGraph,
  twitter: share.twitter,
  /* I caratteri grandi scelti nel telefono valgono anche qui: senza, Chrome su Android li ignora. */
  other: { "text-scale": "scale" },
};

export const viewport: Viewport = { themeColor: "#10262f", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  preload("/fonts/anybody-latin-wdth-normal.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="it" suppressHydrationWarning>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
