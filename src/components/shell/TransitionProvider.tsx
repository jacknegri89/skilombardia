"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import { SnowWipe, type SnowWipeHandle } from "@/components/ui/SnowWipe";
import { ScrollTrigger } from "@/lib/gsap";
import { useExperience } from "@/store/experience";
import { scrollToTop } from "./useSmoothScroll";

export type Navigate = (href: string) => void;

/** Oltre questo tempo la pagina attuale torna visibile e utilizzabile. */
const NAVIGATION_TIMEOUT_MS = 12000;

const TransitionContext = createContext<Navigate | null>(null);

function closeOverlays(): void {
  const { setMenuOpen, setCollectionOpen } = useExperience.getState();
  setMenuOpen(false);
  setCollectionOpen(false);
}

function nextFrames(): Promise<void> {
  return new Promise((resolve) => {
    // Con la scheda nascosta requestAnimationFrame non parte: il timer evita di restare coperti.
    const timer = window.setTimeout(resolve, 200);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        window.clearTimeout(timer);
        resolve();
      }),
    );
  });
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const wipe = useRef<SnowWipeHandle>(null);
  const busy = useRef(false);
  const pathnameRef = useRef(pathname);
  const arrived = useRef<((changed: boolean) => void) | null>(null);

  useEffect(() => {
    if (pathnameRef.current !== pathname) {
      pathnameRef.current = pathname;
      arrived.current?.(true);
    }
  }, [pathname]);

  const navigate = useCallback<Navigate>(
    (href) => {
      const target = new URL(href, window.location.href);
      if (target.origin !== window.location.origin) {
        window.location.assign(target.href);
        return;
      }
      if (busy.current) {
        return;
      }
      const path = `${target.pathname}${target.search}${target.hash}`;
      if (target.pathname === pathnameRef.current) {
        closeOverlays();
        if (target.search || target.hash) {
          router.push(path);
          return;
        }
        scrollToTop();
        return;
      }

      async function run() {
        router.prefetch(path);
        await wipe.current?.cover();
        closeOverlays();
        const changed = await new Promise<boolean>((resolve) => {
          const timer = window.setTimeout(() => resolve(false), NAVIGATION_TIMEOUT_MS);
          arrived.current = (result) => {
            window.clearTimeout(timer);
            resolve(result);
          };
          if (pathnameRef.current === target.pathname) {
            // L'utente è già arrivato con i tasti del browser mentre la neve saliva.
            arrived.current(true);
            return;
          }
          router.push(path);
        });
        if (changed) {
          // Il cancelletto può portare dei dati (vedi /uscita) invece del nome di un punto della pagina.
          if (!document.getElementById(target.hash.slice(1))) {
            scrollToTop();
          }
          document.getElementById("contenuto")?.focus({ preventScroll: true });
          await nextFrames();
          ScrollTrigger.refresh();
        }
      }

      busy.current = true;
      run()
        .catch((error: unknown) => console.error("Navigazione non riuscita", error))
        .finally(() => {
          arrived.current = null;
          busy.current = false;
          void wipe.current?.reveal();
        });
    },
    [router],
  );

  return (
    <TransitionContext value={navigate}>
      {children}
      <SnowWipe ref={wipe} />
    </TransitionContext>
  );
}

/** Restituisce una funzione che cambia pagina con la transizione di neve. */
export function useTransitionRouter(): Navigate {
  const navigate = useContext(TransitionContext);
  if (!navigate) {
    throw new Error("useTransitionRouter va usato dentro AppShell");
  }
  return navigate;
}
