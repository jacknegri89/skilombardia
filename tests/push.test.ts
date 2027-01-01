import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/days";
import type { MeteoData } from "@/lib/meteo";
import type { Opening, OpeningsData } from "@/lib/openings";
import { isPushEndpoint, parsePushRequest, type PushMessage, type PushRequest } from "@/lib/push";
import { LONG_CLOSURE_DAYS, MAX_SUBSCRIBERS, notifyOpenings, notifySnow, subscribe, subscriberId, unsubscribe, type Archive, type Delivery, type Send } from "@/server/avvisi/service";
import { createLimit } from "@/server/limit";
import type { Store } from "@/server/store";

const TODAY = "2027-01-01";
const request = (name: string, slugs: string[], wish: Partial<PushRequest> = {}): PushRequest => ({ ...wish, endpoint: `https://fcm.googleapis.com/fcm/send/${name}`, keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) }, slugs });

function memory(): Store<Archive> & { current: () => Archive; interrupt: (apply: (archive: Archive) => void) => void } {
  let saved: Archive = { subscribers: {}, lastAlert: {} };
  let version = 0;
  let intruder: ((archive: Archive) => void) | null = null;
  return {
    current: () => saved,
    interrupt: (apply) => { intruder = apply; },
    read: async () => ({ content: structuredClone(saved), version: String(version) }),
    write: async (archive, seen) => {
      if (intruder) {
        intruder(saved);
        intruder = null;
        version += 1;
      }
      if (seen !== String(version)) {
        return false;
      }
      saved = structuredClone(archive);
      version += 1;
      return true;
    },
  };
}

function mailbox(outcome: (to: PushRequest) => Delivery = () => "consegnato") {
  const sent: { to: string; message: PushMessage }[] = [];
  const send: Send = async (to, message) => {
    sent.push({ to: to.endpoint, message });
    return outcome(to);
  };
  return { sent, send };
}

function weather(snow: Record<string, number>, from = TODAY): MeteoData {
  const resorts = Object.fromEntries(Object.entries(snow).map(([slug, cm]) => [slug, { fresh: 0, daily: [0, 1, 2].map((i) => ({ date: addDays(from, i), code: 73, min: 0, max: 0, snow: cm / 3 })) }]));
  return { resorts } as unknown as MeteoData;
}

describe("richiesta di iscrizione", () => {
  it("accetta solo i servizi dei browser", () => {
    for (const good of ["https://fcm.googleapis.com/fcm/send/abc", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/QK", "https://wns2-par02p.notify.windows.com/w/?token=x"]) {
      expect(isPushEndpoint(good)).toBe(true);
    }
    for (const bad of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.it/x", "https://evilpush.apple.com/x", "https://169.254.169.254/", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "https://localhost/x", "x", null, 3]) {
      expect(isPushEndpoint(bad)).toBe(false);
    }
  });

  it("scarta chiavi storte e comprensori inventati", () => {
    const good = request("x", ["madesimo", "livigno", "livigno", "atlantide"]);
    expect(parsePushRequest(good)!.slugs).toEqual(["livigno", "madesimo"]);
    expect(parsePushRequest({ ...good, keys: { p256dh: "corta", auth: good.keys.auth } })).toBeNull();
    expect(parsePushRequest(good)).toMatchObject({ cm: 10, opening: false });
    expect(parsePushRequest({ ...good, cm: 20, opening: true })).toMatchObject({ cm: 20, opening: true });
    expect(parsePushRequest({ ...good, cm: 7, opening: "sì" })).toMatchObject({ cm: 10, opening: false });
    for (const bad of [null, "x", [], {}, { ...good, keys: null }, { ...good, slugs: "livigno" }]) {
      expect(parsePushRequest(bad)).toBeNull();
    }
  });
});

describe("iscrizioni", () => {
  it("salva solo chi riceve la prova, e la manda una volta", async () => {
    const store = memory();
    const { sent, send } = mailbox();
    expect(await subscribe(store, send, request("a", ["livigno"]))).toBe("salvato");
    expect(await subscribe(store, send, request("a", ["livigno", "madesimo"]))).toBe("salvato");
    expect(sent).toHaveLength(1);
    expect(store.current().subscribers[subscriberId(request("a", []).endpoint)]!.slugs).toEqual(["livigno", "madesimo"]);
    expect(await subscribe(store, mailbox(() => "sparito").send, request("finto", ["livigno"]))).toBe("rifiutato");
    expect(Object.keys(store.current().subscribers)).toHaveLength(1);
  });

  it("si ferma al limite di posti", async () => {
    const store = memory();
    store.interrupt(() => undefined);
    const full = Object.fromEntries(Array.from({ length: MAX_SUBSCRIBERS }, (_, i) => [String(i), request(String(i), [])]));
    Object.assign(store.current().subscribers, full);
    expect(await subscribe(store, mailbox().send, request("tardi", ["livigno"]))).toBe("completo");
  });

  it("non perde l'iscrizione arrivata nello stesso momento, e cancella", async () => {
    const store = memory();
    store.interrupt(({ subscribers }) => { subscribers.altro = request("altro", ["livigno"]); });
    await subscribe(store, mailbox().send, request("a", ["livigno"]));
    expect(Object.keys(store.current().subscribers)).toHaveLength(2);
    await unsubscribe(store, request("a", []).endpoint);
    expect(Object.keys(store.current().subscribers)).toEqual(["altro"]);
  });
});

async function filled(...requests: PushRequest[]) {
  const store = memory();
  for (const item of requests) {
    await subscribe(store, mailbox().send, item);
  }
  return store;
}

describe("controllo della neve", () => {
  it("scrive solo a chi segue un comprensorio con neve nuova, una volta", async () => {
    const store = await filled(request("a", ["livigno"]), request("b", ["madesimo"]), request("c", ["livigno", "bormio"]));
    const { sent, send } = mailbox();
    const snow = weather({ livigno: 30, bormio: 15, madesimo: 3 });
    expect(await notifySnow(store, send, snow, TODAY)).toEqual({ consegnati: 2, spariti: 0, errori: 0 });
    expect(sent[0]!.message).toEqual({ title: "Neve a Livigno", body: "30 cm in arrivo entro domenica", url: "/comprensori/livigno", tag: "neve" });
    expect(sent[1]!.message).toMatchObject({ title: "Neve su 2 preferiti", url: "/preferiti" });
    await notifySnow(store, send, snow, TODAY);
    expect(sent).toHaveLength(2);
  });

  it("rispetta la soglia di ognuno, anche quando la nevicata cresce", async () => {
    const store = await filled(request("poca", ["livigno"], { cm: 5 }), request("media", ["livigno"]), request("tanta", ["livigno"], { cm: 20 }));
    const { sent, send } = mailbox();
    await notifySnow(store, send, weather({ livigno: 6 }), TODAY);
    expect(sent.map(({ to }) => to.split("/").at(-1))).toEqual(["poca"]);
    await notifySnow(store, send, weather({ livigno: 30 }), TODAY);
    expect(sent.map(({ to }) => to.split("/").at(-1))).toEqual(["poca", "media", "tanta"]);
    await notifySnow(store, send, weather({ livigno: 30 }), TODAY);
    expect(sent).toHaveLength(3);
  });

  it("avvisa anche se la conferma della scrittura si perde", async () => {
    const store = await filled(request("a", ["livigno"]));
    const { sent, send } = mailbox();
    const write = store.write;
    let lost = false;
    store.write = async (archive, version) => {
      const done = await write(archive, version);
      if (!lost) {
        lost = true;
        return false;
      }
      return done;
    };
    await notifySnow(store, send, weather({ livigno: 30 }), TODAY);
    expect(sent).toHaveLength(1);
  });

  it("avvisa chi si iscrive a nevicata in corso, se prima nessuno la seguiva", async () => {
    const store = await filled(request("a", ["livigno"]));
    const { sent, send } = mailbox();
    await notifySnow(store, send, weather({ madesimo: 30 }), TODAY);
    expect(store.current().lastAlert).toEqual({});
    await subscribe(store, async () => "consegnato", request("b", ["madesimo"]));
    await notifySnow(store, send, weather({ madesimo: 30 }, addDays(TODAY, 1)), addDays(TODAY, 1));
    expect(sent.map(({ to }) => to)).toEqual([request("b", []).endpoint]);
  });

  it("tace mentre la stessa nevicata continua e torna a scrivere dopo una pausa", async () => {
    const store = await filled(request("a", ["livigno"]));
    const { sent, send } = mailbox();
    for (const [i, cm] of [30, 5, 30, 30, 5, 5, 30].entries()) {
      const date = addDays(TODAY, i);
      await notifySnow(store, send, weather({ livigno: cm }, date), date);
    }
    expect(sent).toHaveLength(2);
  });

  it("toglie chi ha revocato il permesso e tiene chi ha avuto un errore", async () => {
    const store = await filled(request("via", ["livigno"]), request("guasto", ["livigno"]));
    const { send } = mailbox(({ endpoint }) => {
      if (endpoint.endsWith("via")) {
        return "sparito";
      }
      return "errore";
    });
    expect(await notifySnow(store, send, weather({ livigno: 30 }), TODAY)).toEqual({ consegnati: 0, spariti: 1, errori: 1 });
    expect(Object.values(store.current().subscribers).map(({ endpoint }) => endpoint)).toEqual([request("guasto", []).endpoint]);
  });
});

describe("controllo delle aperture", () => {
  const state = (open: number): Opening => ({ lifts: { open, total: 11 }, slopes: null, liftList: [], slopeList: [], declared: null, source: "", read: "" });
  const openings = (resorts: Record<string, Opening | null>) => ({ resorts }) as unknown as OpeningsData;
  const follower = request("a", ["madesimo", "livigno"], { opening: true });

  async function days(store: Store<Archive>, send: Send, readings: (Opening | null)[]) {
    for (const [i, reading] of readings.entries()) {
      await notifyOpenings(store, send, openings({ madesimo: reading }), addDays(TODAY, i));
    }
  }

  it("annuncia una volta la riapertura dopo una chiusura lunga, solo a chi l'ha chiesto", async () => {
    const store = await filled(follower, request("b", ["madesimo"]), request("c", ["livigno"], { opening: true }));
    const { sent, send } = mailbox();
    await days(store, send, [...Array.from({ length: LONG_CLOSURE_DAYS }, () => state(0)), state(10), state(10)]);
    expect(sent).toEqual([{ to: follower.endpoint, message: { title: "Si scia a Madesimo", body: "Ha riaperto: 10\u00A0impianti\u00A0su\u00A011", url: "/comprensori/madesimo", tag: "aperture" } }]);
  });

  it("tace su chi apre solo nel fine settimana, su chi era già aperto e sulle letture mancate", async () => {
    const store = await filled(follower);
    const { sent, send } = mailbox();
    await days(store, send, [state(5), ...Array.from({ length: 6 }, () => state(0)), state(5), ...Array.from({ length: 20 }, () => null), state(5)]);
    expect(sent).toEqual([]);
    expect(store.current().closedSince).toEqual({});
  });

  it("avvisa anche se la conferma della scrittura si perde", async () => {
    const store = await filled(follower);
    store.current().closedSince = { madesimo: addDays(TODAY, -30) };
    const { sent, send } = mailbox();
    const write = store.write;
    let lost = false;
    store.write = async (content, version) => {
      const done = await write(content, version);
      if (!lost) {
        lost = true;
        return false;
      }
      return done;
    };
    await notifyOpenings(store, send, openings({ madesimo: state(3) }), TODAY);
    expect(sent).toHaveLength(1);
  });
});

describe("freno alle richieste", () => {
  it("ferma dopo venti in dieci minuti", () => {
    const tooMany = createLimit(20, 10 * 60_000);
    const outcomes = Array.from({ length: 21 }, () => tooMany("1.2.3.4", 0));
    expect(outcomes.filter(Boolean)).toHaveLength(1);
    expect(tooMany("1.2.3.4", 11 * 60_000)).toBe(false);
  });
});
