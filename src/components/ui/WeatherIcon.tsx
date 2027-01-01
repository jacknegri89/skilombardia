import { skyOf, type Sky } from "@/lib/meteo";
import styles from "./WeatherIcon.module.css";

const FLAKES = [14, 22, 30, 37];
const CLOUD = "M14 33a8 8 0 0 1 .8-16A11 11 0 0 1 36 19.5 7 7 0 0 1 35.5 33z";

function Sun({ small }: { small: boolean }) {
  let transform = "translate(24 24)";
  if (small) {
    transform = "translate(17 16) scale(.72)";
  }
  return (
    <g transform={transform}>
      <g className={styles.rays}>
        {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -14v-5" transform={`rotate(${i * 45})`} stroke="var(--sole)" strokeWidth="3" strokeLinecap="round" />)}
      </g>
      <circle r="9" fill="var(--sole)" />
    </g>
  );
}

function Moon({ small }: { small: boolean }) {
  let transform = "translate(24 24)";
  if (small) {
    transform = "translate(16 16) scale(.8)";
  }
  return <path transform={transform} d="M5 -11A12 12 0 1 0 11 5 10 10 0 0 1 5 -11z" fill="var(--luna)" />;
}

function Orb({ night, small }: { night: boolean; small: boolean }) {
  if (night) {
    return <Moon small={small} />;
  }
  return <Sun small={small} />;
}

interface WeatherIconProps {
  code: number;
  night?: boolean;
  className?: string;
}

/** Icona meteo animata: il testo accanto dice sempre la stessa cosa. */
export function WeatherIcon({ code, night = false, className }: WeatherIconProps) {
  const sky: Sky = skyOf(code);
  const overcast = sky !== "sereno";
  const falling = sky === "pioggia" || sky === "temporale";
  return (
    <svg viewBox="0 0 48 48" className={[styles.icon, className].filter(Boolean).join(" ")} aria-hidden="true">
      {sky === "sereno" && <Orb night={night} small={false} />}
      {sky === "poco-nuvoloso" && <Orb night={night} small />}
      {overcast && sky !== "nebbia" && <path className={styles.cloud} d={CLOUD} fill="var(--nuvola)" />}
      {sky === "nebbia" && [16, 24, 32].map((y, i) => <path key={y} className={styles.fog} style={{ animationDelay: `${i * -0.7}s` }} d={`M9 ${y}h30`} stroke="var(--nuvola)" strokeWidth="4" strokeLinecap="round" />)}
      {sky === "neve" && FLAKES.map((x, i) => <circle key={x} className={styles.flake} style={{ animationDelay: `${i * -0.55}s` }} cx={x} cy="35" r="2.2" fill="var(--fiocco)" />)}
      {falling && FLAKES.map((x, i) => <path key={x} className={styles.drop} style={{ animationDelay: `${i * -0.23}s` }} d={`M${x} 34l-2 6`} stroke="var(--goccia)" strokeWidth="2.6" strokeLinecap="round" />)}
      {sky === "temporale" && <path className={styles.bolt} d="M26 28l-7 10h5l-3 8 9-12h-5l4-6z" fill="var(--sole)" />}
    </svg>
  );
}
