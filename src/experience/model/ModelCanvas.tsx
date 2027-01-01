"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, use, useMemo } from "react";
import { getModel } from "@/data/satellite";
import { loadPhoto } from "@/experience/shared/photoTexture";
import { loadVillage } from "./houses";
import { loadWood } from "./trees";
import { ModelScene, type ModelSceneProps } from "./ModelScene";
import { loadMountain } from "./mountain";

type Props = Omit<ModelSceneProps, "mountain" | "now" | "before" | "wood" | "village" | "small"> & {
  running: boolean;
  onReady: () => void;
};

/** La fotografia di novembre serve solo dove si confronta la neve, cioè nella resa satellitare. */
function Loaded(props: Omit<Props, "running" | "onReady"> & { small: boolean }) {
  const model = getModel(props.slug);
  const requests = useMemo(() => {
    let before: Promise<Awaited<ReturnType<typeof loadPhoto>> | null> = Promise.resolve(null);
    let wood: ReturnType<typeof loadWood> = Promise.resolve(null);
    if (props.look === "satellite") {
      before = loadPhoto(model.before.src);
      wood = loadWood(props.slug);
    }
    return Promise.all([loadMountain(model), loadPhoto(model.now.src), before, wood, loadVillage(props.slug)]);
  }, [model, props.look, props.slug]);
  const [mountain, now, before, wood, village] = use(requests);
  return <ModelScene {...props} mountain={mountain} now={now} before={before} wood={wood} village={village} />;
}

export default function ModelCanvas({ running, onReady, ...scene }: Props) {
  const small = window.innerWidth < 760;
  let frameloop: "always" | "never" = "never";
  let resolution = 1.75;
  if (running) {
    frameloop = "always";
  }
  if (small) {
    resolution = 1.5;
  }
  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, resolution]}
      camera={{ fov: 32, near: 0.05, far: 90, position: [0, 6, 16] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={onReady}
    >
      <Suspense fallback={null}>
        <Loaded {...scene} small={small} />
      </Suspense>
    </Canvas>
  );
}
