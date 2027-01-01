"use client";

import { useCursor } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { CylinderGeometry, MathUtils, MeshBasicMaterial, SphereGeometry, Vector3, type Group, type Mesh, type Sprite } from "three";
import { skyOf } from "@/lib/meteo";
import { useExperience } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import { isNight } from "./daylight";
import { declutter, type Detail } from "./declutter";
import { drawLabel, labelFor } from "./pinLabel";
import type { Stop } from "./region";
import { FOV } from "./rig";
import { pointAt, trip, type Track } from "./trip";
import { GLYPH_ORDER, GlyphClock, WeatherGlyph } from "./WeatherGlyph";

const STEM = new CylinderGeometry(0.7, 0.7, 1, 6).translate(0, 0.5, 0);
const COLUMN = new CylinderGeometry(4.2, 4.2, 1, 20).translate(0, 0.5, 0);
const FOOT = new SphereGeometry(2.6, 12, 8);
const stemMaterial = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 });
/** Area sensibile invisibile: il dito ha bisogno di più spazio di quello disegnato. */
const TOUCH_SIZE = 44;
const columnMaterial = new MeshBasicMaterial({ color: "#d9f1ff", transparent: true, opacity: 0.88 });

/** Movimento massimo in pixel perché un tocco valga come clic e non come trascinamento. */
const CLICK_SLOP = 6;
const PIXELS_PER_CM = 0.62;
/** Ogni quanti fotogrammi si ricalcola chi ha spazio per il nome. */
const LAYOUT_EVERY = 9;
const GLYPH_HEIGHT = 46;
const LABEL_LIFT = 11;
const VEHICLE_SPACE = { full: 46, short: 46, above: 20, below: 18 };

/** Quante unità mondo vale un pixel a distanza 1 dalla camera. */
function pixelSize(viewportHeight: number): number {
  return (2 * Math.tan(MathUtils.degToRad(FOV / 2))) / viewportHeight;
}

/** Ingombro di un segnaposto, scritto dal segnaposto e letto da chi assegna gli spazi. */
interface Measure {
  full: number;
  short: number;
  lift: number;
  glyph: boolean;
  scale: number;
}

interface Board {
  details: Map<string, Detail>;
  measures: Map<string, Measure>;
}

function Pin({ stop, board }: { stop: Stop; board: RefObject<Board> }) {
  const group = useRef<Group>(null);
  const stem = useRef<Mesh>(null);
  const foot = useRef<Mesh>(null);
  const head = useRef<Group>(null);
  const tag = useRef<Sprite>(null);
  const touch = useRef<Sprite>(null);
  const [hovered, setHovered] = useState(false);
  const { resort, number } = stop;
  const layer = useExperience((state) => state.layer);
  const hour = useExperience((state) => state.hour);
  const active = useExperience((state) => state.phase === "map" && !state.selected);
  const select = useExperience((state) => state.select);
  const meteo = useMeteo((state) => state.data);
  useCursor(hovered && active);

  const { value, fill, ink } = labelFor(resort, number, layer, hour, meteo);
  const drawn = useMemo(
    () => ({ full: drawLabel({ value, name: resort.short, fill, ink }), short: drawLabel({ value, name: null, fill, ink }) }),
    [value, resort.short, fill, ink],
  );
  useEffect(
    () => () => {
      drawn.full.texture.dispose();
      drawn.short.texture.dispose();
    },
    [drawn],
  );

  const weather = meteo?.resorts[resort.slug];
  const showGlyph = layer === "meteo" && weather;
  let height = 24;
  if (resort.kind === "main") {
    height = 34;
  }
  const snowy = layer === "neve" && weather;
  if (snowy) {
    height = 8 + weather.depthTop * PIXELS_PER_CM;
  }
  let size = 0.92;
  if (resort.kind === "main") {
    size = 1.04;
  }

  useFrame(({ camera, size: view }, delta) => {
    if (!group.current || !stem.current || !head.current || !tag.current || !foot.current || !touch.current) {
      return;
    }
    board.current.measures.set(resort.slug, { full: drawn.full.width, short: drawn.short.width, lift: height + LABEL_LIFT, glyph: Boolean(showGlyph), scale: size });
    let detail = board.current.details.get(resort.slug) ?? "punto";
    if (hovered) {
      detail = "nome";
    }
    let picture = drawn.short;
    if (detail === "nome") {
      picture = drawn.full;
    }
    if (tag.current.material.map !== picture.texture) {
      tag.current.material.map = picture.texture;
      tag.current.material.needsUpdate = true;
    }
    tag.current.scale.set(picture.width, picture.height, 1);

    let shown = 0;
    if (active) {
      shown = 1;
    }
    let open = 1;
    if (detail === "punto") {
      open = 0;
    }
    const { userData } = group.current;
    userData.shown = MathUtils.damp((userData.shown as number | undefined) ?? 0, shown, 7, delta);
    userData.open = MathUtils.damp((userData.open as number | undefined) ?? 0, open, 9, delta);
    group.current.visible = userData.shown > 0.02;
    const distance = camera.position.distanceTo(group.current.position);
    group.current.scale.setScalar(distance * pixelSize(view.height) * size * userData.shown);
    group.current.quaternion.copy(camera.quaternion);
    stem.current.scale.y = Math.max(0.01, MathUtils.damp(stem.current.scale.y, height * open, 8, delta));
    head.current.visible = userData.open > 0.04;
    head.current.scale.setScalar(Math.max(0.01, userData.open));
    head.current.position.y = stem.current.scale.y + LABEL_LIFT;
    foot.current.scale.setScalar(1.7 - 0.7 * userData.open);
    // Il punto si tocca dov'è disegnato, l'etichetta su tutta la sua larghezza.
    touch.current.position.y = head.current.position.y * userData.open;
    touch.current.scale.set(Math.max(TOUCH_SIZE, picture.width * open), TOUCH_SIZE - 10, 1);
  });

  const onClick = (event: ThreeEvent<MouseEvent>) => {
    if (!active || event.delta > CLICK_SLOP) {
      return;
    }
    event.stopPropagation();
    setHovered(false);
    select(resort.slug);
  };

  let shaft = STEM;
  let shaftMaterial = stemMaterial;
  if (snowy) {
    shaft = COLUMN;
    shaftMaterial = columnMaterial;
  }

  return (
    <group ref={group} position={stop.position} visible={false}>
      <mesh ref={foot} geometry={FOOT} material={stemMaterial} renderOrder={GLYPH_ORDER - 1} />
      <mesh ref={stem} geometry={shaft} material={shaftMaterial} renderOrder={GLYPH_ORDER - 1} />
      <group ref={head}>
        <sprite ref={tag} renderOrder={GLYPH_ORDER + 2}>
          <spriteMaterial depthTest={false} depthWrite={false} toneMapped={false} />
        </sprite>
        {showGlyph && (
          <group position-y={33}>
            <WeatherGlyph sky={skyOf(weather.top.code[hour] ?? 0)} night={isNight(meteo.hours[hour])} phase={stop.position.x} />
          </group>
        )}
      </group>
      <sprite
        ref={touch}
        onClick={onClick}
        onPointerOver={(event) => {
          event.stopPropagation();
          // Con il dito non esiste il passaggio sopra: resterebbe acceso dopo il tocco.
          setHovered(event.pointerType === "mouse");
        }}
        onPointerOut={() => setHovered(false)}
      >
        <spriteMaterial transparent opacity={0} depthTest={false} depthWrite={false} />
      </sprite>
    </group>
  );
}

/** Assegna lo spazio alle etichette: prima le tappe, poi le deviazioni, mai una sopra l'altra. */
function useBoard(stops: Stop[], track: Track) {
  const board = useRef<Board>({ details: new Map(), measures: new Map() });
  const frame = useRef(0);
  const point = useRef(new Vector3());
  useFrame(({ camera, size }) => {
    frame.current += 1;
    if (frame.current % LAYOUT_EVERY !== 0) {
      return;
    }
    const { details, measures } = board.current;
    const seen: { slug: string; x: number; y: number; measure: Measure }[] = [];
    for (const { resort, position } of stops) {
      const measure = measures.get(resort.slug);
      const { x, y, z } = point.current.copy(position).project(camera);
      if (!measure || z > 1 || Math.abs(x) > 1.05 || Math.abs(y) > 1.1) {
        details.set(resort.slug, "punto");
        continue;
      }
      seen.push({ slug: resort.slug, x: ((x + 1) / 2) * size.width, y: ((1 - y) / 2) * size.height, measure });
    }
    // Il veicolo occupa il suo posto per primo: nessuna etichetta gli finisce sopra.
    const { x: vehicleX, y: vehicleY } = pointAt(track, trip.at, point.current).project(camera);
    const vehicle = { x: ((vehicleX + 1) / 2) * size.width, y: ((1 - vehicleY) / 2) * size.height, ...VEHICLE_SPACE };
    const [, ...result] = declutter([
      vehicle,
      ...seen.map(({ x, y, measure: { full, short, lift, glyph, scale } }) => {
        let above = 13;
        if (glyph) {
          above = GLYPH_HEIGHT;
        }
        return { x, y: y - lift * scale, full: full * scale, short: short * scale, above: above * scale, below: 13 * scale };
      }),
    ]);
    seen.forEach(({ slug }, i) => details.set(slug, result[i]!));
  });
  return board;
}

export function Pins({ stops, track }: { stops: Stop[]; track: Track }) {
  const board = useBoard(stops, track);
  return (
    <>
      <GlyphClock />
      {stops.map((stop) => <Pin key={stop.resort.slug} stop={stop} board={board} />)}
    </>
  );
}
