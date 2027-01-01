"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { BoxGeometry, CylinderGeometry, type Group, type InstancedMesh, Matrix4, SphereGeometry } from "three";
import { box, enamel, lazy, limb, merge, place, readMotion, roller, sideProfile, trackPoint, type VehicleProps } from "./kit";

const TRACK_X = 0.235;
const TRACK_HALF = 0.25;
const TRACK_RADIUS = 0.09;
const CLEATS = 22;

function ovalProfile(inset: number): [number, number][] {
  const points: [number, number][] = [];
  const cursor = { z: 0, y: 0, angle: 0 };
  for (let i = 0; i < 28; i++) {
    trackPoint(i / 28, TRACK_HALF, TRACK_RADIUS - inset, cursor);
    points.push([cursor.z, cursor.y + inset + 0.012]);
  }
  return points;
}

const parts = lazy(() => ({
  red: merge([
    // Telaio, parafanghi, cofano posteriore e tetto della cabina.
    box([0.34, 0.12, 0.7], [0, 0.17, 0], 0.03),
    box([0.2, 0.035, 0.66], [-TRACK_X, 0.222, 0], 0.016),
    box([0.2, 0.035, 0.66], [TRACK_X, 0.222, 0], 0.016),
    box([0.42, 0.13, 0.26], [0, 0.285, -0.2], 0.035),
    box([0.45, 0.045, 0.36], [0, 0.558, 0.08], 0.022),
    box([0.8, 0.07, 0.1], [0, 0.15, -0.46], 0.03),
  ]),
  glass: merge([
    sideProfile([[-0.08, 0.24], [0.26, 0.24], [0.29, 0.33], [0.21, 0.545], [-0.08, 0.545]], 0.4, 0.015),
  ]),
  cream: merge([
    // Fascia sotto i vetri e montanti.
    sideProfile([[-0.095, 0.22], [0.275, 0.22], [0.31, 0.315], [-0.095, 0.315]], 0.425, 0.012),
    limb([-0.2, 0.3, 0.29], [-0.2, 0.54, 0.205], 0.014, 6),
    limb([0.2, 0.3, 0.29], [0.2, 0.54, 0.205], 0.014, 6),
    box([0.025, 0.25, 0.03], [-0.2, 0.42, -0.075], 0.01),
    box([0.025, 0.25, 0.03], [0.2, 0.42, -0.075], 0.01),
    box([0.43, 0.02, 0.03], [0, 0.355, -0.2], 0.008),
  ]),
  gold: merge([
    // Lama frontale concava, vista di taglio, con le alette laterali piegate in avanti.
    sideProfile([[0.47, 0.02], [0.445, 0.09], [0.45, 0.17], [0.49, 0.235], [0.515, 0.225], [0.485, 0.165], [0.48, 0.095], [0.505, 0.025]], 0.74, 0.006),
    box([0.16, 0.19, 0.025], [-0.42, 0.125, 0.52], 0.01, [0, 0.6, 0]),
    box([0.16, 0.19, 0.025], [0.42, 0.125, 0.52], 0.01, [0, -0.6, 0]),
  ]),
  ink: merge([
    sideProfile(ovalProfile(0.018), 0.15, 0.01, -TRACK_X),
    sideProfile(ovalProfile(0.018), 0.15, 0.01, TRACK_X),
    limb([-0.14, 0.13, 0.32], [-0.14, 0.12, 0.45], 0.022, 6),
    limb([0.14, 0.13, 0.32], [0.14, 0.12, 0.45], 0.022, 6),
    limb([-0.12, 0.17, -0.34], [-0.12, 0.14, -0.44], 0.02, 6),
    limb([0.12, 0.17, -0.34], [0.12, 0.14, -0.44], 0.02, 6),
    limb([0.15, 0.34, -0.12], [0.15, 0.5, -0.14], 0.018, 8),
    // Tappeto finitore in gomma dietro la fresa.
    box([0.8, 0.018, 0.12], [0, 0.03, -0.555], 0.008, [0.18, 0, 0]),
    box([0.3, 0.012, 0.14], [0, 0.355, -0.2], 0.005),
  ]),
  wheels: merge([-0.25, -0.085, 0.085, 0.25].flatMap((z) => [
    roller(0.058, 0.165, [-TRACK_X, TRACK_RADIUS + 0.012, z], 12),
    roller(0.058, 0.165, [TRACK_X, TRACK_RADIUS + 0.012, z], 12),
  ])),
  lamps: merge([-0.17, -0.06, 0.06, 0.17].map((x) => place(new SphereGeometry(0.024, 8, 6), [x, 0.555, 0.265]))),
  cleat: new BoxGeometry(0.17, 0.02, 0.018),
  tiller: merge([
    roller(0.042, 0.76, [0, 0, 0], 10),
    ...Array.from({ length: 9 }, (_, i) => box([0.03, 0.12, 0.02], [-0.36 + i * 0.09, 0, 0], 0.005, [i * 0.7, 0, 0])),
  ]),
  beacon: merge([
    place(new CylinderGeometry(0.03, 0.034, 0.035, 10), [0, 0.018, 0]),
    place(new SphereGeometry(0.03, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.035, 0]),
  ]),
  mirror: box([0.05, 0.03, 0.012], [0, 0.035, 0.026], 0.004),
}));

const matrix = new Matrix4();
const cursor = { z: 0, y: 0, angle: 0 };

function layCleats(mesh: InstancedMesh, travel: number): void {
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < CLEATS; i++) {
      trackPoint(i / CLEATS + travel, TRACK_HALF, TRACK_RADIUS, cursor);
      matrix.makeRotationX(cursor.angle);
      matrix.setPosition(TRACK_X * (side * 2 - 1), cursor.y + 0.012, cursor.z);
      mesh.setMatrixAt(side * CLEATS + i, matrix);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
}

export function Gatto({ moving, motion }: VehicleProps) {
  const cleats = useRef<InstancedMesh>(null);
  const tiller = useRef<Group>(null);
  const beacon = useRef<Group>(null);
  const body = useRef<Group>(null);
  const travel = useRef(0);
  const clock = useRef(0);
  const geometry = parts();

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    const speed = readMotion(moving, motion);
    clock.current += step;
    travel.current = (travel.current + step * speed * 0.55) % 1;
    if (cleats.current) {
      layCleats(cleats.current, travel.current);
    }
    if (tiller.current) {
      tiller.current.rotation.x += step * speed * 9;
    }
    if (beacon.current) {
      beacon.current.rotation.y += step * (1.5 + Math.min(Math.abs(speed), 1) * 4);
    }
    if (body.current) {
      body.current.position.y = Math.sin(clock.current * 21) * 0.0022 * Math.min(Math.abs(speed), 1.5);
    }
  });

  return (
    <group dispose={null}>
      <mesh castShadow geometry={geometry.ink} material={enamel.ink} />
      <mesh geometry={geometry.wheels} material={enamel.cream} />
      <instancedMesh ref={cleats} args={[geometry.cleat, enamel.ink, CLEATS * 2]} frustumCulled={false} />
      <group ref={body}>
        <mesh castShadow geometry={geometry.red} material={enamel.red} />
        <mesh castShadow geometry={geometry.glass} material={enamel.glass} />
        <mesh geometry={geometry.cream} material={enamel.cream} />
        <mesh geometry={geometry.lamps} material={enamel.lamp} />
        <group ref={beacon} position={[-0.12, 0.58, 0]}>
          <mesh geometry={geometry.beacon} material={enamel.beacon} />
          <mesh geometry={geometry.mirror} material={enamel.cream} />
        </group>
      </group>
      <mesh castShadow geometry={geometry.gold} material={enamel.gold} />
      <group ref={tiller} position={[0, 0.075, -0.48]}>
        <mesh geometry={geometry.tiller} material={enamel.ink} />
      </group>
    </group>
  );
}
