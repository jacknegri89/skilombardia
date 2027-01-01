import { describe, expect, it } from "vitest";
import { cleanName, NAME_MAX, newCode, readAnswer, readGroup } from "@/lib/outing";
import type { Store } from "@/server/store";
import { guestsFile, join, leave, MAX_GUESTS, pastFiles, type Guests } from "@/server/uscite/service";

function memory(start: Guests = {}): Store<Guests> {
  let saved = start;
  let version = 0;
  return {
    read: async () => ({ content: structuredClone(saved), version: String(version) }),
    write: async (content, seen) => {
      if (seen !== String(version)) {
        return false;
      }
      saved = structuredClone(content);
      version += 1;
      return true;
    },
  };
}

describe("risposte a un invito", () => {
  it("accetta solo codici e giorni validi e ripulisce il nome", () => {
    const good = { date: "2027-01-16", group: newCode(), token: newCode(), name: "  Anna\n\u202eB " };
    expect(readAnswer(good)).toEqual({ ...good, name: "Anna B" });
    expect(readGroup(good)).toEqual({ date: good.date, group: good.group });
    for (const bad of [null, "x", {}, { ...good, group: "../avvisi/iscrizioni" }, { ...good, date: "2027-02-30" }, { ...good, token: 3 }, { ...good, name: {} }]) {
      expect(readAnswer(bad)).toBeNull();
    }
    expect(cleanName("x".repeat(200))).toHaveLength(NAME_MAX);
  });

  it("aggiunge, corregge e toglie solo la propria risposta", async () => {
    const store = memory();
    const [anna, marco] = [newCode(), newCode()];
    expect(await join(store, anna, "Anna")).toEqual(["Anna"]);
    expect(await join(store, anna, "Anna R.")).toEqual(["Anna R."]);
    expect(await join(store, marco, "Marco")).toEqual(["Anna R.", "Marco"]);
    expect(await leave(store, newCode())).toEqual(["Anna R.", "Marco"]);
    expect(await leave(store, anna)).toEqual(["Marco"]);
    expect(JSON.stringify((await store.read()).content)).not.toContain(marco);
  });

  it("non perde due risposte arrivate insieme", async () => {
    const store = memory();
    await Promise.all(["Anna", "Marco", "Giulia"].map((name) => join(store, newCode(), name)));
    expect(Object.values((await store.read()).content).toSorted()).toEqual(["Anna", "Giulia", "Marco"]);
  });

  it("si ferma quando il gruppo è al completo", async () => {
    const store = memory(Object.fromEntries(Array.from({ length: MAX_GUESTS }, (_, i) => [String(i), `Persona ${i}`])));
    expect(await join(store, newCode(), "Tardi")).toBeNull();
  });

  it("tiene separati giorni e gruppi, e dimentica solo le uscite passate", () => {
    const group = newCode();
    const files = ["2027-01-15", "2027-01-16", "2027-01-17"].map((date) => guestsFile(date, group));
    expect(new Set(files).size).toBe(3);
    expect(files.join()).not.toContain(group);
    expect(pastFiles(files, "2027-01-16")).toEqual([files[0]]);
  });
});
