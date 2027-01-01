import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SkiLombardia",
    short_name: "SkiLombardia",
    description: "Neve, meteo, skipass e webcam dei comprensori sciistici della Lombardia.",
    lang: "it",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#10262f",
    theme_color: "#10262f",
    categories: ["travel", "sports", "weather"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Preferiti", url: "/preferiti" },
      { name: "Dove scio?", url: "/dove-scio" },
      { name: "Webcam", url: "/webcam" },
    ],
  };
}
