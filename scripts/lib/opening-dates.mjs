/** Date di apertura dalla pagina della Lombardia di panoramamontagna.com: riceve l'HTML, restituisce le date per comprensorio. */

/** Nome della scheda di Panorama → nome del comprensorio qui. */
const PLACES = {
  "piani-di-bobbio-valtorta-skiarea": "piani-di-bobbio",
  "foppolo-carona": "foppolo-carona",
  "skiarea-valchiavenna-madesimo-campodolcino": "madesimo",
  "valmalenco-bernina": "valmalenco",
  livigno: "livigno",
  "bormio-ski": "bormio",
  "santa-caterina": "santa-caterina",
  "ponte-di-legno-passo-tonale": "ponte-di-legno-tonale",
  aprica: "aprica",
  colere: "colere",
  "monte-pora": "monte-pora",
  montecampione: "montecampione",
  "cima-piazzi-san-colombano": "cima-piazzi",
  "nuova-lizzola": "lizzola",
  borno: "borno",
  "piazzatorre-ski-area": "piazzatorre",
  "alpe-teglio": "teglio",
  maniva: "maniva",
  pescegallo: "pescegallo",
  "spiazzi-di-gromo": "spiazzi-di-gromo",
  "pian-del-poggio-monte-chiappo": "pian-del-poggio",
  "pian-delle-betulle": "pian-delle-betulle",
  presolana: "presolana",
  selvino: "selvino",
  "forcora-ski": "passo-forcora",
  schilpario: "schilpario",
  "lanzo-d-intelvi": "lanzo-intelvi",
  "alpe-cainallo": "alpe-cainallo",
  "conca-dell-alben": "conca-dell-alben",
  "piani-di-artavaggio": "piani-di-artavaggio",
};

/** Con meno date di così la pagina è cambiata o la stagione non è ancora annunciata. */
const MIN_DATES = 8;

export function readOpenings(html) {
  const [, first] = /<title>[^<]*?(20\d\d)\/\d\d/.exec(html) ?? [];
  if (!first) {
    throw new Error("la pagina non riporta più la stagione");
  }
  const dates = {};
  for (const [, day, place] of html.matchAll(/<time datetime="(\d{4}-\d\d-\d\d)">[^<]*<\/time>\s*<a href="\/sci\/([a-z0-9-]+)"/g)) {
    const slug = PLACES[place];
    // Fuori dall'autunno-inverno di quella stagione è un errore o una data dell'anno prima.
    const plausible = day >= `${first}-10-01` && day <= `${Number(first) + 1}-02-28`;
    if (slug && plausible) {
      dates[slug] = day;
    }
  }
  return { season: `${first}/${String(Number(first) + 1).slice(2)}`, dates };
}

/** Le date nuove vincono; nella stessa stagione una data sparita resta quella annunciata. */
export function mergeOpenings(before, { season, dates }, today) {
  const found = Object.keys(dates).length;
  if (season < before.season) {
    return { openings: before, problems: [] };
  }
  if (found < MIN_DATES) {
    // D'estate la stagione nuova parte vuota: si aspetta che le date arrivino.
    if (season > before.season) {
      return { openings: before, problems: [] };
    }
    return { openings: before, problems: [`trovate solo ${found} date di apertura`] };
  }
  let merged = dates;
  if (season === before.season) {
    merged = { ...before.dates, ...dates };
  }
  return { openings: { season, checked: today, dates: merged }, problems: [] };
}
