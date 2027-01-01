import { needsAppleInstall } from "@/lib/device";
import type { PushWish } from "@/lib/push";
import { usePreferences } from "@/store/experience";

export type PushState = "assente" | "installa" | "negato" | "spento" | "acceso";

/** Il service worker esiste solo nella build pubblicata. */
export function pushState(on: boolean): PushState {
  if (needsAppleInstall()) {
    return "installa";
  }
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "assente";
  }
  if (Notification.permission === "denied") {
    return "negato";
  }
  if (on && Notification.permission === "granted") {
    return "acceso";
  }
  return "spento";
}

async function call(method: "POST" | "DELETE", body: unknown): Promise<void> {
  const response = await fetch("/api/avvisi", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) {
    throw new Error(`Avvisi: HTTP ${response.status}`);
  }
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/** Quello che l'archivio deve sapere, dalle scelte salvate nel browser. */
function currentWish(): PushWish {
  const { favourites, snowCm, openingPush } = usePreferences.getState();
  return { slugs: favourites.toSorted(), cm: snowCm, opening: openingPush };
}

async function register(subscription: PushSubscription): Promise<void> {
  const wish = currentWish();
  const { endpoint, keys } = subscription.toJSON();
  await call("POST", { endpoint, keys, ...wish });
  usePreferences.getState().setPush({ endpoint: subscription.endpoint, wanted: JSON.stringify(wish) });
}

/** Falso se la persona non concede le notifiche. */
export async function turnOn(): Promise<boolean> {
  if ((await Notification.requestPermission()) !== "granted") {
    return false;
  }
  const response = await fetch("/api/avvisi");
  if (!response.ok) {
    throw new Error(`Avvisi: HTTP ${response.status}`);
  }
  const { key } = (await response.json()) as { key: string };
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  try {
    await register(subscription);
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
  return true;
}

export async function turnOff(): Promise<void> {
  const saved = usePreferences.getState().push;
  const subscription = await currentSubscription();
  const endpoint = subscription?.endpoint ?? saved?.endpoint;
  if (endpoint) {
    await call("DELETE", { endpoint });
  }
  await subscription?.unsubscribe();
  usePreferences.getState().setPush(null);
}

/** Porta nell'archivio preferiti e scelte cambiati; se il browser ha revocato l'iscrizione, l'interruttore torna spento. */
export async function syncPush(): Promise<void> {
  const saved = usePreferences.getState().push;
  if (!saved || !("serviceWorker" in navigator)) {
    return;
  }
  const subscription = await currentSubscription();
  if (!subscription) {
    usePreferences.getState().setPush(null);
    return;
  }
  if (subscription.endpoint !== saved.endpoint || JSON.stringify(currentWish()) !== saved.wanted) {
    await register(subscription);
  }
}
