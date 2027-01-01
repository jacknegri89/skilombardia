import { createHash } from "node:crypto";
import { change, type Store } from "@/server/store";

/** Nome di chi viene, per impronta del segreto con cui può ritirarsi. */
export type Guests = Record<string, string>;

export const MAX_GUESTS = 40;

const digest = (text: string) => createHash("sha256").update(text).digest("hex");

/** Il giorno sta nel nome del file: per cancellare le uscite passate basta l'elenco. */
export function guestsFile(date: string, group: string): string {
  return `uscite/${date}/${digest(group)}.json`;
}

/** I file delle uscite di prima di `today`. */
export function pastFiles(files: readonly string[], today: string): string[] {
  return files.filter((file) => (file.split("/")[1] ?? today) < today);
}

/** Null se il gruppo è al completo. */
export async function join(store: Store<Guests>, token: string, name: string): Promise<string[] | null> {
  const id = digest(token);
  let names: string[] | null = null;
  await change(store, (guests) => {
    const present = id in guests;
    if (!present && Object.keys(guests).length >= MAX_GUESTS) {
      names = null;
      return false;
    }
    const changed = guests[id] !== name;
    guests[id] = name;
    names = Object.values(guests);
    return changed;
  });
  return names;
}

export async function leave(store: Store<Guests>, token: string): Promise<string[]> {
  const id = digest(token);
  let names: string[] = [];
  await change(store, (guests) => {
    const present = id in guests;
    delete guests[id];
    names = Object.values(guests);
    return present;
  });
  return names;
}
