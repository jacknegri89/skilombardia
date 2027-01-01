/** iPhone o iPad con il sito aperto in Safari e non dalla schermata Home. */
export function needsAppleInstall(): boolean {
  const apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return apple && !window.matchMedia("(display-mode: standalone)").matches;
}
