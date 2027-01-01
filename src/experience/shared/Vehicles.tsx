"use client";

import type { RefObject } from "react";
import type { Vehicle } from "@/store/experience";
import { Cabinovia } from "./vehicles/Cabinovia";
import { Gatto } from "./vehicles/Gatto";
import { Sciatore } from "./vehicles/Sciatore";

interface VehicleModelProps {
  vehicle: Vehicle;
  /** 0 fermo, 1 andatura normale, negativo in retromarcia. */
  moving?: number;
  /** Velocità letta a ogni frame senza nuovi render; moltiplica `moving`. */
  motion?: RefObject<number>;
}

/** Lungo circa una unità, rivolto verso +Z, origine a terra al centro. */
export function VehicleModel({ vehicle, moving = 1, motion }: VehicleModelProps) {
  if (vehicle === "cabinovia") {
    return <Cabinovia moving={moving} motion={motion} />;
  }
  if (vehicle === "sciatore") {
    return <Sciatore moving={moving} motion={motion} />;
  }
  return <Gatto moving={moving} motion={motion} />;
}
