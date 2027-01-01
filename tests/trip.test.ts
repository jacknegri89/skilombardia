import { Vector3 } from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { mainResorts, resorts } from "@/data/resorts";
import { buildRoute, toWorld, type RegionData } from "@/experience/map/region";
import { advance, arrived, buildTrack, createTrip, pointAt, sendTo, stopNear, type Track } from "@/experience/map/trip";

const DT = 1 / 60;
let track: Track;

beforeAll(() => {
  // Rilievo finto ma mosso: le quote vere arrivano da un file che il test non deve scaricare.
  const heightAt = (x: number, z: number) => 1.5 + Math.sin(x * 1.7) * 0.5 + Math.cos(z * 2.3) * 0.4;
  track = buildTrack(buildRoute({ heightAt } as RegionData));
});

function travel(from: number, to: number) {
  const trip = createTrip();
  trip.at = from;
  trip.target = from;
  sendTo(trip, to);
  let seconds = 0;
  let previous = from;
  let backwards = 0;
  while (!arrived(trip) && seconds < 20) {
    advance(trip, DT);
    if ((trip.at - previous) * Math.sign(to - from) < 0) {
      backwards += 1;
    }
    previous = trip.at;
    seconds += DT;
  }
  return { trip, seconds, backwards };
}

describe("viaggio del veicolo sulla mappa", () => {
  it("arriva a ogni tappa in pochi secondi, senza superarla né tornare indietro", () => {
    for (const { slug } of mainResorts) {
      const target = track.stops.get(slug)!;
      for (const from of [0, track.length]) {
        const { trip, seconds, backwards } = travel(from, target);
        expect(trip.at).toBe(target);
        expect(trip.speed).toBe(0);
        expect(backwards).toBe(0);
        expect(seconds).toBeLessThan(5);
      }
    }
  });

  it("le tappe si susseguono lungo la linea nell'ordine della mappa", () => {
    const places = mainResorts.map(({ slug }) => track.stops.get(slug)!);
    expect(places).toEqual(places.toSorted((a, b) => a - b));
    expect(track.stops.size).toBe(resorts.length);
  });

  it("piccoli spostamenti della mappa non lo fanno ripartire", () => {
    for (const { slug, base } of mainResorts) {
      const [x, z] = toWorld(base);
      for (const [dx, dz] of [[0.3, 0], [-0.3, 0.2], [0, -0.3]] as const) {
        expect(stopNear(track, track.stops.get(slug)!, x + dx, z + dz)).toBeNull();
      }
    }
  });

  it("a metà strada fra due tappe non rimbalza dall'una all'altra", () => {
    const [ax, az] = toWorld(mainResorts[3]!.base);
    const [bx, bz] = toWorld(mainResorts[4]!.base);
    let at = track.stops.get(mainResorts[3]!.slug)!;
    let changes = 0;
    for (let i = 0; i < 40; i++) {
      const mix = 0.5 + Math.sin(i) * 0.04;
      const next = stopNear(track, at, ax + (bx - ax) * mix, az + (bz - az) * mix);
      if (next !== null) {
        at = next;
        changes += 1;
      }
    }
    expect(changes).toBeLessThanOrEqual(1);
  });

  it("resta fermo mentre si gira", () => {
    const trip = createTrip();
    sendTo(trip, 20);
    advance(trip, DT, 0);
    expect(trip.at).toBe(0);
  });

  it("la quota lungo la linea non ha scalini", () => {
    const point = new Vector3();
    let last = pointAt(track, 0, point).y;
    for (let distance = 0.1; distance < track.length; distance += 0.1) {
      const { y } = pointAt(track, distance, point);
      expect(Math.abs(y - last)).toBeLessThan(0.16);
      last = y;
    }
  });
});
