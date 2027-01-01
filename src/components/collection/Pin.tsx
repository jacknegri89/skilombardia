import { useId } from "react";
import { PROVINCE_NAMES } from "@/data/resorts";
import terrains from "@/data/resort-terrain.json";
import type { Province, Resort, ResortTerrain } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { cx } from "@/components/ui/cx";
import styles from "./Pin.module.css";

const terrainMap = terrains as unknown as Record<string, ResortTerrain>;

interface PinProps {
  resort: Resort;
  collected: boolean;
  size?: number;
}

interface Enamel {
  ring: string;
  text: string;
  sky: string;
  slope: string;
  shade: string;
  summit: string;
}

const SNOW = "#eef3f4";
const SNOW_SHADE = "#c3d4db";
const INK = "#10262f";
const PINE = "#17404a";
const LAKE = "#2a7391";
const RED = "#e8412c";
const GOLD = "#f3b33d";

const ENAMEL: Record<Province, Enamel> = {
  SO: { ring: INK, text: SNOW, sky: RED, slope: SNOW, shade: SNOW_SHADE, summit: INK },
  BG: { ring: GOLD, text: INK, sky: PINE, slope: SNOW, shade: SNOW_SHADE, summit: INK },
  BS: { ring: LAKE, text: SNOW, sky: GOLD, slope: SNOW, shade: SNOW_SHADE, summit: INK },
  LC: { ring: SNOW, text: INK, sky: LAKE, slope: GOLD, shade: SNOW, summit: INK },
  CO: { ring: PINE, text: SNOW, sky: SNOW, slope: LAKE, shade: INK, summit: SNOW },
  VA: { ring: GOLD, text: INK, sky: RED, slope: INK, shade: PINE, summit: SNOW },
  PV: { ring: INK, text: GOLD, sky: GOLD, slope: PINE, shade: INK, summit: SNOW },
};

const CENTER = 100;
const WELL = 62;
/** Ascisse, nel campo centrale, della cima e del punto in cui finisce la pista. */
const SUMMIT_X = 74;
const FOOT_X = 166;
const SUMMIT_Y = 66;

interface Skyline {
  slope: string;
  shade: string;
  ridge: string;
}

/**
 * Profilo altimetrico vero della discesa, dalla cima alla base. Se la pista scende verso
 * ovest il disegno è specchiato, come lo si vedrebbe guardando a nord. Il fianco alle
 * spalle della cima non è nei dati: è chiuso con una faccia dritta.
 */
function buildSkyline(terrain: ResortTerrain | undefined): Skyline {
  const path = terrain?.path ?? [];
  const first = path[0];
  const last = path.at(-1);
  if (!first || !last) {
    return { slope: "", shade: "", ridge: "" };
  }
  const top = Math.max(...path.map(([, , elevation]) => elevation));
  const bottom = Math.min(...path.map(([, , elevation]) => elevation));
  const range = Math.max(1, top - bottom);
  // Radice quadrata: i 1.900 m di Ponte di Legno e i 20 di Artavaggio restano entrambi leggibili.
  const height = 16 + 40 * Math.sqrt(Math.min(1, range / 1900));
  const mirrored = last[0] < first[0];
  const place = (x: number) => {
    if (mirrored) {
      return 2 * CENTER - x;
    }
    return x;
  };
  const points = path.map(([, , elevation], index): [number, number] => {
    const x = SUMMIT_X + (index / (path.length - 1)) * (FOOT_X - SUMMIT_X);
    return [place(x), SUMMIT_Y + ((top - elevation) / range) * height];
  });
  const draw = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
  const back = `${place(34)} ${SUMMIT_Y + 34}`;
  const ridge = `M${back}L${draw(points)}`;
  const start = points[0] ?? [CENTER, CENTER];
  // Faccia in ombra: dalla cima verso valle, con lo spigolo che segue il fianco opposto.
  const shade = `M${start[0].toFixed(1)} ${start[1].toFixed(1)}L${place(34)} ${SUMMIT_Y + 34}V170H${place(82)}L${place(66)} 128L${place(80)} 104L${place(68)} 88Z`;
  return { slope: `${ridge}V170H${place(34)}Z`, shade, ridge };
}

function nameSize(name: string): number {
  return Math.min(19, 262 / name.length);
}

export function Pin({ resort, collected, size = 160 }: PinProps) {
  const id = useId();
  const skyline = buildSkyline(terrainMap[resort.slug]);
  const enamel = ENAMEL[resort.province];
  const well = `${id}-well`;
  const upper = `${id}-upper`;
  const lower = `${id}-lower`;
  const summit = `${formatNumber(resort.max)} m`;

  const labels = (
    <>
      <text className={styles.name} fontSize={nameSize(resort.short)} textAnchor="middle">
        <textPath href={`#${upper}`} startOffset="50%">
          {resort.short}
        </textPath>
      </text>
      <text className={styles.province} fontSize="12" textAnchor="middle">
        <textPath href={`#${lower}`} startOffset="50%">
          {PROVINCE_NAMES[resort.province]}
        </textPath>
      </text>
    </>
  );

  return (
    <svg className={styles.pin} width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <clipPath id={well}>
          <circle cx={CENTER} cy={CENTER} r={WELL} />
        </clipPath>
        <path id={upper} d="M27 100A73 73 0 0 1 173 100" />
        <path id={lower} d="M16.5 100A83.5 83.5 0 0 0 183.5 100" />
      </defs>
      {collected && (
        <>
          <circle cx={CENTER} cy={CENTER + 4} r="98" fill={INK} opacity="0.35" />
          <circle cx={CENTER} cy={CENTER} r="98" fill="#d9952a" />
          <circle cx={CENTER} cy={CENTER} r="95" fill="#ffd98f" />
          <circle cx={CENTER} cy={CENTER} r="92" fill={enamel.ring} />
          <circle cx={CENTER} cy={CENTER} r={WELL + 3} fill="#ffd98f" />
          <g clipPath={`url(#${well})`}>
            <rect x="30" y="30" width="140" height="140" fill={enamel.sky} />
            <path d={skyline.slope} fill={enamel.slope} />
            <path d={skyline.shade} fill={enamel.shade} />
          </g>
          <g fill={enamel.text}>{labels}</g>
          <text className={styles.summit} x={CENTER} y="148" fontSize="22" textAnchor="middle" fill={enamel.summit}>
            {summit}
          </text>
        </>
      )}
      {!collected &&
        [styles.shade, styles.light].map((tone) => (
          <g key={tone} className={cx(styles.blank, tone)}>
            <circle cx={CENTER} cy={CENTER} r="96" />
            <circle cx={CENTER} cy={CENTER} r={WELL} />
            <g clipPath={`url(#${well})`}>
              <path d={skyline.ridge} />
            </g>
            {labels}
          </g>
        ))}
    </svg>
  );
}
