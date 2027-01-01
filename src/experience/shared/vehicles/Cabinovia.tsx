"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { CatmullRomCurve3, CylinderGeometry, type Group, TubeGeometry, Vector3 } from "three";
import { box, enamel, lazy, limb, merge, place, readMotion, roller, type VehicleProps } from "./kit";

/** Altezza della fune: la cabina oscilla attorno a questo punto. */
const CABLE_Y = 1.12;

const parts = lazy(() => {
  // Il braccio scavalca il fianco della cabina, come nelle cabinovie vere.
  const arm = new CatmullRomCurve3([
    new Vector3(0, 0.74, 0),
    new Vector3(0, 0.84, 0),
    new Vector3(0.09, 0.92, 0),
    new Vector3(0.1, 1.02, 0),
    new Vector3(0.02, CABLE_Y - 0.03, 0),
  ]);
  return {
    red: merge([
      box([0.6, 0.25, 0.74], [0, 0.27, 0], 0.075),
      box([0.62, 0.05, 0.76], [0, 0.655, 0], 0.024),
      box([0.3, 0.035, 0.34], [0, 0.745, 0], 0.015),
    ]),
    cream: merge([
      box([0.56, 0.09, 0.7], [0, 0.695, 0], 0.04),
      box([0.615, 0.035, 0.755], [0, 0.37, 0], 0.016),
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box([0.05, 0.32, 0.05], [x * 0.262, 0.52, z * 0.332], 0.018))),
      box([0.022, 0.3, 0.03], [0.284, 0.52, 0], 0.008),
      box([0.022, 0.3, 0.03], [-0.284, 0.52, 0], 0.008),
    ]),
    glass: box([0.555, 0.34, 0.695], [0, 0.51, 0], 0.05),
    gold: merge([
      // Sci nel portasci esterno.
      box([0.02, 0.52, 0.045], [0.33, 0.42, -0.13], 0.008, [0, 0, 0.06]),
      box([0.02, 0.52, 0.045], [0.33, 0.42, -0.07], 0.008, [0, 0, 0.06]),
      box([0.02, 0.5, 0.045], [-0.33, 0.41, 0.1], 0.008, [0, 0, -0.06]),
    ]),
    ink: merge([
      new TubeGeometry(arm, 20, 0.024, 8),
      box([0.05, 0.05, 0.34], [0.315, 0.2, -0.1], 0.016),
      box([0.05, 0.05, 0.34], [-0.315, 0.2, 0.08], 0.016),
      box([0.4, 0.05, 0.5], [0, 0.13, 0], 0.022),
      limb([0, 0.75, -0.14], [0, 0.75, 0.14], 0.02, 8),
    ]),
    grip: merge([
      box([0.07, 0.07, 0.2], [0.01, CABLE_Y - 0.03, 0], 0.02),
      roller(0.035, 0.05, [0, CABLE_Y + 0.03, -0.06], 10),
      roller(0.035, 0.05, [0, CABLE_Y + 0.03, 0.06], 10),
    ]),
    cable: place(new CylinderGeometry(0.012, 0.012, 1.15, 6), [0, CABLE_Y, 0], [Math.PI / 2, 0, 0]),
  };
});

export function Cabinovia({ moving, motion }: VehicleProps) {
  const cabin = useRef<Group>(null);
  const clock = useRef(0);
  const pull = useRef(0);
  const geometry = parts();

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    const speed = readMotion(moving, motion);
    clock.current += step;
    // L'inerzia inclina la cabina all'indietro quando accelera.
    pull.current += (Math.max(-1.5, Math.min(1.5, speed)) - pull.current) * (1 - Math.exp(-step * 3));
    if (cabin.current) {
      const sway = 0.35 + Math.min(Math.abs(speed), 1.5) * 0.65;
      cabin.current.rotation.z = Math.sin(clock.current * 1.5) * 0.05 * sway;
      cabin.current.rotation.x = Math.sin(clock.current * 1.1 + 1) * 0.02 * sway + pull.current * 0.05;
    }
  });

  return (
    <group dispose={null}>
      <mesh castShadow geometry={geometry.cable} material={enamel.ink} />
      <mesh castShadow geometry={geometry.grip} material={enamel.gold} />
      <group ref={cabin} position={[0, CABLE_Y, 0]}>
        <group position={[0, -CABLE_Y, 0]}>
          <mesh castShadow geometry={geometry.red} material={enamel.red} />
          <mesh castShadow geometry={geometry.cream} material={enamel.cream} />
          <mesh geometry={geometry.glass} material={enamel.glass} />
          <mesh castShadow geometry={geometry.gold} material={enamel.gold} />
          <mesh castShadow geometry={geometry.ink} material={enamel.ink} />
        </group>
      </group>
    </group>
  );
}
