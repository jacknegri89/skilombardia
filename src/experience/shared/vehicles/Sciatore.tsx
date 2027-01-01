"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { type BufferGeometry, type Group, LatheGeometry, SphereGeometry, Vector2 } from "three";
import { box, enamel, lazy, limb, merge, place, readMotion, sideProfile, type VehicleProps } from "./kit";

const SKI_X = 0.105;

/** Sci visto di fianco, con punta rialzata. */
function ski(x: number, z: number): BufferGeometry {
  return sideProfile([
    [z - 0.48, 0.022], [z - 0.45, 0.004], [z + 0.34, 0.004], [z + 0.43, 0.03], [z + 0.5, 0.09],
    [z + 0.49, 0.1], [z + 0.41, 0.048], [z + 0.33, 0.024], [z - 0.45, 0.024],
  ], 0.085, 0.005, x);
}

const parts = lazy(() => ({
  lake: merge([ski(-SKI_X, -0.02), ski(SKI_X, 0.03)]),
  ink: merge([
    // Scarponi, pantaloni in posizione raccolta, guanti e bastoncini.
    box([0.085, 0.1, 0.17], [-SKI_X, 0.075, -0.02], 0.025),
    box([0.085, 0.1, 0.17], [SKI_X, 0.075, 0.03], 0.025),
    limb([-SKI_X, 0.12, -0.03], [-0.115, 0.27, 0.08], 0.05),
    limb([SKI_X, 0.12, 0.02], [0.12, 0.27, 0.12], 0.05),
    limb([-0.115, 0.27, 0.08], [-0.065, 0.39, -0.09], 0.06),
    limb([0.12, 0.27, 0.12], [0.065, 0.39, -0.09], 0.06),
    limb([-0.28, 0.4, 0.17], [-0.36, 0.06, -0.26], 0.009, 6),
    limb([0.3, 0.42, 0.16], [0.42, 0.08, -0.24], 0.009, 6),
    place(new SphereGeometry(0.044, 8, 6), [-0.275, 0.415, 0.17]),
    place(new SphereGeometry(0.044, 8, 6), [0.295, 0.435, 0.16]),
    box([0.15, 0.05, 0.05], [0, 0.735, 0.135], 0.018),
  ]),
  red: merge([
    limb([0, 0.42, -0.07], [0, 0.58, 0.03], 0.115, 12),
    limb([-0.1, 0.6, 0.03], [-0.24, 0.5, 0.03], 0.046),
    limb([-0.24, 0.5, 0.03], [-0.27, 0.42, 0.14], 0.042),
    limb([0.1, 0.6, 0.03], [0.255, 0.52, 0.02], 0.046),
    limb([0.255, 0.52, 0.02], [0.29, 0.44, 0.13], 0.042),
  ]),
  cream: merge([
    // Fascia della giacca, risvolto del berretto e rotelle dei bastoncini.
    place(new LatheGeometry([[0.112, -0.022], [0.124, -0.014], [0.124, 0.014], [0.112, 0.022]].map(([x = 0, y = 0]) => new Vector2(x, y)), 14), [0, 0.5, -0.02], [0.56, 0, 0]),
    place(new LatheGeometry([[0.08, -0.024], [0.106, -0.018], [0.106, 0.018], [0.08, 0.024]].map(([x = 0, y = 0]) => new Vector2(x, y)), 14), [0, 0.775, 0.052], [0.14, 0, 0]),
    place(new SphereGeometry(0.022, 6, 4), [-0.355, 0.09, -0.225]),
    place(new SphereGeometry(0.022, 6, 4), [0.41, 0.11, -0.205]),
  ]),
  skin: merge([
    place(new SphereGeometry(0.09, 12, 9), [0, 0.715, 0.055]),
    limb([0, 0.62, 0.03], [0, 0.68, 0.045], 0.045),
  ]),
  gold: merge([
    // Berretto a maglia con pompon.
    place(new LatheGeometry([[0.1, 0], [0.099, 0.04], [0.082, 0.085], [0.045, 0.115], [0, 0.125]].map(([x = 0, y = 0]) => new Vector2(x, y)), 12), [0, 0.785, 0.05], [0.14, 0, 0]),
    place(new SphereGeometry(0.046, 8, 6), [0, 0.93, 0.07]),
  ]),
}));

export function Sciatore({ moving, motion }: VehicleProps) {
  const skier = useRef<Group>(null);
  const clock = useRef(0);
  const geometry = parts();

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    const speed = Math.max(-1.5, Math.min(1.5, readMotion(moving, motion)));
    clock.current += step * speed;
    if (skier.current) {
      const swing = Math.sin(clock.current * 2.4);
      const amount = Math.min(Math.abs(speed), 1);
      // Anche da fermo resta la posa in conduzione, appena inclinata.
      skier.current.rotation.z = 0.16 + (swing * 0.3 - 0.16) * amount;
      skier.current.rotation.y = -0.12 + (Math.cos(clock.current * 2.4) * 0.28 + 0.12) * amount;
      skier.current.position.x = -swing * 0.06 * amount;
      skier.current.position.y = Math.abs(skier.current.rotation.z) * 0.12;
    }
  });

  return (
    <group ref={skier} dispose={null}>
      <mesh castShadow geometry={geometry.lake} material={enamel.lake} />
      <mesh castShadow geometry={geometry.ink} material={enamel.ink} />
      <mesh castShadow geometry={geometry.red} material={enamel.red} />
      <mesh castShadow geometry={geometry.cream} material={enamel.cream} />
      <mesh geometry={geometry.skin} material={enamel.skin} />
      <mesh castShadow geometry={geometry.gold} material={enamel.gold} />
    </group>
  );
}
