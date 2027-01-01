"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CircleGeometry, MathUtils, MeshBasicMaterial, TubeGeometry, Vector3, type CatmullRomCurve3, type Group } from "three";
import { mainResorts } from "@/data/resorts";
import { VehicleModel } from "@/experience/shared/Vehicles";
import { MOTION_REDUCED } from "@/lib/gsap";
import { useExperience, usePreferences } from "@/store/experience";
import type { RegionData } from "./region";
import type { Rig } from "./rig";
import { advance, arrived, placeAt, pointAt, sendTo, stopNear, trip, type Track } from "./trip";

export function RouteLine({ route }: { route: CatmullRomCurve3 }) {
  const geometry = useMemo(() => new TubeGeometry(route, 900, 0.07, 6), [route]);
  const visible = useExperience((state) => state.phase === "map");
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} renderOrder={3} visible={visible}>
      <meshBasicMaterial color="#ffc23d" />
    </mesh>
  );
}

/** Secondi di mappa ferma prima che il veicolo scelga dove andare. */
const REST_SECONDS = 0.35;
const REST_SPEED = 1.5;
const TOUR_LEG_SECONDS = 4.2;
const MAX_PITCH = 0.42;
const shadow = new CircleGeometry(0.52, 24).rotateX(-Math.PI / 2);
const shadowMaterial = new MeshBasicMaterial({ color: "#071419", transparent: true, opacity: 0.4, depthWrite: false });

/** Quasi la stessa grandezza sullo schermo a ogni zoom: da lontano non sparisce, da vicino non copre la valle. */
function scaleFor(distance: number): number {
  return MathUtils.clamp(0.2 + distance * 0.031, 0.55, 3.6);
}

function angleBetween(from: number, to: number): number {
  return MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;
}

interface MapVehicleProps {
  track: Track;
  data: RegionData;
  rig: Rig;
}

export function MapVehicle({ track, data, rig }: MapVehicleProps) {
  const group = useRef<Group>(null);
  const motion = useRef(0);
  const rest = useRef(0);
  const pose = useRef({ yaw: 0, pitch: 0, y: 0, placed: false, here: new Vector3(), front: new Vector3(), rear: new Vector3() });
  const vehicle = usePreferences((state) => state.vehicle);
  const selected = useExperience((state) => state.selected);

  // Chi apre una scheda è arrivato: alla chiusura il veicolo aspetta in quella tappa.
  useEffect(() => {
    const place = track.stops.get(selected ?? "");
    if (place !== undefined) {
      placeAt(trip, place);
      pose.current.placed = false;
    }
  }, [selected, track]);

  useFrame((_, delta) => {
    const { phase, tour, tourArrived, setTourArrived } = useExperience.getState();
    if (!group.current || selected || phase !== "map") {
      return;
    }
    const dt = Math.min(delta, 0.05);
    const still = !rig.dragging && !rig.locked && Math.hypot(rig.velocity.x, rig.velocity.z) < REST_SPEED;
    rest.current += dt;
    if (!still) {
      rest.current = 0;
    }
    if (tour !== null) {
      sendTo(trip, track.stops.get(mainResorts[tour]!.slug)!, TOUR_LEG_SECONDS);
    } else if (rest.current > REST_SECONDS) {
      const next = stopNear(track, trip.target, rig.focus.x, rig.focus.z);
      if (next !== null) {
        sendTo(trip, next);
      }
    }
    if (window.matchMedia(MOTION_REDUCED).matches && !arrived(trip)) {
      placeAt(trip, trip.target);
    }

    const now = pose.current;
    const scale = scaleFor(rig.distance);
    const reach = Math.max(0.45, scale * 0.45);
    let facing = trip.facing;
    if (trip.target < trip.at) {
      facing = -1;
    } else if (trip.target > trip.at) {
      facing = 1;
    }
    pointAt(track, trip.at, now.here);
    pointAt(track, trip.at + reach * facing, now.front);
    pointAt(track, trip.at - reach * facing, now.rear);
    const run = Math.hypot(now.front.x - now.rear.x, now.front.z - now.rear.z);
    let turn = 0;
    if (run > 0.05) {
      turn = angleBetween(now.yaw, Math.atan2(now.front.x - now.rear.x, now.front.z - now.rear.z));
    }
    const slope = MathUtils.clamp(Math.atan2(now.front.y - now.rear.y, Math.max(run, 0.05)), -MAX_PITCH, MAX_PITCH);
    const ground = Math.max(now.here.y - 0.08, data.heightAt(now.here.x, now.here.z) + 0.03);
    if (!now.placed) {
      now.placed = true;
      now.yaw += turn;
      now.pitch = slope;
      now.y = ground;
      turn = 0;
    }
    now.yaw += turn * (1 - Math.exp(-7 * dt));
    now.pitch = MathUtils.damp(now.pitch, slope, 6, dt);
    now.y = MathUtils.damp(now.y, ground, 10, dt);

    advance(trip, dt, MathUtils.clamp(1.3 - Math.abs(turn), 0, 1));
    motion.current = MathUtils.damp(motion.current, Math.min(1, trip.speed / trip.cruise), 8, dt);
    if (tour !== null && arrived(trip) && !tourArrived) {
      setTourArrived(true);
    }

    group.current.position.set(now.here.x, now.y, now.here.z);
    group.current.rotation.set(-now.pitch, now.yaw, 0, "YXZ");
    group.current.scale.setScalar(scale);
  });

  return (
    <group ref={group} visible={!selected}>
      <mesh geometry={shadow} material={shadowMaterial} position-y={0.015} renderOrder={3} />
      <VehicleModel vehicle={vehicle} motion={motion} />
    </group>
  );
}
