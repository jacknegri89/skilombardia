import { chromium, firefox, webkit } from "playwright-core";

const ENGINES = {
  chromium: { type: chromium, name: "Chrome", options: { args: ["--use-angle=default"] } },
  webkit: { type: webkit, name: "Safari (WebKit)", options: {} },
  firefox: { type: firefox, name: "Firefox", options: {} },
};

export const engineNames = Object.keys(ENGINES);
export const engineLabel = (engine) => ENGINES[engine].name;

export async function launch(engine) {
  const { type, name, options } = ENGINES[engine];
  try {
    return await type.launch(options);
  } catch (error) {
    if (/Executable doesn't exist/.test(error.message)) {
      throw new Error(`${name} non è installato: npx playwright-core install ${engine}`, { cause: error });
    }
    throw error;
  }
}

/** Firefox non sa imitare un telefono: per lui conta solo la larghezza. */
export function contextOptions(engine, [width, height], touch) {
  const options = {
    viewport: { width, height },
    locale: "it-IT",
    timezoneId: "Europe/Rome",
    serviceWorkers: "block",
    hasTouch: touch,
  };
  if (engine !== "firefox") options.isMobile = touch;
  return options;
}

/** Imita la dimensione del testo scelta nelle impostazioni del telefono. Solo Chrome la espone. */
export async function setTextScale(page, scale) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setEmulatedOSTextScale", { scale });
}

/** Sui telefoni più stretti il sito si ferma un po' prima della misura chiesta, ma il testo deve comunque crescere. */
export async function assertTextScale(page, scale) {
  const size = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
  if (size < 16 * Math.min(scale, 1.3)) {
    throw new Error(`Il testo doveva essere al ${scale * 100}%, ma la pagina usa ${size}px: manca il meta text-scale?`);
  }
}
