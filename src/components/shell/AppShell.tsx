"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Entrance } from "@/components/intro/Entrance";
import { useReducedMotion } from "@/components/ui/useMediaQuery";
import { useExperience, usePreferences } from "@/store/experience";
import styles from "./AppShell.module.css";
import { Header } from "./Header";
import { OfflineNotice } from "./OfflineNotice";
import { OperatorNotice } from "./OperatorNotice";
import { SnowNotice } from "./SnowNotice";
import { TabBar } from "./TabBar";
import { TransitionProvider } from "./TransitionProvider";
import { useOfflineCopy } from "./useOfflineCopy";
import { usePushSync } from "./usePushSync";
import { useSmoothScroll } from "./useSmoothScroll";

// Foto e rilievi dei pannelli pesano: arrivano dopo l'idratazione, non nel primo caricamento.
const MenuOverlay = dynamic(() => import("./MenuOverlay").then((module) => module.MenuOverlay), { ssr: false });
const CollectionOverlay = dynamic(() => import("@/components/collection/CollectionOverlay").then((module) => module.CollectionOverlay), { ssr: false });

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const overlayOpen = useExperience((state) => state.menuOpen || state.collectionOpen);
  const entering = useExperience((state) => state.phase !== "map") && pathname === "/";

  useEffect(() => {
    void usePreferences.persist.rehydrate();
  }, []);

  useOfflineCopy();
  usePushSync();
  useSmoothScroll(pathname !== "/" && !reduced, overlayOpen);

  return (
    <TransitionProvider>
      <div inert={overlayOpen || entering}>
        <a href="#contenuto" className={styles.skip}>
          Vai al contenuto
        </a>
        <Header />
        <main id="contenuto" className={styles.main} tabIndex={-1}>
          {children}
        </main>
        <div className={styles.notices}>
          <SnowNotice />
          <OperatorNotice />
        </div>
        <OfflineNotice />
        <TabBar />
      </div>
      <MenuOverlay />
      <CollectionOverlay />
      <Entrance />
    </TransitionProvider>
  );
}
