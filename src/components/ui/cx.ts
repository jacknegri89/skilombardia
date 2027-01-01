/** Unisce le classi presenti, saltando i valori assenti. */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}
