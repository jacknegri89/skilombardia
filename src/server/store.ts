/** Un file dell'archivio: si legge intero e si riscrive intero. */
export interface Store<T> {
  /** La versione serve a non scrivere sopra la modifica di un altro. */
  read: () => Promise<{ content: T; version: string | null }>;
  /** Falso se nel frattempo qualcun altro ha scritto. */
  write: (content: T, version: string | null) => Promise<boolean>;
}

const ATTEMPTS = 5;

/** Rilegge e riprova se un'altra richiesta ha scritto nel frattempo. `apply` risponde falso quando non c'è nulla da salvare. */
export async function change<T>(store: Store<T>, apply: (content: T) => boolean): Promise<void> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const { content, version } = await store.read();
    if (!apply(content) || (await store.write(content, version))) {
      return;
    }
  }
  throw new Error("Archivio occupato");
}
