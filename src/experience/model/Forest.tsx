"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { InstancedBufferAttribute, InstancedMesh, Object3D, type IUniform, type Texture } from "three";
import { buildConifer, createForestMaterial, plantTrees } from "./trees";
import type { Mountain } from "./mountain";

interface ForestProps {
  mountain: Mountain;
  wood: Texture;
  count: number;
  /** Metri dalla discesa entro cui il bosco è fitto. */
  dense: number;
  /** Palchi di rami: meno sui telefoni, dove gli alberi sono pochi pixel. */
  tiers: number;
  /** Lato del riquadro in unità della scena. */
  width: number;
  /** Unità della scena per metro di quota. */
  rise: number;
  /** Quota del terreno nella scena. */
  groundAt: (u: number, v: number, elevation: number) => number;
  day: IUniform<number>;
  fade?: IUniform<number>;
}

function createReader(texture: Texture): (u: number, v: number) => number {
  const image = texture.image as ImageBitmap;
  // Lette una volta sola: chiederle al browser per ogni albero costava un terzo di secondo.
  const { width, height } = image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return () => 0;
  }
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  return (u, v) => data[(Math.floor(v * height) * width + Math.floor(u * width)) * 4]! / 255;
}

/** Abeti e larici dove c'è davvero il bosco, in un solo disegno per tutta la montagna. */
export function Forest({ mountain, wood, count, dense, tiers, width, rise, groundAt, day, fade }: ForestProps) {
  const parts = useMemo(() => {
    const trees = plantTrees(mountain, createReader(wood), count, dense);
    const geometry = buildConifer(tiers);
    const { material, uniforms } = createForestMaterial();
    const mesh = new InstancedMesh(geometry, material, trees.length);
    const kinds = new Float32Array(trees.length * 2);
    const dummy = new Object3D();
    trees.forEach(({ u, v, elevation, height, girth, turn, larch, snow }, i) => {
      const tall = height * rise;
      dummy.position.set((u - 0.5) * width, groundAt(u, v, elevation) - tall * 0.06, (v - 0.5) * width);
      dummy.scale.set(tall * girth, tall, tall * girth);
      dummy.rotation.y = turn;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      kinds.set([larch, snow], i * 2);
    });
    geometry.setAttribute("aKind", new InstancedBufferAttribute(kinds, 2));
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    return { mesh, uniforms };
  }, [mountain, wood, count, dense, tiers, width, rise, groundAt]);
  useEffect(
    () => () => {
      parts.mesh.geometry.dispose();
      parts.mesh.material.dispose();
      parts.mesh.dispose();
    },
    [parts],
  );
  useFrame(() => {
    parts.uniforms.uDay.value = day.value;
    parts.uniforms.uFade.value = fade?.value ?? 1;
  });
  return <primitive object={parts.mesh} />;
}
