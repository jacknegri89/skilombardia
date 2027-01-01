const MAX_KEPT = 5000;

/** Freno per istanza, senza archiviare nulla: risponde vero quando `key` ha superato `max` nella finestra. */
export function createLimit(max: number, windowMs: number): (key: string, now?: number) => boolean {
  const seen = new Map<string, { count: number; until: number }>();
  return (key, now = Date.now()) => {
    if (seen.size > MAX_KEPT) {
      seen.clear();
    }
    const current = seen.get(key);
    if (!current || current.until < now) {
      seen.set(key, { count: 1, until: now + windowMs });
      return false;
    }
    current.count += 1;
    return current.count > max;
  };
}
