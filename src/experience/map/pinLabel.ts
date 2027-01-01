import { CanvasTexture, SRGBColorSpace } from "three";
import { dayPrice } from "@/data/skipass";
import type { Resort } from "@/data/types";
import type { MeteoData } from "@/lib/meteo";
import type { Layer } from "@/store/experience";

export interface PinLabel {
  /** Riquadro colorato: numero di tappa, gradi, centimetri o euro. */
  value: string;
  name: string | null;
  fill: string;
  ink: string;
}

/** Colori della scala europea delle valanghe (EAWS). */
export const AVALANCHE_COLORS = ["#8fa3ad", "#ccff66", "#ffff00", "#ff9900", "#ff2a1a", "#7d0a0a"] as const;

const INK = "#10262f";
const PAPER = "#ffffff";
const MISSING = { fill: "#5c737e", ink: PAPER };

function depthFill(depth: number): string {
  if (depth >= 80) {
    return "#ffffff";
  }
  if (depth >= 40) {
    return "#bfe3f5";
  }
  if (depth >= 10) {
    return "#7fbede";
  }
  return "#c9b08c";
}

function valueFor(resort: Resort, number: number | null, layer: Layer, hour: number, meteo: MeteoData | null): Omit<PinLabel, "name"> {
  const weather = meteo?.resorts[resort.slug];
  if (layer === "skipass") {
    const price = dayPrice(resort.slug);
    if (price === null) {
      return { value: "–", ...MISSING };
    }
    return { value: `€ ${Math.round(price)}`, fill: "#f3b33d", ink: INK };
  }
  if (layer === "meteo" && weather) {
    return { value: `${weather.top.temperature[hour] ?? 0}°`, fill: PAPER, ink: INK };
  }
  if (layer === "neve" && weather) {
    return { value: `${weather.depthTop} cm`, fill: depthFill(weather.depthTop), ink: INK };
  }
  if (layer === "valanghe") {
    const level = weather?.avalanche;
    if (!level) {
      return { value: "–", ...MISSING };
    }
    let ink = INK;
    if (level === 5) {
      ink = PAPER;
    }
    return { value: String(level), fill: AVALANCHE_COLORS[level] ?? MISSING.fill, ink };
  }
  if (number === null) {
    return { value: "▲", fill: "#17404a", ink: PAPER };
  }
  return { value: String(number), fill: "#e8412c", ink: PAPER };
}

export function labelFor(resort: Resort, number: number | null, layer: Layer, hour: number, meteo: MeteoData | null): Omit<PinLabel, "name"> {
  return valueFor(resort, number, layer, hour, meteo);
}

const SCALE = 3;
const HEIGHT = 24;
const PADDING = 8;

export interface LabelTexture {
  texture: CanvasTexture;
  width: number;
  height: number;
}

/** Etichetta disegnata su canvas; larghezza e altezza sono in pixel dello schermo. */
export function drawLabel({ value, name, fill, ink }: PinLabel): LabelTexture {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const valueFont = "800 13px 'Hanken Grotesk Variable', sans-serif";
  const nameFont = "700 12px 'Hanken Grotesk Variable', sans-serif";
  context.font = valueFont;
  const valueWidth = Math.max(HEIGHT, context.measureText(value).width + PADDING * 1.7);
  let width = valueWidth;
  if (name) {
    context.font = nameFont;
    width += context.measureText(name).width + PADDING * 1.9;
  }
  const margin = 2;
  canvas.width = Math.ceil((width + margin * 2) * SCALE);
  canvas.height = (HEIGHT + margin * 2) * SCALE;
  context.scale(SCALE, SCALE);
  context.translate(margin, margin);
  const box = (x: number, w: number) => {
    context.beginPath();
    context.roundRect(x, 0, w, HEIGHT, HEIGHT / 2);
  };
  box(0, width);
  context.fillStyle = "rgb(12 31 41 / 0.92)";
  context.fill();
  context.lineWidth = 1;
  context.strokeStyle = "rgb(255 255 255 / 0.28)";
  context.stroke();
  box(0, valueWidth);
  context.fillStyle = fill;
  context.fill();
  context.textBaseline = "middle";
  context.textAlign = "center";
  context.fillStyle = ink;
  context.font = valueFont;
  context.fillText(value, valueWidth / 2, HEIGHT / 2 + 1);
  if (name) {
    context.textAlign = "left";
    context.fillStyle = PAPER;
    context.font = nameFont;
    context.fillText(name, valueWidth + PADDING * 0.8, HEIGHT / 2 + 1);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, width: canvas.width / SCALE, height: canvas.height / SCALE };
}
