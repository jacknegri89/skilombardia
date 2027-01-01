/*
 * Tiene il sito consultabile senza rete. La versione arriva nell'indirizzo (/sw.js?v=…):
 * ogni pubblicazione riparte da una cache pulita, i dati meteo invece restano.
 */
const VERSION = new URL(self.location.href).searchParams.get("v") ?? "0";
const PAGES = `pagine-${VERSION}`;
const FILES = `file-${VERSION}`;
const IMAGES = `immagini-${VERSION}`;
const DATA = "dati";
const CORE = ["/offline", "/preferiti", "/comprensori"];
const IMAGE_LIMIT = 160;
/** Con poco segnale, oltre questo tempo si mostra la copia salvata. */
const SLOW_PAGE_MS = 5000;
/** Il meteo può richiedere qualche secondo in più: un dato vecchio serve solo se manca quello nuovo. */
const SLOW_DATA_MS = 12000;
const BUILD_FILE = /\/_next\/static\/[^"'\\\s<>)]+/g;
const FONT_IN_CSS = /url\(["']?([^"')]+\.woff2)["']?\)/g;
const KEPT_FILES = /^\/((_next\/static|fonts|icons|terrain)\/|mappa\/piste)/;
/** Della mappa si tiene la foto di base; i riquadri ravvicinati riempirebbero lo spazio delle altre foto. */
const KEPT_IMAGES = /^\/((_next\/image|photos|sat|intro)(\/|$)|mappa\/base)/;

const lookup = (name, request) => caches.open(name).then((cache) => cache.match(request, { ignoreVary: true }));

async function store(name, request, response) {
  if (response.status !== 200 || response.redirected) {
    return;
  }
  try {
    const cache = await caches.open(name);
    await cache.put(request, response);
    if (name === IMAGES) {
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - IMAGE_LIMIT)).map((key) => cache.delete(key)));
    }
  } catch (error) {
    console.warn("Copia offline non salvata", error);
  }
}

function cacheFor(pathname) {
  if (KEPT_FILES.test(pathname)) {
    return FILES;
  }
  if (KEPT_IMAGES.test(pathname)) {
    return IMAGES;
  }
  return null;
}

async function saveFile(address) {
  const url = new URL(address, self.location.origin);
  const name = cacheFor(url.pathname);
  if (url.origin !== self.location.origin || !name || (await lookup(name, url.href))) {
    return;
  }
  const response = await fetch(url.href);
  if (url.pathname.endsWith(".css")) {
    const css = await response.clone().text();
    await saveFiles([...css.matchAll(FONT_IN_CSS)].map(([, font]) => new URL(font, url).href));
  }
  await store(name, url.href, response);
}

/** Pochi alla volta: su una rete lenta non deve rubare banda alla pagina aperta. */
async function saveFiles(addresses) {
  const queue = [...new Set(addresses)];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      await saveFile(next).catch(() => undefined);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

/** Salva una pagina con gli script e gli stili che le servono per aprirsi. */
async function savePage(path) {
  const response = await fetch(path, { cache: "no-cache" });
  if (response.status !== 200) {
    throw new Error(`HTTP ${response.status} per ${path}`);
  }
  const html = await response.clone().text();
  await store(PAGES, path, response);
  await saveFiles(html.match(BUILD_FILE) ?? []);
}

async function savePages(paths) {
  for (const path of paths) {
    if (!(await lookup(PAGES, path))) {
      await savePage(path).catch(() => undefined);
    }
  }
}

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => { setTimeout(() => reject(new Error("Rete lenta")), ms); })]);
}

/** Prima la rete; se manca o è troppo lenta, la copia salvata. */
async function fresh(event, name, key, patience) {
  const network = fetch(event.request);
  event.waitUntil(network.then((response) => store(name, key, response.clone())).catch(() => undefined));
  const saved = await lookup(name, key);
  if (!saved) {
    return (await network).clone();
  }
  try {
    const response = await withTimeout(network, patience);
    if (response.status >= 500) {
      return saved;
    }
    return response.clone();
  } catch {
    return saved;
  }
}

async function page(event, pathname) {
  try {
    return await fresh(event, PAGES, pathname, SLOW_PAGE_MS);
  } catch {
    const offline = await lookup(PAGES, "/offline");
    if (!offline) {
      return Response.error();
    }
    if (pathname === "/offline") {
      return offline;
    }
    // L'indirizzo deve corrispondere alla pagina, altrimenti React non la riconosce.
    return Response.redirect(`/offline?pagina=${encodeURIComponent(pathname)}`, 302);
  }
}

/** Senza rete una foto già vista in un'altra misura vale quanto quella chiesta. */
async function otherSize(url) {
  const photo = url.searchParams.get("url");
  if (!photo) {
    return undefined;
  }
  const cache = await caches.open(IMAGES);
  const key = (await cache.keys()).find((request) => new URL(request.url).searchParams.get("url") === photo);
  return key && cache.match(key, { ignoreVary: true });
}

async function saved(event, name) {
  const copy = await lookup(name, event.request);
  if (copy) {
    return copy;
  }
  let response;
  try {
    response = await fetch(event.request);
  } catch (error) {
    const similar = await otherSize(new URL(event.request.url));
    if (similar) {
      return similar;
    }
    throw error;
  }
  event.waitUntil(store(name, event.request, response.clone()));
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(Promise.all(CORE.map(savePage)));
});

self.addEventListener("activate", (event) => {
  const kept = [PAGES, FILES, IMAGES, DATA];
  const clean = caches.keys().then((names) => Promise.all(names.filter((name) => /^(pagine|file|immagini)-/.test(name) && !kept.includes(name)).map((name) => caches.delete(name))));
  event.waitUntil(clean.then(() => self.clients.claim()));
});

self.addEventListener("message", (event) => {
  const { pages, files } = event.data ?? {};
  if (Array.isArray(pages)) {
    event.waitUntil(savePages(pages));
  }
  if (Array.isArray(files)) {
    event.waitUntil(saveFiles(files));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("range")) {
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(page(event, url.pathname));
    return;
  }
  if (url.pathname === "/api/meteo") {
    event.respondWith(fresh(event, DATA, "/api/meteo", SLOW_DATA_MS));
    return;
  }
  if (url.pathname === "/api/aperture") {
    event.respondWith(fresh(event, DATA, "/api/aperture", SLOW_DATA_MS));
    return;
  }
  const name = cacheFor(url.pathname);
  if (name) {
    event.respondWith(saved(event, name));
  }
});

/** iOS revoca gli avvisi a chi riceve un messaggio senza mostrarlo: una notifica esce sempre. */
self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data?.json() ?? {};
  } catch {
    message = {};
  }
  const { title = "SkiLombardia", body = "Novità sui tuoi preferiti.", url = "/preferiti", tag = "neve" } = message;
  event.waitUntil(self.registration.showNotification(title, { body, icon: "/icons/icon-192.png", lang: "it", tag, data: { url } }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url ?? "/preferiti", self.location.origin);
  if (target.origin !== self.location.origin) {
    return;
  }
  const show = async () => {
    const windows = await self.clients.matchAll({ type: "window" });
    const open = windows.find((client) => new URL(client.url).pathname === target.pathname);
    if (open) {
      await open.focus();
      return;
    }
    await self.clients.openWindow(target.href);
  };
  event.waitUntil(show());
});
