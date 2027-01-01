import { MathUtils, Vector3, type CatmullRomCurve3 } from "three";
import { mainResorts, resorts } from "@/data/resorts";
import { toWorld } from "./region";

/**
 * Viaggio del veicolo sulla linea. Va solo da una tappa all'altra: parte quando la mappa è ferma,
 * frena in arrivo e resta dov'è. Vive fuori dai componenti, così chiudere una scheda non lo riporta a Milano.
 */
export interface Trip {
  /** Posizione sulla linea, in unità mondo dal capolinea di Milano. */
  at: number;
  /** Unità al secondo, sempre positiva. */
  speed: number;
  target: number;
  cruise: number;
  /** 1 verso l'ultima tappa, -1 verso Milano. */
  facing: 1 | -1;
}

export interface Track {
  length: number;
  /** Punti equidistanti con la quota già ammorbidita. */
  points: Vector3[];
  step: number;
  /** Per ogni comprensorio, il punto della linea dove il veicolo si ferma. */
  stops: Map<string, number>;
}

/** Durata indicativa di un viaggio: i tratti lunghi si percorrono più in fretta, non in più tempo. */
const TRIP_SECONDS = 3.2;
const SLOWEST = 3;
/** Quanto deve essere più vicina una nuova tappa per far ripartire il veicolo. */
const CLOSER = 0.72;
const SMOOTHING = 7;

export function createTrip(): Trip {
  return { at: 0, speed: 0, target: 0, cruise: SLOWEST, facing: 1 };
}

export const trip = createTrip();

export function buildTrack(route: CatmullRomCurve3, count = 900): Track {
  const raw = route.getSpacedPoints(count);
  const length = route.getLength();
  const points = raw.map((point, i) => {
    let sum = 0;
    let weights = 0;
    for (let k = -SMOOTHING; k <= SMOOTHING; k++) {
      const near = raw[i + k];
      if (near) {
        const weight = SMOOTHING + 1 - Math.abs(k);
        sum += near.y * weight;
        weights += weight;
      }
    }
    return new Vector3(point.x, sum / weights, point.z);
  });
  const stops = new Map<string, number>();
  for (const { slug, base } of resorts) {
    const [x, z] = toWorld(base);
    stops.set(slug, nearestIndex(points, x, z) * (length / count));
  }
  return { length, points, step: length / count, stops };
}

function nearestIndex(points: readonly Vector3[], x: number, z: number): number {
  let best = 0;
  let shortest = Infinity;
  points.forEach((point, i) => {
    const distance = (point.x - x) ** 2 + (point.z - z) ** 2;
    if (distance < shortest) {
      shortest = distance;
      best = i;
    }
  });
  return best;
}

/** Punto della linea a una distanza qualsiasi, fra un campione e l'altro. */
export function pointAt({ points, step }: Track, distance: number, out: Vector3): Vector3 {
  const place = MathUtils.clamp(distance / step, 0, points.length - 1);
  const index = Math.min(Math.floor(place), points.length - 2);
  return out.lerpVectors(points[index]!, points[index + 1]!, place - index);
}

/** Tappa principale da raggiungere, o null se quella attuale va ancora bene. */
export function stopNear(track: Track, from: number, x: number, z: number): number | null {
  const here = pointAt(track, from, new Vector3());
  const current = Math.hypot(here.x - x, here.z - z);
  let best: number | null = null;
  let shortest = current * CLOSER;
  for (const { slug } of mainResorts) {
    const place = track.stops.get(slug)!;
    const point = pointAt(track, place, here);
    const distance = Math.hypot(point.x - x, point.z - z);
    if (distance < shortest) {
      shortest = distance;
      best = place;
    }
  }
  return best;
}

export function sendTo(trip: Trip, target: number, seconds = TRIP_SECONDS) {
  if (Math.abs(target - trip.target) < 0.001) {
    return;
  }
  trip.target = target;
  trip.cruise = Math.max(SLOWEST, (Math.abs(target - trip.at) / seconds) * 1.35);
}

export function placeAt(trip: Trip, target: number) {
  trip.at = target;
  trip.target = target;
  trip.speed = 0;
}

export function arrived({ at, target }: Trip): boolean {
  return at === target;
}

/** `ready` va da 0 a 1: mentre il veicolo si gira non avanza. */
export function advance(trip: Trip, dt: number, ready = 1) {
  const left = trip.target - trip.at;
  if (left === 0) {
    trip.speed = 0;
    return;
  }
  let facing: 1 | -1 = 1;
  if (left < 0) {
    facing = -1;
  }
  if (facing !== trip.facing) {
    // Prima si ferma, poi si volta.
    trip.speed = 0;
    trip.facing = facing;
  }
  const acceleration = trip.cruise * 1.9;
  const braking = Math.sqrt(2 * acceleration * Math.abs(left));
  const wanted = Math.min(trip.cruise, Math.max(braking, 0.25)) * ready;
  trip.speed = Math.min(wanted, trip.speed + acceleration * dt);
  const step = trip.speed * dt;
  if (step >= Math.abs(left)) {
    placeAt(trip, trip.target);
    return;
  }
  trip.at += step * facing;
}
