/** Collegamenti e webcam che non esistono più: solo le risposte certe (404, 410, dominio scomparso), mai i rifiuti o i guasti passeggeri. */

const GONE = new Set([404, 410]);
const AT_ONCE = 12;

async function isGone(url, userAgent) {
  try {
    const response = await fetch(url, { headers: { "user-agent": userAgent }, signal: AbortSignal.timeout(12_000) });
    await response.body?.cancel();
    return GONE.has(response.status);
  } catch (error) {
    return error.cause?.code === "ENOTFOUND";
  }
}

export async function deadLinks(skipass, userAgent) {
  const places = new Map();
  for (const [slug, { website, buyUrl, ticketsUrl, statusUrl, webcams }] of Object.entries(skipass)) {
    for (const url of [website, buyUrl, ticketsUrl, statusUrl, ...webcams.flatMap(({ pageUrl, imageUrl, embedUrl }) => [pageUrl, imageUrl, embedUrl])]) {
      if (url && !places.has(url)) {
        places.set(url, slug);
      }
    }
  }
  const queue = [...places.keys()];
  const gone = [];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      if (await isGone(url, userAgent)) {
        gone.push({ slug: places.get(url), url, text: "questo collegamento non esiste più" });
      }
    }
  }));
  console.log(`collegamenti controllati: ${places.size}, scomparsi: ${gone.length}`);
  return gone.toSorted((a, b) => a.slug.localeCompare(b.slug));
}
